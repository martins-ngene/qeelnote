---
title: Setup & First Decision
path: /docs/setup
owner: Backend Lead
---

# Getting Started with Qeelnote

**Qeelnote** (*pronounced "KEEL-note"*, from *Aqeel* — wise, rational) gives your organization a searchable, trustworthy memory for every decision made across Confluence and Jira.

## 1. Install Qeelnote on Your Atlassian Site

1. Open the Qeelnote Forge installation link for your Atlassian Cloud workspace (requires **Confluence**, **Jira**, and **Rovo** enabled on the site).
2. Review the requested Atlassian permissions — Qeelnote runs entirely on Atlassian infrastructure (**Runs on Atlassian** eligible) with zero external network egress.
3. Click **Install** and grant access to your Confluence and Jira site.

## 2. Choose Spaces and Projects to Scan

1. In Confluence, open **Apps → Qeelnote Decisions** from the top navigation bar.
2. Navigate to the **Settings** tab:
   - **Confluence Spaces to Scan:** Select the spaces where your teams publish meeting notes, policy updates, and planning docs (for example `MKT`, `SALES`, `OPS`, `FIN`).
   - **Jira Projects to Scan:** Select the Jira projects where teams resolve trade-offs in work-item comments (for example `NWT`).
   - **Scan Frequency & Review Cadence:** Pick how often the background scanner runs (`Hourly`, `Every 6 hours`, or `Daily`) and the default decision review window (default: `90 days`).
   - **Daily LLM Token Budget:** Keep the safe default (`1,750,000` tokens/day — roughly 500 Haiku extraction calls) or adjust for your team size. When the daily cap is reached, scanning pauses automatically until the next UTC day.

## 3. Record Your First Decision

You can capture a decision in three ways:

- **From any Confluence page:** Click the **Decisions** byline item under the page title and choose **Record decision**. Selected text and the current page version are attached automatically as verifiable evidence.
- **From any Jira work item:** Open the **Qeelnote Decisions** panel on the issue view and click **Record decision**. The work item is linked automatically under *Impact*.
- **From the Suggestions Inbox:** Click **Scan now** in Settings or Suggestions Inbox. Qeelnote reads recently updated pages and comments, skips ordinary chatter via a fast regex pre-filter, and extracts candidate commitments for a human to **Confirm**, **Edit**, or **Dismiss**.

Nothing becomes an active decision in Qeelnote without a human confirmation step.
