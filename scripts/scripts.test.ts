import { describe, expect, it } from 'vitest';
import { PERSISTED_QUERY_SPECS } from './register-persisted-queries.js';
import { runAllReviewGates } from './review-gates.js';
import { validateNorthwindSeedDataset } from './seed-northwind.js';

describe('Scripts: Northwind Seed Dataset, Persisted Query Specs & Review Gates', () => {
  it('validates >= 10 pre-filter-discoverable Northwind decisions and planted contradictions', () => {
    const summary = validateNorthwindSeedDataset();
    expect(summary.totalEmbeddedDecisions).toBeGreaterThanOrEqual(10);
    expect(summary.plantedContradictionPairs).toBeGreaterThanOrEqual(2);
    expect(summary.preFilterMatchedParagraphs).toBeGreaterThanOrEqual(10);
  });

  it('exports valid Teamwork Graph persisted query registration specs', () => {
    expect(PERSISTED_QUERY_SPECS).toHaveLength(2);
    expect(PERSISTED_QUERY_SPECS[0]?.graphqlDocument).toContain('QeelnoteCuratedTeamImpact');
  });

  it('passes all 8 automated Qeelnote review gates', () => {
    const results = runAllReviewGates();
    for (const r of results) {
      expect(r.passed, `${r.name}: ${r.detail}`).toBe(true);
    }
    expect(results).toHaveLength(8);
  });
});
