import { describe, expect, it } from 'vitest';
import { InMemoryKeyValueStore, KvsDecisionRepository } from '../registry/repository.js';
import {
  buildDecisionDocumentObject,
  pushDecisionToTeamworkGraph,
  TeamworkGraphConnectorClient
} from './connector.js';
import {
  getDecisionContext,
  suggestStakeholders,
  TeamworkGraphCaller
} from './context.js';

describe('Lane C: Teamwork Graph Context & Stakeholder Suggestions (asUser)', () => {
  it('loads paginated team members, goals, projects, and work items and marks stale if decider left team', async () => {
    const repo = new KvsDecisionRepository(new InMemoryKeyValueStore());
    const decision = await repo.recordDecision(
      {
        title: 'Drop self-serve free tier from Feb 1',
        statement: 'We will drop the free tier from Feb 1.',
        decidedByAccountId: 'acc-former-lead',
        decidedOn: '2026-11-20',
        spaceOrProject: 'MKT',
        source: {
          type: 'confluence_page',
          url: 'https://northwind.atlassian.net/wiki/spaces/MKT/pages/202',
          contentVersion: '2'
        },
        links: [
          {
            targetType: 'work_item',
            targetAri: 'ari:cloud:jira::issue/9001',
            targetLabel: 'NWT-14',
            relation: 'implements'
          }
        ]
      },
      'acc-former-lead'
    );

    const mockCaller: TeamworkGraphCaller = {
      queryGraph: async (_query, variables, operationName) => {
        if (operationName === 'QeelnoteCuratedUserTeams') {
          return {
            ok: true,
            status: 200,
            data: {
              graph: {
                user: {
                  teams: {
                    pageInfo: { hasNextPage: false, endCursor: null },
                    edges: [
                      {
                        node: {
                          id: 'ari:cloud:identity::team/mkt-1',
                          displayName: 'Northwind Marketing',
                          url: 'https://northwind.atlassian.net/wiki/people/team/mkt-1'
                        }
                      }
                    ]
                  }
                }
              }
            } as never
          };
        }

        if (operationName === 'QeelnoteCuratedTeamMembers') {
          if (!variables.after) {
            return {
              ok: true,
              status: 200,
              data: {
                graph: {
                  team: {
                    id: 'ari:cloud:identity::team/mkt-1',
                    displayName: 'Northwind Marketing',
                    members: {
                      pageInfo: { hasNextPage: true, endCursor: 'cursor-p2' },
                      edges: [{ node: { accountId: 'acc-ada', name: 'Ada Okafor' } }]
                    }
                  }
                }
              } as never
            };
          }
          return {
            ok: true,
            status: 200,
            data: {
              graph: {
                team: {
                  id: 'ari:cloud:identity::team/mkt-1',
                  displayName: 'Northwind Marketing',
                  members: {
                    pageInfo: { hasNextPage: false, endCursor: null },
                    edges: [{ node: { accountId: 'acc-ben', name: 'Ben Mensah' } }]
                  }
                }
              }
            } as never
          };
        }

        if (operationName === 'QeelnoteCuratedTeamImpact') {
          return {
            ok: true,
            status: 200,
            data: {
              graph: {
                team: {
                  goals: {
                    pageInfo: { hasNextPage: false },
                    edges: [
                      {
                        node: {
                          id: 'ari:cloud:townsquare::goal/g-q1',
                          name: 'Q1 Self-Serve Margin Expansion',
                          status: 'On track'
                        }
                      }
                    ]
                  },
                  projects: {
                    pageInfo: { hasNextPage: false },
                    edges: [
                      {
                        node: {
                          id: 'ari:cloud:jira::project/nwt',
                          name: 'Northwind Billing Relaunch',
                          key: 'NWT'
                        }
                      }
                    ]
                  }
                }
              }
            } as never
          };
        }

        if (operationName === 'QeelnoteCuratedWorkItems') {
          return {
            ok: true,
            status: 200,
            data: {
              graph: {
                workItems: [
                  {
                    id: 'ari:cloud:jira::issue/9001',
                    key: 'NWT-14',
                    summary: 'Remove free plan signup option on checkout',
                    status: { name: 'In Progress' }
                  }
                ]
              }
            } as never
          };
        }

        return { ok: true, status: 200, data: {} as never };
      }
    };

    const ctx = await getDecisionContext(decision.id, { repo, caller: mockCaller });
    expect(ctx.deciderTeam?.name).toBe('Northwind Marketing');
    expect(ctx.teamMembers).toHaveLength(2);
    expect(ctx.deciderStillInTeam).toBe(false);
    expect(ctx.goals[0]?.name).toBe('Q1 Self-Serve Margin Expansion');
    expect(ctx.projects[0]?.key).toBe('NWT');
    expect(ctx.workItems[0]?.key).toBe('NWT-14');

    // Because deciderStillInTeam === false, decision was automatically flagged stale on view
    const refreshed = await repo.getDecisionById(decision.id);
    expect(refreshed?.status).toBe('stale');

    const stakeholders = await suggestStakeholders(
      { deciderAccountId: 'acc-ada', query: 'ben' },
      'acc-ada',
      { caller: mockCaller }
    );
    expect(stakeholders.team?.name).toBe('Northwind Marketing');
    expect(stakeholders.members.map((m) => m.accountId)).toEqual(['acc-ben']);
  });
});

describe('Lane C: Teamwork Graph Connector (graph:connector)', () => {
  it('pushes confirmed decisions with workspace ACLs, skips proposed, and falls back cleanly on EAP errors', async () => {
    const repo = new KvsDecisionRepository(new InMemoryKeyValueStore());
    const proposed = await repo.recordDecision(
      {
        title: 'Proposed idea',
        statement: 'We will consider adding loyalty points.',
        decidedByAccountId: 'acc-ada',
        decidedOn: '2026-11-25',
        asProposedOnly: true,
        source: { type: 'rovo_chat', url: 'https://northwind.atlassian.net/wiki' }
      },
      'acc-ada'
    );

    const skippedRes = await pushDecisionToTeamworkGraph(proposed);
    expect(skippedRes.pushed).toBe(false);
    expect(skippedRes.fallbackReason).toBe('PROPOSED_NOT_ELIGIBLE');

    const confirmed = await repo.transitionDecision(
      { decisionId: proposed.id, action: 'confirm' },
      'acc-ada'
    );

    const doc = buildDecisionDocumentObject(confirmed);
    expect(doc.displayName).toContain('QN-1');
    expect(doc['atlassian:document'].labels).toContain('qeelnote-decision');

    const pushedObjects: unknown[] = [];
    const okClient: TeamworkGraphConnectorClient = {
      setObjects: async (req) => {
        pushedObjects.push(...req.objects);
        return { success: true };
      },
      deleteObjectsByExternalId: async () => ({ success: true })
    };

    const okRes = await pushDecisionToTeamworkGraph(confirmed, { client: okClient });
    expect(okRes.pushed).toBe(true);
    expect(pushedObjects).toHaveLength(1);

    // Simulate site without graph:connector EAP enabled
    const eapFallbackRes = await pushDecisionToTeamworkGraph(confirmed, {
      client: {
        setObjects: async () => {
          throw new Error('EAP module not provisioned');
        },
        deleteObjectsByExternalId: async () => ({ success: false })
      }
    });
    expect(eapFallbackRes.pushed).toBe(false);
    expect(eapFallbackRes.fallbackReason).toBe('CONNECTOR_EAP_UNAVAILABLE');
  });
});
