/**
 * Lane A — Decision Status State Machine
 *
 * Allowed transitions from docs/data-model.md:
 *   proposed --confirm--> active --supersede--> superseded
 *                           |    --reverse-->   reversed
 *                           |    --rules-->     stale --review--> active
 *
 * Plus retiring a stale decision upon review:
 *   stale --supersede--> superseded
 *   stale --reverse-->   reversed
 *
 * Invariant: Nothing transitions from `proposed` to `active` without an explicit
 * human `confirm` transition (confirmedActorAccountId must be a real user accountId).
 */

import { DecisionStatus, QeelnoteError, TransitionAction } from './types.js';

export type InternalStatusTransition = TransitionAction | 'mark_stale';

const ALLOWED_TRANSITIONS: Record<
  DecisionStatus,
  Partial<Record<InternalStatusTransition, DecisionStatus>>
> = {
  proposed: {
    confirm: 'active'
  },
  active: {
    supersede: 'superseded',
    reverse: 'reversed',
    mark_stale: 'stale',
    mark_reviewed: 'active'
  },
  stale: {
    mark_reviewed: 'active',
    supersede: 'superseded',
    reverse: 'reversed',
    mark_stale: 'stale'
  },
  superseded: {},
  reversed: {}
};

export interface StatusTransitionContext {
  currentStatus: DecisionStatus;
  action: InternalStatusTransition;
  actorAccountId?: string;
  isAutomatedRule?: boolean;
  supersededById?: string;
}

export function computeNextDecisionStatus(ctx: StatusTransitionContext): DecisionStatus {
  const { currentStatus, action, actorAccountId, isAutomatedRule, supersededById } = ctx;

  if (action === 'confirm') {
    if (isAutomatedRule || !actorAccountId || actorAccountId.trim().length === 0) {
      throw new QeelnoteError(
        'HUMAN_CONFIRM_REQUIRED',
        'A human user must confirm a proposed decision before it becomes active.'
      );
    }
  }

  if (action === 'mark_reviewed' && isAutomatedRule) {
    throw new QeelnoteError(
      'HUMAN_CONFIRM_REQUIRED',
      'Only a human reviewer can clear a stale decision back to active.'
    );
  }

  if (action === 'supersede' && (!supersededById || supersededById.trim().length === 0)) {
    throw new QeelnoteError(
      'VALIDATION_ERROR',
      'supersededById is required when superseding a decision.',
      'supersededById'
    );
  }

  const nextStatus = ALLOWED_TRANSITIONS[currentStatus]?.[action];
  if (!nextStatus) {
    throw new QeelnoteError(
      'VALIDATION_ERROR',
      `Invalid status transition: cannot perform '${action}' when decision status is '${currentStatus}'.`
    );
  }

  return nextStatus;
}

export function canTransitionDecision(
  currentStatus: DecisionStatus,
  action: InternalStatusTransition
): boolean {
  return Boolean(ALLOWED_TRANSITIONS[currentStatus]?.[action]);
}
