# Qeelnote: Data Contract (v1.0)

Every call between the screens and the backend, and every Rovo action, as the app has them today. The types are in `src/registry/types.ts` and the calls in `src/registry/resolvers.ts`. Record any change here before changing the code.

## Conventions
- **Names:** `camelCase` resolver keys (`@forge/bridge` `invoke(key, payload)`); `kebab-case` action keys (matching `manifest.yml`).
- **Envelope:** Every resolver response returns `{ ok: true, data: T }` or `{ ok: false, error: { code: ErrorCode, message: string, field?: string } }`.
- **Timestamps & IDs:** ISO-8601 UTC strings (`YYYY-MM-DDTHH:mm:ss.sssZ`). Decision IDs follow `QN-<number>`.
- **Trust & permissions invariants:**
  1. Nothing becomes an `active` `Decision` without an explicit human confirmation action (`confirmSuggestion` or manual `recordDecision`).
  2. Calls that return decisions check that the calling user can view the source (`asUser`) before returning its excerpt. Calls that return suggestions don't make this check yet.
  3. TWG context is fetched separately via `getDecisionContext` (`asUser`) so Decision Detail loads fast and never calls TWG from background jobs.

## Shared Domain Types

```ts
export type DecisionStatus = 'proposed' | 'active' | 'superseded' | 'reversed' | 'stale';
export type SourceType = 'confluence_page' | 'jira_comment' | 'jira_issue' | 'rovo_chat' | 'manual';
export type LinkTargetType = 'work_item' | 'goal' | 'project' | 'page' | 'team';
export type LinkRelation = 'affects' | 'implements' | 'blocked_by';
export type StakeholderRole = 'decider' | 'consulted' | 'informed';
export type SuggestionStatus = 'new' | 'confirmed' | 'dismissed';
export type ConflictStatus = 'open' | 'resolved_supersede' | 'resolved_scoped' | 'dismissed';

export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'NOT_FOUND'
  | 'PERMISSION_DENIED'
  | 'HUMAN_CONFIRM_REQUIRED'
  | 'BUDGET_EXCEEDED'
  | 'CONFLICT_ALREADY_RESOLVED'
  | 'TWG_UNAVAILABLE'
  | 'INTERNAL_ERROR';

export interface DecisionSourceDTO {
  id: string;
  decisionId: string;
  type: SourceType;
  url: string;
  title?: string;
  contentAri?: string;
  excerpt?: string; // omitted if viewer lacks permission to source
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

export interface DecisionDTO {
  id: string; // e.g. "QN-12"
  title: string;
  statement: string;
  rationale?: string;
  alternatives: string[];
  status: DecisionStatus;
  decidedByAccountId: string;
  decidedOn: string; // YYYY-MM-DD
  reviewOn?: string; // YYYY-MM-DD
  topicId?: string;
  topicName?: string;
  supersedesId?: string;
  supersededById?: string;
  spaceOrProject?: string;
  staleReasons?: Array<'review_overdue' | 'goal_closed' | 'decider_left_team' | 'superseded_still_active'>;
  sources: DecisionSourceDTO[];
  links: DecisionLinkDTO[];
  stakeholders: StakeholderDTO[];
  history?: DecisionHistoryEntryDTO[];
  createdAt: string;
  updatedAt: string;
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
  confidence: number; // 0.7..1.0
  status: SuggestionStatus;
  foundAt: string;
}

export interface ConflictFlagDTO {
  id: string;
  decisionA: DecisionDTO;
  decisionB: DecisionDTO;
  reason: string;
  severity: 'high' | 'medium' | 'low';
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
```

## Resolvers (UI ↔ Backend)

| Key | Input | Output (`data`) | Errors | Used by |
|---|---|---|---|---|
| `listDecisions` | `{ query?: string, status?: DecisionStatus[], topicId?: string, teamAri?: string, spaceOrProject?: string, fromDate?: string, toDate?: string, view?: 'list' \| 'timeline', cursor?: string, limit?: number }` | `{ items: DecisionDTO[], nextCursor: string \| null, totalCount: number, counts: { active: number, proposed: number, stale: number, openSuggestions: number, openConflicts: number } }` | `VALIDATION_ERROR` | S1 |
| `getDecision` | `{ decisionId: string }` | `{ decision: DecisionDTO, supersedeChain: Array<{ id: string, title: string, status: DecisionStatus, decidedOn: string }>, openConflicts: ConflictFlagDTO[] }` | `NOT_FOUND`, `PERMISSION_DENIED` | S2 |
| `getDecisionContext` | `{ decisionId: string }` | `DecisionGraphContextDTO` | `NOT_FOUND`, `TWG_UNAVAILABLE` | S2 |
| `recordDecision` | `{ title: string, statement: string, rationale?: string, alternatives?: string[], decidedByAccountId: string, decidedOn: string, reviewOn?: string, topicName?: string, supersedesId?: string, source: { type: SourceType, url: string, contentAri?: string, excerpt?: string, contentVersion?: string }, links?: Array<{ targetType: LinkTargetType, targetAri: string, relation: LinkRelation }>, stakeholders?: StakeholderDTO[] }` | `{ decision: DecisionDTO, newConflicts: ConflictFlagDTO[] }` | `VALIDATION_ERROR`, `PERMISSION_DENIED` | S1, S5, S6, S7 |
| `updateDecision` | `{ decisionId: string, title?: string, statement?: string, rationale?: string, alternatives?: string[], reviewOn?: string \| null, topicName?: string, links?: Array<{ targetType: LinkTargetType, targetAri: string, relation: LinkRelation }>, stakeholders?: StakeholderDTO[] }` | `{ decision: DecisionDTO }` | `NOT_FOUND`, `VALIDATION_ERROR`, `PERMISSION_DENIED` | S2 |
| `transitionDecision` | `{ decisionId: string, action: 'confirm' \| 'supersede' \| 'reverse' \| 'mark_reviewed', supersededById?: string, note?: string }` | `{ decision: DecisionDTO }` | `NOT_FOUND`, `VALIDATION_ERROR`, `PERMISSION_DENIED` | S2, S4 |
| `getPageDecisionsSummary` | `{ pageId: string }` | `{ confirmedCount: number, suggestedCount: number, decisions: DecisionDTO[], suggestions: SuggestionDTO[] }` | `NOT_FOUND`, `PERMISSION_DENIED` | S5 |
| `getIssueDecisions` | `{ issueKey: string, issueAri?: string }` | `{ decisions: DecisionDTO[] }` | `NOT_FOUND`, `PERMISSION_DENIED` | S7 |
| `suggestStakeholders` | `{ deciderAccountId?: string, query?: string }` | `{ team?: { ari: string, name: string }, members: Array<{ accountId: string, displayName: string, avatarUrl?: string }> }` | `TWG_UNAVAILABLE` | S6 |
| `listTopicsAndTemplates` | `{}` | `{ topics: Array<{ id: string, name: string, keywords: string[] }>, templates: Array<{ id: string, name: string, defaultReviewDays: number, prompts: { statement: string, rationale: string, alternatives: string } }> }` | — | S1, S6 |
| `listSuggestions` | `{ spaceOrProject?: string, status?: SuggestionStatus, cursor?: string, limit?: number }` | `{ items: SuggestionDTO[], nextCursor: string \| null }` | — | S3 |
| `confirmSuggestion` | `{ suggestionId: string, title: string, statement: string, rationale?: string, alternatives?: string[], decidedByAccountId: string, decidedOn: string, reviewOn?: string, topicName?: string, links?: Array<{ targetType: LinkTargetType, targetAri: string, relation: LinkRelation }>, stakeholders?: StakeholderDTO[] }` | `{ decision: DecisionDTO, newConflicts: ConflictFlagDTO[] }` | `NOT_FOUND`, `VALIDATION_ERROR`, `PERMISSION_DENIED` | S3, S5 |
| `dismissSuggestions` | `{ suggestionIds: string[] }` | `{ dismissedCount: number }` | `VALIDATION_ERROR` | S3 |
| `listConflicts` | `{ status?: ConflictStatus }` | `{ items: ConflictFlagDTO[] }` | — | S4 |
| `resolveConflict` | `{ conflictId: string, resolution: 'supersede' \| 'scope' \| 'dismiss', winningDecisionId?: string, scopedStatementUpdate?: string, note?: string }` | `{ conflict: ConflictFlagDTO }` | `NOT_FOUND`, `CONFLICT_ALREADY_RESOLVED`, `VALIDATION_ERROR` | S4 |
| `getSettings` | `{}` | `{ spaceKeys: string[], projectKeys: string[], scanFrequency: 'hourly' \| 'every_6h' \| 'daily', defaultReviewCadenceDays: number, dailyTokenBudget: number, budgetUsedToday: number, budgetPaused: boolean, lastScanAt?: string }` | `PERMISSION_DENIED` | S8 |
| `updateSettings` | `{ spaceKeys: string[], projectKeys: string[], scanFrequency: 'hourly' \| 'every_6h' \| 'daily', defaultReviewCadenceDays: number, dailyTokenBudget: number }` | `{ savedAt: string }` | `VALIDATION_ERROR`, `PERMISSION_DENIED` | S8 |
| `triggerManualScan` | `{ spaceKey?: string, projectKey?: string }` | `{ enqueuedChunks: number, skippedByPreFilter: number, budgetPaused: boolean }` | `BUDGET_EXCEEDED`, `PERMISSION_DENIED` | S3, S8 |
| `exportDecisionsCsv` | `{ spaceOrProject?: string, status?: DecisionStatus[] }` | `{ filename: string, csv: string, rowCount: number }`, up to 100 decisions | — | S1 |
| `generateWeeklyDigest` | `{ spaceKey: string, publishToConfluence?: boolean, parentPageId?: string }` | `{ spaceKey: string, title: string, markdown: string, storageXhtml: string, publishedPageId?: string, publishedPageUrl?: string, counts: { newDecisions: number, superseded: number, stale: number, openConflicts: number } }` | `VALIDATION_ERROR`, `NOT_FOUND` | S8 |
| `getSpaceHealthScore` | `{ spaceOrProject: string }` | `{ spaceOrProject: string, score: number, grade: 'healthy' \| 'attention' \| 'at_risk', metrics: { totalActive: number, staleCount: number, openConflictCount: number, withRationaleRatio: number, withReviewDateRatio: number } }` | — | Not shown on a screen |

`scanFrequency` is saved by `updateSettings`, but the scheduled scan runs every hour whatever its value.

## Actions (Rovo Agent: `ask-qeelnote`)

| Key | Input Schema | Output | Notes |
|---|---|---|---|
| `search-decisions` | `{ query?: string, topic?: string, status?: DecisionStatus, fromDate?: string, toDate?: string, limit?: number }` | `{ decisions: Array<{ id: string, title: string, statement: string, status: DecisionStatus, decidedByAccountId: string, decidedOn: string, primarySourceUrl?: string }> }` | Filters out decisions whose source page the asking user cannot view (`asUser`). |
| `get-decision` | `{ decisionId: string }` | `{ decision: DecisionDTO, graphContext?: DecisionGraphContextDTO }` | Returns full rationale, alternatives, decider, source excerpts (if permitted), and any scoped exceptions/supersede links. |
| `log-decision` | `{ title: string, statement: string, rationale?: string, alternatives?: string[], topicName?: string, relatedIssueKey?: string, relatedPageUrl?: string }` | `{ proposalId: string, status: 'proposed', confirmUrl: string, message: string }` | **Never saves as `active` directly.** Creates a `proposed` decision / inbox item and returns a link for human confirmation. |

## Changelog
| Version | Date | Change | By |
|---|---|---|---|
| v0 | Nov 25, 2026 | Skeleton created | Team |
| v0.9 | Nov 25, 2026 | Populated M0/M1 draft DTOs, S1–S8 resolvers, and Rovo actions from the product plan | Martins Ngene |
| v1.0 | Dec 22, 2026 | Matched to the finished app: added three calls, decision history, and extra suggestion fields | Martins Ngene |
