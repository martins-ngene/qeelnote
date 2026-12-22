# Qeelnote

**The wise memory of every decision your team makes.**

Atlassian Forge app for [Codegeist 2026](https://codegeist2026.devpost.com/).

| | |
|---|---|
| Category | Apps for Business Teams |
| Bonus prize target | Best apps with Teamwork Graph integration (+ Best Agents) |
| Website | [qeelnote.xyz](https://qeelnote.xyz) |
| Deadline | Dec 22, 2026, 12:00 PM PT (9:00 PM WAT) |

![architecture](docs/diagrams/qeelnote-1-architecture.png)

## What it does
Qeelnote keeps a team's decisions in one register inside Confluence, and warns people when a new decision conflicts with an old one.

1. Qeelnote scans the Confluence spaces you choose and suggests decisions, each with the sentence it came from.
2. A person confirms or dismisses each suggestion. Nothing becomes a decision without that step.
3. When two decisions disagree, Qeelnote shows them side by side so the team can clarify, replace or dismiss one.
4. The register and timeline show how decisions unfolded.

It also has a Confluence byline item, a Jira issue panel, and an Ask Qeelnote agent for Rovo. AI calls use Forge LLMs, and the app declares no external network access.

## Start here
1. [docs/PLAN.md](docs/PLAN.md): full product and build plan
2. [docs/milestones.md](docs/milestones.md): original milestone plan, M0–M6
3. [AGENTS.md](AGENTS.md): rules for coding agents (and humans)
4. [docs/forge-facts.md](docs/forge-facts.md): platform facts and spike results

## Docs
| File | What's in it |
|---|---|
| [PLAN.md](docs/PLAN.md) | Everything: problem, features, architecture, roles, delegation, milestones, risks |
| [milestones.md](docs/milestones.md) | M0–M6 exit criteria |
| [data-model.md](docs/data-model.md) | Entities, fields, status machines |
| [data-contract.md](docs/data-contract.md) | Resolver and action schemas |
| [screens.md](docs/screens.md) | Screen list and UX principles |
| [design-spec.md](docs/design-spec.md) | Tokens, components, states (Designer) |
| [extraction-spec.md](docs/extraction-spec.md) | Spec |
| [twg-queries.md](docs/twg-queries.md) | Spec |
| [checklists.md](docs/checklists.md) | Build, security, QA, Devpost checklists |
| [diagrams/](docs/diagrams) | PNGs + Mermaid sources |

## Status
- [x] M0 Setup: the Forge app is registered and running in Confluence and Jira
- [x] M1 Core backend: decision register, page scanner and AI suggestions
- [x] M2 Core UI: register, suggestions inbox, conflicts, settings, byline item and issue panel
- [x] M3 End-to-end flow: page to suggestion, human confirmation, conflict found and resolved
- [ ] M4 Bonus-prize depth: partly done, publishing decisions to the Teamwork Graph is still to come
- [ ] M5 Polish, QA, install link: in production with an install link, final QA checklist still open
- [ ] M6 Video, landing page, submission: website live, submission in progress

Publishing decisions to the Teamwork Graph is switched off in this version. The connector code is in `src/graph/`, but it needs early access to Atlassian's `graph:connector` module.

## Getting started
You need Node.js 20 or later, the [Forge CLI](https://developer.atlassian.com/platform/forge/getting-started/), and an Atlassian site with Jira and Confluence.

Build and check the app:

```sh
npm ci
npm run typecheck
cd static && npm ci && npm test && npm run build && cd ..
```

To run your own copy, register it first. This puts your own app ID in `manifest.yml`. Then deploy and install it:

```sh
forge register
forge deploy
forge install
```

## Team
Per Crucem: Martins (backend and DevOps), Siri (frontend, web and app) and Josh (UI/UX design).
