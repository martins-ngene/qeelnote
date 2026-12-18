---
title: Codegeist 2026 Devpost & Marketplace Listing Copy
owner: Backend Lead
---

# Qeelnote — Devpost & Marketplace Copy

- **Title:** Qeelnote
- **Pronunciation:** `"KEEL-note"` (*Qeel* comes from *Aqeel* عقيل — wise, intelligent, rational)
- **Tagline:** The wise memory of every decision your team makes.
- **Category:** Apps for Business Teams
- **Bonus Prizes:** Best apps with Teamwork Graph integration (primary) · Best Agents
- **Built With:** Atlassian Forge (`nodejs22.x`), Teamwork Graph API (`requestTeamworkGraph`), `graph:connector` (`@forge/teamwork-graph`), Rovo Agent & Actions, Forge LLMs (`@forge/llm` Claude Haiku), Forge SQL (`@forge/sql`), Forge KVS (`@forge/kvs`), Forge Events (`@forge/events`), Confluence, Jira

---

## One-Line Pitch

> Qeelnote gives your organization a memory for its decisions: every one captured, connected through the Teamwork Graph, protected against cross-team contradictions, and answerable in Rovo.

## Inspiration & Problem

Every business team — Marketing, Sales, Finance, HR, Legal, and Operations — makes dozens of consequential decisions every week buried inside Confluence meeting notes, Jira comments, and chat threads:

1. **The same debate repeats every quarter:** *"Why did we choose Paystack over Stripe?"*
2. **Teams contradict each other silently:** Marketing decides *"no discounts in Q1"* or *"drop the free tier from Feb 1"*, while Sales decides *"20% discount for annual deals"* or *"keep a free tier for NGOs"*. Nobody notices until a customer does.
3. **Context walks out the door:** When a decision-maker changes teams or leaves, the rationale and rejected alternatives disappear.

## What Qeelnote Does

1. **Capture anywhere work happens:** One-click **Record decision** from any Confluence page byline (`confluence:contentBylineItem`), any Jira work item (`jira:issuePanel`), or Rovo chat (`log-decision` action).
2. **Discover with human-in-the-loop safety:** A scheduled/event-driven scanner (`scheduledTrigger` + Confluence update `trigger`) diffs changed paragraphs, runs a fast regex pre-filter for commitment language, and sends matching `<= 3,000`-token chunks to **Forge LLMs (Haiku)** via an async queue (`@forge/events`). Candidates appear in the **Suggestions Inbox** — nothing ever becomes an active decision without human confirmation.
3. **Connect through the Teamwork Graph (Read + Write):**
   - **Read (`api.asUser().requestTeamworkGraph()`):** Resolves the decider's Atlassian Team, suggests team stakeholders during capture, maps downstream Goals, Projects, and Jira Work Items in Decision Detail, and checks whether the decider is still in the owning team.
   - **Write (`graph:connector`):** Pushes confirmed decisions (`atlassian:document` objects with workspace ACLs) back into the Teamwork Graph so Atlassian Search and Rovo can discover decisions as first-class organizational objects.
4. **Protect against contradictions & staleness:** Automatically compares newly confirmed decisions against active decisions on the same topic or goal/project, opening side-by-side **Conflict Flags** (resolvable via *Supersede*, *Scope*, or *Dismiss*), and applies deterministic non-LLM staleness rules (overdue review dates, archived goals, decider left team, or superseded decisions still marked active).
5. **Answer "Why?" in Rovo:** The **Ask Qeelnote** `rovo:agent` answers *"why"* questions with the Decision ID (`QN-12`), verbatim source link, decider, rationale, and scoped exceptions — strictly respecting `asUser` page/issue permissions.

## Runs on Atlassian Trust Posture

- **Zero external egress:** No `remotes`, no external `fetch` permissions, and no third-party LLM keys. Compute, relational/KVS storage, queuing, and AI inference stay 100% on Atlassian Forge.
- **Permission-safe reads:** Every read resolver and Rovo action verifies `asUser` view access to underlying Confluence pages and Jira issues before exposing excerpts.

## Suggested Demo Questions for Judges (Northwind Travel Site)

1. *"Why did we drop the free tier, and are there any exceptions for NGOs?"*
2. *"Why did we choose Paystack over Stripe for West African corporate cards?"*
3. *"Do we have any conflicting decisions about Q1 discounts between Marketing and Sales?"*
4. *"Log a proposed decision to standardize partner hotel invoices in USD starting Q2."*
