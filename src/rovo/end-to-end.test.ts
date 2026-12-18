import { describe, expect, it } from 'vitest';
import { processExtractionChunk } from '../extract/extract.js';
import { TeamworkGraphConnectorClient } from '../graph/connector.js';
import { TeamworkGraphCaller } from '../graph/context.js';
import { PermissiveTestPermissionChecker } from '../registry/permissions.js';
import { InMemoryKeyValueStore, KvsDecisionRepository } from '../registry/repository.js';
import { createRegistryService } from '../registry/resolvers.js';
import { runConfiguredScan } from '../scanner/scan.js';
import {
  getDecisionAction,
  logDecisionAction,
  searchDecisionsAction
} from './actions.js';

describe('End-to-End Backend Flow (M3 Main User Flow: Scan -> Extract -> Confirm -> Conflict -> Scope -> TWG -> Rovo)', () => {
  it('executes the full Northwind Travel pricing scenario across Lanes A, B, C, and D', async () => {
    const kv = new InMemoryKeyValueStore();
    const repo = new KvsDecisionRepository(kv);
    const pushedGraphObjects: unknown[] = [];

    const mockConnector: TeamworkGraphConnectorClient = {
      setObjects: async (req) => {
        pushedGraphObjects.push(...req.objects);
        return { success: true };
      },
      deleteObjectsByExternalId: async () => ({ success: true })
    };

    const mockTwgCaller: TeamworkGraphCaller = {
      queryGraph: async () => ({
        ok: true,
        status: 200,
        data: {
          graph: {
            user: {
              teams: {
                edges: [
                  {
                    node: {
                      id: 'ari:cloud:identity::team/mkt',
                      displayName: 'Northwind Marketing'
                    }
                  }
                ]
              }
            },
            team: {
              id: 'ari:cloud:identity::team/mkt',
              displayName: 'Northwind Marketing',
              members: {
                edges: [{ node: { accountId: 'acc-ada', name: 'Ada Okafor' } }]
              },
              goals: {
                edges: [
                  {
                    node: {
                      id: 'ari:cloud:townsquare::goal/g-1',
                      name: 'Q1 Self-Serve Revenue',
                      status: 'On track'
                    }
                  }
                ]
              },
              projects: { edges: [] }
            }
          }
        } as never
      })
    };

    const mockConflictLlm = async () => ({
      choices: [
        {
          finish_reason: 'stop',
          message: {
            role: 'assistant' as const,
            content: JSON.stringify({
              conflict: true,
              reason:
                'Dropping the free tier from Feb 1 conflicts with Sales keeping a free tier for NGOs.',
              severity: 'high'
            })
          }
        }
      ],
      usage: { total_tokens: 150 }
    });

    const svc = createRegistryService({
      repo,
      permissionChecker: new PermissiveTestPermissionChecker(),
      conflictOpts: { llmChat: mockConflictLlm },
      connectorOpts: { client: mockConnector },
      graphDeps: { caller: mockTwgCaller }
    });

    const mkReq = <T>(payload: T, accountId = 'acc-ada') =>
      ({
        payload,
        context: { accountId }
      }) as never;

    // Step 0: Sales previously recorded QN-1 "Keep a free tier for NGOs"
    const salesRecord = await svc.recordDecision(
      mkReq(
        {
          title: 'Keep a free tier for NGOs',
          statement: 'Sales agreed to keep a free tier for NGOs.',
          rationale: 'Strategic community partnerships with humanitarian travel orgs.',
          decidedByAccountId: 'acc-tunde',
          decidedOn: '2026-10-12',
          topicName: 'Pricing & Packaging',
          spaceOrProject: 'SALES',
          source: {
            type: 'confluence_page',
            url: 'https://northwind.atlassian.net/wiki/spaces/SALES/pages/104',
            contentAri: 'ari:cloud:confluence::page/104',
            excerpt: 'Sales agreed to keep a free tier for NGOs.',
            contentVersion: '1'
          }
        },
        'acc-tunde'
      )
    );
    expect(salesRecord.ok).toBe(true);

    // Step 1-3: Ada publishes "Q1 pricing sync" in Confluence -> Scanner finds it -> Extractor saves suggestion
    const enqueued: Parameters<typeof processExtractionChunk>[0][] = [];
    await runConfiguredScan({
      repo,
      kv,
      filterSpaceKey: 'MKT',
      contentAdapter: {
        fetchUpdatedSpacePages: async () => [
          {
            sourceType: 'confluence_page',
            sourceAri: 'ari:cloud:confluence::page/212',
            sourceUrl: 'https://northwind.atlassian.net/wiki/spaces/MKT/pages/212',
            sourceTitle: 'Q1 pricing sync',
            spaceOrProject: 'MKT',
            contentVersion: '1',
            authorAccountId: 'acc-ada',
            updatedAt: '2026-11-25T11:00:00.000Z',
            bodyTextOrHtml:
              '<p>Reviewed Q4 self-serve churn.</p><p>We will drop the free tier from Feb 1.</p>'
          }
        ],
        fetchUpdatedProjectComments: async () => []
      },
      queuePusher: {
        pushChunks: async (items) => {
          enqueued.push(...items);
        }
      }
    });
    expect(enqueued).toHaveLength(1);

    await processExtractionChunk(enqueued[0]!, {
      repo,
      llmChat: async () => ({
        choices: [
          {
            finish_reason: 'stop',
            message: {
              role: 'assistant' as const,
              content: JSON.stringify([
                {
                  statement: 'We will drop the free tier from Feb 1.',
                  confidence: 0.86,
                  excerpt: 'We will drop the free tier from Feb 1.'
                }
              ])
            }
          }
        ],
        usage: { total_tokens: 210 }
      })
    });

    // Step 4: Byline on page 212 shows "0 confirmed, 1 suggested"
    const bylineRes = await svc.getPageDecisionsSummary(mkReq({ pageId: '212' }));
    expect(bylineRes.ok && bylineRes.data.suggestedCount).toBe(1);

    // Step 5-6: Ada confirms suggestion -> saved as QN-2 -> Conflict checker flags contradiction vs QN-1 -> Pushed to TWG
    const inboxRes = await svc.listSuggestions(mkReq({}));
    expect(inboxRes.ok && inboxRes.data.items).toHaveLength(1);
    const sugId = inboxRes.ok ? inboxRes.data.items[0]!.id : '';

    const confirmRes = await svc.confirmSuggestion(
      mkReq({
        suggestionId: sugId,
        title: 'Drop self-serve free tier from Feb 1',
        statement: 'We will drop the free tier from Feb 1.',
        rationale: 'Self-serve free tier support cost outpaced conversion.',
        alternatives: ['30-day trial only', 'Cap free tier at 2 travelers'],
        decidedByAccountId: 'acc-ada',
        decidedOn: '2026-11-25',
        topicName: 'Pricing & Packaging'
      })
    );
    expect(confirmRes.ok).toBe(true);
    if (!confirmRes.ok) return;
    expect(confirmRes.data.decision.id).toBe('QN-2');
    expect(confirmRes.data.newConflicts).toHaveLength(1);
    expect(pushedGraphObjects.length).toBeGreaterThanOrEqual(2);

    // Step 7: Ada resolves conflict as scoped (NGOs keep free access)
    const conflictId = confirmRes.data.newConflicts[0]!.id;
    const resolveRes = await svc.resolveConflict(
      mkReq({
        conflictId,
        resolution: 'scope',
        winningDecisionId: 'QN-2',
        scopedStatementUpdate:
          'We will drop the free tier from Feb 1 across commercial self-serve plans (verified NGOs keep free access under QN-1).',
        note: 'Commercial plans sunset free tier; NGO program continues.'
      })
    );
    expect(resolveRes.ok && resolveRes.data.conflict.status).toBe('resolved_scoped');

    // Step 9: Weeks later, Ben (new hire) asks in Rovo: "Why did we drop the free tier?"
    const searchOut = await searchDecisionsAction(
      { query: 'free tier' },
      { accountId: 'acc-ben' },
      { repo, permissionChecker: new PermissiveTestPermissionChecker() }
    );
    expect(searchOut.decisions.map((d) => d.id)).toContain('QN-2');

    const detailOut = await getDecisionAction(
      { decisionId: 'QN-2' },
      { accountId: 'acc-ben' },
      {
        repo,
        permissionChecker: new PermissiveTestPermissionChecker(),
        graphDeps: { caller: mockTwgCaller }
      }
    );
    expect(detailOut.decision.statement).toContain('verified NGOs keep free access');
    expect(detailOut.decision.decidedByAccountId).toBe('acc-ada');
    expect(detailOut.graphContext?.deciderTeam?.name).toBe('Northwind Marketing');

    // Verify permission-restricted viewer CANNOT see QN-2 in Rovo search or get-decision
    const restrictedSearch = await searchDecisionsAction(
      { query: 'free tier' },
      { accountId: 'acc-contractor' },
      { repo, permissionChecker: new PermissiveTestPermissionChecker(['/pages/212']) }
    );
    expect(restrictedSearch.decisions.map((d) => d.id)).not.toContain('QN-2');

    await expect(
      getDecisionAction(
        { decisionId: 'QN-2' },
        { accountId: 'acc-contractor' },
        { repo, permissionChecker: new PermissiveTestPermissionChecker(['/pages/212']) }
      )
    ).rejects.toThrow(/do not have permission/i);

    // Verify Rovo `log-decision` NEVER creates an active decision directly
    const logged = await logDecisionAction(
      {
        title: 'Standardize hotel invoices in USD',
        statement: 'We will standardize partner hotel invoices in USD starting Q2.',
        relatedIssueKey: 'NWT-88'
      },
      { accountId: 'acc-ben', siteUrl: 'https://northwind.atlassian.net' },
      { repo }
    );
    expect(logged.status).toBe('proposed');
    const storedProposal = await repo.getDecisionById(logged.proposalId);
    expect(storedProposal?.status).toBe('proposed');
  });
});
