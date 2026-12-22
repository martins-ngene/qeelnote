/**
 * Lane B — Scheduled & Product-Event Content Scanner (`asApp` REST ONLY, NEVER Teamwork Graph)
 *
 * Implements docs/PLAN.md §11.4 Scanner spec:
 * - Reads per-space and per-project cursor (last scan ISO timestamp) from KVS
 * - Fetches Confluence pages & Jira comments updated since cursor via REST asApp
 * - Diffs changed paragraphs, chunks to <= 3,000 tokens, applies regex pre-filter
 * - Enqueues ONLY matching chunks to async queue `extract-queue`
 * - Updates cursor ONLY after enqueueing succeeds
 * - Pauses immediately when daily LLM token budget is reached
 */

import api, { route } from '@forge/api';
import { Queue } from '@forge/events';
import {
  DecisionRepository,
  forgeKvsStore,
  getDefaultRepository,
  KeyValueStore
} from '../registry/repository';
import {
  chunkParagraphsByTokens,
  diffChangedParagraphs,
  MAX_CHUNK_TOKENS,
  matchesDecisionPreFilter
} from './prefilter';

export const EXTRACT_QUEUE_KEY = 'extract-queue';

export interface ScannedContentItem {
  sourceType: 'confluence_page' | 'jira_comment';
  sourceAri: string;
  sourceUrl: string;
  sourceTitle: string;
  spaceOrProject: string;
  contentVersion: string;
  authorAccountId?: string;
  updatedAt: string; // ISO-8601
  bodyTextOrHtml: string;
}

export interface ExtractionQueuePayload extends Record<string, unknown> {
  sourceType: 'confluence_page' | 'jira_comment';
  sourceAri: string;
  sourceUrl: string;
  sourceTitle: string;
  spaceOrProject: string;
  contentVersion: string;
  authorAccountId?: string;
  chunkIndex: number;
  chunkText: string;
}

export interface QueuePusher {
  pushChunks(payloads: ExtractionQueuePayload[]): Promise<void>;
}

export class ForgeEventsQueuePusher implements QueuePusher {
  private readonly queue = new Queue<ExtractionQueuePayload>({ key: EXTRACT_QUEUE_KEY });

  async pushChunks(payloads: ExtractionQueuePayload[]): Promise<void> {
    if (payloads.length === 0) return;
    // @forge/events supports pushing batches (up to 50 events per push call)
    const batchSize = 25;
    for (let i = 0; i < payloads.length; i += batchSize) {
      const slice = payloads.slice(i, i + batchSize).map((body) => ({ body }));
      await this.queue.push(slice);
    }
  }
}

export interface ContentSourceAdapter {
  fetchUpdatedSpacePages(spaceKey: string, sinceIso?: string): Promise<ScannedContentItem[]>;
  fetchUpdatedProjectComments(projectKey: string, sinceIso?: string): Promise<ScannedContentItem[]>;
  fetchConfluencePageById?(pageId: string): Promise<ScannedContentItem | null>;
}

function extractAdfText(node: unknown): string {
  if (!node || typeof node !== 'object') return '';
  const obj = node as { type?: string; text?: string; content?: unknown[] };
  if (typeof obj.text === 'string') return obj.text;
  if (Array.isArray(obj.content)) {
    const joiner = obj.type === 'doc' || obj.type === 'bulletList' ? '\n\n' : ' ';
    return obj.content.map(extractAdfText).filter(Boolean).join(joiner);
  }
  return '';
}

/**
 * Production REST adapter using `api.asApp().requestConfluence` and `api.asApp().requestJira`.
 * Never invokes Teamwork Graph (which cannot run asApp).
 */
export class ForgeAsAppRestContentAdapter implements ContentSourceAdapter {
  async fetchUpdatedSpacePages(
    spaceKey: string,
    sinceIso?: string
  ): Promise<ScannedContentItem[]> {
    const spaceRes = await api
      .asApp()
      .requestConfluence(route`/wiki/api/v2/spaces?keys=${spaceKey}&limit=1`);
    if (!spaceRes.ok) return [];

    const spaceData = (await spaceRes.json()) as {
      results?: Array<{ id: string; key: string }>;
    };
    const spaceId = spaceData.results?.[0]?.id;
    if (!spaceId) return [];

    const pagesRes = await api
      .asApp()
      .requestConfluence(
        route`/wiki/api/v2/spaces/${spaceId}/pages?body-format=storage&sort=-modified-date&limit=25`
      );
    if (!pagesRes.ok) return [];

    const pagesData = (await pagesRes.json()) as {
      results?: Array<{
        id: string;
        title: string;
        authorId?: string;
        version?: { number?: number; createdAt?: string; authorId?: string };
        body?: { storage?: { value?: string } };
        _links?: { webui?: string; base?: string };
      }>;
      _links?: { base?: string };
    };

    const baseUrl = pagesData._links?.base ?? '';
    const items: ScannedContentItem[] = [];

    for (const page of pagesData.results ?? []) {
      const updatedAt = page.version?.createdAt ?? new Date().toISOString();
      if (sinceIso && updatedAt <= sinceIso) {
        continue;
      }
      const bodyValue = page.body?.storage?.value ?? '';
      if (!bodyValue) continue;

      const pageBase = page._links?.base ?? baseUrl;
      const webui = page._links?.webui ?? `/spaces/${spaceKey}/pages/${page.id}`;
      items.push({
        sourceType: 'confluence_page',
        sourceAri: `ari:cloud:confluence::page/${page.id}`,
        sourceUrl: `${pageBase}${webui}`,
        sourceTitle: page.title,
        spaceOrProject: spaceKey,
        contentVersion: String(page.version?.number ?? 1),
        authorAccountId: page.version?.authorId ?? page.authorId,
        updatedAt,
        bodyTextOrHtml: bodyValue
      });
    }

    return items;
  }

  async fetchConfluencePageById(pageId: string): Promise<ScannedContentItem | null> {
    const res = await api
      .asApp()
      .requestConfluence(route`/wiki/api/v2/pages/${pageId}?body-format=storage`);
    if (!res.ok) return null;

    const page = (await res.json()) as {
      id: string;
      title: string;
      spaceId?: string;
      authorId?: string;
      version?: { number?: number; createdAt?: string; authorId?: string };
      body?: { storage?: { value?: string } };
      _links?: { webui?: string; base?: string };
    };

    const bodyValue = page.body?.storage?.value ?? '';
    if (!bodyValue) return null;

    let spaceKey = page.spaceId ?? 'CONFLUENCE';
    if (page.spaceId) {
      const spRes = await api
        .asApp()
        .requestConfluence(route`/wiki/api/v2/spaces/${page.spaceId}`);
      if (spRes.ok) {
        const sp = (await spRes.json()) as { key?: string };
        if (sp.key) spaceKey = sp.key;
      }
    }

    const base = page._links?.base ?? '';
    const webui = page._links?.webui ?? `/pages/${page.id}`;
    return {
      sourceType: 'confluence_page',
      sourceAri: `ari:cloud:confluence::page/${page.id}`,
      sourceUrl: `${base}${webui}`,
      sourceTitle: page.title,
      spaceOrProject: spaceKey,
      contentVersion: String(page.version?.number ?? 1),
      authorAccountId: page.version?.authorId ?? page.authorId,
      updatedAt: page.version?.createdAt ?? new Date().toISOString(),
      bodyTextOrHtml: bodyValue
    };
  }

  async fetchUpdatedProjectComments(
    projectKey: string,
    sinceIso?: string
  ): Promise<ScannedContentItem[]> {
    const sinceJqlClause = sinceIso
      ? ` AND updated >= "${sinceIso.slice(0, 16).replace('T', ' ')}"`
      : '';
    const jql = `project = "${projectKey}"${sinceJqlClause} ORDER BY updated DESC`;

    const searchRes = await api
      .asApp()
      .requestJira(
        route`/rest/api/3/search/jql?jql=${jql}&maxResults=15&fields=summary,comment,updated`
      );
    if (!searchRes.ok) return [];

    const data = (await searchRes.json()) as {
      issues?: Array<{
        id: string;
        key: string;
        self?: string;
        fields?: {
          summary?: string;
          comment?: {
            comments?: Array<{
              id: string;
              updated?: string;
              created?: string;
              author?: { accountId?: string };
              body?: unknown;
            }>;
          };
        };
      }>;
    };

    const items: ScannedContentItem[] = [];
    for (const issue of data.issues ?? []) {
      const originMatch = issue.self?.match(/^(https?:\/\/[^/]+)/);
      const siteOrigin = originMatch?.[1] ?? '';
      const comments = issue.fields?.comment?.comments ?? [];

      for (const comment of comments) {
        const updatedAt = comment.updated ?? comment.created ?? new Date().toISOString();
        if (sinceIso && updatedAt <= sinceIso) {
          continue;
        }
        const text =
          typeof comment.body === 'string'
            ? comment.body
            : extractAdfText(comment.body);
        if (!text.trim()) continue;

        items.push({
          sourceType: 'jira_comment',
          sourceAri: `ari:cloud:jira::comment/${issue.key}/${comment.id}`,
          sourceUrl: `${siteOrigin}/browse/${issue.key}?focusedCommentId=${comment.id}`,
          sourceTitle: `${issue.key}: ${issue.fields?.summary ?? 'Jira Work Item'}`,
          spaceOrProject: projectKey,
          contentVersion: updatedAt,
          authorAccountId: comment.author?.accountId,
          updatedAt,
          bodyTextOrHtml: text
        });
      }
    }

    return items;
  }
}

const CURSOR_KEYS = {
  space: (spaceKey: string) => `qeelnote:cursor:space:${spaceKey.toUpperCase()}`,
  project: (projectKey: string) => `qeelnote:cursor:project:${projectKey.toUpperCase()}`,
  contentHashes: (sourceAri: string) =>
    // Forge KVS rejects keys containing characters such as "/", which ARIs include
    `qeelnote:content-hashes:${sourceAri.replace(/[^a-zA-Z0-9:._-]/g, ':')}`
} as const;

export interface RunScanDependencies {
  repo?: DecisionRepository;
  kv?: KeyValueStore;
  contentAdapter?: ContentSourceAdapter;
  queuePusher?: QueuePusher;
  filterSpaceKey?: string;
  filterProjectKey?: string;
}

export interface RunScanResult {
  enqueuedChunks: number;
  skippedByPreFilter: number;
  scannedItems: number;
  budgetPaused: boolean;
}

async function processItemsIntoChunks(
  items: ScannedContentItem[],
  kv: KeyValueStore
): Promise<{
  payloads: ExtractionQueuePayload[];
  skippedByPreFilter: number;
  pendingHashUpdates: Array<{ key: string; hashes: string[] }>;
}> {
  const payloads: ExtractionQueuePayload[] = [];
  let skippedByPreFilter = 0;
  const pendingHashUpdates: Array<{ key: string; hashes: string[] }> = [];

  for (const item of items) {
    const hashKey = CURSOR_KEYS.contentHashes(item.sourceAri);
    const previousHashes = (await kv.get<string[]>(hashKey)) ?? [];
    const { changedParagraphs, allParagraphHashes } = diffChangedParagraphs(
      item.bodyTextOrHtml,
      previousHashes
    );

    pendingHashUpdates.push({ key: hashKey, hashes: allParagraphHashes });

    // Pre-filter at the paragraph level first so non-decision prose is dropped cheaply
    const candidateParagraphs: string[] = [];
    for (const paragraph of changedParagraphs) {
      if (matchesDecisionPreFilter(paragraph)) {
        candidateParagraphs.push(paragraph);
      } else {
        skippedByPreFilter += 1;
      }
    }

    if (candidateParagraphs.length === 0) {
      continue;
    }

    const chunks = chunkParagraphsByTokens(candidateParagraphs, MAX_CHUNK_TOKENS);
    chunks.forEach((chunkText, index) => {
      if (matchesDecisionPreFilter(chunkText)) {
        payloads.push({
          sourceType: item.sourceType,
          sourceAri: item.sourceAri,
          sourceUrl: item.sourceUrl,
          sourceTitle: item.sourceTitle,
          spaceOrProject: item.spaceOrProject,
          contentVersion: item.contentVersion,
          authorAccountId: item.authorAccountId,
          chunkIndex: index,
          chunkText
        });
      } else {
        skippedByPreFilter += 1;
      }
    });
  }

  return { payloads, skippedByPreFilter, pendingHashUpdates };
}

export async function runConfiguredScan(
  deps: RunScanDependencies = {}
): Promise<RunScanResult> {
  const repo = deps.repo ?? getDefaultRepository();
  const kv = deps.kv ?? forgeKvsStore;
  const adapter = deps.contentAdapter ?? new ForgeAsAppRestContentAdapter();
  const pusher = deps.queuePusher ?? new ForgeEventsQueuePusher();

  const budget = await repo.getBudgetState();
  if (budget.paused) {
    return {
      enqueuedChunks: 0,
      skippedByPreFilter: 0,
      scannedItems: 0,
      budgetPaused: true
    };
  }

  const settings = await repo.getSettings();
  const spaceKeys = deps.filterSpaceKey
    ? [deps.filterSpaceKey.trim().toUpperCase()]
    : deps.filterProjectKey
      ? []
      : settings.spaceKeys;
  const projectKeys = deps.filterProjectKey
    ? [deps.filterProjectKey.trim().toUpperCase()]
    : deps.filterSpaceKey
      ? []
      : settings.projectKeys;

  let totalEnqueued = 0;
  let totalSkipped = 0;
  let totalItems = 0;

  for (const spaceKey of spaceKeys) {
    const currentBudget = await repo.getBudgetState();
    if (currentBudget.paused) {
      return {
        enqueuedChunks: totalEnqueued,
        skippedByPreFilter: totalSkipped,
        scannedItems: totalItems,
        budgetPaused: true
      };
    }

    const cursorKey = CURSOR_KEYS.space(spaceKey);
    const sinceIso = await kv.get<string>(cursorKey);
    const items = await adapter.fetchUpdatedSpacePages(spaceKey, sinceIso);
    totalItems += items.length;

    const { payloads, skippedByPreFilter, pendingHashUpdates } =
      await processItemsIntoChunks(items, kv);
    totalSkipped += skippedByPreFilter;

    // Push to async queue BEFORE advancing cursor (cursor updates ONLY on enqueue success)
    await pusher.pushChunks(payloads);
    totalEnqueued += payloads.length;

    for (const h of pendingHashUpdates) {
      await kv.set(h.key, h.hashes);
    }

    const newestTimestamp = items.reduce(
      (max, item) => (item.updatedAt > max ? item.updatedAt : max),
      sinceIso ?? ''
    );
    if (newestTimestamp) {
      await kv.set(cursorKey, newestTimestamp);
    }
  }

  for (const projectKey of projectKeys) {
    const currentBudget = await repo.getBudgetState();
    if (currentBudget.paused) {
      return {
        enqueuedChunks: totalEnqueued,
        skippedByPreFilter: totalSkipped,
        scannedItems: totalItems,
        budgetPaused: true
      };
    }

    const cursorKey = CURSOR_KEYS.project(projectKey);
    const sinceIso = await kv.get<string>(cursorKey);
    const items = await adapter.fetchUpdatedProjectComments(projectKey, sinceIso);
    totalItems += items.length;

    const { payloads, skippedByPreFilter, pendingHashUpdates } =
      await processItemsIntoChunks(items, kv);
    totalSkipped += skippedByPreFilter;

    await pusher.pushChunks(payloads);
    totalEnqueued += payloads.length;

    for (const h of pendingHashUpdates) {
      await kv.set(h.key, h.hashes);
    }

    const newestTimestamp = items.reduce(
      (max, item) => (item.updatedAt > max ? item.updatedAt : max),
      sinceIso ?? ''
    );
    if (newestTimestamp) {
      await kv.set(cursorKey, newestTimestamp);
    }
  }

  await repo.setLastScanAt(new Date().toISOString());

  return {
    enqueuedChunks: totalEnqueued,
    skippedByPreFilter: totalSkipped,
    scannedItems: totalItems,
    budgetPaused: false
  };
}

/**
 * Forge `scheduledTrigger` handler (`scan-recent-content`).
 */
export async function scheduledScanHandler(): Promise<RunScanResult> {
  return runConfiguredScan();
}

/**
 * Forge product `trigger` handler (`on-page-updated` for Confluence page publish/update).
 */
export async function productEventScanHandler(
  event: { content?: { id?: string } },
  deps: RunScanDependencies = {}
): Promise<RunScanResult> {
  const pageId = event?.content?.id;
  if (!pageId) {
    return { enqueuedChunks: 0, skippedByPreFilter: 0, scannedItems: 0, budgetPaused: false };
  }

  const repo = deps.repo ?? getDefaultRepository();
  const kv = deps.kv ?? forgeKvsStore;
  const adapter = deps.contentAdapter ?? new ForgeAsAppRestContentAdapter();
  const pusher = deps.queuePusher ?? new ForgeEventsQueuePusher();

  const budget = await repo.getBudgetState();
  if (budget.paused) {
    return { enqueuedChunks: 0, skippedByPreFilter: 0, scannedItems: 0, budgetPaused: true };
  }

  if (!adapter.fetchConfluencePageById) {
    return { enqueuedChunks: 0, skippedByPreFilter: 0, scannedItems: 0, budgetPaused: false };
  }

  const pageItem = await adapter.fetchConfluencePageById(pageId);
  if (!pageItem) {
    return { enqueuedChunks: 0, skippedByPreFilter: 0, scannedItems: 0, budgetPaused: false };
  }

  const { payloads, skippedByPreFilter, pendingHashUpdates } =
    await processItemsIntoChunks([pageItem], kv);

  await pusher.pushChunks(payloads);
  for (const h of pendingHashUpdates) {
    await kv.set(h.key, h.hashes);
  }

  return {
    enqueuedChunks: payloads.length,
    skippedByPreFilter,
    scannedItems: 1,
    budgetPaused: false
  };
}
