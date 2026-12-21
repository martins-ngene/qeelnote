---
title: Support
path: /support
owner: Backend Lead & Frontend Engineer
---

# Qeelnote Support

Need help installing Qeelnote, configuring scanned spaces, tuning your daily Forge LLM token budget, or connecting Teamwork Graph modules?

## Contact Channels

- **Email:** **martinsngene9@gmail.com**
- **Target Response Window:** Within 1 business day (Monday–Friday, 09:00–18:00 WAT / UTC+1).

## Quick Troubleshooting

1. **Scanner paused banner shown in Settings or Inbox:**
   - Your workspace reached its configured **Daily LLM Token Budget**. Raise the daily token cap in **Qeelnote Decisions → Settings** or wait until 00:00 UTC when the daily counter resets automatically.
2. **Source excerpt hidden (`Access restricted`):**
   - Qeelnote checks Confluence page and Jira issue permissions as the viewing user (`asUser`). Grant the user view access on the underlying Confluence page or Jira project to reveal the verbatim excerpt.
3. **Teamwork Graph Impact section shows empty goals or teams:**
   - Ensure the decision-maker belongs to an Atlassian Team and that Goals/Projects are linked to that team in Atlassian Home / Jira.
