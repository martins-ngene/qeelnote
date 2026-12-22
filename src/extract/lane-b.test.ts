import { describe, expect, it } from 'vitest';
import { InMemoryKeyValueStore, KvsDecisionRepository } from '../registry/repository';
import {
  chunkParagraphsByTokens,
  diffChangedParagraphs,
  estimateTokenCount,
  hasCommitmentLanguage,
  matchesDecisionPreFilter
} from '../scanner/prefilter';
import {
  ContentSourceAdapter,
  ExtractionQueuePayload,
  QueuePusher,
  runConfiguredScan,
  ScannedContentItem
} from '../scanner/scan';
import { checkConflictsForDecision, selectConflictCandidates } from './conflict-checker';
import { processExtractionChunk } from './extract';

describe('Lane B: Pre-Filter, Diffing & Chunking', () => {
  it('matches genuine decision language and skips general chatter', () => {
    expect(matchesDecisionPreFilter('We will drop the free tier from Feb 1.')).toBe(true);
    expect(matchesDecisionPreFilter('Marketing decided to pause Q1 discounts across self-serve.')).toBe(true);
    expect(matchesDecisionPreFilter('Sales agreed on 20% discount for annual enterprise deals.')).toBe(true);
    expect(matchesDecisionPreFilter('We chose Paystack over Stripe for West African cards.')).toBe(true);

    expect(matchesDecisionPreFilter('Agenda: review weekly funnel numbers and open action items.')).toBe(false);
    expect(matchesDecisionPreFilter('Can someone share the slides from Tuesday morning?')).toBe(false);
  });

  it('diffs changed paragraphs and chunks large pages within <= 3,000 tokens', () => {
    const v1 = '<p>Intro paragraph about Q1 planning meeting.</p><p>We will drop the free tier from Feb 1.</p>';
    const diff1 = diffChangedParagraphs(v1, []);
    expect(diff1.changedParagraphs).toHaveLength(2);

    const v2 =
      '<p>Intro paragraph about Q1 planning meeting.</p><p>We will drop the free tier from Feb 1.</p><p>Finance approved a $5,000 travel stipend cap.</p>';
    const diff2 = diffChangedParagraphs(v2, diff1.allParagraphHashes);
    expect(diff2.changedParagraphs).toEqual(['Finance approved a $5,000 travel stipend cap.']);

    // 60 large paragraphs (~1,000 chars each = ~15,000 tokens total)
    const manyParagraphs = Array.from(
      { length: 60 },
      (_, idx) =>
        `Section ${idx + 1}: We agreed to enforce travel booking rules ${'detail '.repeat(120)}`
    );
    const chunks = chunkParagraphsByTokens(manyParagraphs, 3000);
    expect(chunks.length).toBeGreaterThanOrEqual(4);
    for (const chunk of chunks) {
      expect(estimateTokenCount(chunk)).toBeLessThanOrEqual(3000);
    }
  });
});

describe('Lane B: Scanner Cursor Handling & Daily Budget Stop', () => {
  it('updates cursor only after enqueue succeeds and stops when daily token budget is exhausted', async () => {
    const kv = new InMemoryKeyValueStore();
    const repo = new KvsDecisionRepository(kv);
    await repo.updateSettings({
      spaceKeys: ['MKT'],
      projectKeys: [],
      scanFrequency: 'every_6h',
      defaultReviewCadenceDays: 90,
      dailyTokenBudget: 5000
    });

    const pages: ScannedContentItem[] = [
      {
        sourceType: 'confluence_page',
        sourceAri: 'ari:cloud:confluence::page/501',
        sourceUrl: 'https://northwind.atlassian.net/wiki/spaces/MKT/pages/501',
        sourceTitle: 'Q1 Pricing Sync',
        spaceOrProject: 'MKT',
        contentVersion: '2',
        authorAccountId: 'acc-ada',
        updatedAt: '2026-11-25T10:00:00.000Z',
        bodyTextOrHtml:
          '<p>Team attendees: Ada, Ben, Tunde.</p><p>We will drop the free tier from Feb 1.</p>'
      }
    ];

    const adapter: ContentSourceAdapter = {
      fetchUpdatedSpacePages: async (_spaceKey, sinceIso) =>
        pages.filter((p) => !sinceIso || p.updatedAt > sinceIso),
      fetchUpdatedProjectComments: async () => []
    };

    // First simulate queue failure -> cursor MUST NOT advance
    const failingPusher: QueuePusher = {
      pushChunks: async () => {
        throw new Error('Queue unavailable');
      }
    };

    await expect(
      runConfiguredScan({ repo, kv, contentAdapter: adapter, queuePusher: failingPusher })
    ).rejects.toThrow('Queue unavailable');
    expect(await kv.get('qeelnote:cursor:space:MKT')).toBeUndefined();

    // Now succeed -> cursor advances and non-decision paragraph is skipped by pre-filter
    const enqueued: ExtractionQueuePayload[] = [];
    const okPusher: QueuePusher = {
      pushChunks: async (payloads) => {
        enqueued.push(...payloads);
      }
    };

    const res1 = await runConfiguredScan({
      repo,
      kv,
      contentAdapter: adapter,
      queuePusher: okPusher
    });
    expect(res1.enqueuedChunks).toBe(1);
    expect(res1.skippedByPreFilter).toBe(1);
    expect(await kv.get('qeelnote:cursor:space:MKT')).toBe('2026-11-25T10:00:00.000Z');

    // Second run with no newer pages enqueues 0
    const res2 = await runConfiguredScan({
      repo,
      kv,
      contentAdapter: adapter,
      queuePusher: okPusher
    });
    expect(res2.scannedItems).toBe(0);
    expect(res2.enqueuedChunks).toBe(0);

    // Exhaust budget -> scanner pauses immediately
    await repo.recordTokenUsage(5500);
    const res3 = await runConfiguredScan({
      repo,
      kv,
      contentAdapter: adapter,
      queuePusher: okPusher
    });
    expect(res3.budgetPaused).toBe(true);
  });

  it('only uses storage keys that Forge KVS accepts for pages and Jira comments', async () => {
    const forgeKeyPattern = /^(?!\s+$)[a-zA-Z0-9:._\s\-#]+$/;
    const usedKeys: string[] = [];
    class RecordingStore extends InMemoryKeyValueStore {
      async get<T>(key: string): Promise<T | undefined> {
        usedKeys.push(key);
        return super.get<T>(key);
      }
      async set<T>(key: string, value: T): Promise<void> {
        usedKeys.push(key);
        return super.set(key, value);
      }
    }
    const kv = new RecordingStore();
    const repo = new KvsDecisionRepository(kv);
    await repo.updateSettings({
      spaceKeys: ['MKT'],
      projectKeys: ['PAY'],
      scanFrequency: 'every_6h',
      defaultReviewCadenceDays: 90,
      dailyTokenBudget: 5000
    });

    const item = {
      sourceUrl: 'https://northwind.atlassian.net/source',
      sourceTitle: 'Pricing Sync',
      contentVersion: '1',
      updatedAt: '2026-11-25T10:00:00.000Z',
      bodyTextOrHtml: 'We will drop the free tier from Feb 1.'
    };
    const res = await runConfiguredScan({
      repo,
      kv,
      contentAdapter: {
        fetchUpdatedSpacePages: async () => [
          {
            ...item,
            sourceType: 'confluence_page',
            sourceAri: 'ari:cloud:confluence::page/501',
            spaceOrProject: 'MKT'
          }
        ],
        fetchUpdatedProjectComments: async () => [
          {
            ...item,
            sourceType: 'jira_comment',
            sourceAri: 'ari:cloud:jira::comment/PAY-1/10001',
            spaceOrProject: 'PAY'
          }
        ]
      },
      queuePusher: { pushChunks: async () => {} }
    });

    expect(res.scannedItems).toBe(2);
    expect(usedKeys.filter((key) => key.includes('content-hashes'))).not.toHaveLength(0);
    expect(usedKeys.filter((key) => !forgeKeyPattern.test(key))).toEqual([]);
  });
});

describe('Lane B: LLM Extractor Repair Retry, Validation & Conflict Checker', () => {
  it('repairs malformed LLM JSON once, filters low-confidence/non-commitments, and flags contradictions', async () => {
    const kv = new InMemoryKeyValueStore();
    const repo = new KvsDecisionRepository(kv);

    let callCount = 0;
    const mockExtractLlm = async () => {
      callCount += 1;
      if (callCount === 1) {
        return {
          choices: [{ finish_reason: 'stop', message: { role: 'assistant' as const, content: 'Not valid JSON {' } }],
          usage: { input_tokens: 120, output_tokens: 20, total_tokens: 140 }
        };
      }
      return {
        choices: [
          {
            finish_reason: 'stop',
            message: {
              role: 'assistant' as const,
              content: JSON.stringify([
                {
                  statement: 'We will drop the free tier from Feb 1.',
                  rationale: 'Support cost on free accounts exceeded conversion value.',
                  confidence: 0.86,
                  excerpt: 'We will drop the free tier from Feb 1.'
                },
                {
                  statement: 'Maybe we should revisit enterprise tiers in Q3.',
                  confidence: 0.92,
                  excerpt: 'Maybe we should revisit enterprise tiers in Q3.'
                },
                {
                  statement: 'We agreed to test a new landing page headline.',
                  confidence: 0.55,
                  excerpt: 'We agreed to test a new landing page headline.'
                }
              ])
            }
          }
        ],
        usage: { input_tokens: 150, output_tokens: 110, total_tokens: 260 }
      };
    };

    expect(hasCommitmentLanguage('Maybe we should revisit enterprise tiers in Q3.')).toBe(false);

    const extractRes = await processExtractionChunk(
      {
        sourceType: 'confluence_page',
        sourceAri: 'ari:cloud:confluence::page/501',
        sourceUrl: 'https://northwind.atlassian.net/wiki/spaces/MKT/pages/501',
        sourceTitle: 'Q1 Pricing Sync',
        spaceOrProject: 'MKT',
        contentVersion: '2',
        authorAccountId: 'acc-ada',
        chunkIndex: 0,
        chunkText: 'We will drop the free tier from Feb 1.'
      },
      { repo, llmChat: mockExtractLlm }
    );

    expect(extractRes.retriedParse).toBe(true);
    expect(extractRes.parseFailed).toBe(false);
    expect(extractRes.savedSuggestions).toBe(1);
    expect(extractRes.droppedLowConfidenceOrCommitment).toBe(2);
    expect(extractRes.tokensUsed).toBe(400);

    const budget = await repo.getBudgetState();
    expect(budget.usedToday).toBe(400);

    // Seed Sales QN-1 and confirm Marketing suggestion as QN-2, then run conflict checker
    const salesDecision = await repo.recordDecision(
      {
        title: 'Keep free tier for NGOs',
        statement: 'Sales agreed to keep a free tier for NGOs.',
        decidedByAccountId: 'acc-sales',
        decidedOn: '2026-10-10',
        topicName: 'Pricing & Packaging',
        spaceOrProject: 'SALES',
        source: {
          type: 'confluence_page',
          url: 'https://northwind.atlassian.net/wiki/spaces/SALES/pages/101',
          contentVersion: '1'
        }
      },
      'acc-sales'
    );

    const suggestions = await repo.listSuggestions();
    const mktDecision = await repo.confirmSuggestion(
      {
        suggestionId: suggestions.items[0]!.id,
        title: 'Drop free tier from Feb 1',
        statement: suggestions.items[0]!.proposedStatement,
        decidedByAccountId: 'acc-ada',
        decidedOn: '2026-11-25',
        topicName: 'Pricing & Packaging'
      },
      'acc-ada'
    );

    const candidates = selectConflictCandidates(mktDecision, [salesDecision, mktDecision]);
    expect(candidates.map((c) => c.id)).toEqual(['QN-1']);

    const flags = await checkConflictsForDecision(mktDecision, {
      repo,
      llmChat: async () => ({
        choices: [
          {
            finish_reason: 'stop',
            message: {
              role: 'assistant' as const,
              content: JSON.stringify({
                conflict: true,
                reason: 'QN-2 eliminates the free tier starting Feb 1 while QN-1 preserves a free tier for NGOs.',
                severity: 'high'
              })
            }
          }
        ],
        usage: { total_tokens: 180 }
      })
    });

    expect(flags).toHaveLength(1);
    expect(flags[0]?.severity).toBe('high');
  });
});
