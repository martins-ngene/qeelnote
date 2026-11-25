# Forge & Atlassian platform facts

Verified against Atlassian developer docs on Nov 25, 2026. **Add every spike result from M0 here.** Agents must read this before writing Forge code.

**Important platform facts (checked Nov 25, 2026):**

- The Teamwork Graph API is GraphQL, read-only, and in Preview. It **always runs as the current user**. In the backend use `api.asUser().requestTeamworkGraph()`; in the UI use `requestTeamworkGraph()` from `@forge/bridge`.
- **Therefore:** the scheduled scanner uses Confluence and Jira REST as the app. Teamwork Graph context is loaded when a user views a decision or asks the agent.
- New apps can't send raw Cypher. Use **curated queries** (no registration, at most 25 rows per page) or **persisted Cypher queries** (registered ahead of time, called by key with parameters).
- Teamwork Graph scopes follow `read:graph:<object>:<product>`.
- The `graph:connector` module (SDK `@forge/teamwork-graph`) is in EAP. Connector data is pushed in bulk with permissions/ACLs. Data ingested this way may **not** be queryable through the Teamwork Graph API, but can appear in Atlassian experiences such as search. Confirm in M0.
- Forge LLMs aren't enabled by default and have no free credits. Indicative costs per 1M tokens: Haiku 4.5 $1 in / $5 out; Sonnet 4.5 $3 / $15.


## Spike results (fill in during M0)

| Spike | Result | Date | Who |
|---|---|---|---|
| | | | |
