# Qeelnote: Screens & UX

![screens](diagrams/qeelnote-4-screens.png)



| Screen | Module | Key elements | Priority |
|---|---|---|---|
| S1 Decision Register | confluence:globalPage | Search bar, filter chips, list/timeline toggle, status pills, "Record decision" button | Must |
| S2 Decision Detail | in S1 | Statement (large), rationale, alternatives, decider + team, sources with excerpts, "Impact" (goals, projects, work items from TWG), history | Must |
| S3 Suggestions Inbox | in S1 | Cards: excerpt with highlighted sentence, source, confidence, Confirm / Edit / Dismiss | Must |
| S4 Conflicts & Stale | in S1 | Side-by-side compare, reason, Resolve (supersede / scope / dismiss) | Must (conflicts) / Should (stale) |
| S5 Byline item | confluence:contentBylineItem | "3 decisions · 1 suggested" → popover list | Must |
| S6 Record Decision modal | from S1, S5, S7 | Guided form; template picker; topic autocomplete; stakeholder suggestions from TWG | Must |
| S7 Jira Issue Panel | jira:issuePanel | Decisions that affect this work item + record button | Must |
| S8 Settings | in S1 | Scan scope, frequency, review cadence, LLM budget meter | Must |
| Rovo | rovo:agent | Answers with decision cards and links | Must |

**Design principles (business users, not developers):**

- Plain language everywhere. "Decision", not "record" or "entity".
- The decision statement is the hero. Everything else supports it.
- Sources are always one click away. Trust comes from showing where something came from.
- AI suggestions are clearly labelled and never look like confirmed decisions.
- Calm, document-like layout; Atlassian Design System tokens; light and dark themes.

---

