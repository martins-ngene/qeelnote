/**
 * Lane A — Deterministic Staleness Rules (No LLM) & Space Decision Health Score
 *
 * Implements docs/extraction-spec.md §5.3:
 *  1. review_overdue: review date passed (reviewOn < referenceDate)
 *  2. goal_closed: linked goal completed or archived
 *  3. decider_left_team: decider no longer in the owning team (from TWG check on view)
 *  4. superseded_still_active: superseding decision exists while this decision is still active
 */

import {
  ConflictFlagDTO,
  DecisionDTO,
  DecisionGraphContextDTO,
  SpaceHealthScoreDTO,
  StaleReason
} from './types.js';

const CLOSED_GOAL_STATES = new Set([
  'completed',
  'complete',
  'closed',
  'archived',
  'cancelled',
  'canceled',
  'done',
  'retired'
]);

export interface StalenessEvaluationInput {
  decision: DecisionDTO;
  referenceDate?: string; // YYYY-MM-DD (defaults to today UTC)
  graphContext?: DecisionGraphContextDTO;
  activeSupersedingDecisionExists?: boolean;
}

export interface StalenessEvaluationResult {
  isStale: boolean;
  reasons: StaleReason[];
}

export function todayUtcDateString(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function evaluateDecisionStaleness(
  input: StalenessEvaluationInput
): StalenessEvaluationResult {
  const { decision, graphContext, activeSupersedingDecisionExists } = input;
  const referenceDate = input.referenceDate ?? todayUtcDateString();

  // Only active or already-stale decisions are evaluated for staleness
  if (decision.status !== 'active' && decision.status !== 'stale') {
    return { isStale: false, reasons: [] };
  }

  const reasons: StaleReason[] = [];

  // Rule 1: Review date passed
  if (decision.reviewOn && /^\d{4}-\d{2}-\d{2}$/.test(decision.reviewOn)) {
    if (decision.reviewOn < referenceDate) {
      reasons.push('review_overdue');
    }
  }

  // Rule 2: Linked goal completed or archived
  if (graphContext && graphContext.goals.length > 0) {
    const linkedGoalAris = new Set(
      decision.links
        .filter((link) => link.targetType === 'goal')
        .map((link) => link.targetAri)
    );
    const relevantGoals =
      linkedGoalAris.size > 0
        ? graphContext.goals.filter((g) => linkedGoalAris.has(g.ari))
        : graphContext.goals;

    const anyGoalClosed = relevantGoals.some(
      (g) => g.status && CLOSED_GOAL_STATES.has(g.status.trim().toLowerCase())
    );
    if (anyGoalClosed) {
      reasons.push('goal_closed');
    }
  }

  // Rule 3: Decider no longer in owning team
  if (graphContext && graphContext.deciderStillInTeam === false) {
    reasons.push('decider_left_team');
  }

  // Rule 4: Superseding decision exists while old decision is still marked active
  if (
    decision.status === 'active' &&
    (Boolean(decision.supersededById) || Boolean(activeSupersedingDecisionExists))
  ) {
    reasons.push('superseded_still_active');
  }

  return {
    isStale: reasons.length > 0,
    reasons
  };
}

/**
 * Stretch §6.3 — Computes a 0..100 "Decision health" score per space or project.
 */
export function computeSpaceHealthScore(
  spaceOrProject: string,
  decisions: DecisionDTO[],
  openConflicts: ConflictFlagDTO[],
  referenceDate: string = todayUtcDateString()
): SpaceHealthScoreDTO {
  const scoped = decisions.filter(
    (d) => !spaceOrProject || d.spaceOrProject === spaceOrProject
  );
  const activeOrStale = scoped.filter(
    (d) => d.status === 'active' || d.status === 'stale'
  );

  if (activeOrStale.length === 0) {
    return {
      spaceOrProject,
      score: 100,
      grade: 'healthy',
      metrics: {
        totalActive: 0,
        staleCount: 0,
        openConflictCount: 0,
        withRationaleRatio: 1,
        withReviewDateRatio: 1
      }
    };
  }

  const staleCount = activeOrStale.filter((d) => {
    if (d.status === 'stale') return true;
    return evaluateDecisionStaleness({ decision: d, referenceDate }).isStale;
  }).length;

  const scopedIds = new Set(scoped.map((d) => d.id));
  const openConflictCount = openConflicts.filter(
    (c) =>
      c.status === 'open' &&
      (scopedIds.has(c.decisionA.id) || scopedIds.has(c.decisionB.id))
  ).length;

  const withRationaleCount = activeOrStale.filter(
    (d) => Boolean(d.rationale && d.rationale.trim().length >= 10)
  ).length;
  const withReviewDateCount = activeOrStale.filter((d) => Boolean(d.reviewOn)).length;

  const total = activeOrStale.length;
  const staleRatio = staleCount / total;
  const withRationaleRatio = Number((withRationaleCount / total).toFixed(2));
  const withReviewDateRatio = Number((withReviewDateCount / total).toFixed(2));

  let rawScore = 100;
  rawScore -= Math.round(staleRatio * 40);
  rawScore -= Math.min(30, openConflictCount * 15);
  rawScore -= Math.round((1 - withRationaleRatio) * 20);
  rawScore -= Math.round((1 - withReviewDateRatio) * 10);

  const score = Math.max(0, Math.min(100, rawScore));
  const grade = score >= 80 ? 'healthy' : score >= 55 ? 'attention' : 'at_risk';

  return {
    spaceOrProject,
    score,
    grade,
    metrics: {
      totalActive: activeOrStale.filter((d) => d.status === 'active').length,
      staleCount,
      openConflictCount,
      withRationaleRatio,
      withReviewDateRatio
    }
  };
}
