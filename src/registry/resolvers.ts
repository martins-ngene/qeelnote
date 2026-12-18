/**
 * Lane A — Forge Custom UI Resolvers (`@forge/resolver`)
 *
 * Implements every resolver in docs/data-contract.md with:
 * - Uniform `{ ok: true, data } | { ok: false, error: { code, message, field? } }` envelopes
 * - Caller authentication guard (`context.accountId`)
 * - Source page/issue view permission checks (`asUser`) before returning source excerpts
 * - Automatic conflict checking + Teamwork Graph connector sync on human confirmation
 */

import Resolver, { Request } from '@forge/resolver';
import {
  checkConflictsForDecision,
  CheckDecisionConflictsOptions
} from '../extract/conflict-checker.js';
import {
  pushDecisionToTeamworkGraph,
  PushDecisionConnectorOptions
} from '../graph/connector.js';
import {
  getDecisionContext,
  GraphContextDependencies,
  suggestStakeholders
} from '../graph/context.js';
import { runConfiguredScan, RunScanDependencies } from '../scanner/scan.js';
import {
  buildWeeklyDigestContent,
  exportDecisionsToCsv,
  publishWeeklyDigestToConfluence
} from './exporters.js';
import {
  ForgeAsUserPermissionChecker,
  redactDecisionForViewer,
  SourcePermissionChecker
} from './permissions.js';
import { DecisionRepository, getDefaultRepository } from './repository.js';
import { computeSpaceHealthScore } from './staleness.js';
import {
  ConflictFlagDTO,
  ConfirmSuggestionInput,
  DECISION_TEMPLATES,
  DecisionDTO,
  DecisionGraphContextDTO,
  DismissSuggestionsInput,
  ExportDecisionsCsvInput,
  ExportDecisionsCsvOutput,
  GenerateWeeklyDigestInput,
  GenerateWeeklyDigestOutput,
  GetDecisionInput,
  GetDecisionOutput,
  GetIssueDecisionsInput,
  GetPageDecisionsSummaryInput,
  GetPageDecisionsSummaryOutput,
  ListConflictsInput,
  ListDecisionsInput,
  ListDecisionsOutput,
  ListSuggestionsInput,
  ListSuggestionsOutput,
  ok,
  QeelnoteError,
  RecordDecisionInput,
  RecordDecisionOutput,
  ResolveConflictInput,
  ResolverEnvelope,
  SettingsDTO,
  SpaceHealthScoreDTO,
  SuggestStakeholdersInput,
  SuggestStakeholdersOutput,
  toErrorEnvelope,
  TopicDTO,
  DecisionTemplateDTO,
  TransitionDecisionInput,
  TriggerManualScanInput,
  TriggerManualScanOutput,
  UpdateDecisionInput,
  UpdateSettingsInput
} from './types.js';

export interface ResolverDependencies {
  repo?: DecisionRepository;
  permissionChecker?: SourcePermissionChecker;
  conflictOpts?: CheckDecisionConflictsOptions;
  connectorOpts?: PushDecisionConnectorOptions;
  graphDeps?: GraphContextDependencies;
  scanDeps?: RunScanDependencies;
}

export function extractCallerAccountId(request: Pick<Request, 'context'>): string {
  const ctx = request.context as Record<string, unknown> | undefined;
  const direct = typeof ctx?.accountId === 'string' ? ctx.accountId.trim() : '';
  if (direct) return direct;
  return '';
}

function requireAuthenticatedCaller(request: Pick<Request, 'context'>): string {
  const accountId = extractCallerAccountId(request);
  if (!accountId) {
    throw new QeelnoteError(
      'PERMISSION_DENIED',
      'Authenticated Atlassian user context is required.'
    );
  }
  return accountId;
}

async function redactDecisionList(
  decisions: DecisionDTO[],
  checker: SourcePermissionChecker
): Promise<DecisionDTO[]> {
  const results: DecisionDTO[] = [];
  for (const d of decisions) {
    const { decision } = await redactDecisionForViewer(d, checker);
    results.push(decision);
  }
  return results;
}

async function redactConflictList(
  conflicts: ConflictFlagDTO[],
  checker: SourcePermissionChecker
): Promise<ConflictFlagDTO[]> {
  const redacted: ConflictFlagDTO[] = [];
  for (const c of conflicts) {
    const [resA, resB] = await Promise.all([
      redactDecisionForViewer(c.decisionA, checker),
      redactDecisionForViewer(c.decisionB, checker)
    ]);
    redacted.push({
      ...c,
      decisionA: resA.decision,
      decisionB: resB.decision
    });
  }
  return redacted;
}

export function createRegistryService(deps: ResolverDependencies = {}) {
  const getRepo = () => deps.repo ?? getDefaultRepository();
  const getPermChecker = () =>
    deps.permissionChecker ?? new ForgeAsUserPermissionChecker();

  return {
    async listDecisions(
      req: Request<ListDecisionsInput>
    ): Promise<ResolverEnvelope<ListDecisionsOutput>> {
      try {
        requireAuthenticatedCaller(req);
        const repo = getRepo();
        const checker = getPermChecker();
        const result = await repo.listDecisions(req.payload ?? {});
        const redactedItems = await redactDecisionList(result.items, checker);
        return ok({
          ...result,
          items: redactedItems
        });
      } catch (err) {
        return toErrorEnvelope(err);
      }
    },

    async getDecision(
      req: Request<GetDecisionInput>
    ): Promise<ResolverEnvelope<GetDecisionOutput>> {
      try {
        requireAuthenticatedCaller(req);
        const decisionId = req.payload?.decisionId?.trim();
        if (!decisionId) {
          throw new QeelnoteError('VALIDATION_ERROR', 'decisionId is required.', 'decisionId');
        }
        const repo = getRepo();
        const checker = getPermChecker();
        const found = await repo.getDecisionById(decisionId);
        if (!found) {
          throw new QeelnoteError('NOT_FOUND', `Decision '${decisionId}' not found.`);
        }

        const [redactedDecision, supersedeChain, rawConflicts] = await Promise.all([
          redactDecisionForViewer(found, checker),
          repo.getSupersedeChain(found.id),
          repo.getConflictsForDecision(found.id, true)
        ]);

        const openConflicts = await redactConflictList(rawConflicts, checker);

        return ok({
          decision: redactedDecision.decision,
          supersedeChain,
          openConflicts
        });
      } catch (err) {
        return toErrorEnvelope(err);
      }
    },

    async getDecisionContext(
      req: Request<GetDecisionInput>
    ): Promise<ResolverEnvelope<DecisionGraphContextDTO>> {
      try {
        requireAuthenticatedCaller(req);
        const decisionId = req.payload?.decisionId?.trim();
        if (!decisionId) {
          throw new QeelnoteError('VALIDATION_ERROR', 'decisionId is required.', 'decisionId');
        }
        const context = await getDecisionContext(decisionId, {
          repo: getRepo(),
          ...deps.graphDeps
        });
        return ok(context);
      } catch (err) {
        return toErrorEnvelope(err);
      }
    },

    async recordDecision(
      req: Request<RecordDecisionInput>
    ): Promise<ResolverEnvelope<RecordDecisionOutput>> {
      try {
        const callerId = requireAuthenticatedCaller(req);
        if (!req.payload) {
          throw new QeelnoteError('VALIDATION_ERROR', 'Decision payload is required.');
        }
        const repo = getRepo();
        const checker = getPermChecker();

        // Manual capture from UI is an explicit human confirmation action (never bypasses human)
        const decision = await repo.recordDecision(
          { ...req.payload, asProposedOnly: false },
          callerId
        );

        const [newConflicts] = await Promise.all([
          checkConflictsForDecision(decision, { repo, ...deps.conflictOpts }),
          pushDecisionToTeamworkGraph(decision, deps.connectorOpts)
        ]);

        const [redactedDecision, redactedConflicts] = await Promise.all([
          redactDecisionForViewer(decision, checker),
          redactConflictList(newConflicts, checker)
        ]);

        return ok({
          decision: redactedDecision.decision,
          newConflicts: redactedConflicts
        });
      } catch (err) {
        return toErrorEnvelope(err);
      }
    },

    async updateDecision(
      req: Request<UpdateDecisionInput>
    ): Promise<ResolverEnvelope<{ decision: DecisionDTO }>> {
      try {
        const callerId = requireAuthenticatedCaller(req);
        if (!req.payload?.decisionId) {
          throw new QeelnoteError('VALIDATION_ERROR', 'decisionId is required.', 'decisionId');
        }
        const repo = getRepo();
        const checker = getPermChecker();
        const updated = await repo.updateDecision(req.payload, callerId);
        await pushDecisionToTeamworkGraph(updated, deps.connectorOpts);
        const redacted = await redactDecisionForViewer(updated, checker);
        return ok({ decision: redacted.decision });
      } catch (err) {
        return toErrorEnvelope(err);
      }
    },

    async transitionDecision(
      req: Request<TransitionDecisionInput>
    ): Promise<ResolverEnvelope<{ decision: DecisionDTO }>> {
      try {
        const callerId = requireAuthenticatedCaller(req);
        if (!req.payload?.decisionId || !req.payload?.action) {
          throw new QeelnoteError(
            'VALIDATION_ERROR',
            'decisionId and action are required.'
          );
        }
        const repo = getRepo();
        const checker = getPermChecker();
        const transitioned = await repo.transitionDecision(req.payload, callerId);

        if (req.payload.action === 'confirm') {
          await checkConflictsForDecision(transitioned, { repo, ...deps.conflictOpts });
        }
        await pushDecisionToTeamworkGraph(transitioned, deps.connectorOpts);

        const redacted = await redactDecisionForViewer(transitioned, checker);
        return ok({ decision: redacted.decision });
      } catch (err) {
        return toErrorEnvelope(err);
      }
    },

    async getPageDecisionsSummary(
      req: Request<GetPageDecisionsSummaryInput>
    ): Promise<ResolverEnvelope<GetPageDecisionsSummaryOutput>> {
      try {
        requireAuthenticatedCaller(req);
        const pageId = req.payload?.pageId?.trim();
        if (!pageId) {
          throw new QeelnoteError('VALIDATION_ERROR', 'pageId is required.', 'pageId');
        }
        const repo = getRepo();
        const checker = getPermChecker();
        const summary = await repo.getPageDecisionsSummary(pageId);
        const redactedDecisions = await redactDecisionList(summary.decisions, checker);

        return ok({
          confirmedCount: redactedDecisions.length,
          suggestedCount: summary.suggestions.length,
          decisions: redactedDecisions,
          suggestions: summary.suggestions
        });
      } catch (err) {
        return toErrorEnvelope(err);
      }
    },

    async getIssueDecisions(
      req: Request<GetIssueDecisionsInput>
    ): Promise<ResolverEnvelope<{ decisions: DecisionDTO[] }>> {
      try {
        requireAuthenticatedCaller(req);
        const issueKey = req.payload?.issueKey?.trim();
        if (!issueKey) {
          throw new QeelnoteError('VALIDATION_ERROR', 'issueKey is required.', 'issueKey');
        }
        const repo = getRepo();
        const checker = getPermChecker();
        const found = await repo.getIssueDecisions(issueKey, req.payload?.issueAri);
        const decisions = await redactDecisionList(found, checker);
        return ok({ decisions });
      } catch (err) {
        return toErrorEnvelope(err);
      }
    },

    async suggestStakeholders(
      req: Request<SuggestStakeholdersInput>
    ): Promise<ResolverEnvelope<SuggestStakeholdersOutput>> {
      try {
        const callerId = requireAuthenticatedCaller(req);
        const result = await suggestStakeholders(req.payload ?? {}, callerId, {
          repo: getRepo(),
          ...deps.graphDeps
        });
        return ok(result);
      } catch (err) {
        return toErrorEnvelope(err);
      }
    },

    async listTopicsAndTemplates(
      req: Request<Record<string, never>>
    ): Promise<
      ResolverEnvelope<{
        topics: TopicDTO[];
        templates: DecisionTemplateDTO[];
      }>
    > {
      try {
        requireAuthenticatedCaller(req);
        const topics = await getRepo().listTopics();
        return ok({
          topics,
          templates: DECISION_TEMPLATES
        });
      } catch (err) {
        return toErrorEnvelope(err);
      }
    },

    async listSuggestions(
      req: Request<ListSuggestionsInput>
    ): Promise<ResolverEnvelope<ListSuggestionsOutput>> {
      try {
        requireAuthenticatedCaller(req);
        const result = await getRepo().listSuggestions(req.payload ?? {});
        return ok(result);
      } catch (err) {
        return toErrorEnvelope(err);
      }
    },

    async confirmSuggestion(
      req: Request<ConfirmSuggestionInput>
    ): Promise<ResolverEnvelope<RecordDecisionOutput>> {
      try {
        const callerId = requireAuthenticatedCaller(req);
        if (!req.payload?.suggestionId) {
          throw new QeelnoteError(
            'VALIDATION_ERROR',
            'suggestionId is required.',
            'suggestionId'
          );
        }
        const repo = getRepo();
        const checker = getPermChecker();

        const decision = await repo.confirmSuggestion(req.payload, callerId);
        const [newConflicts] = await Promise.all([
          checkConflictsForDecision(decision, { repo, ...deps.conflictOpts }),
          pushDecisionToTeamworkGraph(decision, deps.connectorOpts)
        ]);

        const [redactedDecision, redactedConflicts] = await Promise.all([
          redactDecisionForViewer(decision, checker),
          redactConflictList(newConflicts, checker)
        ]);

        return ok({
          decision: redactedDecision.decision,
          newConflicts: redactedConflicts
        });
      } catch (err) {
        return toErrorEnvelope(err);
      }
    },

    async dismissSuggestions(
      req: Request<DismissSuggestionsInput>
    ): Promise<ResolverEnvelope<{ dismissedCount: number }>> {
      try {
        requireAuthenticatedCaller(req);
        const dismissedCount = await getRepo().dismissSuggestions(
          req.payload?.suggestionIds ?? []
        );
        return ok({ dismissedCount });
      } catch (err) {
        return toErrorEnvelope(err);
      }
    },

    async listConflicts(
      req: Request<ListConflictsInput>
    ): Promise<ResolverEnvelope<{ items: ConflictFlagDTO[] }>> {
      try {
        requireAuthenticatedCaller(req);
        const repo = getRepo();
        const checker = getPermChecker();
        const raw = await repo.listConflicts(req.payload ?? {});
        const items = await redactConflictList(raw, checker);
        return ok({ items });
      } catch (err) {
        return toErrorEnvelope(err);
      }
    },

    async resolveConflict(
      req: Request<ResolveConflictInput>
    ): Promise<ResolverEnvelope<{ conflict: ConflictFlagDTO }>> {
      try {
        const callerId = requireAuthenticatedCaller(req);
        if (!req.payload?.conflictId || !req.payload?.resolution) {
          throw new QeelnoteError(
            'VALIDATION_ERROR',
            'conflictId and resolution are required.'
          );
        }
        const repo = getRepo();
        const checker = getPermChecker();
        const resolved = await repo.resolveConflict(req.payload, callerId);

        await Promise.all([
          pushDecisionToTeamworkGraph(resolved.decisionA, deps.connectorOpts),
          pushDecisionToTeamworkGraph(resolved.decisionB, deps.connectorOpts)
        ]);

        const [redacted] = await redactConflictList([resolved], checker);
        return ok({ conflict: redacted! });
      } catch (err) {
        return toErrorEnvelope(err);
      }
    },

    async getSettings(
      req: Request<Record<string, never>>
    ): Promise<ResolverEnvelope<SettingsDTO>> {
      try {
        requireAuthenticatedCaller(req);
        const settings = await getRepo().getSettings();
        return ok(settings);
      } catch (err) {
        return toErrorEnvelope(err);
      }
    },

    async updateSettings(
      req: Request<UpdateSettingsInput>
    ): Promise<ResolverEnvelope<{ savedAt: string }>> {
      try {
        requireAuthenticatedCaller(req);
        if (!req.payload) {
          throw new QeelnoteError('VALIDATION_ERROR', 'Settings payload is required.');
        }
        const { savedAt } = await getRepo().updateSettings(req.payload);
        return ok({ savedAt });
      } catch (err) {
        return toErrorEnvelope(err);
      }
    },

    async triggerManualScan(
      req: Request<TriggerManualScanInput>
    ): Promise<ResolverEnvelope<TriggerManualScanOutput>> {
      try {
        requireAuthenticatedCaller(req);
        const repo = getRepo();
        const budget = await repo.getBudgetState();
        if (budget.paused) {
          throw new QeelnoteError(
            'BUDGET_EXCEEDED',
            `Daily LLM token budget reached (${budget.usedToday} / ${budget.dailyBudget} tokens). Increase the daily budget in Settings or wait until tomorrow UTC.`
          );
        }

        const scanRes = await runConfiguredScan({
          repo,
          filterSpaceKey: req.payload?.spaceKey,
          filterProjectKey: req.payload?.projectKey,
          ...deps.scanDeps
        });

        return ok({
          enqueuedChunks: scanRes.enqueuedChunks,
          skippedByPreFilter: scanRes.skippedByPreFilter,
          budgetPaused: scanRes.budgetPaused
        });
      } catch (err) {
        return toErrorEnvelope(err);
      }
    },

    async exportDecisionsCsv(
      req: Request<ExportDecisionsCsvInput>
    ): Promise<ResolverEnvelope<ExportDecisionsCsvOutput>> {
      try {
        requireAuthenticatedCaller(req);
        const repo = getRepo();
        const checker = getPermChecker();
        const listed = await repo.listDecisions({
          spaceOrProject: req.payload?.spaceOrProject,
          status: req.payload?.status,
          limit: 100
        });
        const redacted = await redactDecisionList(listed.items, checker);
        return ok(exportDecisionsToCsv(redacted, req.payload?.spaceOrProject));
      } catch (err) {
        return toErrorEnvelope(err);
      }
    },

    async generateWeeklyDigest(
      req: Request<GenerateWeeklyDigestInput>
    ): Promise<ResolverEnvelope<GenerateWeeklyDigestOutput>> {
      try {
        requireAuthenticatedCaller(req);
        const spaceKey = req.payload?.spaceKey?.trim();
        if (!spaceKey) {
          throw new QeelnoteError('VALIDATION_ERROR', 'spaceKey is required.', 'spaceKey');
        }
        const repo = getRepo();
        const checker = getPermChecker();
        const [allDecisions, openConflicts] = await Promise.all([
          repo.listDecisions({ spaceOrProject: spaceKey.toUpperCase(), limit: 100 }),
          repo.listConflicts({ status: 'open' })
        ]);

        const redactedDecisions = await redactDecisionList(allDecisions.items, checker);
        const digest = buildWeeklyDigestContent({
          spaceKey,
          decisions: redactedDecisions,
          openConflicts
        });

        if (req.payload?.publishToConfluence) {
          const published = await publishWeeklyDigestToConfluence(
            digest,
            req.payload.parentPageId
          );
          return ok(published);
        }

        return ok(digest);
      } catch (err) {
        return toErrorEnvelope(err);
      }
    },

    async getSpaceHealthScore(
      req: Request<{ spaceOrProject: string }>
    ): Promise<ResolverEnvelope<SpaceHealthScoreDTO>> {
      try {
        requireAuthenticatedCaller(req);
        const scope = req.payload?.spaceOrProject?.trim() ?? '';
        const repo = getRepo();
        const [allDecisions, openConflicts] = await Promise.all([
          repo.listDecisions({ limit: 100 }),
          repo.listConflicts({ status: 'open' })
        ]);
        return ok(computeSpaceHealthScore(scope, allDecisions.items, openConflicts));
      } catch (err) {
        return toErrorEnvelope(err);
      }
    }
  };
}

export function buildForgeResolver(deps: ResolverDependencies = {}) {
  const resolver = new Resolver();
  const svc = createRegistryService(deps);

  resolver.define('listDecisions', svc.listDecisions);
  resolver.define('getDecision', svc.getDecision);
  resolver.define('getDecisionContext', svc.getDecisionContext);
  resolver.define('recordDecision', svc.recordDecision);
  resolver.define('updateDecision', svc.updateDecision);
  resolver.define('transitionDecision', svc.transitionDecision);
  resolver.define('getPageDecisionsSummary', svc.getPageDecisionsSummary);
  resolver.define('getIssueDecisions', svc.getIssueDecisions);
  resolver.define('suggestStakeholders', svc.suggestStakeholders);
  resolver.define('listTopicsAndTemplates', svc.listTopicsAndTemplates);
  resolver.define('listSuggestions', svc.listSuggestions);
  resolver.define('confirmSuggestion', svc.confirmSuggestion);
  resolver.define('dismissSuggestions', svc.dismissSuggestions);
  resolver.define('listConflicts', svc.listConflicts);
  resolver.define('resolveConflict', svc.resolveConflict);
  resolver.define('getSettings', svc.getSettings);
  resolver.define('updateSettings', svc.updateSettings);
  resolver.define('triggerManualScan', svc.triggerManualScan);
  resolver.define('exportDecisionsCsv', svc.exportDecisionsCsv);
  resolver.define('generateWeeklyDigest', svc.generateWeeklyDigest);
  resolver.define('getSpaceHealthScore', svc.getSpaceHealthScore);

  return resolver.getDefinitions();
}

export const handler = buildForgeResolver();
