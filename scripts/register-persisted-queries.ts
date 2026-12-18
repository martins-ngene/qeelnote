/**
 * Persisted Teamwork Graph Query Definitions (M0 Spike 2 Helper)
 *
 * Per docs/forge-facts.md:
 * - New Forge apps cannot send ad-hoc graph traversal strings at runtime.
 * - Curated GraphQL queries work out-of-the-box (`src/graph/context.ts`).
 * - When deeper multi-hop persisted queries are registered ahead of time with Atlassian,
 *   they are invoked ONLY by their registered key (`TWG_PERSISTED_QUERY_KEYS`) via
 *   `api.asUser().requestTeamworkGraph(...)`.
 */

import {
  CURATED_TEAM_IMPACT_QUERY,
  CURATED_WORK_ITEMS_BY_IDS_QUERY,
  TWG_PERSISTED_QUERY_KEYS
} from '../src/graph/context.js';

export interface PersistedQueryRegistrationSpec {
  key: string;
  description: string;
  requiredScopes: string[];
  graphqlDocument: string;
}

export const PERSISTED_QUERY_SPECS: readonly PersistedQueryRegistrationSpec[] = [
  {
    key: TWG_PERSISTED_QUERY_KEYS.TEAM_IMPACT_GOALS_PROJECTS,
    description:
      'Resolves Townsquare goals and Atlassian/Jira projects owned by or linked to a decision-maker team.',
    requiredScopes: [
      'read:graph:team:atlassian',
      'read:graph:goal:atlassian',
      'read:graph:project:atlassian',
      'read:graph:project:jira'
    ],
    graphqlDocument: CURATED_TEAM_IMPACT_QUERY.trim()
  },
  {
    key: TWG_PERSISTED_QUERY_KEYS.TEAM_LINKED_WORK_ITEMS,
    description:
      'Resolves Jira work item summaries and statuses linked to a decision record.',
    requiredScopes: ['read:graph:issue:jira'],
    graphqlDocument: CURATED_WORK_ITEMS_BY_IDS_QUERY.trim()
  }
];

export function formatPersistedQuerySpecs(): string {
  return JSON.stringify(PERSISTED_QUERY_SPECS, null, 2);
}

const isDirectRun =
  process.argv[1] && process.argv[1].endsWith('register-persisted-queries.ts');

if (isDirectRun) {
  process.stdout.write(`${formatPersistedQuerySpecs()}\n`);
}
