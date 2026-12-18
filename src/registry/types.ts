/**
 * Lane A — Shared Domain Types, DTOs, and Error Envelopes
 * Mirrors docs/data-contract.md (single source of truth for UI <-> Backend and Rovo actions).
 */

export type DecisionStatus = 'proposed' | 'active' | 'superseded' | 'reversed' | 'stale';
export type SourceType = 'confluence_page' | 'jira_comment' | 'jira_issue' | 'rovo_chat' | 'manual';
export type LinkTargetType = 'work_item' | 'goal' | 'project' | 'page' | 'team';
export type LinkRelation = 'affects' | 'implements' | 'blocked_by';
export type StakeholderRole = 'decider' | 'consulted' | 'informed';
export type SuggestionStatus = 'new' | 'confirmed' | 'dismissed';
export type ConflictStatus = 'open' | 'resolved_supersede' | 'resolved_scoped' | 'dismissed';
export type ConflictSeverity = 'high' | 'medium' | 'low';
export type ScanFrequency = 'hourly' | 'every_6h' | 'daily';

export type StaleReason =
  | 'review_overdue'
  | 'goal_closed'
  | 'decider_left_team'
  | 'superseded_still_active';

export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'NOT_FOUND'
  | 'PERMISSION_DENIED'
  | 'HUMAN_CONFIRM_REQUIRED'
  | 'BUDGET_EXCEEDED'
  | 'CONFLICT_ALREADY_RESOLVED'
  | 'TWG_UNAVAILABLE'
  | 'INTERNAL_ERROR';

export interface ResolverErrorPayload {
  code: ErrorCode;
  message: string;
  field?: string;
}

export type ResolverEnvelope<T> =
  | { ok: true; data: T }
  | { ok: false; error: ResolverErrorPayload };

export class QeelnoteError extends Error {
  public readonly code: ErrorCode;
  public readonly field?: string;

  constructor(code: ErrorCode, message: string, field?: string) {
    super(message);
    this.name = 'QeelnoteError';
    this.code = code;
    this.field = field;
  }
}

export function ok<T>(data: T): ResolverEnvelope<T> {
  return { ok: true, data };
}

export function fail<T = never>(
  code: ErrorCode,
  message: string,
  field?: string
): ResolverEnvelope<T> {
  return {
    ok: false,
    error: field ? { code, message, field } : { code, message }
  };
}

export function toErrorEnvelope<T = never>(err: unknown): ResolverEnvelope<T> {
  if (err instanceof QeelnoteError) {
    return fail(err.code, err.message, err.field);
  }
  const message = err instanceof Error ? err.message : 'Unexpected backend error';
  return fail('INTERNAL_ERROR', message);
}

export interface DecisionSourceDTO {
  id: string;
  decisionId: string;
  type: SourceType;
  url: string;
  title?: string;
  contentAri?: string;
  excerpt?: string;
  accessRestricted?: boolean;
  contentVersion?: string;
}

export interface DecisionLinkDTO {
  id: string;
  decisionId: string;
  targetType: LinkTargetType;
  targetAri: string;
  targetLabel?: string;
  targetUrl?: string;
  relation: LinkRelation;
}

export interface StakeholderDTO {
  accountId: string;
  displayName?: string;
  avatarUrl?: string;
  role: StakeholderRole;
}

export interface DecisionHistoryEntryDTO {
  id: string;
  decisionId: string;
  actorAccountId: string;
  action: 'created' | 'confirmed' | 'updated' | 'superseded' | 'reversed' | 'marked_stale' | 'reviewed' | 'scoped';
  fromStatus?: DecisionStatus;
  toStatus: DecisionStatus;
  note?: string;
  createdAt: string;
}

export interface DecisionDTO {
  id: string;
  title: string;
  statement: string;
  rationale?: string;
  alternatives: string[];
  status: DecisionStatus;
  decidedByAccountId: string;
  decidedOn: string;
  reviewOn?: string;
  topicId?: string;
  topicName?: string;
  supersedesId?: string;
  supersededById?: string;
  spaceOrProject?: string;
  staleReasons?: StaleReason[];
  sources: DecisionSourceDTO[];
  links: DecisionLinkDTO[];
  stakeholders: StakeholderDTO[];
  history?: DecisionHistoryEntryDTO[];
  createdAt: string;
  updatedAt: string;
}

export interface SuggestionDTO {
  id: string;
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
  status: SuggestionStatus;
  foundAt: string;
}

export interface ConflictFlagDTO {
  id: string;
  decisionA: DecisionDTO;
  decisionB: DecisionDTO;
  reason: string;
  severity: ConflictSeverity;
  status: ConflictStatus;
  resolutionNote?: string;
  resolvedByAccountId?: string;
  resolvedAt?: string;
}

export interface DecisionGraphContextDTO {
  deciderTeam?: { ari: string; name: string; url?: string };
  teamMembers: Array<{ accountId: string; displayName: string; avatarUrl?: string }>;
  goals: Array<{ ari: string; name: string; status?: string; url?: string }>;
  projects: Array<{ ari: string; name: string; key?: string; url?: string }>;
  workItems: Array<{ ari: string; key: string; summary: string; status?: string; url?: string }>;
  deciderStillInTeam?: boolean;
}

export interface TopicDTO {
  id: string;
  name: string;
  keywords: string[];
}

export interface DecisionTemplateDTO {
  id: string;
  name: string;
  defaultReviewDays: number;
  prompts: {
    statement: string;
    rationale: string;
    alternatives: string;
  };
}

export interface SettingsDTO {
  spaceKeys: string[];
  projectKeys: string[];
  scanFrequency: ScanFrequency;
  defaultReviewCadenceDays: number;
  dailyTokenBudget: number;
  budgetUsedToday: number;
  budgetPaused: boolean;
  lastScanAt?: string;
}

// Resolver Inputs & Outputs (matching docs/data-contract.md)

export interface ListDecisionsInput {
  query?: string;
  status?: DecisionStatus[];
  topicId?: string;
  teamAri?: string;
  spaceOrProject?: string;
  fromDate?: string;
  toDate?: string;
  view?: 'list' | 'timeline';
  cursor?: string;
  limit?: number;
}

export interface ListDecisionsOutput {
  items: DecisionDTO[];
  nextCursor: string | null;
  totalCount: number;
  counts: {
    active: number;
    proposed: number;
    stale: number;
    openSuggestions: number;
    openConflicts: number;
  };
}

export interface GetDecisionInput {
  decisionId: string;
}

export interface SupersedeChainNodeDTO {
  id: string;
  title: string;
  status: DecisionStatus;
  decidedOn: string;
}

export interface GetDecisionOutput {
  decision: DecisionDTO;
  supersedeChain: SupersedeChainNodeDTO[];
  openConflicts: ConflictFlagDTO[];
}

export interface RecordDecisionSourceInput {
  type: SourceType;
  url: string;
  title?: string;
  contentAri?: string;
  excerpt?: string;
  contentVersion?: string;
}

export interface RecordDecisionLinkInput {
  targetType: LinkTargetType;
  targetAri: string;
  targetLabel?: string;
  targetUrl?: string;
  relation: LinkRelation;
}

export interface RecordDecisionInput {
  title: string;
  statement: string;
  rationale?: string;
  alternatives?: string[];
  decidedByAccountId: string;
  decidedOn: string;
  reviewOn?: string;
  topicName?: string;
  supersedesId?: string;
  spaceOrProject?: string;
  asProposedOnly?: boolean;
  source: RecordDecisionSourceInput;
  links?: RecordDecisionLinkInput[];
  stakeholders?: StakeholderDTO[];
}

export interface RecordDecisionOutput {
  decision: DecisionDTO;
  newConflicts: ConflictFlagDTO[];
}

export interface UpdateDecisionInput {
  decisionId: string;
  title?: string;
  statement?: string;
  rationale?: string;
  alternatives?: string[];
  reviewOn?: string | null;
  topicName?: string;
  links?: RecordDecisionLinkInput[];
  stakeholders?: StakeholderDTO[];
}

export type TransitionAction = 'confirm' | 'supersede' | 'reverse' | 'mark_reviewed';

export interface TransitionDecisionInput {
  decisionId: string;
  action: TransitionAction;
  supersededById?: string;
  note?: string;
}

export interface GetPageDecisionsSummaryInput {
  pageId: string;
}

export interface GetPageDecisionsSummaryOutput {
  confirmedCount: number;
  suggestedCount: number;
  decisions: DecisionDTO[];
  suggestions: SuggestionDTO[];
}

export interface GetIssueDecisionsInput {
  issueKey: string;
  issueAri?: string;
}

export interface SuggestStakeholdersInput {
  deciderAccountId?: string;
  query?: string;
}

export interface SuggestStakeholdersOutput {
  team?: { ari: string; name: string };
  members: Array<{ accountId: string; displayName: string; avatarUrl?: string }>;
}

export interface ListSuggestionsInput {
  spaceOrProject?: string;
  status?: SuggestionStatus;
  cursor?: string;
  limit?: number;
}

export interface ListSuggestionsOutput {
  items: SuggestionDTO[];
  nextCursor: string | null;
}

export interface ConfirmSuggestionInput {
  suggestionId: string;
  title: string;
  statement: string;
  rationale?: string;
  alternatives?: string[];
  decidedByAccountId: string;
  decidedOn: string;
  reviewOn?: string;
  topicName?: string;
  spaceOrProject?: string;
  links?: RecordDecisionLinkInput[];
  stakeholders?: StakeholderDTO[];
}

export interface DismissSuggestionsInput {
  suggestionIds: string[];
}

export interface ListConflictsInput {
  status?: ConflictStatus;
}

export interface ResolveConflictInput {
  conflictId: string;
  resolution: 'supersede' | 'scope' | 'dismiss';
  winningDecisionId?: string;
  scopedStatementUpdate?: string;
  note?: string;
}

export interface UpdateSettingsInput {
  spaceKeys: string[];
  projectKeys: string[];
  scanFrequency: ScanFrequency;
  defaultReviewCadenceDays: number;
  dailyTokenBudget: number;
}

export interface TriggerManualScanInput {
  spaceKey?: string;
  projectKey?: string;
}

export interface TriggerManualScanOutput {
  enqueuedChunks: number;
  skippedByPreFilter: number;
  budgetPaused: boolean;
}

export interface ExportDecisionsCsvInput {
  spaceOrProject?: string;
  status?: DecisionStatus[];
}

export interface ExportDecisionsCsvOutput {
  filename: string;
  csv: string;
  rowCount: number;
}

export interface GenerateWeeklyDigestInput {
  spaceKey: string;
  publishToConfluence?: boolean;
  parentPageId?: string;
}

export interface GenerateWeeklyDigestOutput {
  spaceKey: string;
  title: string;
  markdown: string;
  storageXhtml: string;
  publishedPageId?: string;
  publishedPageUrl?: string;
  counts: {
    newDecisions: number;
    superseded: number;
    stale: number;
    openConflicts: number;
  };
}

export interface SpaceHealthScoreDTO {
  spaceOrProject: string;
  score: number;
  grade: 'healthy' | 'attention' | 'at_risk';
  metrics: {
    totalActive: number;
    staleCount: number;
    openConflictCount: number;
    withRationaleRatio: number;
    withReviewDateRatio: number;
  };
}

export const DEFAULT_TOPICS: TopicDTO[] = [
  {
    id: 'topic-pricing',
    name: 'Pricing & Packaging',
    keywords: ['pricing', 'price', 'tier', 'free tier', 'discount', 'annual', 'subscription', 'billing', 'ngo']
  },
  {
    id: 'topic-vendor',
    name: 'Vendor & Payments',
    keywords: ['vendor', 'paystack', 'stripe', 'supplier', 'gateway', 'payment', 'contract', 'procurement']
  },
  {
    id: 'topic-policy',
    name: 'People & HR Policy',
    keywords: ['policy', 'remote', 'leave', 'pto', 'travel', 'expense', 'onboarding', 'compensation', 'hiring']
  },
  {
    id: 'topic-ops',
    name: 'Operations & Support',
    keywords: ['sla', 'refund', 'booking', 'cancellation', 'support', 'escalation', 'cutoff', 'partner']
  },
  {
    id: 'topic-finance',
    name: 'Finance & Legal',
    keywords: ['budget', 'approval', 'audit', 'invoice', 'tax', 'retention', 'terms', 'legal', 'fx']
  }
];

export const DECISION_TEMPLATES: DecisionTemplateDTO[] = [
  {
    id: 'tpl-pricing',
    name: 'Pricing & Packaging',
    defaultReviewDays: 90,
    prompts: {
      statement: 'State the exact pricing, discount, or tier rule and its effective date.',
      rationale: 'What customer data, margin target, or market signal drove this choice?',
      alternatives: 'Which pricing models, discount caps, or grandfathering options were rejected?'
    }
  },
  {
    id: 'tpl-policy-hr',
    name: 'Policy (HR & People)',
    defaultReviewDays: 180,
    prompts: {
      statement: 'State who the policy applies to, what changes, and when it takes effect.',
      rationale: 'Why is this policy changing now and what team problem does it solve?',
      alternatives: 'What other policy options or exceptions were considered?'
    }
  },
  {
    id: 'tpl-vendor',
    name: 'Vendor Choice',
    defaultReviewDays: 365,
    prompts: {
      statement: 'Name the selected vendor, the scope of use, and any contract term commitment.',
      rationale: 'Why did this vendor win on cost, regional coverage, reliability, or integration?',
      alternatives: 'Which shortlisted vendors were evaluated and why were they passed over?'
    }
  },
  {
    id: 'tpl-hiring',
    name: 'Hiring & Org Structure',
    defaultReviewDays: 90,
    prompts: {
      statement: 'Specify the role, level, location/band, or team reporting decision.',
      rationale: 'Which roadmap commitment or capacity bottleneck requires this headcount change?',
      alternatives: 'Were contractors, internal transfers, or automation considered instead?'
    }
  },
  {
    id: 'tpl-legal',
    name: 'Finance & Legal Approval',
    defaultReviewDays: 180,
    prompts: {
      statement: 'Record the approved threshold, exception, or contractual stance.',
      rationale: 'What risk tolerance, regulatory requirement, or financial control justifies this?',
      alternatives: 'What stricter or looser controls were weighed before approval?'
    }
  }
];

export const DEFAULT_SETTINGS: Omit<SettingsDTO, 'budgetUsedToday' | 'budgetPaused' | 'lastScanAt'> = {
  spaceKeys: ['MKT', 'SALES', 'OPS', 'FIN'],
  projectKeys: ['NWT'],
  scanFrequency: 'every_6h',
  defaultReviewCadenceDays: 90,
  // ~500 Haiku extraction calls (~3,500 tokens each) = 1,750,000 tokens/day safe default
  dailyTokenBudget: 1_750_000
};
