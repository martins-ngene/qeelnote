# Qeelnote: Teamwork Graph

Qeelnote reads from the Teamwork Graph to show who and what a decision touches. The code is in `src/graph/context.ts`.

## What it reads

| Purpose | Query | Where it shows |
|---|---|---|
| The team of the person who decided | User to teams | Decision detail |
| People on that team | Team to members | Decision detail, and suggested people when recording a decision |
| The team's goals and projects | Team to goals and projects | **Impact** in the decision detail |
| Linked work items | Work items by ID, with Jira as a fallback | Decision detail |
| Whether the person is still on the team | Team members | Review rules |

## Rules the code follows

1. Queries always run as the signed-in user, never as the app.
2. They run only when someone opens a decision, records one or asks the agent. The scanner never uses the graph.
3. The app sends curated GraphQL queries, never raw Cypher.
4. Results come 25 rows per page, up to four pages.
5. If the graph can't be reached, the decision still opens and only its graph details are missing.

`scripts/register-persisted-queries.ts` describes two persisted queries. They aren't registered, and the app uses the curated queries instead.

## Writing to the graph: switched off

`src/graph/connector.ts` can publish confirmed decisions as documents, so that Atlassian search and Rovo could find them. It isn't active: the `graph:connector` module is commented out in `manifest.yml`, because it needs early access from Atlassian. When the connector isn't available, confirming a decision works as normal and nothing is published.

To turn it on, get early access, enable the module in `manifest.yml`, then deploy the app and upgrade its installation.

## Scopes

`read:graph:user:atlassian`, `read:graph:team:atlassian`, `read:graph:goal:atlassian`, `read:graph:project:atlassian`, `read:graph:project:jira`, `read:graph:issue:jira`, `read:graph:page:confluence`.
