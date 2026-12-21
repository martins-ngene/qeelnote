---
title: Privacy Policy
path: /privacy
owner: Backend Lead
lastUpdated: 2026-11-25
---

# Privacy Policy

Qeelnote is built natively on **Atlassian Forge** and operates entirely within Atlassian's cloud boundary (**Runs on Atlassian** architecture) with zero external servers or third-party data egress.

## 1. Data Stored by Qeelnote

Qeelnote stores only the data required to maintain your workspace's Decision Register inside your Atlassian tenant's isolated Forge storage (**Forge SQL** and **Forge KVS**):

- **Decision Records:** Decision ID (`QN-n`), title, statement, rationale, alternatives considered, status, decision date, review date, topic, and supersede history.
- **Source References & Excerpts:** Links to supporting Confluence pages or Jira work items/comments, short verbatim evidence excerpts, and the content version number at the time of capture.
- **Stakeholder & Graph Links:** Atlassian Account IDs (`accountId`) of deciders and consulted/informed teammates, plus Atlassian Resource Identifiers (ARIs) of linked goals, projects, teams, pages, and work items.
- **Operational Settings & Cursors:** Configured space/project keys to scan, per-space scan timestamps, and daily Forge LLM token usage counters.

## 2. Where Data Is Processed (Zero External Egress)

- **Hosting:** All compute and storage run on Atlassian Forge (`@forge/sql`, `@forge/kvs`, `@forge/events`). Qeelnote defines zero `remotes` and zero `permissions.external` network scopes.
- **AI Processing:** Extraction and contradiction checks run exclusively through **Atlassian Forge LLMs** (`@forge/llm`). Your Confluence pages, Jira comments, and decision records are never transmitted to external AI endpoints or third-party APIs.

## 3. Access Control & Read-Time Permission Checks

Qeelnote enforces Atlassian user permissions on read (`api.asUser()`):

- Before returning any source excerpt in the UI or in **Ask Qeelnote** (Rovo), Qeelnote verifies that the requesting user has permission to view the underlying Confluence page or Jira issue.
- If a user lacks access to a source page or issue, the excerpt is omitted (`accessRestricted: true`) and restricted records are excluded from Rovo search results.
- Teamwork Graph context queries always run as the signed-in user (`api.asUser().requestTeamworkGraph()`), inheriting Atlassian's graph visibility controls.

## 4. Data Retention & Deletion

- All data resides within your Atlassian Cloud app installation storage.
- Administrators and authorized users can dismiss suggestions, reverse or supersede decisions, and export register records to CSV at any time.
- Uninstalling Qeelnote from your Atlassian site stops all scheduled scans immediately; stored app data follows Atlassian Forge's standard tenant app storage lifecycle and deletion policies.

## 5. Contact

For privacy questions or data requests, contact **martinsngene9@gmail.com**.
