import { describe, expect, it } from 'vitest';
import { buildWeeklyDigestContent, exportDecisionsToCsv } from './exporters.js';
import {
  extractConfluencePageId,
  extractJiraIssueKey,
  PermissiveTestPermissionChecker,
  redactDecisionForViewer
} from './permissions.js';
import {
  InMemoryKeyValueStore,
  KvsDecisionRepository,
  normalizeStatementHash
} from './repository.js';
import { computeSpaceHealthScore, evaluateDecisionStaleness } from './staleness.js';
import { computeNextDecisionStatus } from './status-machine.js';

describe('Lane A: Status Machine', () => {
  it('enforces human confirmation before proposed becomes active', () => {
    expect(() =>
      computeNextDecisionStatus({
        currentStatus: 'proposed',
        action: 'confirm',
        isAutomatedRule: true
      })
    ).toThrow(/human user must confirm/i);

    expect(
      computeNextDecisionStatus({
        currentStatus: 'proposed',
        action: 'confirm',
        actorAccountId: 'acc-ada'
      })
    ).toBe('active');
  });

  it('supports active -> superseded / reversed / stale -> active and blocks invalid transitions', () => {
    expect(
      computeNextDecisionStatus({
        currentStatus: 'active',
        action: 'supersede',
        actorAccountId: 'acc-ada',
        supersededById: 'QN-12'
      })
    ).toBe('superseded');

    expect(() =>
      computeNextDecisionStatus({
        currentStatus: 'active',
        action: 'supersede',
        actorAccountId: 'acc-ada'
      })
    ).toThrow(/supersededById is required/i);

    expect(
      computeNextDecisionStatus({
        currentStatus: 'active',
        action: 'mark_stale',
        isAutomatedRule: true
      })
    ).toBe('stale');

    expect(
      computeNextDecisionStatus({
        currentStatus: 'stale',
        action: 'mark_reviewed',
        actorAccountId: 'acc-ada'
      })
    ).toBe('active');

    expect(() =>
      computeNextDecisionStatus({
        currentStatus: 'proposed',
        action: 'supersede',
        actorAccountId: 'acc-ada',
        supersededById: 'QN-2'
      })
    ).toThrow(/Invalid status transition/i);
  });
});

describe('Lane A: Staleness Rules & Space Health Score', () => {
  it('detects all 4 non-LLM staleness conditions', () => {
    const baseDecision = {
      id: 'QN-4',
      title: 'Keep free tier for NGOs',
      statement: 'We will keep a free tier for registered NGOs.',
      alternatives: [],
      status: 'active' as const,
      decidedByAccountId: 'acc-tunde',
      decidedOn: '2026-09-01',
      reviewOn: '2026-11-01',
      sources: [],
      links: [
        {
          id: 'lnk-1',
          decisionId: 'QN-4',
          targetType: 'goal' as const,
          targetAri: 'ari:cloud:townsquare::goal/g-1',
          relation: 'affects' as const
        }
      ],
      stakeholders: [],
      createdAt: '2026-09-01T10:00:00.000Z',
      updatedAt: '2026-09-01T10:00:00.000Z'
    };

    const evalResult = evaluateDecisionStaleness({
      decision: baseDecision,
      referenceDate: '2026-12-18',
      activeSupersedingDecisionExists: true,
      graphContext: {
        teamMembers: [],
        goals: [{ ari: 'ari:cloud:townsquare::goal/g-1', name: 'Q3 NGO Pilot', status: 'Archived' }],
        projects: [],
        workItems: [],
        deciderStillInTeam: false
      }
    });

    expect(evalResult.isStale).toBe(true);
    expect(evalResult.reasons).toEqual([
      'review_overdue',
      'goal_closed',
      'decider_left_team',
      'superseded_still_active'
    ]);

    const health = computeSpaceHealthScore('SALES', [{ ...baseDecision, spaceOrProject: 'SALES' }], [], '2026-12-18');
    expect(health.score).toBeLessThan(80);
    expect(health.metrics.staleCount).toBe(1);
  });
});

describe('Lane A: Repository CRUD, Deduplication, Conflicts & Permissions', () => {
  it('assigns sequential QN-n IDs, deduplicates suggestions, and resolves conflicts', async () => {
    const repo = new KvsDecisionRepository(new InMemoryKeyValueStore());

    const qn1 = await repo.recordDecision(
      {
        title: 'Keep free tier for NGOs',
        statement: 'Sales agreed to keep a free tier for registered NGOs.',
        rationale: 'Supports nonprofit travel partners.',
        alternatives: ['Paid discount'],
        decidedByAccountId: 'acc-sales',
        decidedOn: '2026-10-15',
        topicName: 'Pricing & Packaging',
        spaceOrProject: 'SALES',
        source: {
          type: 'confluence_page',
          url: 'https://northwind.atlassian.net/wiki/spaces/SALES/pages/101',
          contentAri: 'ari:cloud:confluence:site:page/101',
          excerpt: 'Sales agreed to keep a free tier for registered NGOs.',
          contentVersion: '3'
        }
      },
      'acc-sales'
    );

    expect(qn1.id).toBe('QN-1');
    expect(qn1.sources[0]?.contentVersion).toBe('3');

    // Duplicate statement hash check
    expect(await repo.hasStatementHash(normalizeStatementHash(qn1.statement))).toBe(true);
    const dupSug = await repo.saveSuggestion({
      sourceType: 'confluence_page',
      sourceAri: 'ari:cloud:confluence:site:page/101',
      sourceUrl: 'https://northwind.atlassian.net/wiki/spaces/SALES/pages/101',
      sourceTitle: 'Sales Pricing Policy',
      contentVersion: '3',
      proposedStatement: 'Sales agreed to keep a free tier for registered NGOs!',
      excerpt: 'Sales agreed to keep a free tier for registered NGOs.',
      confidence: 0.91
    });
    expect(dupSug).toBeNull();

    // New suggestion -> confirm -> QN-2
    const sug = await repo.saveSuggestion({
      sourceType: 'confluence_page',
      sourceAri: 'ari:cloud:confluence:site:page/202',
      sourceUrl: 'https://northwind.atlassian.net/wiki/spaces/MKT/pages/202',
      sourceTitle: 'Q1 Pricing Sync',
      spaceOrProject: 'MKT',
      contentVersion: '5',
      proposedStatement: 'We will drop the free tier from Feb 1.',
      excerpt: 'We will drop the free tier from Feb 1 across self-serve plans.',
      confidence: 0.86
    });
    expect(sug).not.toBeNull();

    const bylineBefore = await repo.getPageDecisionsSummary('202');
    expect(bylineBefore.suggestions).toHaveLength(1);
    expect(bylineBefore.decisions).toHaveLength(0);

    const qn2 = await repo.confirmSuggestion(
      {
        suggestionId: sug!.id,
        title: 'Drop self-serve free tier from Feb 1',
        statement: 'We will drop the free tier from Feb 1.',
        rationale: 'Free tier support load exceeded conversion value.',
        alternatives: ['Keep free tier capped at 3 travelers'],
        decidedByAccountId: 'acc-ada',
        decidedOn: '2026-11-20',
        topicName: 'Pricing & Packaging'
      },
      'acc-ada'
    );
    expect(qn2.id).toBe('QN-2');
    expect(qn2.status).toBe('active');

    // Flag and resolve conflict via scoped update
    const conflict = await repo.createConflictFlag({
      decisionAId: qn2.id,
      decisionBId: qn1.id,
      reason: 'QN-2 drops the free tier whereas QN-1 keeps a free tier for NGOs.',
      severity: 'high'
    });
    expect(conflict.status).toBe('open');

    const resolved = await repo.resolveConflict(
      {
        conflictId: conflict.id,
        resolution: 'scope',
        winningDecisionId: qn2.id,
        scopedStatementUpdate: 'We will drop the free tier from Feb 1, except for verified NGOs under QN-1.',
        note: 'Both valid: commercial self-serve drops free tier; NGOs keep free access.'
      },
      'acc-ada'
    );
    expect(resolved.status).toBe('resolved_scoped');

    const updatedQn2 = await repo.getDecisionById('QN-2');
    expect(updatedQn2?.statement).toContain('except for verified NGOs');

    // Permission redaction check
    const restrictedChecker = new PermissiveTestPermissionChecker(['/pages/202']);
    const redacted = await redactDecisionForViewer(updatedQn2!, restrictedChecker);
    expect(redacted.canViewAtLeastOneSource).toBe(false);
    expect(redacted.decision.sources[0]?.excerpt).toBeUndefined();
    expect(redacted.decision.sources[0]?.accessRestricted).toBe(true);

    // Digest & CSV export checks
    const all = await repo.listDecisions();
    const digest = buildWeeklyDigestContent({
      spaceKey: 'MKT',
      decisions: all.items,
      openConflicts: [],
      windowDays: 365,
      now: new Date('2026-12-18T00:00:00Z')
    });
    expect(digest.markdown).toContain('QN-2');
    expect(digest.storageXhtml).toContain('<h2>New Decisions');

    const csvOut = exportDecisionsToCsv([
      {
        ...updatedQn2!,
        rationale: '=CMD("evil")'
      }
    ]);
    expect(csvOut.csv).toContain("'=CMD(\"\"evil\"\")");
    expect(extractConfluencePageId(qn1.sources[0]!)).toBe('101');
    expect(
      extractJiraIssueKey({
        id: 's-1',
        decisionId: 'QN-1',
        type: 'jira_issue',
        url: 'https://northwind.atlassian.net/browse/NWT-42'
      })
    ).toBe('NWT-42');
  });
});
