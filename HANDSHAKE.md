# Qeelnote — Backend ↔ Frontend Engineering Handshake (`HANDSHAKE.md`)

> **Status:** the screens and website described here are built. This guide explains how they connect to the backend. For what the app does today, see [docs/OVERVIEW.md](docs/OVERVIEW.md).

Everything the **Frontend Engineer (FE)** needs to build and wire the three Forge Custom UI apps (`static/register-ui`, `static/byline-ui`, `static/panel-ui`) and the `qeelnote.xyz` website (`site/`) against the completed Qeelnote backend.

---

## 1. Repository Folder Structure & Lane Ownership

Per [AGENTS.md](AGENTS.md), each lane owns its own directory so backend and frontend work never collide in Git:

```text
qeelnote/
├── AGENTS.md                       # Team rules, lane boundaries, review gates (Human-owned)
├── docs/                           # Overview, data contract, design spec (Human-owned)
├── TODO.md                         # Shared BE / FE / DS checklist (Git-tracked)
├── HANDSHAKE.md                    # This integration reference (Git-tracked)
├── src/
│   ├── registry/                   # [BE Lane A] DTOs, SQL/KVS repos, status machine, permissions, resolvers
│   ├── scanner/                    # [BE Lane B] Scheduled/event REST asApp scanner, cursors, pre-filter
│   ├── extract/                    # [BE Lane B] Async Forge LLM Haiku extractor & conflict checker
│   ├── graph/                      # [BE Lane C] Teamwork Graph asUser queries + graph:connector
│   └── rovo/                       # [BE Lane D] Ask Qeelnote Rovo agent prompts & 3 actions
├── scripts/
│   ├── manifest.template.yml       # [BE] Schema-validated Forge manifest template -> copy to ./manifest.yml
│   ├── northwind-seed-data.ts      # [BE] 12 Northwind Travel decisions + 2 planted contradictions
│   ├── seed-northwind.ts           # [BE] Dry-run & live Atlassian REST seeder
│   ├── register-persisted-queries.ts # [BE] Persisted Teamwork Graph query specs
│   └── review-gates.ts             # [BE] Automated 8-gate verification script
├── static/                         # [FE Lane E — YOUR LANE]
│   ├── register-ui/                # S1 Register, S2 Detail, S3 Inbox, S4 Conflicts/Stale, S6 Modal, S8 Settings
│   │   └── build/                  # Expected production bundle output path in manifest.template.yml
│   ├── byline-ui/                  # S5 Confluence page byline popover + S6 Record Decision modal
│   │   └── build/                  # Expected production bundle output path in manifest.template.yml
│   └── panel-ui/                   # S7 Jira issue panel + S6 Record Decision modal
│       └── build/                  # Expected production bundle output path in manifest.template.yml
└── site/                           # [FE/DS Lane F + BE Markdown]
    └── content/                    # [BE] Ready-to-render Markdown for /docs/*, /privacy, /terms, /support
```

### Important Build Path Requirement
In [scripts/manifest.template.yml](scripts/manifest.template.yml), all three Custom UI `resources` point to `build/` subfolders:
- `register-ui-res` → `static/register-ui/build`
- `byline-ui-res` → `static/byline-ui/build`
- `panel-ui-res` → `static/panel-ui/build`

Configure Vite / Webpack in each `static/<app>/` package with `outDir: 'build'` and **`base: './'`** (relative asset paths are mandatory in Forge Custom UI iframes!).

---

## 2. Shared TypeScript Types & Typed `invoke` Wrapper

All DTOs, input/output contracts, templates, and error codes are exported from [src/registry/types.ts](src/registry/types.ts) (matching [docs/data-contract.md](docs/data-contract.md)).

### Importing Types in `static/*`
Use **type-only imports** so your frontend bundler strips them at compile time without pulling any Node/`@forge/api` backend modules into browser bundles:

```ts
import type {
  ResolverEnvelope,
  ErrorCode,
  DecisionDTO,
  DecisionSourceDTO,
  DecisionLinkDTO,
  StakeholderDTO,
  SuggestionDTO,
  ConflictFlagDTO,
  DecisionGraphContextDTO,
  TopicDTO,
  DecisionTemplateDTO,
  SettingsDTO,
  ListDecisionsInput,
  ListDecisionsOutput,
  GetDecisionOutput,
  RecordDecisionInput,
  RecordDecisionOutput,
  ConfirmSuggestionInput,
  ResolveConflictInput
} from '../../../src/registry/types';
```

### Recommended `@forge/bridge` Client Helper
Every backend resolver uses the exact same `ResolverEnvelope<T>` response wrapper (`{ ok: true, data: T }` or `{ ok: false, error: { code, message, field? } }`):

```ts
import { invoke } from '@forge/bridge';
import type { ResolverEnvelope } from '../../../src/registry/types';

export async function callQeelnote<TPayload, TData>(
  resolverKey: string,
  payload?: TPayload
): Promise<ResolverEnvelope<TData>> {
  return invoke<ResolverEnvelope<TData>>(resolverKey, payload as Record<string, unknown>);
}
```

### Error Code Handling Table

| `error.code` | When Returned | Recommended UI Behavior |
|---|---|---|
| `VALIDATION_ERROR` | Missing/invalid input field (`error.field` is set when applicable) | Highlight `error.field` inline on the form with `error.message` |
| `NOT_FOUND` | Decision, suggestion, conflict, or Confluence space ID not found | Show calm empty/not-found banner with link back to Register |
| `PERMISSION_DENIED` | Unauthenticated context or viewer lacks access to all sources | Render restricted-access state without exposing content |
| `HUMAN_CONFIRM_REQUIRED` | Attempted automated transition to `active` without human user | Prompt user to explicitly click Confirm |
| `BUDGET_EXCEEDED` | `triggerManualScan` called when `budgetUsedToday >= dailyTokenBudget` | Display warning banner linking to **S8 Settings** daily token budget |
| `CONFLICT_ALREADY_RESOLVED` | Teammate already resolved the same `ConflictFlag` | Refresh `listConflicts` and show toast notification |
| `TWG_UNAVAILABLE` | Teamwork Graph Preview API timed out or unavailable on site | Show non-blocking inline retry state inside the *Impact* / *Stakeholders* card only |
| `INTERNAL_ERROR` | Unexpected platform error | Show non-destructive retry banner |

---

## 3. Complete Resolver Reference by Screen (S1–S8)

All drei Custom UI modules (`decision-register`, `page-decisions`, `issue-decisions`) bind to the same Forge resolver function (`registry-resolver-fn` → `src/registry/resolvers.handler`), so any screen can invoke any resolver below.

### S1 — Decision Register (`static/register-ui`)
- **`listDecisions`**
  - **Input:** `{ query?: string, status?: DecisionStatus[], topicId?: string, teamAri?: string, spaceOrProject?: string, fromDate?: string, toDate?: string, view?: 'list' | 'timeline', cursor?: string, limit?: number }`
  - **Output `data`:** `{ items: DecisionDTO[], nextCursor: string | null, totalCount: number, counts: { active, proposed, stale, openSuggestions, openConflicts } }`
  - **UX Note:** Use `counts.openSuggestions` and `counts.openConflicts` directly for tab badges on *Suggestions Inbox* and *Conflicts & Stale*.
- **`listTopicsAndTemplates`**
  - **Input:** `{}`
  - **Output `data`:** `{ topics: TopicDTO[], templates: DecisionTemplateDTO[] }`
- **`exportDecisionsCsv`** *(Stretch helper ready in backend)*
  - **Input:** `{ spaceOrProject?: string, status?: DecisionStatus[] }`
  - **Output `data`:** `{ filename: string, csv: string, rowCount: number }` (trigger browser `Blob` download with `text/csv;charset=utf-8`).
- **`getSpaceHealthScore`** *(Stretch helper ready in backend)*
  - **Input:** `{ spaceOrProject: string }`
  - **Output `data`:** `{ spaceOrProject, score: number, grade: 'healthy' | 'attention' | 'at_risk', metrics: { ... } }`

### S2 — Decision Detail (`static/register-ui`)
- **`getDecision`** *(Fast SQL/KVS read — call immediately)*
  - **Input:** `{ decisionId: string }` (e.g. `"QN-12"`)
  - **Output `data`:** `{ decision: DecisionDTO, supersedeChain: Array<{ id, title, status, decidedOn }>, openConflicts: ConflictFlagDTO[] }`
- **`getDecisionContext`** *(Teamwork Graph `asUser` read — **MUST load independently in parallel**!)*
  - **Input:** `{ decisionId: string }`
  - **Output `data`:** `DecisionGraphContextDTO` (`{ deciderTeam?, teamMembers, goals, projects, workItems, deciderStillInTeam? }`)
  - **UX Note:** Render independent loading skeletons for the *Impact (Goals, Projects, Work Items)* and *Decider Team* cards so Teamwork Graph latency never blocks reading the decision statement and rationale.
- **`updateDecision`**
  - **Input:** `{ decisionId: string, title?: string, statement?: string, rationale?: string, alternatives?: string[], reviewOn?: string | null, topicName?: string, links?: [...], stakeholders?: [...] }`
  - **Output `data`:** `{ decision: DecisionDTO }`
- **`transitionDecision`**
  - **Input:** `{ decisionId: string, action: 'confirm' | 'supersede' | 'reverse' | 'mark_reviewed', supersededById?: string, note?: string }`
  - **Output `data`:** `{ decision: DecisionDTO }`

### S3 — Suggestions Inbox (`static/register-ui`)
- **`listSuggestions`**
  - **Input:** `{ spaceOrProject?: string, status?: 'new' | 'confirmed' | 'dismissed', cursor?: string, limit?: number }`
  - **Output `data`:** `{ items: SuggestionDTO[], nextCursor: string | null }`
  - **UX Note:** Always display an unmistakable **AI Suggestion** label and the `confidence` percentage (e.g. `86% match`). Suggestions must visually differ from confirmed `DecisionDTO` records.
- **`confirmSuggestion`**
  - **Input:** `{ suggestionId: string, title: string, statement: string, rationale?: string, alternatives?: string[], decidedByAccountId: string, decidedOn: string, reviewOn?: string, topicName?: string, spaceOrProject?: string, links?: [...], stakeholders?: [...] }`
  - **Output `data`:** `{ decision: DecisionDTO, newConflicts: ConflictFlagDTO[] }`
  - **UX Note:** If `newConflicts.length > 0`, immediately surface a banner/link inviting the user to compare and resolve the flagged contradiction!
- **`dismissSuggestions`**
  - **Input:** `{ suggestionIds: string[] }` (supports single or bulk dismiss)
  - **Output `data`:** `{ dismissedCount: number }`

### S4 — Conflicts & Stale (`static/register-ui`)
- **`listConflicts`**
  - **Input:** `{ status?: 'open' | 'resolved_supersede' | 'resolved_scoped' | 'dismissed' }`
  - **Output `data`:** `{ items: ConflictFlagDTO[] }` (each item hydrates full `decisionA` and `decisionB` for side-by-side comparison!)
- **`resolveConflict`**
  - **Input:** `{ conflictId: string, resolution: 'supersede' | 'scope' | 'dismiss', winningDecisionId?: string, scopedStatementUpdate?: string, note?: string }`
  - **Output `data`:** `{ conflict: ConflictFlagDTO }`
  - **UX Note:**
    - For `supersede`: require the user to pick which decision wins (`winningDecisionId`); the backend automatically marks the other decision `superseded` and links `supersedesId` / `supersededById`.
    - For `scope`: allow the user to edit a clarified scoped statement (`scopedStatementUpdate` + `winningDecisionId`, e.g. *"We will drop the free tier from Feb 1, except for verified NGOs under QN-1"*) so both decisions stay active without contradicting.

### S5 — Confluence Byline Item (`static/byline-ui`)
- **`getPageDecisionsSummary`**
  - **How to get `pageId`:**
    ```ts
    import { view } from '@forge/bridge';
    const ctx = await view.getContext();
    const pageId = String(ctx.extension?.content?.id ?? '');
    ```
  - **Input:** `{ pageId: string }`
  - **Output `data`:** `{ confirmedCount: number, suggestedCount: number, decisions: DecisionDTO[], suggestions: SuggestionDTO[] }`

### S6 — Record Decision Modal (shared across `register-ui`, `byline-ui`, `panel-ui`)
- **`recordDecision`**
  - **Input:** `RecordDecisionInput` (`title`, `statement`, `rationale?`, `alternatives?`, `decidedByAccountId`, `decidedOn`, `reviewOn?`, `topicName?`, `supersedesId?`, `spaceOrProject?`, `source: { type, url, title?, contentAri?, excerpt?, contentVersion? }`, `links?`, `stakeholders?`)
  - **Output `data`:** `{ decision: DecisionDTO, newConflicts: ConflictFlagDTO[] }`
- **`suggestStakeholders`**
  - **Input:** `{ deciderAccountId?: string, query?: string }`
  - **Output `data`:** `{ team?: { ari: string, name: string }, members: Array<{ accountId, displayName, avatarUrl? }> }`

### S7 — Jira Issue Panel (`static/panel-ui`)
- **`getIssueDecisions`**
  - **How to get `issueKey`:**
    ```ts
    import { view } from '@forge/bridge';
    const ctx = await view.getContext();
    const issueKey = String(ctx.extension?.issue?.key ?? '');
    ```
  - **Input:** `{ issueKey: string, issueAri?: string }`
  - **Output `data`:** `{ decisions: DecisionDTO[] }`
  - **UX Note:** When opening the Record Decision flow from S7, pre-populate `links: [{ targetType: 'work_item', targetAri: issueKey, targetLabel: issueKey, relation: 'affects' }]` so the current Jira work item is linked automatically.

### S8 — Settings & Budget Meter (`static/register-ui`)
- **`getSettings`** → returns `{ spaceKeys, projectKeys, scanFrequency, defaultReviewCadenceDays, dailyTokenBudget, budgetUsedToday, budgetPaused, lastScanAt? }`
- **`updateSettings`** → `{ spaceKeys, projectKeys, scanFrequency, defaultReviewCadenceDays, dailyTokenBudget }`
- **`triggerManualScan`** → `{ spaceKey?: string, projectKey?: string }` → returns `{ enqueuedChunks, skippedByPreFilter, budgetPaused }`
- **`generateWeeklyDigest`** *(F14 Should-Have ready in backend)* → `{ spaceKey: string, publishToConfluence?: boolean, parentPageId?: string }` → returns `{ spaceKey, title, markdown, storageXhtml, publishedPageId?, publishedPageUrl?, counts }`

---

## 4. Permission Redaction, Bridge Navigation & CSP Rules

1. **Handling Restricted Source Excerpts (`accessRestricted: true`):**
   - On every read resolver, the backend checks whether the signed-in viewer can access each `DecisionSourceDTO` via `asUser`.
   - When `source.accessRestricted === true`, `source.excerpt` and `source.title` are `undefined`. Render a subtle lock badge: *"Source excerpt hidden — you don't have view permission on the source page or work item."*
2. **Opening Links from Custom UI Iframes:**
   - Never rely on raw `<a href="...">` top-window navigation inside Forge sandboxed iframes; use `router.open(url)` from `@forge/bridge`.
3. **Runs on Atlassian & Strict Zero-Egress CSP:**
   - **Do NOT add any external CDN links** (no `fonts.googleapis.com`, no `unpkg.com`, no external analytics beacons, no external `fetch()`).
   - Bundle `@atlaskit/*` tokens/components and SVG icons locally in your Vite/Webpack build so `permissions.external` stays completely empty and Qeelnote retains **Runs on Atlassian** eligibility.
4. **Light & Dark Theme Support:**
   - Call `view.theme.enable()` from `@forge/bridge` at app bootstrap so Atlassian Design System tokens automatically adapt to the user's Confluence/Jira light or dark theme.

---

## 5. Website (`site/` — `qeelnote.xyz`) Content Handshake

All backend-owned Markdown copy is ready in `site/content/`:

| Target Route on `qeelnote.xyz` | Source Markdown File | Owner |
|---|---|---|
| `/` (Landing Hero, Pronunciation `"KEEL-note"`, 3-Step Visuals, Video) | Built by FE + DS in `site/` | FE + DS |
| `/docs/setup` | [site/content/docs/setup.md](site/content/docs/setup.md) | BE (Ready) |
| `/docs/rovo` | [site/content/docs/rovo.md](site/content/docs/rovo.md) | BE (Ready) |
| `/docs/ai` | [site/content/docs/ai.md](site/content/docs/ai.md) | BE (Ready) |
| `/privacy` | [site/content/privacy.md](site/content/privacy.md) | BE (Ready) |
| `/terms` | [site/content/terms.md](site/content/terms.md) | BE/FE (Ready) |
| `/support` | [site/content/support.md](site/content/support.md) | BE/FE (Ready) |
| Devpost & Marketplace Submission Copy | [site/content/devpost-and-marketplace.md](site/content/devpost-and-marketplace.md) | BE (Ready) |

---

## 6. Verification & Automated Review Gates

Before opening any PR or deploying, run from repo root:

```bash
npm run verify          # Runs tsc --noEmit, Vitest unit/e2e tests, and all 8 review gates
npm run seed:dry-run    # Validates the 12 Northwind Travel decisions + 2 planted contradictions
```

**Frontend Review Gate Reminders (see [AGENTS.md](AGENTS.md)):**
- Never ship hardcoded fake suggestions or a fake `"demo mode"` in `static/*` — judges penalize mocked demos, and our real scanner + Northwind seed data (`npm run seed:northwind`) exercises the full pipeline end-to-end.
- Never embed raw Cypher strings anywhere in `static/*` (if calling `requestTeamworkGraph` from `@forge/bridge`, use curated GraphQL fields only, or simply call the backend's `getDecisionContext` / `suggestStakeholders` resolvers).
