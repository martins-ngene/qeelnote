# Qeelnote: Data Model

```mermaid
erDiagram
  DECISION ||--o{ SOURCE : "comes from"
  DECISION ||--o{ LINK : affects
  DECISION ||--o{ STAKEHOLDER : involves
  DECISION ||--o{ HISTORY : logs
  DECISION }o--|| TOPIC : "grouped by"
  SUGGESTION |o--o| DECISION : "confirmed as"
  CONFLICT }o--|| DECISION : "decision A"
  CONFLICT }o--|| DECISION : "decision B"
```

| Record | What it is | Main fields |
|---|---|---|
| Decision | The core record, numbered `QN-1`, `QN-2` and so on | title, statement, rationale, alternatives, status, who decided, when, review date, topic |
| Source | Where the decision came from | type, link, quote, page version |
| Link | What the decision affects | work item, goal, project, page or team |
| Stakeholder | Someone involved | person, role (decider, consulted, informed) |
| History | Each change to a decision | person, action, old and new status, note, time |
| Suggestion | A possible decision found by the scanner | statement, quote, source, confidence, status |
| Conflict | Two decisions that may disagree | both decisions, reason, severity, status, who settled it |
| Topic | A group of decisions | name, keywords |

## Decision status

```mermaid
stateDiagram-v2
  [*] --> proposed: logged from Rovo Chat
  [*] --> active: recorded or confirmed by a person
  proposed --> active: a person confirms
  active --> stale: a review rule applies
  stale --> active: a person reviews it
  active --> superseded: replaced
  active --> reversed: reversed
  stale --> superseded: replaced
  stale --> reversed: reversed
```

Only a person can make a proposed decision active, or clear a stale one.

## Storage

- **Forge KVS** is the main store. The app reads and writes everything there: decisions, suggestions, conflicts, settings, scan positions and AI budget.
- **Forge SQL** keeps a copy of each decision and its sources. If the database isn't available, the app carries on with KVS. The other tables in `src/registry/sql-schema.ts` are created but not used yet.
