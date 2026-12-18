---
title: Ask Qeelnote in Rovo
path: /docs/rovo
owner: Backend Lead
---

# Using Ask Qeelnote in Rovo

**Ask Qeelnote** is a Rovo agent connected directly to your confirmed Decision Register and the Atlassian **Teamwork Graph**. Anyone — from a newly onboarded teammate to an executive reviewing policy history — can ask *why* something was decided and get a cited answer in seconds.

## Example Questions to Try

- *"Why did we drop the free tier, and are there any exceptions?"*
- *"Why did we choose Paystack over Stripe for West African card payments?"*
- *"What is our current Q1 discount policy across Marketing and Sales?"*
- *"Which active decisions affect our flight refund SLA or employee travel stipend?"*
- *"Log a proposed decision that we will standardize partner hotel invoices in USD starting Q2."*

## How Ask Qeelnote Actions Work

| Action | Key | What It Does |
|---|---|---|
| Search Decisions | `search-decisions` | Searches active, stale, and superseded decisions by keyword, topic, or date range while filtering out any decision whose source page or Jira issue you lack permission to view. |
| Get Decision Detail | `get-decision` | Retrieves the full decision record (`QN-n`), rationale, considered alternatives, decider, source excerpt, conflict/supersede notes, and live Teamwork Graph impact (owning team, goals, projects, and work items). |
| Log Proposed Decision | `log-decision` | Drafts a `proposed` decision directly from Rovo chat and returns a one-click confirmation link. Never creates an active decision without human sign-off. |

## Built-In Permission Safety

Every read action runs in the asking user's Atlassian security context (`asUser`). If a decision's underlying Confluence page or Jira issue is restricted from the asking user, Ask Qeelnote never exposes that decision or its source excerpt.
