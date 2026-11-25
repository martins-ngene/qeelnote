# Qeelnote: Extraction Spec


**Extraction (Forge LLM, Haiku):**

- Input: changed sections of a page or comment (diff since last scan), at most ~3,000 tokens per chunk.
- Output (strict JSON): `[{statement, decidedBy?, decidedOn?, rationale?, confidence, excerpt}]`.
- Keep a candidate only if confidence is 0.7 or more and the statement contains a commitment ("we will", "decided", "agreed", "going with", "approved").
- Cheap pre-filter before any LLM call: regex for decision language. Pages with no matches are skipped. This keeps cost low.

**Conflict check:**

1. Candidate pairs: same topic (keyword overlap) or same linked goal/project, and both active.
2. LLM prompt (Haiku): "Do these two decisions conflict? Answer JSON {conflict: bool, reason, severity}".
3. Open a ConflictFlag only if `conflict=true`. A human resolves it: supersede, scope (both valid in different contexts), or dismiss.

**Staleness rules (no LLM):** review date passed; linked goal completed or archived; decider no longer in the owning team; superseding decision exists but the old one is still marked active.

**Budget guard:** daily LLM token budget in settings (default enough for about 500 extraction calls); scanner pauses and shows a banner when reached.

---

