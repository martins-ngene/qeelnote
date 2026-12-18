/**
 * Northwind Travel Seed Script (`npm run seed:dry-run` / `npm run seed:northwind`)
 *
 * - `--dry-run`: Validates that all seeded Confluence pages and Jira comments contain
 *   at least 10 pre-filter-discoverable decisions and at least 1 planted contradiction,
 *   printing a verification summary without requiring network credentials.
 * - Live mode: Uses `ATLASSIAN_SITE_URL`, `ATLASSIAN_USER_EMAIL`, and `ATLASSIAN_API_TOKEN`
 *   from environment variables to seed pages across MKT, SALES, OPS, FIN spaces and NWT Jira issues.
 */

import {
  diffChangedParagraphs,
  matchesDecisionPreFilter
} from '../src/scanner/prefilter.js';
import {
  NORTHWIND_CONFLUENCE_PAGES,
  NORTHWIND_JIRA_ISSUES
} from './northwind-seed-data.js';

export interface SeedValidationSummary {
  totalPages: number;
  totalJiraIssues: number;
  totalEmbeddedDecisions: number;
  preFilterMatchedParagraphs: number;
  plantedContradictionPairs: number;
}

export function validateNorthwindSeedDataset(): SeedValidationSummary {
  let totalEmbeddedDecisions = 0;
  let preFilterMatchedParagraphs = 0;
  const contradictionTitles = new Set<string>();

  for (const page of NORTHWIND_CONFLUENCE_PAGES) {
    totalEmbeddedDecisions += page.embeddedDecisions.length;
    const { changedParagraphs } = diffChangedParagraphs(page.storageXhtml, []);
    const matching = changedParagraphs.filter(matchesDecisionPreFilter);
    if (matching.length === 0) {
      throw new Error(
        `Seed page '${page.title}' (${page.spaceKey}) has 0 paragraphs matching the scanner pre-filter.`
      );
    }
    preFilterMatchedParagraphs += matching.length;

    if (page.contradictsPageTitle) {
      const pairKey = [page.title, page.contradictsPageTitle].sort().join(' <-> ');
      contradictionTitles.add(pairKey);
    }
  }

  for (const issue of NORTHWIND_JIRA_ISSUES) {
    totalEmbeddedDecisions += issue.embeddedDecisions.length;
    for (const comment of issue.comments) {
      if (!matchesDecisionPreFilter(comment)) {
        throw new Error(
          `Seed Jira comment on '${issue.summary}' did not match the scanner pre-filter.`
        );
      }
      preFilterMatchedParagraphs += 1;
    }
  }

  if (totalEmbeddedDecisions < 10) {
    throw new Error(
      `M1 requires at least 10 seeded decisions; found ${totalEmbeddedDecisions}.`
    );
  }
  if (contradictionTitles.size < 1) {
    throw new Error('M1 requires at least 1 planted cross-team contradiction.');
  }

  return {
    totalPages: NORTHWIND_CONFLUENCE_PAGES.length,
    totalJiraIssues: NORTHWIND_JIRA_ISSUES.length,
    totalEmbeddedDecisions,
    preFilterMatchedParagraphs,
    plantedContradictionPairs: contradictionTitles.size
  };
}

async function seedLiveAtlassianSite(): Promise<void> {
  const siteUrl = process.env.ATLASSIAN_SITE_URL?.replace(/\/$/, '');
  const email = process.env.ATLASSIAN_USER_EMAIL;
  const token = process.env.ATLASSIAN_API_TOKEN;

  if (!siteUrl || !email || !token) {
    throw new Error(
      'Missing ATLASSIAN_SITE_URL, ATLASSIAN_USER_EMAIL, or ATLASSIAN_API_TOKEN. Run with --dry-run to verify the dataset offline.'
    );
  }

  const authHeader = `Basic ${Buffer.from(`${email}:${token}`).toString('base64')}`;
  const headers = {
    Authorization: authHeader,
    Accept: 'application/json',
    'Content-Type': 'application/json'
  };

  for (const page of NORTHWIND_CONFLUENCE_PAGES) {
    const spRes = await fetch(
      `${siteUrl}/wiki/api/v2/spaces?keys=${encodeURIComponent(page.spaceKey)}&limit=1`,
      { headers }
    );
    if (!spRes.ok) {
      throw new Error(`Failed to look up space ${page.spaceKey}: HTTP ${spRes.status}`);
    }
    const spJson = (await spRes.json()) as { results?: Array<{ id: string }> };
    const spaceId = spJson.results?.[0]?.id;
    if (!spaceId) {
      throw new Error(
        `Space '${page.spaceKey}' not found on ${siteUrl}. Create MKT, SALES, OPS, and FIN spaces first.`
      );
    }

    const createRes = await fetch(`${siteUrl}/wiki/api/v2/pages`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        spaceId,
        status: 'current',
        title: page.title,
        body: {
          representation: 'storage',
          value: page.storageXhtml.trim()
        }
      })
    });

    if (!createRes.ok) {
      process.stdout.write(
        `[SKIP/WARN] Could not create '${page.title}' in ${page.spaceKey} (HTTP ${createRes.status} — may already exist)\n`
      );
    } else {
      process.stdout.write(`[CREATED] Confluence page '${page.title}' in ${page.spaceKey}\n`);
    }
  }

  for (const issue of NORTHWIND_JIRA_ISSUES) {
    const issueRes = await fetch(`${siteUrl}/rest/api/3/issue`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        fields: {
          project: { key: issue.projectKey },
          summary: issue.summary,
          issuetype: { name: 'Task' },
          description: {
            type: 'doc',
            version: 1,
            content: [
              {
                type: 'paragraph',
                content: [{ type: 'text', text: issue.description }]
              }
            ]
          }
        }
      })
    });

    if (!issueRes.ok) {
      process.stdout.write(
        `[SKIP/WARN] Could not create Jira issue '${issue.summary}' in ${issue.projectKey} (HTTP ${issueRes.status})\n`
      );
      continue;
    }

    const createdIssue = (await issueRes.json()) as { key: string };
    process.stdout.write(`[CREATED] Jira work item ${createdIssue.key}: ${issue.summary}\n`);

    for (const comment of issue.comments) {
      await fetch(`${siteUrl}/rest/api/3/issue/${createdIssue.key}/comment`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          body: {
            type: 'doc',
            version: 1,
            content: [
              {
                type: 'paragraph',
                content: [{ type: 'text', text: comment }]
              }
            ]
          }
        })
      });
    }
  }
}

const isDirectRun =
  process.argv[1] && process.argv[1].endsWith('seed-northwind.ts');

if (isDirectRun) {
  const summary = validateNorthwindSeedDataset();
  process.stdout.write(
    `Northwind Travel seed dataset verified: ${summary.totalPages} Confluence pages, ` +
      `${summary.totalJiraIssues} Jira issues, ${summary.totalEmbeddedDecisions} decisions, ` +
      `${summary.plantedContradictionPairs} planted contradiction pairs.\n`
  );

  if (!process.argv.includes('--dry-run')) {
    seedLiveAtlassianSite().catch((err) => {
      process.stderr.write(`${err instanceof Error ? err.message : String(err)}\n`);
      process.exit(1);
    });
  }
}
