---
title: How Qeelnote Uses AI Responsibly
path: /docs/ai
owner: Backend Lead
---

# How Qeelnote Uses AI

Qeelnote uses Atlassian **Forge LLMs** (Claude Haiku) strictly as a careful assistant — never as an unsupervised decision-maker.

## What the AI Does

1. **Suggests candidate decisions from changed content:**
   - Before any model call runs, Qeelnote diffs changed paragraphs since the last scan and applies a deterministic regex pre-filter for commitment language (*"we will"*, *"decided"*, *"agreed"*, *"going with"*, *"approved"*). Pages without commitment language never invoke the LLM.
   - Matching chunks (`<= 3,000` tokens) are analyzed via Forge LLMs using a strict JSON schema validator. Only candidates with confidence `>= 0.70` and explicit commitment phrasing enter the **Suggestions Inbox**.
2. **Flags potential contradictions across teams:**
   - When a human confirms a new decision, Qeelnote compares it against active decisions sharing the same topic, domain keywords, or linked Teamwork Graph goal/project.
   - If two decisions contradict each other (for example, *"no discounts in Q1"* vs. *"20% discount for annual deals"*), Qeelnote opens a **Conflict Flag** for human review.

## What the AI Never Does

- **Never records an active decision automatically:** Every suggestion and Rovo chat draft stays clearly labeled as a suggestion or `proposed` item until a human user confirms it.
- **Never edits your Confluence pages or Jira issues:** Qeelnote only reads content and stores version-pinned excerpts (`contentVersion`) with clickable links back to the source.
- **Never sends data outside Atlassian:** All inference runs inside Atlassian's hosted **Forge LLMs** runtime with zero external network egress.
- **Never uses AI where deterministic rules work better:** Staleness checks (overdue review dates, completed/archived Teamwork Graph goals, deciders leaving the owning team, or superseded decisions left active) run deterministically without spending LLM tokens.
