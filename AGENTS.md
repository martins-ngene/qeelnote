# AGENTS.md: Qeelnote

Read this file first in every agent session. Then read the docs it points to before writing code.

## Product in one paragraph
**Qeelnote**: The wise memory of every decision your team makes. Built on Atlassian Forge for Codegeist 2026 (Apps for Business Teams; bonus: Best apps with Teamwork Graph integration (+ Best Agents)). Full plan: [docs/PLAN.md](docs/PLAN.md).

## Read before coding
- [docs/forge-facts.md](docs/forge-facts.md): platform facts and spike results (**mandatory**)
- [docs/data-contract.md](docs/data-contract.md): resolver and action schemas
- [docs/data-model.md](docs/data-model.md): entities and status machines
- [docs/extraction-spec.md](docs/extraction-spec.md)
- [docs/twg-queries.md](docs/twg-queries.md)
- [docs/design-spec.md](docs/design-spec.md) and [docs/screens.md](docs/screens.md): for UI work

## Tooling
- Connect to the **Forge MCP Server**: `https://mcp.atlassian.com/v1/forge/mcp`. Use it for any question about modules, manifest syntax, scopes or APIs. Never guess module names.
- Commands: `forge lint`, `forge deploy`, `forge install --upgrade`, `forge tunnel` (fill in the test command once the project is created).

## Folder ownership (lanes)
Agents change files only in their lane's folder (plus tests). `manifest.yml` and `docs/*` are edited by humans only.

| Folder | Purpose |
|---|---|
| `src/registry/` | Lane A: decision repositories, resolvers, status machine |
| `src/scanner/` | Lane B: scheduled scan, cursors, chunking, pre-filter (REST asApp, never TWG) |
| `src/extract/` | Lane B: LLM extraction consumer |
| `src/graph/` | Lane C: Teamwork Graph query wrappers (asUser) + graph:connector |
| `src/rovo/` | Lane D: Ask Qeelnote agent actions |
| `static/register-ui/` | Lane E: Register, Detail, Inbox, Conflicts, Settings |
| `static/byline-ui/` | Lane E: Confluence byline item + Record modal |
| `static/panel-ui/` | Lane E: Jira issue panel |
| `site/` | Lane F: qeelnote.xyz landing + docs |
| `scripts/` | Seed scripts (Northwind Travel) |


**Rule:** agents write the code, humans own the decisions and the review.

## What agents do and what humans keep

| Delegate to agents | Keep with humans |
|---|---|
| Scaffolding + manifest entries from spec | Scopes and permissions |
| SQL schema + repositories | Extraction prompt wording and thresholds |
| Scanner cursor logic, chunking, regex pre-filter | Rovo agent instructions (tone, refusal rules) |
| Resolvers from the data contract | Conflict resolution UX decisions |
| UI components from DS specs | Final copy and visual polish |
| Seed script + Northwind Travel content skeleton | Realistic demo content review |
| Unit tests (status machine, staleness rules, pre-filter) | Persisted query design + registration |
| Digest page generator | Connector data mapping + ACL decisions |


## Review gates

- [ ] Scopes are minimal; TWG scopes match only the object types used
- [ ] No TWG calls in the scanner or any scheduled/async path
- [ ] No raw Cypher anywhere (`grep -r "cypherQuery"` returns nothing)
- [ ] Nothing becomes a Decision without a human confirm action
- [ ] LLM output always parsed against a schema; failures handled
- [ ] Budget guard tested
- [ ] Source excerpts are stored with page version (so evidence doesn't drift)
- [ ] UI states complete; no mock data in production

## Known agent pitfalls

- Calling the Teamwork Graph from the scheduled scanner. It fails because it can't run as the app.
- Sending raw Cypher. It is rejected for new apps.
- Sending whole Confluence pages to the LLM. Cost explodes. Send the diff and pre-filtered chunks only.
- Trusting LLM JSON without validation.
- Made-up Confluence module names. Check with the Forge MCP Server.
- Building a "demo mode" with fake suggestions. Judges penalise hardcoded demos.

---

