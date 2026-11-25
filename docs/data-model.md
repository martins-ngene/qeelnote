# Qeelnote: Data Model

![data model](diagrams/qeelnote-3-data-model.png)



| Entity | Purpose | Key fields |
|---|---|---|
| Decision | The core record | id (QN-n), title, statement, rationale, alternatives, status, decider, decided_on, review_on, topic, supersedes |
| DecisionSource | Evidence for the decision | type, url, excerpt, content_version |
| DecisionLink | What the decision affects | target_type (work_item, goal, project, page, team), target_ari, relation |
| Stakeholder | People involved | account_id, role (decider, consulted, informed) |
| Suggestion | Candidate found by the scanner | source_url, excerpt, confidence, status |
| ConflictFlag | Possible contradiction | decision_a, decision_b, reason, status |
| Topic | Grouping | name, keywords |

**Decision status machine:**

```
 proposed --confirm--> active --supersede--> superseded
                         |  --reverse-->    reversed
                         |  --rules-->      stale --review--> active
```

**Storage:** Forge SQL for decisions, links and flags (search + filters); KVS for settings and scanner cursors (last scan time per space). Confirm Forge SQL availability and limits in M0.

---

