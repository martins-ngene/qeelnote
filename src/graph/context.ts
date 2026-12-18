/**
 * Lane C — Teamwork Graph Read Context & Stakeholder Queries (`asUser` ONLY)
 *
 * Platform rules enforced (docs/forge-facts.md & docs/twg-queries.md):
 * 1. ALWAYS runs as the current user via `api.asUser().requestTeamworkGraph(...)`.
 * 2. NEVER called from scheduled triggers or async queues.
 * 3. Uses ONLY curated GraphQL queries (max 25 rows per page with cursor pagination)
 *    or pre-registered persisted query IDs via GraphQL extensions. Never raw Cypher.
 * 4. Handles pagination, empty nodes, and permission-denied responses gracefully.
 */

import api, { route } from '@forge/api';
import { DecisionRepository, getDefaultRepository } from '../registry/repository.js';
import { evaluateDecisionStaleness } from '../registry/staleness.js';
import {
  DecisionDTO,
  DecisionGraphContextDTO,
  QeelnoteError,
  SuggestStakeholdersInput,
  SuggestStakeholdersOutput
} from '../registry/types.js';

export const TWG_PAGE_SIZE = 25;
export const TWG_MAX_PAGES = 4;

/**
 * Registered persisted query keys (registered during M0 Spike 2; see scripts/register-persisted-queries.ts).
 * When a persisted query key is configured, we pass it via standard GraphQL persistedQuery extensions;
 * otherwise we execute the curated GraphQL fields directly.
 */
export const TWG_PERSISTED_QUERY_KEYS = {
  TEAM_IMPACT_GOALS_PROJECTS: 'qeelnote-team-goals-projects-v1',
  TEAM_LINKED_WORK_ITEMS: 'qeelnote-team-work-items-v1'
} as const;

export const CURATED_USER_TEAMS_QUERY = `
  query QeelnoteCuratedUserTeams($userAri: ID!, $first: Int!, $after: String) {
    graph {
      user(id: $userAri) {
        accountId
        name
        teams(first: $first, after: $after) {
          pageInfo {
            hasNextPage
            endCursor
          }
          edges {
            node {
              id
              displayName
              url
            }
          }
        }
      }
    }
  }
`;

export const CURATED_TEAM_MEMBERS_QUERY = `
  query QeelnoteCuratedTeamMembers($teamAri: ID!, $first: Int!, $after: String) {
    graph {
      team(id: $teamAri) {
        id
        displayName
        url
        members(first: $first, after: $after) {
          pageInfo {
            hasNextPage
            endCursor
          }
          edges {
            node {
              accountId
              name
              picture
            }
          }
        }
      }
    }
  }
`;

export const CURATED_TEAM_IMPACT_QUERY = `
  query QeelnoteCuratedTeamImpact($teamAri: ID!, $first: Int!, $after: String) {
    graph {
      team(id: $teamAri) {
        goals(first: $first, after: $after) {
          pageInfo {
            hasNextPage
            endCursor
          }
          edges {
            node {
              id
              name
              status
              url
            }
          }
        }
        projects(first: $first, after: $after) {
          pageInfo {
            hasNextPage
            endCursor
          }
          edges {
            node {
              id
              name
              key
              url
            }
          }
        }
      }
    }
  }
`;

export const CURATED_WORK_ITEMS_BY_IDS_QUERY = `
  query QeelnoteCuratedWorkItems($ids: [ID!]!) {
    graph {
      workItems(ids: $ids) {
        id
        key
        summary
        status {
          name
        }
        url
      }
    }
  }
`;

export interface TeamworkGraphCaller {
  queryGraph<TData = Record<string, unknown>>(
    query: string,
    variables: Record<string, unknown>,
    operationName?: string,
    persistedQueryKey?: string
  ): Promise<{ ok: boolean; status: number; data?: TData; errors?: Array<{ message: string }> }>;
  fetchJiraIssueFallback?(
    issueKeyOrAri: string
  ): Promise<{ ari: string; key: string; summary: string; status?: string; url?: string } | null>;
}

export class ForgeAsUserTeamworkGraphCaller implements TeamworkGraphCaller {
  async queryGraph<TData = Record<string, unknown>>(
    query: string,
    variables: Record<string, unknown>,
    operationName?: string,
    persistedQueryKey?: string
  ): Promise<{ ok: boolean; status: number; data?: TData; errors?: Array<{ message: string }> }> {
    const extensions = persistedQueryKey
      ? { persistedQuery: { version: 1, key: persistedQueryKey } }
      : undefined;

    const response = await api
      .asUser()
      .requestTeamworkGraph(query, variables, operationName, extensions);

    if (!response.ok) {
      return { ok: false, status: response.status };
    }

    const body = (await response.json()) as {
      data?: TData;
      errors?: Array<{ message: string }>;
    };

    return {
      ok: true,
      status: response.status,
      data: body.data,
      errors: body.errors
    };
  }

  async fetchJiraIssueFallback(
    issueKeyOrAri: string
  ): Promise<{ ari: string; key: string; summary: string; status?: string; url?: string } | null> {
    const keyMatch = issueKeyOrAri.match(/\b([A-Z][A-Z0-9_]+-\d+)\b/i);
    const issueKey = keyMatch?.[1]?.toUpperCase();
    if (!issueKey) return null;

    try {
      const res = await api
        .asUser()
        .requestJira(route`/rest/api/3/issue/${issueKey}?fields=summary,status`);
      if (!res.ok) return null;

      const payload = (await res.json()) as {
        id: string;
        key: string;
        self?: string;
        fields?: { summary?: string; status?: { name?: string } };
      };
      const origin = payload.self?.match(/^(https?:\/\/[^/]+)/)?.[1] ?? '';
      return {
        ari: issueKeyOrAri.startsWith('ari:')
          ? issueKeyOrAri
          : `ari:cloud:jira::issue/${payload.id}`,
        key: payload.key,
        summary: payload.fields?.summary ?? payload.key,
        status: payload.fields?.status?.name,
        url: origin ? `${origin}/browse/${payload.key}` : undefined
      };
    } catch {
      return null;
    }
  }
}

export function toUserAri(accountIdOrAri: string): string {
  if (accountIdOrAri.startsWith('ari:')) return accountIdOrAri;
  return `ari:cloud:identity::user/${accountIdOrAri}`;
}

interface UserTeamsGraphPayload {
  graph?: {
    user?: {
      teams?: {
        pageInfo?: { hasNextPage?: boolean; endCursor?: string | null };
        edges?: Array<{ node?: { id?: string; displayName?: string; url?: string } }>;
      };
    };
  };
}

interface TeamMembersGraphPayload {
  graph?: {
    team?: {
      id?: string;
      displayName?: string;
      url?: string;
      members?: {
        pageInfo?: { hasNextPage?: boolean; endCursor?: string | null };
        edges?: Array<{
          node?: { accountId?: string; name?: string; picture?: string };
        }>;
      };
    };
  };
}

interface TeamImpactGraphPayload {
  graph?: {
    team?: {
      goals?: {
        pageInfo?: { hasNextPage?: boolean; endCursor?: string | null };
        edges?: Array<{
          node?: { id?: string; name?: string; status?: string; url?: string };
        }>;
      };
      projects?: {
        pageInfo?: { hasNextPage?: boolean; endCursor?: string | null };
        edges?: Array<{
          node?: { id?: string; name?: string; key?: string; url?: string };
        }>;
      };
    };
  };
}

interface WorkItemsGraphPayload {
  graph?: {
    workItems?: Array<{
      id?: string;
      key?: string;
      summary?: string;
      status?: { name?: string };
      url?: string;
    }>;
  };
}

async function fetchPrimaryTeamForUser(
  accountId: string,
  caller: TeamworkGraphCaller
): Promise<{ ari: string; name: string; url?: string } | undefined> {
  const res = await caller.queryGraph<UserTeamsGraphPayload>(
    CURATED_USER_TEAMS_QUERY,
    { userAri: toUserAri(accountId), first: TWG_PAGE_SIZE, after: null },
    'QeelnoteCuratedUserTeams'
  );
  if (!res.ok || !res.data?.graph?.user?.teams?.edges) {
    return undefined;
  }
  const firstNode = res.data.graph.user.teams.edges.find((e) => e?.node?.id)?.node;
  if (!firstNode?.id) return undefined;
  return {
    ari: firstNode.id,
    name: firstNode.displayName ?? 'Team',
    url: firstNode.url
  };
}

async function fetchPaginatedTeamMembers(
  teamAri: string,
  caller: TeamworkGraphCaller
): Promise<{
  teamMeta?: { ari: string; name: string; url?: string };
  members: Array<{ accountId: string; displayName: string; avatarUrl?: string }>;
}> {
  const members: Array<{ accountId: string; displayName: string; avatarUrl?: string }> = [];
  const seen = new Set<string>();
  let teamMeta: { ari: string; name: string; url?: string } | undefined;
  let after: string | null = null;

  for (let page = 0; page < TWG_MAX_PAGES; page += 1) {
    const res: Awaited<ReturnType<TeamworkGraphCaller['queryGraph']>> =
      await caller.queryGraph<TeamMembersGraphPayload>(
        CURATED_TEAM_MEMBERS_QUERY,
        { teamAri, first: TWG_PAGE_SIZE, after },
        'QeelnoteCuratedTeamMembers'
      );
    const data = res.data as TeamMembersGraphPayload | undefined;
    if (!res.ok || !data?.graph?.team) break;

    const team = data.graph.team;
    if (!teamMeta && team.id) {
      teamMeta = {
        ari: team.id,
        name: team.displayName ?? 'Team',
        url: team.url
      };
    }

    for (const edge of team.members?.edges ?? []) {
      const node = edge?.node;
      if (node?.accountId && !seen.has(node.accountId)) {
        seen.add(node.accountId);
        members.push({
          accountId: node.accountId,
          displayName: node.name ?? node.accountId,
          avatarUrl: node.picture
        });
      }
    }

    const pageInfo = team.members?.pageInfo;
    if (pageInfo?.hasNextPage && pageInfo.endCursor) {
      after = pageInfo.endCursor;
    } else {
      break;
    }
  }

  return { teamMeta, members };
}

async function fetchPaginatedGoalsAndProjects(
  teamAri: string,
  caller: TeamworkGraphCaller,
  usePersistedQueryKey = false
): Promise<{
  goals: Array<{ ari: string; name: string; status?: string; url?: string }>;
  projects: Array<{ ari: string; name: string; key?: string; url?: string }>;
}> {
  const goals: Array<{ ari: string; name: string; status?: string; url?: string }> = [];
  const projects: Array<{ ari: string; name: string; key?: string; url?: string }> = [];
  const seenGoals = new Set<string>();
  const seenProjects = new Set<string>();
  let after: string | null = null;

  for (let page = 0; page < TWG_MAX_PAGES; page += 1) {
    const res: Awaited<ReturnType<TeamworkGraphCaller['queryGraph']>> =
      await caller.queryGraph<TeamImpactGraphPayload>(
        CURATED_TEAM_IMPACT_QUERY,
        { teamAri, first: TWG_PAGE_SIZE, after },
        'QeelnoteCuratedTeamImpact',
        usePersistedQueryKey
          ? TWG_PERSISTED_QUERY_KEYS.TEAM_IMPACT_GOALS_PROJECTS
          : undefined
      );
    const data = res.data as TeamImpactGraphPayload | undefined;
    if (!res.ok || !data?.graph?.team) break;

    const team = data.graph.team;
    for (const edge of team.goals?.edges ?? []) {
      const g = edge?.node;
      if (g?.id && !seenGoals.has(g.id)) {
        seenGoals.add(g.id);
        goals.push({
          ari: g.id,
          name: g.name ?? g.id,
          status: g.status,
          url: g.url
        });
      }
    }

    for (const edge of team.projects?.edges ?? []) {
      const p = edge?.node;
      if (p?.id && !seenProjects.has(p.id)) {
        seenProjects.add(p.id);
        projects.push({
          ari: p.id,
          name: p.name ?? p.id,
          key: p.key,
          url: p.url
        });
      }
    }

    const goalNext = team.goals?.pageInfo?.hasNextPage
      ? team.goals.pageInfo.endCursor
      : null;
    const projNext = team.projects?.pageInfo?.hasNextPage
      ? team.projects.pageInfo.endCursor
      : null;
    const nextCursor = goalNext ?? projNext ?? null;
    if (nextCursor) {
      after = nextCursor;
    } else {
      break;
    }
  }

  return { goals, projects };
}

async function resolveLinkedWorkItems(
  decision: DecisionDTO,
  caller: TeamworkGraphCaller
): Promise<Array<{ ari: string; key: string; summary: string; status?: string; url?: string }>> {
  const workItemLinks = decision.links.filter((l) => l.targetType === 'work_item');
  if (workItemLinks.length === 0) return [];

  const aris = workItemLinks
    .map((l) => l.targetAri)
    .filter((a) => a.startsWith('ari:'))
    .slice(0, TWG_PAGE_SIZE);

  const itemsByKeyOrAri = new Map<
    string,
    { ari: string; key: string; summary: string; status?: string; url?: string }
  >();

  if (aris.length > 0) {
    const res = await caller.queryGraph<WorkItemsGraphPayload>(
      CURATED_WORK_ITEMS_BY_IDS_QUERY,
      { ids: aris },
      'QeelnoteCuratedWorkItems'
    );
    if (res.ok && Array.isArray(res.data?.graph?.workItems)) {
      for (const wi of res.data.graph.workItems) {
        if (wi?.id && wi.key) {
          itemsByKeyOrAri.set(wi.id, {
            ari: wi.id,
            key: wi.key,
            summary: wi.summary ?? wi.key,
            status: wi.status?.name,
            url: wi.url
          });
        }
      }
    }
  }

  // Enrich any unresolved work_item links via Jira REST asUser fallback (per docs/twg-queries.md)
  for (const link of workItemLinks) {
    if (itemsByKeyOrAri.has(link.targetAri)) continue;
    if (caller.fetchJiraIssueFallback) {
      const resolved = await caller.fetchJiraIssueFallback(
        link.targetLabel ?? link.targetAri
      );
      if (resolved) {
        itemsByKeyOrAri.set(link.targetAri, resolved);
        continue;
      }
    }
    itemsByKeyOrAri.set(link.targetAri, {
      ari: link.targetAri,
      key: link.targetLabel ?? link.targetAri,
      summary: link.targetLabel ?? 'Linked work item',
      url: link.targetUrl
    });
  }

  return Array.from(itemsByKeyOrAri.values());
}

export interface GraphContextDependencies {
  repo?: DecisionRepository;
  caller?: TeamworkGraphCaller;
  usePersistedQueries?: boolean;
}

export async function getDecisionContext(
  decisionId: string,
  deps: GraphContextDependencies = {}
): Promise<DecisionGraphContextDTO> {
  const repo = deps.repo ?? getDefaultRepository();
  const caller = deps.caller ?? new ForgeAsUserTeamworkGraphCaller();

  const decision = await repo.getDecisionById(decisionId);
  if (!decision) {
    throw new QeelnoteError('NOT_FOUND', `Decision '${decisionId}' not found.`);
  }

  try {
    const explicitTeamLink = decision.links.find((l) => l.targetType === 'team');
    let deciderTeam = explicitTeamLink
      ? {
          ari: explicitTeamLink.targetAri,
          name: explicitTeamLink.targetLabel ?? 'Team',
          url: explicitTeamLink.targetUrl
        }
      : await fetchPrimaryTeamForUser(decision.decidedByAccountId, caller);

    let teamMembers: DecisionGraphContextDTO['teamMembers'] = [];
    let goals: DecisionGraphContextDTO['goals'] = [];
    let projects: DecisionGraphContextDTO['projects'] = [];
    let deciderStillInTeam: boolean | undefined;

    if (deciderTeam?.ari) {
      const [memberResult, impactResult] = await Promise.all([
        fetchPaginatedTeamMembers(deciderTeam.ari, caller),
        fetchPaginatedGoalsAndProjects(
          deciderTeam.ari,
          caller,
          Boolean(deps.usePersistedQueries)
        )
      ]);

      if (memberResult.teamMeta) {
        deciderTeam = memberResult.teamMeta;
      }
      teamMembers = memberResult.members;
      if (teamMembers.length > 0) {
        deciderStillInTeam = teamMembers.some(
          (m) => m.accountId === decision.decidedByAccountId
        );
      }
      goals = impactResult.goals;
      projects = impactResult.projects;
    }

    // Include explicitly linked goals or projects not already in team impact
    for (const link of decision.links) {
      if (link.targetType === 'goal' && !goals.some((g) => g.ari === link.targetAri)) {
        goals.push({
          ari: link.targetAri,
          name: link.targetLabel ?? link.targetAri,
          url: link.targetUrl
        });
      }
      if (link.targetType === 'project' && !projects.some((p) => p.ari === link.targetAri)) {
        projects.push({
          ari: link.targetAri,
          name: link.targetLabel ?? link.targetAri,
          url: link.targetUrl
        });
      }
    }

    const workItems = await resolveLinkedWorkItems(decision, caller);

    const context: DecisionGraphContextDTO = {
      deciderTeam,
      teamMembers,
      goals,
      projects,
      workItems,
      deciderStillInTeam
    };

    // Evaluate TWG-informed staleness rules on view (goal_closed & decider_left_team)
    const staleness = evaluateDecisionStaleness({
      decision,
      graphContext: context
    });
    if (staleness.isStale && decision.status === 'active') {
      await repo.markDecisionStaleIfNeeded(decision.id, true);
    }

    return context;
  } catch (err) {
    if (err instanceof QeelnoteError) throw err;
    throw new QeelnoteError(
      'TWG_UNAVAILABLE',
      'Teamwork Graph context is temporarily unavailable.'
    );
  }
}

export async function suggestStakeholders(
  input: SuggestStakeholdersInput,
  actorAccountId: string,
  deps: GraphContextDependencies = {}
): Promise<SuggestStakeholdersOutput> {
  const caller = deps.caller ?? new ForgeAsUserTeamworkGraphCaller();
  const targetAccountId = input.deciderAccountId?.trim() || actorAccountId;

  if (!targetAccountId) {
    return { members: [] };
  }

  try {
    const primaryTeam = await fetchPrimaryTeamForUser(targetAccountId, caller);
    if (!primaryTeam) {
      return { members: [] };
    }

    const { teamMeta, members } = await fetchPaginatedTeamMembers(primaryTeam.ari, caller);
    const queryFilter = input.query?.trim().toLowerCase();
    const filtered = queryFilter
      ? members.filter(
          (m) =>
            m.displayName.toLowerCase().includes(queryFilter) ||
            m.accountId.toLowerCase().includes(queryFilter)
        )
      : members;

    const resolvedTeam = teamMeta ?? primaryTeam;
    return {
      team: { ari: resolvedTeam.ari, name: resolvedTeam.name },
      members: filtered
    };
  } catch {
    throw new QeelnoteError(
      'TWG_UNAVAILABLE',
      'Unable to load stakeholder suggestions from Teamwork Graph.'
    );
  }
}
