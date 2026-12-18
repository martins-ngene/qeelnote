/**
 * Lane A — Decision Registry Repositories (Forge SQL + KVS Fallback + In-Memory Store)
 *
 * Implements:
 * - Sequential QN-n decision IDs
 * - Normalized statement SHA-256 hash deduplication across suggestions and decisions
 * - Source evidence stored with contentVersion (so evidence never drifts)
 * - Supersede chain traversal, conflict flag persistence & resolution, settings & budget state
 */

import crypto from 'node:crypto';
import kvs from '@forge/kvs';
import { sql as defaultSqlClient, UpdateQueryResponse } from '@forge/sql';
import { ensureForgeSqlSchema, SqlClientLike } from './sql-schema.js';
import { evaluateDecisionStaleness, todayUtcDateString } from './staleness.js';
import { computeNextDecisionStatus } from './status-machine.js';
import {
  ConflictFlagDTO,
  ConflictSeverity,
  ConflictStatus,
  ConfirmSuggestionInput,
  DecisionDTO,
  DecisionHistoryEntryDTO,
  DecisionLinkDTO,
  DecisionSourceDTO,
  DecisionStatus,
  DEFAULT_SETTINGS,
  DEFAULT_TOPICS,
  ListConflictsInput,
  ListDecisionsInput,
  ListDecisionsOutput,
  ListSuggestionsInput,
  ListSuggestionsOutput,
  QeelnoteError,
  RecordDecisionInput,
  ResolveConflictInput,
  SettingsDTO,
  StakeholderDTO,
  SuggestionDTO,
  SupersedeChainNodeDTO,
  TopicDTO,
  TransitionDecisionInput,
  UpdateDecisionInput,
  UpdateSettingsInput
} from './types.js';

export interface KeyValueStore {
  get<T>(key: string): Promise<T | undefined>;
  set<T>(key: string, value: T): Promise<void>;
  delete(key: string): Promise<void>;
}

export class InMemoryKeyValueStore implements KeyValueStore {
  private readonly map = new Map<string, string>();

  async get<T>(key: string): Promise<T | undefined> {
    const raw = this.map.get(key);
    if (raw === undefined) return undefined;
    return JSON.parse(raw) as T;
  }

  async set<T>(key: string, value: T): Promise<void> {
    this.map.set(key, JSON.stringify(value));
  }

  async delete(key: string): Promise<void> {
    this.map.delete(key);
  }
}

export const forgeKvsStore: KeyValueStore = {
  get: <T>(key: string) => kvs.get<T>(key),
  set: <T>(key: string, value: T) => kvs.set<T>(key, value),
  delete: (key: string) => kvs.delete(key)
};

export function normalizeStatementText(statement: string): string {
  return statement
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeStatementHash(statement: string): string {
  return crypto
    .createHash('sha256')
    .update(normalizeStatementText(statement), 'utf8')
    .digest('hex')
    .slice(0, 32);
}

export function validateIsoDate(value: string, field: string): void {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new QeelnoteError(
      'VALIDATION_ERROR',
      `${field} must be formatted as YYYY-MM-DD.`,
      field
    );
  }
}

export function resolveOrCreateTopic(
  topics: TopicDTO[],
  topicName?: string,
  statementForInference?: string
): { topic?: TopicDTO; updatedTopics: TopicDTO[] } {
  if (topicName && topicName.trim().length > 0) {
    const normalized = topicName.trim().toLowerCase();
    const existing = topics.find(
      (t) => t.name.toLowerCase() === normalized || t.id.toLowerCase() === normalized
    );
    if (existing) {
      return { topic: existing, updatedTopics: topics };
    }
    const slug = normalized.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'custom';
    const created: TopicDTO = {
      id: `topic-${slug}`,
      name: topicName.trim(),
      keywords: normalized.split(/\s+/).filter((w) => w.length >= 3)
    };
    return { topic: created, updatedTopics: [...topics, created] };
  }

  if (statementForInference) {
    const lower = statementForInference.toLowerCase();
    for (const topic of topics) {
      if (topic.keywords.some((kw) => lower.includes(kw.toLowerCase()))) {
        return { topic, updatedTopics: topics };
      }
    }
  }

  return { topic: undefined, updatedTopics: topics };
}

export interface CreateSuggestionRecordInput {
  sourceType: 'confluence_page' | 'jira_comment';
  sourceAri: string;
  sourceUrl: string;
  sourceTitle: string;
  spaceOrProject?: string;
  contentVersion: string;
  proposedStatement: string;
  proposedRationale?: string;
  proposedOwnerAccountId?: string;
  proposedDate?: string;
  excerpt: string;
  confidence: number;
}

export interface CreateConflictFlagInput {
  decisionAId: string;
  decisionBId: string;
  reason: string;
  severity: ConflictSeverity;
}

export interface DecisionRepository {
  listTopics(): Promise<TopicDTO[]>;
  listDecisions(input?: ListDecisionsInput): Promise<ListDecisionsOutput>;
  listAllActiveDecisions(): Promise<DecisionDTO[]>;
  getDecisionById(decisionId: string): Promise<DecisionDTO | null>;
  getSupersedeChain(decisionId: string): Promise<SupersedeChainNodeDTO[]>;
  recordDecision(input: RecordDecisionInput, actorAccountId: string): Promise<DecisionDTO>;
  updateDecision(input: UpdateDecisionInput, actorAccountId: string): Promise<DecisionDTO>;
  transitionDecision(input: TransitionDecisionInput, actorAccountId: string): Promise<DecisionDTO>;
  markDecisionStaleIfNeeded(decisionId: string, reasonsExist: boolean): Promise<DecisionDTO | null>;
  getPageDecisionsSummary(pageId: string): Promise<{
    decisions: DecisionDTO[];
    suggestions: SuggestionDTO[];
  }>;
  getIssueDecisions(issueKey: string, issueAri?: string): Promise<DecisionDTO[]>;
  hasStatementHash(statementHash: string): Promise<boolean>;
  saveSuggestion(input: CreateSuggestionRecordInput): Promise<SuggestionDTO | null>;
  getSuggestionById(suggestionId: string): Promise<SuggestionDTO | null>;
  listSuggestions(input?: ListSuggestionsInput): Promise<ListSuggestionsOutput>;
  confirmSuggestion(input: ConfirmSuggestionInput, actorAccountId: string): Promise<DecisionDTO>;
  dismissSuggestions(suggestionIds: string[]): Promise<number>;
  createConflictFlag(input: CreateConflictFlagInput): Promise<ConflictFlagDTO>;
  listConflicts(input?: ListConflictsInput): Promise<ConflictFlagDTO[]>;
  getConflictsForDecision(decisionId: string, onlyOpen?: boolean): Promise<ConflictFlagDTO[]>;
  resolveConflict(input: ResolveConflictInput, actorAccountId: string): Promise<ConflictFlagDTO>;
  getSettings(): Promise<SettingsDTO>;
  updateSettings(input: UpdateSettingsInput): Promise<{ savedAt: string; settings: SettingsDTO }>;
  recordTokenUsage(tokens: number, now?: Date): Promise<{ usedToday: number; dailyBudget: number; paused: boolean }>;
  getBudgetState(now?: Date): Promise<{ usedToday: number; dailyBudget: number; paused: boolean }>;
  setLastScanAt(isoTimestamp: string): Promise<void>;
}

interface StoredConflictRecord {
  id: string;
  decisionAId: string;
  decisionBId: string;
  reason: string;
  severity: ConflictSeverity;
  status: ConflictStatus;
  resolutionNote?: string;
  resolvedByAccountId?: string;
  resolvedAt?: string;
  createdAt: string;
}

interface StoredRegistryState {
  seq: number;
  topics: TopicDTO[];
  decisions: DecisionDTO[];
  decisionHashes: Record<string, string>;
  suggestions: SuggestionDTO[];
  suggestionHashes: Record<string, string>;
  conflicts: StoredConflictRecord[];
}

const KVS_KEYS = {
  STATE: 'qeelnote:registry:state:v1',
  SETTINGS: 'qeelnote:settings:v1',
  LAST_SCAN: 'qeelnote:scanner:lastScanAt',
  SEQ: 'qeelnote:registry:seq',
  budgetForDate: (yyyyMmDd: string) => `qeelnote:budget:${yyyyMmDd}`
} as const;

function validateRecordDecisionInput(
  input: RecordDecisionInput,
  actorAccountId: string
): void {
  if (!input.title || input.title.trim().length < 3) {
    throw new QeelnoteError('VALIDATION_ERROR', 'Title must be at least 3 characters.', 'title');
  }
  if (!input.statement || input.statement.trim().length < 5) {
    throw new QeelnoteError(
      'VALIDATION_ERROR',
      'Decision statement must be at least 5 characters.',
      'statement'
    );
  }
  if (!input.decidedByAccountId || input.decidedByAccountId.trim().length === 0) {
    throw new QeelnoteError(
      'VALIDATION_ERROR',
      'decidedByAccountId is required.',
      'decidedByAccountId'
    );
  }
  validateIsoDate(input.decidedOn, 'decidedOn');
  if (input.reviewOn) {
    validateIsoDate(input.reviewOn, 'reviewOn');
  }
  if (!input.source || !input.source.url || input.source.url.trim().length === 0) {
    throw new QeelnoteError('VALIDATION_ERROR', 'A source URL is required.', 'source.url');
  }
  if (!input.asProposedOnly && (!actorAccountId || actorAccountId.trim().length === 0)) {
    throw new QeelnoteError(
      'HUMAN_CONFIRM_REQUIRED',
      'An authenticated human user is required to record an active decision.'
    );
  }
}

function matchesPageReference(value: string | undefined, pageId: string): boolean {
  if (!value) return false;
  if (value === pageId) return true;
  return (
    value.endsWith(`/${pageId}`) ||
    value.includes(`/pages/${pageId}`) ||
    value.endsWith(`:page/${pageId}`) ||
    value.includes(`page/${pageId}/`)
  );
}

function matchesIssueReference(
  value: string | undefined,
  issueKey: string,
  issueAri?: string
): boolean {
  if (!value) return false;
  const upperKey = issueKey.toUpperCase();
  const upperVal = value.toUpperCase();
  if (issueAri && value === issueAri) return true;
  return (
    upperVal === upperKey ||
    upperVal.endsWith(`/${upperKey}`) ||
    upperVal.includes(`/BROWSE/${upperKey}`) ||
    upperVal.includes(`ISSUE/${upperKey}`)
  );
}

/**
 * KVS-backed DecisionRepository (works identically with Forge KVS in production fallback
 * and InMemoryKeyValueStore in unit/integration tests).
 */
export class KvsDecisionRepository implements DecisionRepository {
  constructor(private readonly kv: KeyValueStore = forgeKvsStore) {}

  private async loadState(): Promise<StoredRegistryState> {
    const existing = await this.kv.get<StoredRegistryState>(KVS_KEYS.STATE);
    if (existing) {
      return existing;
    }
    return {
      seq: 0,
      topics: [...DEFAULT_TOPICS],
      decisions: [],
      decisionHashes: {},
      suggestions: [],
      suggestionHashes: {},
      conflicts: []
    };
  }

  private async saveState(state: StoredRegistryState): Promise<void> {
    await this.kv.set(KVS_KEYS.STATE, state);
  }

  private hydrateConflict(
    record: StoredConflictRecord,
    decisionsById: Map<string, DecisionDTO>
  ): ConflictFlagDTO | null {
    const decisionA = decisionsById.get(record.decisionAId);
    const decisionB = decisionsById.get(record.decisionBId);
    if (!decisionA || !decisionB) return null;
    return {
      id: record.id,
      decisionA,
      decisionB,
      reason: record.reason,
      severity: record.severity,
      status: record.status,
      resolutionNote: record.resolutionNote,
      resolvedByAccountId: record.resolvedByAccountId,
      resolvedAt: record.resolvedAt
    };
  }

  private enrichStaleness(
    decision: DecisionDTO,
    allDecisions: DecisionDTO[]
  ): DecisionDTO {
    const activeSuperseder = allDecisions.some(
      (other) =>
        other.id !== decision.id &&
        other.status === 'active' &&
        other.supersedesId === decision.id
    );
    const evalResult = evaluateDecisionStaleness({
      decision,
      activeSupersedingDecisionExists: activeSuperseder
    });
    if (evalResult.reasons.length === 0) {
      return decision;
    }
    return {
      ...decision,
      staleReasons: evalResult.reasons
    };
  }

  async listTopics(): Promise<TopicDTO[]> {
    const state = await this.loadState();
    return state.topics;
  }

  async listAllActiveDecisions(): Promise<DecisionDTO[]> {
    const state = await this.loadState();
    return state.decisions
      .filter((d) => d.status === 'active')
      .map((d) => this.enrichStaleness(d, state.decisions));
  }

  async listDecisions(input: ListDecisionsInput = {}): Promise<ListDecisionsOutput> {
    const limit = input.limit ?? 25;
    if (limit < 1 || limit > 100) {
      throw new QeelnoteError('VALIDATION_ERROR', 'limit must be between 1 and 100.', 'limit');
    }
    if (input.fromDate) validateIsoDate(input.fromDate, 'fromDate');
    if (input.toDate) validateIsoDate(input.toDate, 'toDate');

    const state = await this.loadState();
    const enriched = state.decisions.map((d) => this.enrichStaleness(d, state.decisions));

    const counts = {
      active: enriched.filter((d) => d.status === 'active').length,
      proposed: enriched.filter((d) => d.status === 'proposed').length,
      stale: enriched.filter(
        (d) => d.status === 'stale' || (d.staleReasons && d.staleReasons.length > 0)
      ).length,
      openSuggestions: state.suggestions.filter((s) => s.status === 'new').length,
      openConflicts: state.conflicts.filter((c) => c.status === 'open').length
    };

    let filtered = enriched;

    if (input.status && input.status.length > 0) {
      const wanted = new Set(input.status);
      filtered = filtered.filter((d) => {
        if (wanted.has(d.status)) return true;
        if (wanted.has('stale') && d.staleReasons && d.staleReasons.length > 0) {
          return true;
        }
        return false;
      });
    }

    if (input.topicId) {
      filtered = filtered.filter((d) => d.topicId === input.topicId);
    }

    if (input.spaceOrProject) {
      filtered = filtered.filter((d) => d.spaceOrProject === input.spaceOrProject);
    }

    if (input.teamAri) {
      filtered = filtered.filter((d) =>
        d.links.some((l) => l.targetType === 'team' && l.targetAri === input.teamAri)
      );
    }

    if (input.fromDate) {
      filtered = filtered.filter((d) => d.decidedOn >= input.fromDate!);
    }

    if (input.toDate) {
      filtered = filtered.filter((d) => d.decidedOn <= input.toDate!);
    }

    if (input.query && input.query.trim().length > 0) {
      const q = input.query.trim().toLowerCase();
      filtered = filtered.filter(
        (d) =>
          d.id.toLowerCase().includes(q) ||
          d.title.toLowerCase().includes(q) ||
          d.statement.toLowerCase().includes(q) ||
          (d.rationale && d.rationale.toLowerCase().includes(q)) ||
          (d.topicName && d.topicName.toLowerCase().includes(q))
      );
    }

    // Sort newest decidedOn / createdAt first (or chronological if timeline)
    filtered.sort((a, b) => {
      const cmp = b.decidedOn.localeCompare(a.decidedOn);
      if (cmp !== 0) return cmp;
      return b.createdAt.localeCompare(a.createdAt);
    });

    const offset = input.cursor ? Math.max(0, Number.parseInt(input.cursor, 10) || 0) : 0;
    const page = filtered.slice(offset, offset + limit);
    const nextCursor = offset + limit < filtered.length ? String(offset + limit) : null;

    return {
      items: page,
      nextCursor,
      totalCount: filtered.length,
      counts
    };
  }

  async getDecisionById(decisionId: string): Promise<DecisionDTO | null> {
    const state = await this.loadState();
    const found = state.decisions.find(
      (d) => d.id.toUpperCase() === decisionId.trim().toUpperCase()
    );
    if (!found) return null;
    return this.enrichStaleness(found, state.decisions);
  }

  async getSupersedeChain(decisionId: string): Promise<SupersedeChainNodeDTO[]> {
    const state = await this.loadState();
    const byId = new Map(state.decisions.map((d) => [d.id, d]));
    const target = byId.get(decisionId.trim().toUpperCase());
    if (!target) return [];

    const ancestors: DecisionDTO[] = [];
    const visited = new Set<string>([target.id]);
    let cur: DecisionDTO | undefined = target;
    while (cur?.supersedesId && !visited.has(cur.supersedesId)) {
      const prev = byId.get(cur.supersedesId);
      if (!prev) break;
      visited.add(prev.id);
      ancestors.unshift(prev);
      cur = prev;
    }

    const descendants: DecisionDTO[] = [];
    cur = target;
    while (cur?.supersededById && !visited.has(cur.supersededById)) {
      const next = byId.get(cur.supersededById);
      if (!next) break;
      visited.add(next.id);
      descendants.push(next);
      cur = next;
    }

    return [...ancestors, target, ...descendants].map((d) => ({
      id: d.id,
      title: d.title,
      status: d.status,
      decidedOn: d.decidedOn
    }));
  }

  async recordDecision(
    input: RecordDecisionInput,
    actorAccountId: string
  ): Promise<DecisionDTO> {
    validateRecordDecisionInput(input, actorAccountId);

    const state = await this.loadState();
    const settings = await this.getSettings();
    state.seq += 1;
    const id = `QN-${state.seq}`;
    const nowIso = new Date().toISOString();

    const { topic, updatedTopics } = resolveOrCreateTopic(
      state.topics,
      input.topicName,
      `${input.title} ${input.statement}`
    );
    state.topics = updatedTopics;

    const status: DecisionStatus = input.asProposedOnly ? 'proposed' : 'active';
    const defaultReviewOn =
      input.reviewOn ??
      new Date(
        Date.parse(`${input.decidedOn}T00:00:00.000Z`) +
          settings.defaultReviewCadenceDays * 86_400_000
      )
        .toISOString()
        .slice(0, 10);

    const sourceRecord: DecisionSourceDTO = {
      id: `src-${crypto.randomUUID().slice(0, 12)}`,
      decisionId: id,
      type: input.source.type,
      url: input.source.url.trim(),
      title: input.source.title,
      contentAri: input.source.contentAri,
      excerpt: input.source.excerpt,
      contentVersion: input.source.contentVersion ?? 'v1'
    };

    const links: DecisionLinkDTO[] = (input.links ?? []).map((l) => ({
      id: `lnk-${crypto.randomUUID().slice(0, 12)}`,
      decisionId: id,
      targetType: l.targetType,
      targetAri: l.targetAri,
      targetLabel: l.targetLabel,
      targetUrl: l.targetUrl,
      relation: l.relation
    }));

    const stakeholders: StakeholderDTO[] =
      input.stakeholders && input.stakeholders.length > 0
        ? input.stakeholders
        : [{ accountId: input.decidedByAccountId, role: 'decider' }];

    if (!stakeholders.some((s) => s.accountId === input.decidedByAccountId && s.role === 'decider')) {
      stakeholders.unshift({ accountId: input.decidedByAccountId, role: 'decider' });
    }

    const historyEntry: DecisionHistoryEntryDTO = {
      id: `hst-${crypto.randomUUID().slice(0, 12)}`,
      decisionId: id,
      actorAccountId: actorAccountId || input.decidedByAccountId,
      action: status === 'active' ? 'confirmed' : 'created',
      toStatus: status,
      note: status === 'active' ? 'Recorded and confirmed by human user' : 'Logged as proposed decision awaiting confirmation',
      createdAt: nowIso
    };

    const decision: DecisionDTO = {
      id,
      title: input.title.trim(),
      statement: input.statement.trim(),
      rationale: input.rationale?.trim(),
      alternatives: (input.alternatives ?? []).map((a) => a.trim()).filter(Boolean),
      status,
      decidedByAccountId: input.decidedByAccountId.trim(),
      decidedOn: input.decidedOn,
      reviewOn: defaultReviewOn,
      topicId: topic?.id,
      topicName: topic?.name,
      supersedesId: input.supersedesId,
      spaceOrProject: input.spaceOrProject,
      sources: [sourceRecord],
      links,
      stakeholders,
      history: [historyEntry],
      createdAt: nowIso,
      updatedAt: nowIso
    };

    // If this active decision explicitly supersedes an earlier one, transition the old one
    if (status === 'active' && input.supersedesId) {
      const older = state.decisions.find(
        (d) => d.id.toUpperCase() === input.supersedesId!.toUpperCase()
      );
      if (older && (older.status === 'active' || older.status === 'stale')) {
        older.status = 'superseded';
        older.supersededById = id;
        older.updatedAt = nowIso;
        older.history = [
          ...(older.history ?? []),
          {
            id: `hst-${crypto.randomUUID().slice(0, 12)}`,
            decisionId: older.id,
            actorAccountId,
            action: 'superseded',
            fromStatus: 'active',
            toStatus: 'superseded',
            note: `Superseded by ${id}`,
            createdAt: nowIso
          }
        ];
      }
    }

    state.decisions.push(decision);
    state.decisionHashes[normalizeStatementHash(decision.statement)] = decision.id;
    await this.saveState(state);

    return this.enrichStaleness(decision, state.decisions);
  }

  async updateDecision(
    input: UpdateDecisionInput,
    actorAccountId: string
  ): Promise<DecisionDTO> {
    const state = await this.loadState();
    const decision = state.decisions.find(
      (d) => d.id.toUpperCase() === input.decisionId.trim().toUpperCase()
    );
    if (!decision) {
      throw new QeelnoteError('NOT_FOUND', `Decision '${input.decisionId}' not found.`);
    }

    if (input.title !== undefined) {
      if (input.title.trim().length < 3) {
        throw new QeelnoteError('VALIDATION_ERROR', 'Title must be at least 3 characters.', 'title');
      }
      decision.title = input.title.trim();
    }
    if (input.statement !== undefined) {
      if (input.statement.trim().length < 5) {
        throw new QeelnoteError(
          'VALIDATION_ERROR',
          'Statement must be at least 5 characters.',
          'statement'
        );
      }
      delete state.decisionHashes[normalizeStatementHash(decision.statement)];
      decision.statement = input.statement.trim();
      state.decisionHashes[normalizeStatementHash(decision.statement)] = decision.id;
    }
    if (input.rationale !== undefined) {
      decision.rationale = input.rationale.trim();
    }
    if (input.alternatives !== undefined) {
      decision.alternatives = input.alternatives.map((a) => a.trim()).filter(Boolean);
    }
    if (input.reviewOn !== undefined) {
      if (input.reviewOn === null) {
        decision.reviewOn = undefined;
      } else {
        validateIsoDate(input.reviewOn, 'reviewOn');
        decision.reviewOn = input.reviewOn;
      }
    }
    if (input.topicName !== undefined) {
      const { topic, updatedTopics } = resolveOrCreateTopic(state.topics, input.topicName);
      state.topics = updatedTopics;
      decision.topicId = topic?.id;
      decision.topicName = topic?.name;
    }
    if (input.links !== undefined) {
      decision.links = input.links.map((l) => ({
        id: `lnk-${crypto.randomUUID().slice(0, 12)}`,
        decisionId: decision.id,
        targetType: l.targetType,
        targetAri: l.targetAri,
        targetLabel: l.targetLabel,
        targetUrl: l.targetUrl,
        relation: l.relation
      }));
    }
    if (input.stakeholders !== undefined) {
      decision.stakeholders = input.stakeholders;
    }

    const nowIso = new Date().toISOString();
    decision.updatedAt = nowIso;
    decision.history = [
      ...(decision.history ?? []),
      {
        id: `hst-${crypto.randomUUID().slice(0, 12)}`,
        decisionId: decision.id,
        actorAccountId,
        action: 'updated',
        fromStatus: decision.status,
        toStatus: decision.status,
        createdAt: nowIso
      }
    ];

    await this.saveState(state);
    return this.enrichStaleness(decision, state.decisions);
  }

  async transitionDecision(
    input: TransitionDecisionInput,
    actorAccountId: string
  ): Promise<DecisionDTO> {
    const state = await this.loadState();
    const decision = state.decisions.find(
      (d) => d.id.toUpperCase() === input.decisionId.trim().toUpperCase()
    );
    if (!decision) {
      throw new QeelnoteError('NOT_FOUND', `Decision '${input.decisionId}' not found.`);
    }

    const prevStatus = decision.status;
    const nextStatus = computeNextDecisionStatus({
      currentStatus: prevStatus,
      action: input.action,
      actorAccountId,
      isAutomatedRule: false,
      supersededById: input.supersededById
    });

    const nowIso = new Date().toISOString();
    decision.status = nextStatus;
    if (input.supersededById) {
      decision.supersededById = input.supersededById;
    }
    if (input.action === 'mark_reviewed') {
      const settings = await this.getSettings();
      decision.reviewOn = new Date(
        Date.now() + settings.defaultReviewCadenceDays * 86_400_000
      )
        .toISOString()
        .slice(0, 10);
    }
    decision.updatedAt = nowIso;
    decision.history = [
      ...(decision.history ?? []),
      {
        id: `hst-${crypto.randomUUID().slice(0, 12)}`,
        decisionId: decision.id,
        actorAccountId,
        action:
          input.action === 'confirm'
            ? 'confirmed'
            : input.action === 'supersede'
              ? 'superseded'
              : input.action === 'reverse'
                ? 'reversed'
                : 'reviewed',
        fromStatus: prevStatus,
        toStatus: nextStatus,
        note: input.note,
        createdAt: nowIso
      }
    ];

    await this.saveState(state);
    return this.enrichStaleness(decision, state.decisions);
  }

  async markDecisionStaleIfNeeded(
    decisionId: string,
    reasonsExist: boolean
  ): Promise<DecisionDTO | null> {
    const state = await this.loadState();
    const decision = state.decisions.find(
      (d) => d.id.toUpperCase() === decisionId.trim().toUpperCase()
    );
    if (!decision) return null;

    if (reasonsExist && decision.status === 'active') {
      const nextStatus = computeNextDecisionStatus({
        currentStatus: 'active',
        action: 'mark_stale',
        isAutomatedRule: true
      });
      const nowIso = new Date().toISOString();
      decision.status = nextStatus;
      decision.updatedAt = nowIso;
      decision.history = [
        ...(decision.history ?? []),
        {
          id: `hst-${crypto.randomUUID().slice(0, 12)}`,
          decisionId: decision.id,
          actorAccountId: 'system:staleness-rule',
          action: 'marked_stale',
          fromStatus: 'active',
          toStatus: 'stale',
          createdAt: nowIso
        }
      ];
      await this.saveState(state);
    }
    return this.enrichStaleness(decision, state.decisions);
  }

  async getPageDecisionsSummary(pageId: string): Promise<{
    decisions: DecisionDTO[];
    suggestions: SuggestionDTO[];
  }> {
    if (!pageId || pageId.trim().length === 0) {
      throw new QeelnoteError('VALIDATION_ERROR', 'pageId is required.', 'pageId');
    }
    const cleanPageId = pageId.trim();
    const state = await this.loadState();

    const decisions = state.decisions
      .filter(
        (d) =>
          d.status !== 'proposed' &&
          (d.sources.some(
            (s) =>
              matchesPageReference(s.contentAri, cleanPageId) ||
              matchesPageReference(s.url, cleanPageId)
          ) ||
            d.links.some(
              (l) => l.targetType === 'page' && matchesPageReference(l.targetAri, cleanPageId)
            ))
      )
      .map((d) => this.enrichStaleness(d, state.decisions));

    const suggestions = state.suggestions.filter(
      (s) =>
        s.status === 'new' &&
        (matchesPageReference(s.sourceAri, cleanPageId) ||
          matchesPageReference(s.sourceUrl, cleanPageId))
    );

    return { decisions, suggestions };
  }

  async getIssueDecisions(issueKey: string, issueAri?: string): Promise<DecisionDTO[]> {
    if (!issueKey || issueKey.trim().length === 0) {
      throw new QeelnoteError('VALIDATION_ERROR', 'issueKey is required.', 'issueKey');
    }
    const cleanKey = issueKey.trim();
    const state = await this.loadState();

    return state.decisions
      .filter(
        (d) =>
          d.status !== 'proposed' &&
          (d.links.some(
            (l) =>
              l.targetType === 'work_item' &&
              (matchesIssueReference(l.targetAri, cleanKey, issueAri) ||
                matchesIssueReference(l.targetLabel, cleanKey, issueAri) ||
                matchesIssueReference(l.targetUrl, cleanKey, issueAri))
          ) ||
            d.sources.some(
              (s) =>
                matchesIssueReference(s.contentAri, cleanKey, issueAri) ||
                matchesIssueReference(s.url, cleanKey, issueAri)
            ))
      )
      .map((d) => this.enrichStaleness(d, state.decisions));
  }

  async hasStatementHash(statementHash: string): Promise<boolean> {
    const state = await this.loadState();
    return Boolean(
      state.decisionHashes[statementHash] || state.suggestionHashes[statementHash]
    );
  }

  async saveSuggestion(input: CreateSuggestionRecordInput): Promise<SuggestionDTO | null> {
    const hash = normalizeStatementHash(input.proposedStatement);
    const state = await this.loadState();
    if (state.decisionHashes[hash] || state.suggestionHashes[hash]) {
      return null;
    }

    const suggestion: SuggestionDTO = {
      id: `sug-${crypto.randomUUID().slice(0, 12)}`,
      sourceType: input.sourceType,
      sourceAri: input.sourceAri,
      sourceUrl: input.sourceUrl,
      sourceTitle: input.sourceTitle,
      spaceOrProject: input.spaceOrProject,
      contentVersion: input.contentVersion,
      proposedStatement: input.proposedStatement.trim(),
      proposedRationale: input.proposedRationale?.trim(),
      proposedOwnerAccountId: input.proposedOwnerAccountId,
      proposedDate: input.proposedDate,
      excerpt: input.excerpt.trim(),
      confidence: Number(input.confidence.toFixed(2)),
      status: 'new',
      foundAt: new Date().toISOString()
    };

    state.suggestions.unshift(suggestion);
    state.suggestionHashes[hash] = suggestion.id;
    await this.saveState(state);
    return suggestion;
  }

  async getSuggestionById(suggestionId: string): Promise<SuggestionDTO | null> {
    const state = await this.loadState();
    return state.suggestions.find((s) => s.id === suggestionId) ?? null;
  }

  async listSuggestions(input: ListSuggestionsInput = {}): Promise<ListSuggestionsOutput> {
    const limit = input.limit ?? 25;
    const state = await this.loadState();
    const targetStatus = input.status ?? 'new';

    let items = state.suggestions.filter((s) => s.status === targetStatus);
    if (input.spaceOrProject) {
      items = items.filter((s) => s.spaceOrProject === input.spaceOrProject);
    }

    const offset = input.cursor ? Math.max(0, Number.parseInt(input.cursor, 10) || 0) : 0;
    const page = items.slice(offset, offset + limit);
    const nextCursor = offset + limit < items.length ? String(offset + limit) : null;

    return { items: page, nextCursor };
  }

  async confirmSuggestion(
    input: ConfirmSuggestionInput,
    actorAccountId: string
  ): Promise<DecisionDTO> {
    if (!actorAccountId || actorAccountId.trim().length === 0) {
      throw new QeelnoteError(
        'HUMAN_CONFIRM_REQUIRED',
        'An authenticated human user must confirm suggestions.'
      );
    }

    const state = await this.loadState();
    const suggestion = state.suggestions.find((s) => s.id === input.suggestionId);
    if (!suggestion) {
      throw new QeelnoteError('NOT_FOUND', `Suggestion '${input.suggestionId}' not found.`);
    }
    if (suggestion.status !== 'new') {
      throw new QeelnoteError(
        'VALIDATION_ERROR',
        `Suggestion '${input.suggestionId}' has already been ${suggestion.status}.`
      );
    }

    suggestion.status = 'confirmed';
    await this.saveState(state);

    return this.recordDecision(
      {
        title: input.title,
        statement: input.statement,
        rationale: input.rationale ?? suggestion.proposedRationale,
        alternatives: input.alternatives,
        decidedByAccountId: input.decidedByAccountId,
        decidedOn: input.decidedOn,
        reviewOn: input.reviewOn,
        topicName: input.topicName,
        spaceOrProject: input.spaceOrProject ?? suggestion.spaceOrProject,
        source: {
          type: suggestion.sourceType,
          url: suggestion.sourceUrl,
          title: suggestion.sourceTitle,
          contentAri: suggestion.sourceAri,
          excerpt: suggestion.excerpt,
          contentVersion: suggestion.contentVersion
        },
        links: input.links,
        stakeholders: input.stakeholders
      },
      actorAccountId
    );
  }

  async dismissSuggestions(suggestionIds: string[]): Promise<number> {
    if (!Array.isArray(suggestionIds) || suggestionIds.length === 0) {
      throw new QeelnoteError(
        'VALIDATION_ERROR',
        'suggestionIds must be a non-empty array.',
        'suggestionIds'
      );
    }

    const state = await this.loadState();
    const idSet = new Set(suggestionIds);
    let count = 0;

    for (const suggestion of state.suggestions) {
      if (idSet.has(suggestion.id) && suggestion.status === 'new') {
        suggestion.status = 'dismissed';
        count += 1;
      }
    }

    await this.saveState(state);
    return count;
  }

  async createConflictFlag(input: CreateConflictFlagInput): Promise<ConflictFlagDTO> {
    const state = await this.loadState();
    const byId = new Map(state.decisions.map((d) => [d.id, d]));
    const decisionA = byId.get(input.decisionAId);
    const decisionB = byId.get(input.decisionBId);

    if (!decisionA || !decisionB) {
      throw new QeelnoteError('NOT_FOUND', 'Both conflicting decisions must exist.');
    }

    // Prevent duplicate open conflict flags for the same unordered pair
    const existing = state.conflicts.find(
      (c) =>
        c.status === 'open' &&
        ((c.decisionAId === decisionA.id && c.decisionBId === decisionB.id) ||
          (c.decisionAId === decisionB.id && c.decisionBId === decisionA.id))
    );
    if (existing) {
      return this.hydrateConflict(existing, byId)!;
    }

    const record: StoredConflictRecord = {
      id: `cnf-${crypto.randomUUID().slice(0, 12)}`,
      decisionAId: decisionA.id,
      decisionBId: decisionB.id,
      reason: input.reason,
      severity: input.severity,
      status: 'open',
      createdAt: new Date().toISOString()
    };

    state.conflicts.unshift(record);
    await this.saveState(state);
    return this.hydrateConflict(record, byId)!;
  }

  async listConflicts(input: ListConflictsInput = {}): Promise<ConflictFlagDTO[]> {
    const state = await this.loadState();
    const byId = new Map(
      state.decisions.map((d) => [d.id, this.enrichStaleness(d, state.decisions)])
    );

    return state.conflicts
      .filter((c) => !input.status || c.status === input.status)
      .map((c) => this.hydrateConflict(c, byId))
      .filter((c): c is ConflictFlagDTO => c !== null);
  }

  async getConflictsForDecision(
    decisionId: string,
    onlyOpen = true
  ): Promise<ConflictFlagDTO[]> {
    const upper = decisionId.trim().toUpperCase();
    const all = await this.listConflicts(onlyOpen ? { status: 'open' } : {});
    return all.filter(
      (c) => c.decisionA.id === upper || c.decisionB.id === upper
    );
  }

  async resolveConflict(
    input: ResolveConflictInput,
    actorAccountId: string
  ): Promise<ConflictFlagDTO> {
    const state = await this.loadState();
    const conflict = state.conflicts.find((c) => c.id === input.conflictId);
    if (!conflict) {
      throw new QeelnoteError('NOT_FOUND', `Conflict '${input.conflictId}' not found.`);
    }
    if (conflict.status !== 'open') {
      throw new QeelnoteError(
        'CONFLICT_ALREADY_RESOLVED',
        `Conflict '${input.conflictId}' is already resolved (${conflict.status}).`
      );
    }

    const byId = new Map(state.decisions.map((d) => [d.id, d]));
    const decisionA = byId.get(conflict.decisionAId);
    const decisionB = byId.get(conflict.decisionBId);
    if (!decisionA || !decisionB) {
      throw new QeelnoteError('NOT_FOUND', 'One of the conflicting decisions no longer exists.');
    }

    const nowIso = new Date().toISOString();

    if (input.resolution === 'supersede') {
      if (!input.winningDecisionId) {
        throw new QeelnoteError(
          'VALIDATION_ERROR',
          'winningDecisionId is required when resolving a conflict via supersede.',
          'winningDecisionId'
        );
      }
      const winnerId = input.winningDecisionId.trim().toUpperCase();
      if (winnerId !== decisionA.id && winnerId !== decisionB.id) {
        throw new QeelnoteError(
          'VALIDATION_ERROR',
          'winningDecisionId must match one of the two decisions in the conflict.',
          'winningDecisionId'
        );
      }
      const winner = winnerId === decisionA.id ? decisionA : decisionB;
      const loser = winnerId === decisionA.id ? decisionB : decisionA;

      loser.status = 'superseded';
      loser.supersededById = winner.id;
      loser.updatedAt = nowIso;
      loser.history = [
        ...(loser.history ?? []),
        {
          id: `hst-${crypto.randomUUID().slice(0, 12)}`,
          decisionId: loser.id,
          actorAccountId,
          action: 'superseded',
          fromStatus: 'active',
          toStatus: 'superseded',
          note: input.note ?? `Superseded by ${winner.id} during conflict resolution`,
          createdAt: nowIso
        }
      ];
      winner.supersedesId = loser.id;
      winner.updatedAt = nowIso;
      conflict.status = 'resolved_supersede';
    } else if (input.resolution === 'scope') {
      if (input.scopedStatementUpdate && input.winningDecisionId) {
        const target =
          input.winningDecisionId.trim().toUpperCase() === decisionA.id
            ? decisionA
            : decisionB;
        delete state.decisionHashes[normalizeStatementHash(target.statement)];
        target.statement = input.scopedStatementUpdate.trim();
        state.decisionHashes[normalizeStatementHash(target.statement)] = target.id;
        target.updatedAt = nowIso;
        target.history = [
          ...(target.history ?? []),
          {
            id: `hst-${crypto.randomUUID().slice(0, 12)}`,
            decisionId: target.id,
            actorAccountId,
            action: 'scoped',
            fromStatus: target.status,
            toStatus: target.status,
            note: input.note ?? 'Scoped exception recorded to resolve conflict',
            createdAt: nowIso
          }
        ];
      }
      conflict.status = 'resolved_scoped';
    } else if (input.resolution === 'dismiss') {
      conflict.status = 'dismissed';
    } else {
      throw new QeelnoteError('VALIDATION_ERROR', 'Unsupported conflict resolution action.');
    }

    conflict.resolutionNote = input.note;
    conflict.resolvedByAccountId = actorAccountId;
    conflict.resolvedAt = nowIso;

    await this.saveState(state);
    return this.hydrateConflict(conflict, byId)!;
  }

  async getSettings(): Promise<SettingsDTO> {
    const saved = await this.kv.get<Omit<SettingsDTO, 'budgetUsedToday' | 'budgetPaused' | 'lastScanAt'>>(
      KVS_KEYS.SETTINGS
    );
    const base = saved ?? DEFAULT_SETTINGS;
    const budget = await this.getBudgetState();
    const lastScanAt = await this.kv.get<string>(KVS_KEYS.LAST_SCAN);

    return {
      ...base,
      budgetUsedToday: budget.usedToday,
      budgetPaused: budget.paused,
      lastScanAt
    };
  }

  async updateSettings(
    input: UpdateSettingsInput
  ): Promise<{ savedAt: string; settings: SettingsDTO }> {
    if (!Array.isArray(input.spaceKeys) || !Array.isArray(input.projectKeys)) {
      throw new QeelnoteError(
        'VALIDATION_ERROR',
        'spaceKeys and projectKeys must be arrays.'
      );
    }
    if (!['hourly', 'every_6h', 'daily'].includes(input.scanFrequency)) {
      throw new QeelnoteError(
        'VALIDATION_ERROR',
        'scanFrequency must be hourly, every_6h, or daily.',
        'scanFrequency'
      );
    }
    if (
      typeof input.defaultReviewCadenceDays !== 'number' ||
      input.defaultReviewCadenceDays < 7 ||
      input.defaultReviewCadenceDays > 730
    ) {
      throw new QeelnoteError(
        'VALIDATION_ERROR',
        'defaultReviewCadenceDays must be between 7 and 730.',
        'defaultReviewCadenceDays'
      );
    }
    if (typeof input.dailyTokenBudget !== 'number' || input.dailyTokenBudget < 1_000) {
      throw new QeelnoteError(
        'VALIDATION_ERROR',
        'dailyTokenBudget must be at least 1,000 tokens.',
        'dailyTokenBudget'
      );
    }

    const clean = {
      spaceKeys: input.spaceKeys.map((s) => s.trim().toUpperCase()).filter(Boolean),
      projectKeys: input.projectKeys.map((p) => p.trim().toUpperCase()).filter(Boolean),
      scanFrequency: input.scanFrequency,
      defaultReviewCadenceDays: Math.round(input.defaultReviewCadenceDays),
      dailyTokenBudget: Math.round(input.dailyTokenBudget)
    };

    await this.kv.set(KVS_KEYS.SETTINGS, clean);
    const savedAt = new Date().toISOString();
    const settings = await this.getSettings();
    return { savedAt, settings };
  }

  async getBudgetState(
    now: Date = new Date()
  ): Promise<{ usedToday: number; dailyBudget: number; paused: boolean }> {
    const saved = await this.kv.get<Omit<SettingsDTO, 'budgetUsedToday' | 'budgetPaused' | 'lastScanAt'>>(
      KVS_KEYS.SETTINGS
    );
    const dailyBudget = saved?.dailyTokenBudget ?? DEFAULT_SETTINGS.dailyTokenBudget;
    const dateKey = KVS_KEYS.budgetForDate(todayUtcDateString(now));
    const usedToday = (await this.kv.get<number>(dateKey)) ?? 0;
    return {
      usedToday,
      dailyBudget,
      paused: usedToday >= dailyBudget
    };
  }

  async recordTokenUsage(
    tokens: number,
    now: Date = new Date()
  ): Promise<{ usedToday: number; dailyBudget: number; paused: boolean }> {
    const positiveTokens = Math.max(0, Math.round(tokens));
    const dateKey = KVS_KEYS.budgetForDate(todayUtcDateString(now));
    const current = (await this.kv.get<number>(dateKey)) ?? 0;
    const updated = current + positiveTokens;
    await this.kv.set(dateKey, updated);
    const state = await this.getBudgetState(now);
    return state;
  }

  async setLastScanAt(isoTimestamp: string): Promise<void> {
    await this.kv.set(KVS_KEYS.LAST_SCAN, isoTimestamp);
  }
}

/**
 * Forge SQL + KVS Hybrid Repository:
 * Attempts to initialize Forge SQL migrations (`@forge/sql`) and mirrors writes to SQL
 * via parameterized statements while maintaining KVS index/settings parity and transparent
 * fallback if Forge SQL is not yet provisioned on a site.
 */
export class ForgeSqlHybridDecisionRepository extends KvsDecisionRepository {
  private readonly sqlClient: SqlClientLike;

  constructor(
    kv: KeyValueStore = forgeKvsStore,
    sqlClient: SqlClientLike = defaultSqlClient
  ) {
    super(kv);
    this.sqlClient = sqlClient;
  }

  private async syncDecisionToSqlIfAvailable(decision: DecisionDTO): Promise<void> {
    const ready = await ensureForgeSqlSchema(this.sqlClient);
    if (!ready) return;

    const seqNum = Number.parseInt(decision.id.replace(/^QN-/i, ''), 10) || 0;
    await this.sqlClient
      .prepare<UpdateQueryResponse>(
        `INSERT INTO decisions (
          id, seq_num, title, statement, rationale, alternatives_json, status,
          decided_by_account_id, decided_on, review_on, topic_id, topic_name,
          supersedes_id, superseded_by_id, space_or_project, statement_hash,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          title = VALUES(title),
          statement = VALUES(statement),
          rationale = VALUES(rationale),
          alternatives_json = VALUES(alternatives_json),
          status = VALUES(status),
          review_on = VALUES(review_on),
          topic_id = VALUES(topic_id),
          topic_name = VALUES(topic_name),
          supersedes_id = VALUES(supersedes_id),
          superseded_by_id = VALUES(superseded_by_id),
          statement_hash = VALUES(statement_hash),
          updated_at = VALUES(updated_at)`
      )
      .bindParams(
        decision.id,
        seqNum,
        decision.title,
        decision.statement,
        decision.rationale ?? null,
        JSON.stringify(decision.alternatives),
        decision.status,
        decision.decidedByAccountId,
        decision.decidedOn,
        decision.reviewOn ?? null,
        decision.topicId ?? null,
        decision.topicName ?? null,
        decision.supersedesId ?? null,
        decision.supersededById ?? null,
        decision.spaceOrProject ?? null,
        normalizeStatementHash(decision.statement),
        decision.createdAt,
        decision.updatedAt
      )
      .execute();

    for (const source of decision.sources) {
      await this.sqlClient
        .prepare<UpdateQueryResponse>(
          `INSERT INTO decision_sources (
            id, decision_id, type, url, title, content_ari, excerpt, content_version
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          ON DUPLICATE KEY UPDATE excerpt = VALUES(excerpt), content_version = VALUES(content_version)`
        )
        .bindParams(
          source.id,
          decision.id,
          source.type,
          source.url,
          source.title ?? null,
          source.contentAri ?? null,
          source.excerpt ?? null,
          source.contentVersion ?? null
        )
        .execute();
    }
  }

  override async recordDecision(
    input: RecordDecisionInput,
    actorAccountId: string
  ): Promise<DecisionDTO> {
    const created = await super.recordDecision(input, actorAccountId);
    await this.syncDecisionToSqlIfAvailable(created);
    return created;
  }

  override async updateDecision(
    input: UpdateDecisionInput,
    actorAccountId: string
  ): Promise<DecisionDTO> {
    const updated = await super.updateDecision(input, actorAccountId);
    await this.syncDecisionToSqlIfAvailable(updated);
    return updated;
  }

  override async transitionDecision(
    input: TransitionDecisionInput,
    actorAccountId: string
  ): Promise<DecisionDTO> {
    const transitioned = await super.transitionDecision(input, actorAccountId);
    await this.syncDecisionToSqlIfAvailable(transitioned);
    return transitioned;
  }
}

let defaultRepoInstance: DecisionRepository | null = null;

export function getDefaultRepository(): DecisionRepository {
  if (!defaultRepoInstance) {
    defaultRepoInstance = new ForgeSqlHybridDecisionRepository();
  }
  return defaultRepoInstance;
}

export function setDefaultRepositoryForTests(repo: DecisionRepository | null): void {
  defaultRepoInstance = repo;
}
