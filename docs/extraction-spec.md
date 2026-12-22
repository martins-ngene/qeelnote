# Qeelnote: Finding and Checking Decisions

## 1. Scanning

The code is in `src/scanner/`. It reads content as the app, and never calls the Teamwork Graph.

- **When:** every hour, when a Confluence page is created or updated, and when someone clicks **Scan now**.
- **What:** up to 25 recently changed pages in each chosen space, and comments on up to 15 recently updated work items in each chosen project.
- **Only what changed:** Qeelnote remembers a fingerprint of each paragraph, so unchanged text isn't read again.
- **Cheap filter first:** text goes to the AI only if it contains decision wording, such as "we decided", "agreed to", "going with" or "Decision:".
- **Size:** each piece is at most about 3,000 tokens.
- **Nothing skipped on failure:** the scan position moves forward only after the text has been queued.

The page trigger reads any Confluence page that changes, not only pages in the chosen spaces.

## 2. AI extraction

The code is in `src/extract/extract.ts`. It uses Claude Haiku through Forge LLMs, at temperature 0.

The model returns a list of candidates:

```json
[{ "statement": "", "decidedBy": "", "decidedOn": "", "rationale": "", "confidence": 0.0, "excerpt": "" }]
```

- The answer is checked against this shape. If it is invalid, Qeelnote asks once for a corrected answer, then drops it.
- A candidate is kept only if its confidence is 0.7 or higher and its statement contains a commitment.
- Repeats of existing suggestions and decisions are dropped.
- What is left goes to the suggestions inbox with its source link, page version and quote.

## 3. Conflict check

The code is in `src/extract/conflict-checker.ts`. It runs when a decision becomes active.

1. Qeelnote picks active decisions that share a topic, a linked goal or project, or at least two important words.
2. It asks the model whether each pair conflicts, with a reason and a severity.
3. It opens a warning only when the answer is yes.

If the AI is unavailable, the decision is still saved and no warning is opened.

A person settles each conflict:

| Choice | What happens |
|---|---|
| Clarify scope | One decision's wording is updated so that both can stand |
| Replace | The losing decision becomes **superseded** and points to the winner |
| Dismiss | The warning closes and both decisions stay the same |

## 4. Review rules

These rules use no AI. The code is in `src/registry/staleness.ts`.

| Rule | Checked |
|---|---|
| The review date has passed | Whenever the decision is read |
| A newer decision replaces it, but it is still active | Whenever the decision is read |
| A linked goal is finished or archived | When someone opens the decision, using the Teamwork Graph |
| The person who decided has left the owning team | When someone opens the decision, using the Teamwork Graph |

## 5. AI budget

The daily limit is 1,750,000 tokens by default, which is about 500 extraction calls. It can be changed in Settings. When it is reached, scanning and AI calls stop until the next day in UTC, or until the limit is raised.
