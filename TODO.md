# Qeelnote — Shared Build Checklist (`TODO.md`)

Shared tracking checklist across **Backend Lead (BE)**, **Frontend Engineer (FE)**, and **Designer (DS)** aligned with [docs/PLAN.md](docs/PLAN.md), [docs/milestones.md](docs/milestones.md), and [AGENTS.md](AGENTS.md).

---

## Backend Lead (BE) — Codebase Deliverables

### Toolchain & Architecture
- [x] Configure TypeScript (`strict: true`), Vitest, and official Atlassian Forge SDKs (`@forge/api`, `@forge/resolver`, `@forge/sql`, `@forge/kvs`, `@forge/events`, `@forge/llm`, `@forge/teamwork-graph`)
- [x] Author `@forge/manifest`-validated manifest template in `scripts/manifest.template.yml` (keeping root `manifest.yml` human-owned)
- [x] Enforce Runs on Atlassian (RoA) zero-external-egress posture (no `remotes`, no external `fetch`, Forge LLMs only)

### Lane A — Decision Registry, Storage, Permissions & Resolvers (`src/registry/`)
- [x] Shared domain DTOs, resolver input/output schemas, templates, topics, and typed error envelopes (`src/registry/types.ts`)
- [x] Decision status state machine enforcing human confirmation on `proposed -> active` (`src/registry/status-machine.ts`)
- [x] Deterministic non-LLM staleness evaluator (4 rules: `review_overdue`, `goal_closed`, `decider_left_team`, `superseded_still_active`) + Space Decision Health Score (`src/registry/staleness.ts`)
- [x] Forge SQL relational schema & migrations (`src/registry/sql-schema.ts`) + hybrid SQL/KVS repository with sequential `QN-n` IDs and normalized statement hash deduplication (`src/registry/repository.ts`)
- [x] Read-time `asUser` source permission checker & excerpt redaction (`src/registry/permissions.ts`)
- [x] Weekly Digest Confluence page generator (Markdown + Storage XHTML + REST v2 publisher) and formula-safe RFC 4180 CSV exporter (`src/registry/exporters.ts`)
- [x] All 18 core `docs/data-contract.md` resolvers + 3 stretch resolvers (`exportDecisionsCsv`, `generateWeeklyDigest`, `getSpaceHealthScore`) (`src/registry/resolvers.ts`)

### Lane B — Scanner, Pre-Filter, Extractor & Conflict Checker (`src/scanner/`, `src/extract/`)
- [x] HTML/ADF paragraph normalizer, paragraph hash diffing, `<= 3,000`-token chunker, and decision-language regex pre-filter (`src/scanner/prefilter.ts`)
- [x] Scheduled & product-event Confluence/Jira REST `asApp` scanner with KVS cursors (updated only after queue push succeeds) and daily LLM token budget guard (`src/scanner/scan.ts`)
- [x] Async `@forge/events` consumer (`extract-queue`) calling Forge LLM (Haiku) with strict JSON schema validation, 1x repair retry, `confidence >= 0.7` + commitment filter, and budget token logging (`src/extract/extract.ts`)
- [x] LLM contradiction checker pairing active decisions by topic/keywords/goal/project and opening `ConflictFlag` rows (`src/extract/conflict-checker.ts`)

### Lane C — Teamwork Graph Read & Write (`src/graph/`)
- [x] `asUser().requestTeamworkGraph()` curated & persisted query wrappers with 25-row cursor pagination for decider team, team members, goals, projects, linked work items, and team-departure staleness (`src/graph/context.ts`)
- [x] `graph:connector` (`@forge/teamwork-graph`) writer pushing confirmed decisions as `atlassian:document` objects with workspace ACLs and graceful non-EAP fallback (`src/graph/connector.ts`)

### Lane D — Ask Qeelnote Rovo Agent (`src/rovo/`)
- [x] Agent prompt and conversation starters (`src/rovo/prompts.ts`)
- [x] `search-decisions` action (enforcing `asUser` source visibility filtering)
- [x] `get-decision` action (returning rationale, alternatives, source excerpts, conflicts/supersede chain, and TWG context)
- [x] `log-decision` action (strictly creating `status: 'proposed'` records requiring human confirmation)

### Scripts, Seed Data, Review Gates & BE Site Copy (`scripts/`, `site/content/`)
- [x] Northwind Travel demo seed dataset (8 Confluence pages across `MKT`, `SALES`, `OPS`, `FIN` + `NWT` Jira issue/comment = 12 decisions + 2 planted cross-team contradictions) (`scripts/northwind-seed-data.ts`, `scripts/seed-northwind.ts`)
- [x] Persisted Teamwork Graph query registration spec helper (`scripts/register-persisted-queries.ts`)
- [x] Automated 8-gate review runner (`scripts/review-gates.ts`) + unit/integration test suites (`npm run verify`)
- [x] Backend-owned website & submission Markdown (`site/content/docs/setup.md`, `rovo.md`, `ai.md`, `privacy.md`, `terms.md`, `support.md`, `devpost-and-marketplace.md`)
- [x] Frontend integration guide (`HANDSHAKE.md`)

---

## Frontend Engineer (FE) & Designer (DS) — Upcoming Deliverables

### Lane E — Custom UI Apps (`static/*`)
- [ ] **FE + DS:** Shared Atlassian Design System token setup (light + dark mode, calm document-like typography, zero external CDN assets)
- [ ] **FE (`static/register-ui/` → builds to `static/register-ui/build`):**
  - [ ] **S1 Decision Register:** Search bar, filter chips (`status`, `topicId`, `spaceOrProject`, `teamAri`, `fromDate`/`toDate`), List/Timeline toggle, status pills, CSV export button, "Record decision" trigger
  - [ ] **S2 Decision Detail:** Hero decision statement, rationale, alternatives, decider + team badge, versioned sources (handling `accessRestricted: true`), supersede chain, and independently loaded Teamwork Graph **Impact** section (`getDecisionContext` skeleton/empty/error states)
  - [ ] **S3 Suggestions Inbox:** Clearly labeled AI suggestion cards with confidence badge, highlighted source excerpt, Confirm (opens pre-filled S6 form) / Dismiss / Bulk Dismiss, and "Scan now" trigger
  - [ ] **S4 Conflicts & Stale:** Side-by-side decision comparison cards with severity/reason and Resolve workflow (`supersede` / `scope` / `dismiss`), plus Stale tab with "Mark reviewed" action
  - [ ] **S8 Settings:** Scanned `spaceKeys` and `projectKeys`, `scanFrequency`, `defaultReviewCadenceDays`, daily LLM token budget meter (`budgetUsedToday` / `dailyTokenBudget` + paused banner), and optional Weekly Digest generator trigger
- [ ] **FE (`static/byline-ui/` → builds to `static/byline-ui/build`):**
  - [ ] **S5 Confluence Byline Item:** `"X decisions · Y suggested"` summary popover (`getPageDecisionsSummary`) + quick Confirm / Record actions
  - [ ] **S6 Record Decision Modal:** Guided form with template picker (`listTopicsAndTemplates`), topic autocomplete, and Teamwork Graph stakeholder suggestions (`suggestStakeholders`)
- [ ] **FE (`static/panel-ui/` → builds to `static/panel-ui/build`):**
  - [ ] **S7 Jira Issue Panel:** Decisions affecting the current work item (`getIssueDecisions`) + "Record decision" modal auto-linking the current Jira issue

### Lane F — Landing Website (`site/`)
- [ ] **FE + DS:** Build `qeelnote.xyz` landing page (`/`) featuring hero tagline, `"KEEL-note"` pronunciation & *Aqeel* story, 3-step visual walkthrough, demo video embed, and install CTA
- [ ] **FE:** Wire `/docs/setup`, `/docs/rovo`, `/docs/ai`, `/privacy`, `/terms`, and `/support` routes to render the Markdown files in `site/content/`

---

## Team Live Deployment & Submission Milestones (M0 / M3 / M5 / M6)

- [ ] **BE (Human-owned root manifest):** Run `forge register`, copy `scripts/manifest.template.yml` to root `manifest.yml` with real `app.id`, and run `forge lint`
- [ ] **BE:** Run M0 spikes on the Northwind Travel dev tenant (Teamwork Graph curated queries, persisted query registration delay, `graph:connector` EAP check, Forge LLM Haiku enablement) and record results in `docs/forge-facts.md`
- [ ] **BE + DS:** Review Northwind Travel copy and run `npm run seed:northwind` against the live dev site (`MKT`, `SALES`, `OPS`, `FIN`, `NWT`)
- [ ] **FE + BE:** Freeze `docs/data-contract.md` v1.0 after verifying all S1–S8 Custom UI builds against live Forge resolvers
- [ ] **All (M5 QA):** Test installation link on a fresh second Atlassian site, verify restricted-page excerpt redaction with a non-privileged test user, and deploy to `production`
- [ ] **DS + FE + BE (M6 Submission):** Publish `< 5:00` YouTube demo video showing both Teamwork Graph read and write, deploy `qeelnote.xyz` on Cloudflare Pages, and submit Devpost entry at least 24 hours before `Dec 22, 2026, 12:00 PM PT`
