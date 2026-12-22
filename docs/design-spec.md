# Qeelnote: Design

Qeelnote is for business teams, so it should feel like a clear document and not a developer tool.

## Principles

- Use plain words. Say "decision", not "record" or "entity".
- The decision statement comes first. Everything else supports it.
- The source is always one click away.
- An AI suggestion is labelled "AI suggestion" and never looks like a confirmed decision.
- Status always has a text label, never color alone.

## Styles

The styles are in `static/register-ui/src/style.css`, shared by the register, the byline item and the issue panel.

| Use | Token or font |
|---|---|
| Heading font | Space Grotesk, bundled with the app |
| Body font | `--ds-font-body` |
| Text, quiet text | `--ds-text`, `--ds-text-subtle` |
| Surfaces | `--ds-surface`, `--ds-surface-sunken`, `--ds-surface-raised` |
| Lines and links | `--ds-border`, `--ds-link` |
| AI suggestion | `--ds-background-accent-purple-subtlest` |
| Good, warning | `--ds-text-success`, `--ds-text-warning`, with matching backgrounds |

These are Atlassian Design System tokens, so the app follows Atlassian's light and dark themes. The layout adapts to screens narrower than 760 px.

## Shared states

| State | What the user sees |
|---|---|
| Loading | "Loading…" |
| Empty | A short message, such as "No new suggestions." |
| Error | What went wrong, with **Retry** |
| No access to a source | The decision, with its source quote hidden |
| AI budget reached | A message with a link to Settings |
