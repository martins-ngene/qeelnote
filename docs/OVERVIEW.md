# Qeelnote: How It Works

**The wise memory of every decision your team makes.**

Qeelnote (say "KEEL-note") is an Atlassian Forge app for Confluence and Jira. It keeps a team's decisions in one register, finds decisions hidden in pages and comments, and warns people when two decisions disagree. This page describes the app as it is built today.

*Qeel* comes from Aqeel (عقيل): wise, intelligent, rational.

## The problem

Teams make decisions in meetings, pages and comments, and rarely write them down as decisions. The same question gets argued again. Two teams decide opposite things and nobody notices. When someone leaves, the reasons leave with them.

## Who it is for

| Person | What Qeelnote gives them |
|---|---|
| Operations or program manager | One searchable register with owners and reasons |
| Marketing or sales lead | A warning when two teams' decisions disagree |
| HR, finance or legal | The decision, its date, who made it and the source |
| New team member | An answer to "why is it like this?" |

## The main flow

1. **Find.** Qeelnote reads recently updated pages in the Confluence spaces, and comments in the Jira projects, that you choose. It suggests decisions, each with the sentence it came from.
2. **Confirm.** A person confirms, edits or dismisses each suggestion. Nothing becomes an active decision without that step.
3. **Record by hand.** Anyone can also record a decision from the register, a Confluence page or a Jira work item.
4. **Compare.** When a decision is confirmed, Qeelnote compares it with related active decisions. If two disagree, it shows them side by side, and a person clarifies one, replaces one, or dismisses the warning.
5. **Review.** Decisions that may be out of date are listed under **Needs review**.
6. **Ask.** Ask Qeelnote, the agent for Rovo, answers questions from the register.

## Architecture

```mermaid
flowchart LR
  subgraph SRC["Where decisions happen"]
    PAGES["Confluence pages"]
    COMM["Jira comments"]
    CHAT["Rovo Chat"]
  end
  subgraph APP["Qeelnote on Forge"]
    SCAN["Scanner<br/>hourly and on page updates"]
    AI["AI extraction<br/>Forge LLMs, Claude Haiku"]
    INBOX["Suggestions inbox"]
    HUMAN(["A person confirms"])
    REG["Decision register"]
    CONF["Conflict check<br/>Forge LLMs"]
    STALE["Review rules<br/>no AI"]
    STORE[("Forge KVS<br/>with a Forge SQL copy")]
    AGENT["Ask Qeelnote for Rovo"]
  end
  GRAPH["Teamwork Graph<br/>teams, goals, projects"]
  PAGES --> SCAN
  COMM --> SCAN
  SCAN --> AI --> INBOX --> HUMAN --> REG
  REG --> CONF
  REG --> STALE
  REG <--> STORE
  CHAT <--> AGENT
  AGENT <--> REG
  GRAPH --> REG
```

### Forge modules

| Module | Key | What it is |
|---|---|---|
| `confluence:globalPage` | `decision-register` | Qeelnote Decisions: register, timeline, suggestions, conflicts, reviews and settings |
| `confluence:contentBylineItem` | `page-decisions` | Decisions: the decisions linked to a page |
| `jira:issuePanel` | `issue-decisions` | Qeelnote Decisions: the decisions linked to a work item |
| `rovo:agent` | `ask-qeelnote` | Ask Qeelnote |
| `action` | `search-decisions`, `get-decision`, `log-decision` | The actions the agent can use |
| `scheduledTrigger` | `scan-recent-content` | Scans the chosen spaces and projects every hour |
| `trigger` | `on-page-updated` | Scans a Confluence page when it is created or updated |
| `consumer` | `extract-consumer` | Runs AI extraction from a queue, outside the page request |
| `llm` | `qeelnote-llm` | Forge LLMs |
| `sql` | `main` | Forge SQL database |

### Code map

| Folder | What it does |
|---|---|
| `src/registry/` | Decisions, status rules, permissions, review rules, exports and backend calls |
| `src/scanner/` | Reads updated content and picks out text that may contain a decision |
| `src/extract/` | AI extraction and the conflict check |
| `src/graph/` | Teamwork Graph reads, and the connector that is switched off |
| `src/rovo/` | Ask Qeelnote actions |
| `static/` | The register, byline item and issue panel |
| `site/` | The qeelnote.xyz website |

## Security and trust

- **People decide.** AI output is always labelled as a suggestion. A decision logged from Rovo Chat is saved as **proposed** until a person confirms it.
- **Source quotes on decisions follow permissions.** Before showing one, Qeelnote checks that the reader can open the page or work item it came from. If not, the quote is hidden.
- **AI stays inside Atlassian.** It uses Forge LLMs, and the app declares no external network access.
- **AI use is capped.** Scanning and AI calls pause when the daily token budget is reached.

## What is not in this version

- **Publishing decisions to the Teamwork Graph.** The code is in `src/graph/connector.ts`, but the `graph:connector` module is switched off, because it needs early access from Atlassian. Decisions don't appear in Atlassian search. Qeelnote only reads from the graph.
- **The scan frequency setting.** Settings saves a choice of hourly, every six hours or daily, but the scheduled scan runs every hour whatever is chosen.
- **Permission checks in the suggestions inbox.** The inbox shows the source sentence to everyone who can open Qeelnote. Only add spaces and projects whose content they may all see.
- **Admin-only settings.** Anyone who can open Qeelnote can change its settings.
- **An automatic weekly digest.** The digest is made when someone asks for it.

## More detail

- [extraction-spec.md](extraction-spec.md): scanning, AI extraction, conflicts and review rules
- [twg-queries.md](twg-queries.md): how the Teamwork Graph is used
- [data-model.md](data-model.md): what is stored
- [data-contract.md](data-contract.md): every backend call
- [screens.md](screens.md): every screen
- [milestones.md](milestones.md): what is done and what is open
