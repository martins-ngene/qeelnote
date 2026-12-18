/**
 * Lane D — Rovo Agent Actions (`search-decisions`, `get-decision`, `log-decision`)
 *
 * Implements docs/data-contract.md Actions spec:
 * 1. `search-decisions`: filters out decisions whose source page/issue the asking user
 *    cannot view (`asUser` permission check) and excludes unconfirmed `proposed` items by default.
 * 2. `get-decision`: returns full decision record (with `asUser` source permission redaction),
 *    supersede chain, open conflicts, and Teamwork Graph context (`asUser`).
 * 3. `log-decision`: NEVER saves as `active` directly — creates a `proposed` decision
 *    (`status: 'proposed'`) and returns a confirmation URL for human sign-off.
 */

import {
  getDecisionContext,
  GraphContextDependencies
} from '../graph/context.js';
import {
  ForgeAsUserPermissionChecker,
  redactDecisionForViewer,
  SourcePermissionChecker
} from '../registry/permissions.js';
import { DecisionRepository, getDefaultRepository } from '../registry/repository.js';
import {
  ConflictFlagDTO,
  DecisionDTO,
  DecisionGraphContextDTO,
  DecisionStatus,
  QeelnoteError,
  SupersedeChainNodeDTO
} from '../registry/types.js';

export interface RovoActionContext {
  accountId?: string;
  cloudId?: string;
  siteUrl?: string;
  confluence?: { pageId?: string };
  jira?: { issueKey?: string };
  [key: string]: unknown;
}

export interface SearchDecisionsActionInput {
  query?: string;
  topic?: string;
  status?: DecisionStatus;
  fromDate?: string;
  toDate?: string;
  limit?: number;
}

export interface SearchDecisionsActionOutput {
  decisions: Array<{
    id: string;
    title: string;
    statement: string;
    status: DecisionStatus;
    decidedByAccountId: string;
    decidedOn: string;
    topicName?: string;
    primarySourceUrl?: string;
  }>;
}

export interface GetDecisionActionInput {
  decisionId: string;
}

export interface GetDecisionActionOutput {
  decision: DecisionDTO;
  supersedeChain: SupersedeChainNodeDTO[];
  openConflicts: ConflictFlagDTO[];
  graphContext?: DecisionGraphContextDTO;
}

export interface LogDecisionActionInput {
  title: string;
  statement: string;
  rationale?: string;
  alternatives?: string[];
  topicName?: string;
  relatedIssueKey?: string;
  relatedPageUrl?: string;
}

export interface LogDecisionActionOutput {
  proposalId: string;
  status: 'proposed';
  confirmUrl: string;
  message: string;
}

export interface RovoActionsDependencies {
  repo?: DecisionRepository;
  permissionChecker?: SourcePermissionChecker;
  graphDeps?: GraphContextDependencies;
  defaultSiteUrl?: string;
}

function resolveCallerAccountId(context?: RovoActionContext): string {
  const direct = typeof context?.accountId === 'string' ? context.accountId.trim() : '';
  if (direct) return direct;
  const principal = (context as { principal?: { accountId?: string } } | undefined)?.principal
    ?.accountId;
  return typeof principal === 'string' ? principal.trim() : '';
}

function resolveSiteBaseUrl(context?: RovoActionContext, fallback = ''): string {
  if (typeof context?.siteUrl === 'string' && context.siteUrl.trim().length > 0) {
    return context.siteUrl.replace(/\/$/, '');
  }
  return fallback.replace(/\/$/, '');
}

export async function searchDecisionsAction(
  payload: SearchDecisionsActionInput = {},
  _context?: RovoActionContext,
  deps: RovoActionsDependencies = {}
): Promise<SearchDecisionsActionOutput> {
  const repo = deps.repo ?? getDefaultRepository();
  const checker = deps.permissionChecker ?? new ForgeAsUserPermissionChecker();

  let topicId: string | undefined;
  if (payload.topic && payload.topic.trim().length > 0) {
    const wanted = payload.topic.trim().toLowerCase();
    const topics = await repo.listTopics();
    const matched = topics.find(
      (t) =>
        t.id.toLowerCase() === wanted ||
        t.name.toLowerCase().includes(wanted) ||
        t.keywords.some((kw) => kw.toLowerCase() === wanted)
    );
    topicId = matched?.id;
  }

  const statuses: DecisionStatus[] = payload.status
    ? [payload.status]
    : ['active', 'stale', 'superseded'];

  const listed = await repo.listDecisions({
    query: payload.query,
    topicId,
    status: statuses,
    fromDate: payload.fromDate,
    toDate: payload.toDate,
    limit: Math.min(Math.max(payload.limit ?? 10, 1), 25)
  });

  const visibleDecisions: SearchDecisionsActionOutput['decisions'] = [];

  for (const item of listed.items) {
    const { decision, canViewAtLeastOneSource } = await redactDecisionForViewer(
      item,
      checker
    );
    if (!canViewAtLeastOneSource) {
      continue;
    }
    const visibleSource = decision.sources.find((s) => !s.accessRestricted);
    visibleDecisions.push({
      id: decision.id,
      title: decision.title,
      statement: decision.statement,
      status: decision.status,
      decidedByAccountId: decision.decidedByAccountId,
      decidedOn: decision.decidedOn,
      topicName: decision.topicName,
      primarySourceUrl: visibleSource?.url
    });
  }

  return { decisions: visibleDecisions };
}

export async function getDecisionAction(
  payload: GetDecisionActionInput,
  _context?: RovoActionContext,
  deps: RovoActionsDependencies = {}
): Promise<GetDecisionActionOutput> {
  const decisionId = payload?.decisionId?.trim();
  if (!decisionId) {
    throw new QeelnoteError('VALIDATION_ERROR', 'decisionId is required.', 'decisionId');
  }

  const repo = deps.repo ?? getDefaultRepository();
  const checker = deps.permissionChecker ?? new ForgeAsUserPermissionChecker();

  const found = await repo.getDecisionById(decisionId);
  if (!found) {
    throw new QeelnoteError('NOT_FOUND', `Decision '${decisionId}' was not found.`);
  }

  const { decision, canViewAtLeastOneSource } = await redactDecisionForViewer(
    found,
    checker
  );
  if (!canViewAtLeastOneSource) {
    throw new QeelnoteError(
      'PERMISSION_DENIED',
      `You do not have permission to view the source page or work item for ${found.id}.`
    );
  }

  const [supersedeChain, openConflicts] = await Promise.all([
    repo.getSupersedeChain(found.id),
    repo.getConflictsForDecision(found.id, false)
  ]);

  let graphContext: DecisionGraphContextDTO | undefined;
  try {
    graphContext = await getDecisionContext(found.id, {
      repo,
      ...deps.graphDeps
    });
  } catch {
    graphContext = undefined;
  }

  return {
    decision,
    supersedeChain,
    openConflicts,
    graphContext
  };
}

export async function logDecisionAction(
  payload: LogDecisionActionInput,
  context?: RovoActionContext,
  deps: RovoActionsDependencies = {}
): Promise<LogDecisionActionOutput> {
  if (!payload?.title || payload.title.trim().length < 3) {
    throw new QeelnoteError('VALIDATION_ERROR', 'title must be at least 3 characters.', 'title');
  }
  if (!payload?.statement || payload.statement.trim().length < 5) {
    throw new QeelnoteError(
      'VALIDATION_ERROR',
      'statement must be at least 5 characters.',
      'statement'
    );
  }

  const repo = deps.repo ?? getDefaultRepository();
  const callerId = resolveCallerAccountId(context) || 'rovo-requester';
  const siteBase = resolveSiteBaseUrl(context, deps.defaultSiteUrl ?? '');
  const todayIso = new Date().toISOString().slice(0, 10);

  const sourceUrl =
    payload.relatedPageUrl?.trim() ||
    (payload.relatedIssueKey
      ? `${siteBase}/browse/${payload.relatedIssueKey.trim().toUpperCase()}`
      : `${siteBase || 'https://atlassian.net'}/wiki`);

  const links = payload.relatedIssueKey
    ? [
        {
          targetType: 'work_item' as const,
          targetAri: payload.relatedIssueKey.trim().toUpperCase(),
          targetLabel: payload.relatedIssueKey.trim().toUpperCase(),
          targetUrl: `${siteBase}/browse/${payload.relatedIssueKey.trim().toUpperCase()}`,
          relation: 'affects' as const
        }
      ]
    : [];

  // CRITICAL INVARIANT: Always saved as `proposed` (`asProposedOnly: true`), NEVER `active`.
  const proposedDecision = await repo.recordDecision(
    {
      title: payload.title.trim(),
      statement: payload.statement.trim(),
      rationale: payload.rationale?.trim(),
      alternatives: payload.alternatives,
      decidedByAccountId: callerId,
      decidedOn: todayIso,
      topicName: payload.topicName,
      asProposedOnly: true,
      source: {
        type: 'rovo_chat',
        url: sourceUrl,
        excerpt: payload.statement.trim(),
        contentVersion: 'rovo-v1'
      },
      links
    },
    callerId
  );

  const confirmUrl = `${siteBase}/wiki/apps/qeelnote/decision-register?confirm=${encodeURIComponent(
    proposedDecision.id
  )}`;

  return {
    proposalId: proposedDecision.id,
    status: 'proposed',
    confirmUrl,
    message: `Drafted ${proposedDecision.id} as a proposed decision. A human team member must confirm it at ${confirmUrl} before it becomes active in the Qeelnote register.`
  };
}
