# Qeelnote: Product & Build Plan

**The wise memory of every decision your team makes.**

*Qeel* comes from Aqeel (عقيل): wise, intelligent, rational.

| Item | Detail |
|---|---|
| Hackathon | Atlassian Codegeist 2026 (codegeist2026.devpost.com) |
| Category | Apps for Business Teams |
| Bonus prize target | Best apps with Teamwork Graph integration (primary). Also enter: Best Agents |
| Domain | qeelnote.xyz |
| Platform | Atlassian Forge (Runs on Atlassian), Confluence + Jira + Rovo + Teamwork Graph |
| Team | Backend Lead (BE), Frontend Engineer (FE), Designer (DS), plus coding agents |
| Hard deadline | Dec 22, 2026, 12:00 PM PT (9:00 PM WAT). No edits after this. |
| Pronunciation | "KEEL-note" (put this on the landing page and in the video) |
| Document status | v1.0, Nov 25, 2026 |

**Google Docs:** the same file pastes into Google Docs. turn on Tools → Preferences → "Enable Markdown", then use Edit → "Paste from Markdown". Diagrams are in docs/diagrams/.

---

## 1. The Problem

Every team makes dozens of decisions a week: in meetings, Confluence pages, Jira comments and chats. Almost none of them are recorded as decisions.

What happens as a result:

- **The same question gets argued again.** "Why did we choose Paystack over Stripe?" comes up every quarter, because nobody can find the answer.
- **Decisions contradict each other.** Marketing decides "no discounts in Q1". Sales decides "20% for annual deals". Nobody notices until a customer does.
- **Context leaves with people.** When someone leaves or changes teams, the reasons behind their decisions go with them.
- **Onboarding is slow.** New hires learn decisions by making the old mistakes.

This affects every business function: marketing, sales, HR, finance, legal and operations, not just engineering.

## 2. The Solution

Qeelnote finds, records and connects decisions across Confluence and Jira, then lets anyone ask why something was decided.

1. **Capture:** a one-click "Record decision" on any Confluence page or Jira work item, plus a Rovo action to log one from chat.
2. **Discover:** a scanner reads recently updated pages and comments and suggests decisions it finds ("We will drop the free tier from Feb 1"). A human always confirms; nothing is recorded automatically.
3. **Connect:** each decision is linked to the people, teams, goals, projects and work items it affects, using the **Teamwork Graph**.
4. **Protect:** Qeelnote flags decisions that contradict each other and decisions that have gone stale (review date passed, goal closed, decision-maker left the team).
5. **Answer:** the "Ask Qeelnote" Rovo agent answers "why" questions with citations to the decision record and its source.
6. **Feed the graph:** confirmed decisions are pushed into the Teamwork Graph through a connector, so Atlassian search and Rovo can find them too.

**One-line pitch for judges:** "Qeelnote gives your organisation a memory for its decisions: every one captured, connected through the Teamwork Graph, and answerable in Rovo."

## 3. Target Users

| Persona | Pain | What Qeelnote gives them |
|---|---|---|
| Ops / program manager | Chasing who decided what | One searchable register with owners and rationale |
| Marketing / sales lead | Contradictory policies across teams | Conflict flags before customers see them |
| HR / People partner | Policy decisions lost in old pages | Decisions with review dates and history |
| Finance / legal | Needs proof of when and why something was approved | Source excerpts, decider, date, version |
| New hire | "Why is it like this?" | Ask Qeelnote in Rovo, with sources |

**Demo world:** "Northwind Travel", a fictional 60-person travel company with Marketing, Sales, Ops and Finance spaces.

## 4. Why This Wins

| Judging criterion (20% each) | How Qeelnote scores |
|---|---|
| Technological implementation | Real extraction pipeline, human-in-the-loop inbox, TWG curated and persisted queries, a TWG connector pushing data, a Rovo agent with actions |
| Design | Calm, document-like UX that suits business users; strong empty states and onboarding |
| Potential impact | Every team in every company has this problem |
| Innovation | Decisions as first-class objects in the Teamwork Graph; contradiction detection |
| Presentation | The "two teams contradict each other" moment is easy to show and immediately understood |

**Fit with the theme:** the event page describes the Teamwork Graph as connecting "goals, work, people, decisions, and outcomes". Qeelnote is the app that makes the *decisions* part real.

---

## 5. Architecture

![qeelnote-1-architecture.png](diagrams/qeelnote-1-architecture.png)

**Simplified text version:**

```
 Confluence pages / Jira comments / Rovo chat
     |                 |                 |
  scheduled scan    "Record decision"   "log decision" action
  (asApp REST)        (byline/panel)      (Rovo agent)
     v                 |                 |
  Extractor (Forge LLM, Haiku)           |
     v                 |                 |
  Suggestions inbox --confirm--> Decision registry <--+
                                    |        |
                     Conflict & staleness   Context builder
                         checker            (Teamwork Graph, asUser)
                                    |
                      Forge SQL / KVS  --> TWG connector (push decisions)
                                    |
             Register UI / Detail UI / Ask Qeelnote (Rovo) / Weekly digest page
```

### 5.1 Forge modules (planned manifest)

| Module | Key | Purpose |
|---|---|---|
| `confluence:globalPage` | `decision-register` | S1 Register, S3 Inbox, S4 Conflicts, S8 Settings |
| `confluence:contentBylineItem` | `page-decisions` | S5 "3 decisions on this page" + record button |
| `jira:issuePanel` | `issue-decisions` | S7 Decisions affecting this work item |
| `rovo:agent` | `ask-qeelnote` | Answers "why" questions, finds decisions, logs new ones |
| `action` | `search-decisions` | Rovo action: search by topic, team, date |
| `action` | `get-decision` | Rovo action: full record with sources |
| `action` | `log-decision` | Rovo action: create a proposed decision from chat |
| `scheduledTrigger` | `scan-recent-content` | Periodic scan of recently updated pages and comments (asApp) |
| `trigger` (product events) | `on-page-updated` | Optional: scan a page soon after it is published |
| `consumer` / async events | `extract-queue` | Runs LLM extraction outside the request path |
| `graph:connector` | `decisions-connector` | Pushes confirmed decisions into the Teamwork Graph (EAP, see spikes) |
| `llm` (Forge LLMs) | — | Extraction + conflict check, Haiku by default |

**Important platform facts (checked Nov 25, 2026):**

- The Teamwork Graph API is GraphQL, read-only, and in Preview. It **always runs as the current user**. In the backend use `api.asUser().requestTeamworkGraph()`; in the UI use `requestTeamworkGraph()` from `@forge/bridge`.
- **Therefore:** the scheduled scanner uses Confluence and Jira REST as the app. Teamwork Graph context is loaded when a user views a decision or asks the agent.
- New apps can't send raw Cypher. Use **curated queries** (no registration, at most 25 rows per page) or **persisted Cypher queries** (registered ahead of time, called by key with parameters).
- Teamwork Graph scopes follow `read:graph:<object>:<product>`.
- The `graph:connector` module (SDK `@forge/teamwork-graph`) is in EAP. Connector data is pushed in bulk with permissions/ACLs. Data ingested this way may **not** be queryable through the Teamwork Graph API, but can appear in Atlassian experiences such as search. Confirm in M0.
- Forge LLMs aren't enabled by default and have no free credits. Indicative costs per 1M tokens: Haiku 4.5 $1 in / $5 out; Sonnet 4.5 $3 / $15.

### 5.2 Teamwork Graph usage (bonus-prize core)

| Use | Direction | How | Where it shows |
|---|---|---|---|
| Who decided and their team | Read | Curated query (user → team) | Decision Detail, register filters |
| Team members to notify about a decision | Read | Curated query (team members) | Stakeholder suggestions |
| Goals and projects a decision affects | Read | Curated or persisted query (team → goals/projects) | "Impact" section of Detail |
| Work items linked to a decision | Read | Curated or persisted query + Jira REST | Issue panel, Detail |
| Staleness: decider left the team | Read | Team membership check on view | Stale flag |
| Decisions as graph objects | **Write** | `graph:connector` | Atlassian search, Rovo |

The demo must show both reading **and** writing. That is the strongest case for the Teamwork Graph prize.

### 5.3 Extraction & conflict logic

**Extraction (Forge LLM, Haiku):**

- Input: changed sections of a page or comment (diff since last scan), at most ~3,000 tokens per chunk.
- Output (strict JSON): `[{statement, decidedBy?, decidedOn?, rationale?, confidence, excerpt}]`.
- Keep a candidate only if confidence is 0.7 or more and the statement contains a commitment ("we will", "decided", "agreed", "going with", "approved").
- Cheap pre-filter before any LLM call: regex for decision language. Pages with no matches are skipped. This keeps cost low.

**Conflict check:**

1. Candidate pairs: same topic (keyword overlap) or same linked goal/project, and both active.
2. LLM prompt (Haiku): "Do these two decisions conflict? Answer JSON {conflict: bool, reason, severity}".
3. Open a ConflictFlag only if `conflict=true`. A human resolves it: supersede, scope (both valid in different contexts), or dismiss.

**Staleness rules (no LLM):** review date passed; linked goal completed or archived; decider no longer in the owning team; superseding decision exists but the old one is still marked active.

**Budget guard:** daily LLM token budget in settings (default enough for about 500 extraction calls); scanner pauses and shows a banner when reached.

---

## 6. Features

### 6.1 Must-have (MVP)

| ID | Feature | Description | Owner |
|---|---|---|---|
| F1 | Decision record | Title, statement, rationale, alternatives, decider, date, status, review date, topic, sources, links | BE |
| F2 | Record from Confluence | Byline item → modal pre-filled with selected text, page link as source | FE + DS |
| F3 | Record from Jira | Issue panel → modal; the work item is linked automatically | FE |
| F4 | Decision Register | Searchable list; filters (team, status, topic, date); timeline view | FE + DS |
| F5 | Decision Detail | Full record, sources with excerpts, history, Teamwork Graph context (people, team, goals, work) | FE + BE |
| F6 | Scanner + extractor | Scheduled scan of configured spaces/projects → suggestions | BE |
| F7 | Suggestions Inbox | Confirm / edit / dismiss; bulk dismiss; confidence shown | FE + DS |
| F8 | Ask Qeelnote agent | Rovo agent + 3 actions; answers with decision ID, source link, decider | BE |
| F9 | Conflict detection | Flags + side-by-side compare + resolve | BE + FE |
| F10 | TWG context | Read queries in 5.2 shown in Detail | BE |
| F11 | Settings | Spaces and projects to scan, scan frequency, review cadence, LLM budget | FE |

### 6.2 Should-have (after M3)

| ID | Feature | Description |
|---|---|---|
| F12 | TWG connector | Push confirmed decisions into the Teamwork Graph |
| F13 | Staleness detection | Rules in 5.3; "Stale" tab |
| F14 | Weekly digest | Auto-created Confluence page per space: new, superseded, stale, open conflicts |
| F15 | Supersede chain | "QN-12 replaces QN-4" with visual history |
| F16 | Decision templates | Pricing, policy (HR), vendor choice, hiring, legal, each with suggested fields |

### 6.3 Stretch

- "Decision health" score per space.
- Loom meeting transcripts as a source (TWG has Loom objects; check access).
- Export the register to CSV.

### 6.4 Out of scope

- Fully automatic decision creation without human confirmation (accuracy and trust risk).
- Calling the Teamwork Graph from scheduled jobs.
- Editing source pages (Qeelnote only reads and links).

---

## 7. Main User Flow

![qeelnote-2-flow.png](diagrams/qeelnote-2-flow.png)

**Steps in words:**

1. Ada (Marketing lead) publishes "Q1 pricing sync" notes in Confluence.
2. The scanner finds the updated page, skips paragraphs with no decision language, and sends the rest to the extractor.
3. The extractor finds "We will drop the free tier from Feb 1" (confidence 0.86).
4. A suggestion appears in the inbox, and the byline on the page shows "1 suggested decision".
5. Ada confirms it, adds the rationale and the alternatives that were considered. It is saved as QN-12.
6. The conflict checker finds QN-4 from Sales, "Keep a free tier for NGOs", and flags it.
7. Ada marks QN-4 as partially superseded (scoped: NGOs keep free access).
8. QN-12 is pushed into the Teamwork Graph.
9. Weeks later, Ben (new hire) asks in Rovo: "Why did we drop the free tier?" Ask Qeelnote answers with QN-12, the source page, Ada as the decider, and the NGO exception.

---

## 8. Data Model

![qeelnote-3-data-model.png](diagrams/qeelnote-3-data-model.png)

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

## 9. Screens & UX (for DS and FE)

![qeelnote-4-screens.png](diagrams/qeelnote-4-screens.png)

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

## 10. Roles & Responsibilities

| Area | Backend Lead (BE) | Frontend Engineer (FE) | Designer (DS) |
|---|---|---|---|
| Architecture & manifest | Owns | Reviews | — |
| Scanner, extractor, conflict checker | Owns | — | — |
| TWG queries, persisted query registration, connector | Owns | Consumes | — |
| Rovo agent prompt + actions | Owns | — | Reviews tone |
| Data contract | Co-owns | Co-owns | Reviews UI naming |
| Custom UI (Register, Detail, Inbox, modal, panels) | Reviews | Owns | Reviews quality |
| Design system, templates, copy | — | Reviews feasibility | Owns |
| Demo world (Northwind Travel content) | Seed script | Helps | Writes realistic page content |
| Landing page qeelnote.xyz | Deploys | Builds | Designs |
| Video | Technical parts | UI parts | Storyboard + edit |
| Devpost | Owns | Reviews | Visuals |

**Working agreements:** as in Wardqueue: one repo, lanes per folder, daily 15-minute sync, contract changes recorded first.

---

## 11. Agent Delegation Plan

**Rule:** agents write the code, humans own the decisions and the review.

### 11.1 What agents do and what humans keep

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

### 11.2 Context files every agent reads first

| File | Contents |
|---|---|
| `AGENTS.md` (+ `CLAUDE.md` → it) | Product summary, lanes, rules, never-do list, run/deploy/test commands |
| `docs/data-contract.md` | Every resolver and action with schemas |
| `docs/data-model.md` | Section 8 |
| `docs/extraction-spec.md` | Section 5.3 prompts, thresholds, JSON schemas, budget rules |
| `docs/twg-queries.md` | Each TWG query: curated field or persisted key, parameters, scopes, sample response |
| `docs/design-spec.md` | DS tokens, components, screens, states |
| `docs/forge-facts.md` | Section 5.1 facts + spike results |

**Connect every coding agent to the Forge MCP Server** (`https://mcp.atlassian.com/v1/forge/mcp`).

### 11.3 Parallel lanes

| Lane | Folder | Human owner | Agent tasks |
|---|---|---|---|
| A: Registry + API | `src/registry/` | BE | Repositories, resolvers, status machine |
| B: Scanner + extraction | `src/scanner/`, `src/extract/` | BE | Cursors, chunking, pre-filter, LLM calls, async consumer |
| C: Graph | `src/graph/` | BE | TWG query wrappers, connector |
| D: Rovo | `src/rovo/` | BE | Agent actions |
| E: UI | `static/register-ui/`, `static/byline-ui/`, `static/panel-ui/` | FE | Screens and modal |
| F: Landing | `site/` | FE/DS | Landing + docs |

### 11.4 Ready-to-use prompts

**Prompt: Scanner (Lane B)**

```
Read AGENTS.md, docs/extraction-spec.md, docs/forge-facts.md.
Implement src/scanner/scan.ts for the scheduledTrigger `scan-recent-content`.
- For each configured space/project, read the cursor (last scan time) from KVS.
- Fetch pages/comments updated since the cursor via REST as the app (NOT Teamwork Graph).
- Split into chunks <= 3,000 tokens; apply the regex pre-filter from the spec;
  enqueue only matching chunks to the async consumer `extract-queue`.
- Update the cursor only after enqueueing succeeds. Respect the daily LLM budget.
Tests: cursor handling, pre-filter true/false cases, budget stop.
```

**Prompt: Extractor (Lane B)**

```
Implement src/extract/extract.ts (async consumer).
Call Forge LLM (Haiku) with the prompt in docs/extraction-spec.md.
Parse STRICT JSON; on parse failure retry once with a repair instruction, then drop.
Keep candidates with confidence >= 0.7 and commitment language; dedupe against existing
suggestions and decisions by normalized statement hash. Save Suggestion rows.
Log token usage per call to the budget counter.
```

**Prompt: TWG context (Lane C)**

```
Read docs/twg-queries.md and docs/forge-facts.md.
Implement src/graph/context.ts: getDecisionContext(decisionId) returning
{deciderTeam, teamMembers, goals, projects, workItems}.
Use ONLY curated query fields or persisted query keys listed in the doc,
called via api.asUser().requestTeamworkGraph(). Never send raw Cypher.
Handle pagination (max 25 per page) and empty/permission-denied results gracefully.
```

**Prompt: Decision Detail screen (Lane E)**

```
Read docs/design-spec.md (S2) and docs/data-contract.md.
Build Decision Detail in static/register-ui with Atlassian Design System components.
Sections: statement, rationale, alternatives, decider+team, sources (excerpt + link),
impact (goals/projects/work items), history. Loading skeletons per section,
empty states, error state. TWG sections load independently (they can be slow).
```

### 11.5 Review gates

- [ ] Scopes are minimal; TWG scopes match only the object types used
- [ ] No TWG calls in the scanner or any scheduled/async path
- [ ] No raw Cypher anywhere (`grep -r "cypherQuery"` returns nothing)
- [ ] Nothing becomes a Decision without a human confirm action
- [ ] LLM output always parsed against a schema; failures handled
- [ ] Budget guard tested
- [ ] Source excerpts are stored with page version (so evidence doesn't drift)
- [ ] UI states complete; no mock data in production

### 11.6 Known agent pitfalls

- Calling the Teamwork Graph from the scheduled scanner. It fails because it can't run as the app.
- Sending raw Cypher. It is rejected for new apps.
- Sending whole Confluence pages to the LLM. Cost explodes. Send the diff and pre-filtered chunks only.
- Trusting LLM JSON without validation.
- Made-up Confluence module names. Check with the Forge MCP Server.
- Building a "demo mode" with fake suggestions. Judges penalise hardcoded demos.

---

## 12. Milestones

Team members set their own target dates. A milestone is done only when every exit criterion is ticked.

![qeelnote-5-milestones.png](diagrams/qeelnote-5-milestones.png)

### M0: Setup, spikes & shared foundation

- **Owners:** All
- **Depends on:** nothing
- **Target date:** ________

**Exit criteria:**

- [ ] Dev site with Confluence + Jira; Northwind Travel spaces created (Marketing, Sales, Ops, Finance)
- [ ] Forge app deployed with a byline item and a Rovo agent saying hello
- [ ] Spike 1: TWG curated queries return the user's team, team members and goals from a resolver (asUser)
- [ ] Spike 2: register one persisted Cypher query (for example team → projects → work items); note the propagation delay in `docs/forge-facts.md`
- [ ] Spike 3: `graph:connector` EAP access: can we push a custom object? Is it visible in search? If no access, fallback decided
- [ ] Spike 4: Forge LLM enabled on the app; one Haiku call works; cost recorded
- [ ] Repo, lanes, `AGENTS.md`, docs skeletons; agents connected to the Forge MCP Server
- [ ] qeelnote.xyz purchased; DNS on Cloudflare

### M1: Registry, capture & data contract

- **Owners:** BE (lead), FE (contract review)
- **Depends on:** M0
- **Target date:** ________

**Exit criteria:**

- [ ] `docs/data-contract.md` v1 frozen and signed off by FE
- [ ] Decision CRUD + status machine + sources + links, with tests
- [ ] Rovo actions `search-decisions`, `get-decision`, `log-decision` working
- [ ] Scanner + extractor produce suggestions on seeded content
- [ ] Seed script creates Northwind content with at least 10 real decisions hidden in pages and 1 planted contradiction

### M2: Core UI

- **Owners:** DS (M2a), FE (M2b)
- **Depends on:** M0 for design; M1's contract for build
- **Target date (design):** ________   **Target date (build):** ________

**Exit criteria:**

- [ ] DS: S1, S2, S3, S5, S6, S7 designed with all states; templates designed
- [ ] FE: Register, Detail, Inbox, Record modal, byline item, issue panel working against real resolvers
- [ ] Accessibility pass

### M3: End-to-end working flow (the most important milestone)

- **Owners:** All
- **Depends on:** M1 + M2
- **Target date:** ________

**Exit criteria:**

- [ ] Publish a page → scanner suggests a decision → confirm in inbox → appears in register and byline
- [ ] Record a decision from a Jira work item → visible in the issue panel
- [ ] Ask Qeelnote answers a "why" question with the decision ID, source link and decider
- [ ] Planted contradiction is flagged and resolvable
- [ ] Rough demo recording as a safety net

### M4: Teamwork Graph depth (bonus) & differentiators

- **Owners:** BE + FE
- **Depends on:** M3
- **Target date:** ________

**Exit criteria:**

- [ ] Decision Detail shows TWG context: decider's team, stakeholders, goals and projects, work items
- [ ] Stakeholder suggestions in the Record modal come from TWG
- [ ] TWG connector pushes confirmed decisions (or the fallback is documented and the read-side depth is increased)
- [ ] Staleness rules + Stale tab
- [ ] Weekly digest page generated for one space
- [ ] Settings page with budget meter

### M5: Polish, QA & install link

- **Owners:** All
- **Depends on:** M4
- **Target date:** ________

**Exit criteria:**

- [ ] QA checklist (section 14) passed
- [ ] Installation link tested on a fresh site by someone who didn't build the app
- [ ] LLM budget guard set to a safe default for judges' testing
- [ ] Production deploy

### M6: Video, landing page & submission

- **Owners:** DS (video), BE (Devpost), FE (landing)
- **Depends on:** M5
- **Target date:** ________ (before Dec 22, 12:00 PM PT)

**Exit criteria:**

- [ ] Video under 5 minutes, public on YouTube, clearly shows the Teamwork Graph read **and** write
- [ ] qeelnote.xyz live with pronunciation, video, install link, docs, privacy, support
- [ ] Devpost complete and submitted at least 24 hours early

---

## 13. Domain & Web Presence: qeelnote.xyz

| Path | Content | Owner |
|---|---|---|
| `/` | Hero ("The wise memory of every decision your team makes."), pronunciation "KEEL-note", name story (Aqeel = wise), video, 3-step how it works, install | DS + FE |
| `/docs/setup` | Install, choose spaces to scan, first decision | BE |
| `/docs/rovo` | Example questions for Ask Qeelnote | BE |
| `/docs/ai` | What the AI does and doesn't do; human confirmation; data stays on Atlassian | BE |
| `/privacy` | Stored data (decision records, excerpts), Atlassian-hosted, LLM via Forge LLMs (no external egress), retention | BE |
| `/terms`, `/support` | Standard | BE/FE |

**Setup checklist:**

- [ ] Buy qeelnote.xyz (check availability first)
- [ ] Cloudflare DNS + Pages
- [ ] support@qeelnote.xyz email routing
- [ ] OG image, favicon, logo (DS)

---

## 14. Checklists

### 14.1 Build quality

- [ ] All resolvers validated; typed errors
- [ ] Tests: status machine, pre-filter, extraction parsing, staleness rules, budget
- [ ] `forge lint` clean; minimal scopes

### 14.2 Trust & privacy

- [ ] No decision is created without human confirmation
- [ ] Qeelnote respects page permissions: users only see decisions whose sources they can view (check permissions on read)
- [ ] AI-suggested content is always labelled
- [ ] RoA eligible: only Forge LLMs, no external egress

### 14.3 QA (fresh site)

- [ ] Install from link
- [ ] Scan, suggest, confirm, ask, conflict and stale paths
- [ ] User without access to a source page can't see that decision's excerpt
- [ ] Large page (50+ paragraphs) handled within budget
- [ ] Empty states for a brand-new site
- [ ] Light/dark themes

### 14.4 Devpost submission

- [ ] Title: Qeelnote
- [ ] Category: Apps for Business Teams
- [ ] Bonus prizes: Best apps with Teamwork Graph integration (+ Best Agents)
- [ ] Install link + instructions + suggested demo questions
- [ ] Explanation: Forge modules, Confluence + Jira + Rovo + Teamwork Graph (read + connector write)
- [ ] YouTube link, screenshots
- [ ] Built with: Forge, Rovo, Teamwork Graph API, graph:connector, Forge LLMs, Confluence, Jira

---

## 15. Demo Video Script (target 4:30)

| Time | Scene | What viewers see | Message |
|---|---|---|---|
| 0:00–0:30 | The problem | Two Confluence pages from two teams saying opposite things; a confused customer email | "Teams decide constantly. Nobody remembers why." |
| 0:30–0:50 | Intro | Logo, "KEEL-note", Aqeel = wise | "Qeelnote: your organisation's memory for decisions." |
| 0:50–1:40 | Discovery | Marketing publishes notes → suggestion appears → confirm with rationale | "AI finds decisions; humans confirm them." |
| 1:40–2:20 | The contradiction | Conflict flag vs Sales decision → side-by-side → scoped resolution | "Catch contradictions before customers do." |
| 2:20–3:10 | Teamwork Graph | Decision Detail: decider's team, goals and projects affected, linked work items; then search shows the decision via the connector | "Every decision connected to the people, goals and work it touches." |
| 3:10–3:50 | Ask Qeelnote | New hire asks in Rovo: "Why did we drop the free tier?" → answer with source and decider | "Anyone can ask why, any time." |
| 3:50–4:10 | Everywhere | Byline on pages, Jira panel, weekly digest | "Right where work happens." |
| 4:10–4:30 | Close | Architecture slide, qeelnote.xyz | "Qeelnote: wise teams remember." |

---

## 16. Risks & Fallbacks

| Risk | Likelihood | Impact | Fallback |
|---|---|---|---|
| No access to `graph:connector` EAP | Medium | Medium | Focus the bonus case on read depth (5 query types), show stakeholder suggestions and impact; mention the connector as the next step |
| Persisted query registration delay | Medium | Medium | Register in M0; design around curated queries first |
| Extraction quality is low | Medium | High | Tune the pre-filter + prompt on seed data; raise the confidence threshold; the human inbox protects quality |
| LLM cost overrun | Low | Medium | Pre-filter, diff-only scanning, Haiku only, daily budget |
| Permissions leak (user sees an excerpt from a page they can't access) | Low | High | Check permissions on read; test in QA |
| Running out of time | Medium | High | M3 is the bar; cut digest, templates and stale tab first |

---

## 17. Glossary

- **Decision:** a recorded commitment with an owner, date and rationale.
- **Suggestion:** a possible decision found by the scanner; not yet confirmed.
- **Supersede:** a newer decision replaces an older one.
- **Stale:** a decision that probably needs review.
- **TWG:** Teamwork Graph.

---

## Appendix A: Diagram Sources (Mermaid)

These are the sources for the PNG images. To edit: paste into https://mermaid.live, change it, export a new PNG, or ask Claude to re-render it.

### A.1 Architecture (qeelnote-1-architecture.png)

```mermaid
flowchart LR
  subgraph SRC["Where decisions happen"]
    CP["Confluence pages<br/>meeting notes, specs"]
    JC["Jira work items<br/>comments"]
    RC["Rovo chat"]
  end
  subgraph FORGE["Qeelnote Forge app (Runs on Atlassian)"]
    CAP["Capture<br/>byline item · issue panel · 'Record decision' action"]
    SCAN["Scanner<br/>scheduledTrigger + product events (asApp REST)"]
    EXT["Extractor<br/>Forge LLM (Haiku) → candidate decisions"]
    INB["Suggestions inbox<br/>human confirms"]
    REG["Decision registry"]
    CON["Conflict + staleness checker"]
    CTXG["Context builder<br/>Teamwork Graph curated + persisted queries (asUser)"]
    CONN["graph:connector<br/>push decisions into Teamwork Graph"]
    AGT["Rovo agent 'Ask Qeelnote'<br/>actions: search, explain, log"]
    DIG["Weekly digest writer"]
    ST[("Forge SQL / KVS<br/>decisions · sources · links · flags")]
    UI["Custom UI<br/>Register · Detail · Inbox · Settings"]
  end
  subgraph TWG["Teamwork Graph"]
    PPL["people · teams"]
    GOAL["goals · projects"]
    WORK["work items · pages"]
  end
  CP & JC --> SCAN --> EXT --> INB --> REG
  CP & JC --> CAP --> REG
  RC --> AGT --> REG
  REG --> CON --> ST
  REG --> ST
  UI --> CTXG --> PPL & GOAL & WORK
  REG --> CONN --> TWG
  ST --> DIG --> CP
  UI <--> ST
  AGT <--> ST
```

### A.2 Main user flow (sequence) (qeelnote-2-flow.png)

```mermaid
sequenceDiagram
  autonumber
  participant E as Editor (Confluence)
  participant T as Scanner (scheduled)
  participant L as Extractor (Forge LLM)
  participant I as Suggestions inbox
  participant O as Decision owner
  participant R as Registry
  participant C as Conflict checker
  participant G as Teamwork Graph
  participant Q as Teammate in Rovo
  E->>E: publishes "Q1 pricing sync" notes
  T->>T: finds pages updated since last run
  T->>L: page text chunks
  L-->>T: "We will drop the free tier from Feb 1" (confidence 0.86)
  T->>I: create suggestion + source excerpt
  I->>O: badge + mention on page
  O->>R: confirm, add rationale + alternatives
  R->>C: compare with active decisions on topic "pricing"
  C-->>R: possible conflict with QN-4 "keep free tier for NGOs"
  R->>O: flag conflict, ask: supersede or scope?
  O->>R: QN-4 partially superseded
  R->>G: push decision object (connector)
  Q->>R: "Why did we drop the free tier?"
  R-->>Q: answer + QN-12 + source page + who decided
```

### A.3 Data model (qeelnote-3-data-model.png)

```mermaid
erDiagram
  DECISION ||--o{ DECISION_SOURCE : "evidenced by"
  DECISION ||--o{ DECISION_LINK : "affects"
  DECISION ||--o{ STAKEHOLDER : involves
  DECISION ||--o{ CONFLICT_FLAG : "flagged in"
  DECISION }o--|| TOPIC : "belongs to"
  DECISION |o--o| DECISION : supersedes
  SUGGESTION |o--o| DECISION : "becomes"
  DECISION {
    string id PK "QN-12"
    string title
    text statement
    text rationale
    json alternatives
    string status "proposed|active|superseded|reversed|stale"
    string decided_by_account_id
    date decided_on
    date review_on
    string topic_id FK
    string supersedes_id FK
    string space_or_project
    datetime created_at
    datetime updated_at
  }
  DECISION_SOURCE {
    string id PK
    string decision_id FK
    string type "confluence_page|jira_comment|rovo_chat|manual"
    string url
    text excerpt
    string content_version
  }
  DECISION_LINK {
    string id PK
    string decision_id FK
    string target_type "work_item|goal|project|page|team"
    string target_ari
    string relation "affects|implements|blocked_by"
  }
  STAKEHOLDER {
    string decision_id FK
    string account_id
    string role "decider|consulted|informed"
  }
  SUGGESTION {
    string id PK
    string source_url
    text excerpt
    float confidence
    string status "new|confirmed|dismissed"
    string proposed_owner
    datetime found_at
  }
  CONFLICT_FLAG {
    string id PK
    string decision_a FK
    string decision_b FK
    text reason
    string status "open|resolved_supersede|resolved_scoped|dismissed"
  }
  TOPIC {
    string id PK
    string name
    json keywords
  }
```

### A.4 Screen map (qeelnote-4-screens.png)

```mermaid
flowchart TB
  CONF["Confluence app nav"] --> REG["S1 Decision Register<br/>confluence:globalPage<br/>search · filters · timeline view"]
  REG --> DET["S2 Decision Detail<br/>statement · rationale · alternatives<br/>context graph · sources · history"]
  REG --> INB["S3 Suggestions Inbox<br/>AI-found decisions · confirm / edit / dismiss"]
  REG --> CF["S4 Conflicts & Stale<br/>side-by-side compare · resolve"]
  PAGE["Confluence page"] --> BY["S5 Byline item<br/>'3 decisions on this page'"]
  BY --> REC["S6 Record Decision modal"]
  ISS["Jira issue"] --> PAN["S7 Issue panel<br/>decisions affecting this work"]
  PAN --> REC
  REG --> SET["S8 Settings<br/>spaces to scan · review cadence · topics"]
  ROVO["Rovo chat"] --> ASK["Ask Qeelnote agent"]
  ASK -.-> DET
  classDef core fill:#0C66E4,color:#fff,stroke:#0C66E4
  class REG,DET,INB core
```

### A.5 Milestone dependencies (qeelnote-5-milestones.png)

```mermaid
flowchart LR
  M0["M0 Setup + spikes<br/>TWG queries, connector EAP"] --> M1["M1 Registry + capture<br/>+ data contract"]
  M0 --> M2D["M2a Screens designed"]
  M1 --> M2["M2b Register + Detail + Record UI"]
  M2D --> M2
  M1 --> M3["M3 End-to-end:<br/>scan → suggest → confirm → ask in Rovo"]
  M2 --> M3
  M3 --> M4["M4 Bonus + depth:<br/>TWG context, connector, conflicts, digest"]
  M4 --> M5["M5 Polish, QA, install link"]
  M5 --> M6["M6 Video + landing + submit"]
  style M3 fill:#DCFFF1,stroke:#1F845A
  style M6 fill:#FFF7D6,stroke:#B38600
```
