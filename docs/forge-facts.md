# Forge and Atlassian Platform Facts

Platform rules that shaped Qeelnote, checked against Atlassian's developer documentation on Nov 25, 2026. Read this before changing Forge code, and check the current documentation too, because Preview features change.

## Platform rules

- The Teamwork Graph API is GraphQL, read-only and in Preview. It **always runs as the current user**.
- New apps can't send raw Cypher. Use curated queries, or persisted queries registered ahead of time.
- Curated queries return at most 25 rows per page.
- Teamwork Graph scopes follow `read:graph:<object>:<product>`.
- The `graph:connector` module, which writes to the graph, is in Atlassian's early access program.
- Forge LLMs have to be enabled for an app, and their use is billed.

## What this means in Qeelnote

| Rule | How the app handles it |
|---|---|
| Graph queries run as the user | The scanner uses Confluence and Jira REST as the app. The graph is read only when a person opens something |
| AI calls take time | They run from a queue, outside the page request |
| AI use is billed | A cheap text filter runs first, and there is a daily token limit |
| The connector needs early access | The module is commented out, and the app works without it |

## Current setup

| Item | State |
|---|---|
| Forge LLMs | In use, for extraction and conflict checks |
| Forge KVS | In use. It is the main store |
| Forge SQL | In use, as a copy of decisions and sources |
| `graph:connector` | Switched off |
| Persisted Teamwork Graph queries | Not registered. Curated queries are used |
