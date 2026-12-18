/**
 * Lane A — Weekly Digest Generator (F14) & CSV Register Exporter (Stretch §6.3)
 *
 * - Weekly Digest generates both clean Markdown and Confluence Storage Format XHTML,
 *   and optionally publishes a Confluence page in the target space via Confluence v2 REST.
 * - CSV Exporter follows RFC 4180 and neutralizes spreadsheet formula injection (=, +, -, @).
 */

import api, { route } from '@forge/api';
import {
  ConflictFlagDTO,
  DecisionDTO,
  ExportDecisionsCsvOutput,
  GenerateWeeklyDigestOutput,
  QeelnoteError
} from './types.js';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeCsvCell(raw: string | undefined | null): string {
  if (raw === undefined || raw === null) return '';
  let str = String(raw).replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  // Prevent CSV/spreadsheet formula execution if opened in Excel or Google Sheets
  if (/^[=+\-@\t]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportDecisionsToCsv(
  decisions: DecisionDTO[],
  spaceOrProject?: string
): ExportDecisionsCsvOutput {
  const headers = [
    'ID',
    'Title',
    'Statement',
    'Status',
    'Topic',
    'Decided By',
    'Decided On',
    'Review On',
    'Supersedes',
    'Superseded By',
    'Space/Project',
    'Rationale',
    'Alternatives',
    'Primary Source URL'
  ];

  const rows = [headers.join(',')];

  for (const d of decisions) {
    const cells = [
      sanitizeCsvCell(d.id),
      sanitizeCsvCell(d.title),
      sanitizeCsvCell(d.statement),
      sanitizeCsvCell(d.status),
      sanitizeCsvCell(d.topicName ?? ''),
      sanitizeCsvCell(d.decidedByAccountId),
      sanitizeCsvCell(d.decidedOn),
      sanitizeCsvCell(d.reviewOn ?? ''),
      sanitizeCsvCell(d.supersedesId ?? ''),
      sanitizeCsvCell(d.supersededById ?? ''),
      sanitizeCsvCell(d.spaceOrProject ?? ''),
      sanitizeCsvCell(d.rationale ?? ''),
      sanitizeCsvCell(d.alternatives.join(' | ')),
      sanitizeCsvCell(d.sources[0]?.url ?? '')
    ];
    rows.push(cells.join(','));
  }

  const dateTag = new Date().toISOString().slice(0, 10);
  const scopeSlug = spaceOrProject ? `-${spaceOrProject.toLowerCase()}` : '';

  return {
    filename: `qeelnote-decisions${scopeSlug}-${dateTag}.csv`,
    csv: rows.join('\n'),
    rowCount: decisions.length
  };
}

export interface BuildWeeklyDigestOptions {
  spaceKey: string;
  decisions: DecisionDTO[];
  openConflicts: ConflictFlagDTO[];
  windowDays?: number;
  now?: Date;
}

export function buildWeeklyDigestContent(
  opts: BuildWeeklyDigestOptions
): Omit<GenerateWeeklyDigestOutput, 'publishedPageId' | 'publishedPageUrl'> {
  const now = opts.now ?? new Date();
  const windowDays = opts.windowDays ?? 7;
  const cutoffIsoDate = new Date(now.getTime() - windowDays * 86_400_000)
    .toISOString()
    .slice(0, 10);
  const todayDate = now.toISOString().slice(0, 10);
  const spaceKey = opts.spaceKey.trim().toUpperCase();

  const scopedDecisions = opts.decisions.filter(
    (d) => !d.spaceOrProject || d.spaceOrProject.toUpperCase() === spaceKey
  );
  const scopedIds = new Set(scopedDecisions.map((d) => d.id));

  const newDecisions = scopedDecisions.filter(
    (d) => d.status === 'active' && d.decidedOn >= cutoffIsoDate
  );
  const superseded = scopedDecisions.filter((d) => d.status === 'superseded');
  const stale = scopedDecisions.filter(
    (d) => d.status === 'stale' || (d.staleReasons && d.staleReasons.length > 0)
  );
  const conflicts = opts.openConflicts.filter(
    (c) =>
      c.status === 'open' &&
      (scopedIds.has(c.decisionA.id) || scopedIds.has(c.decisionB.id))
  );

  const title = `Qeelnote Weekly Decision Digest (${spaceKey}) — ${todayDate}`;

  const mdLines: string[] = [
    `# ${title}`,
    '',
    `Summary of team decisions for **${spaceKey}** covering ${cutoffIsoDate} to ${todayDate}.`,
    '',
    `## New Decisions (${newDecisions.length})`
  ];

  if (newDecisions.length === 0) {
    mdLines.push('- No new decisions confirmed in this period.');
  } else {
    for (const d of newDecisions) {
      mdLines.push(`- **${d.id}: ${d.title}** — ${d.statement} *(Decided on ${d.decidedOn})*`);
    }
  }

  mdLines.push('', `## Open Contradictions (${conflicts.length})`);
  if (conflicts.length === 0) {
    mdLines.push('- No open decision conflicts.');
  } else {
    for (const c of conflicts) {
      mdLines.push(
        `- **[${c.severity.toUpperCase()}] ${c.decisionA.id} vs ${c.decisionB.id}** — ${c.reason}`
      );
    }
  }

  mdLines.push('', `## Stale Decisions Needing Review (${stale.length})`);
  if (stale.length === 0) {
    mdLines.push('- All active decisions are within their review window.');
  } else {
    for (const d of stale) {
      const reasons = (d.staleReasons ?? ['review_overdue']).join(', ');
      mdLines.push(`- **${d.id}: ${d.title}** — ${d.statement} *(Reasons: ${reasons})*`);
    }
  }

  mdLines.push('', `## Recently Superseded (${superseded.length})`);
  if (superseded.length === 0) {
    mdLines.push('- No superseded decisions.');
  } else {
    for (const d of superseded) {
      mdLines.push(
        `- **${d.id}: ${d.title}**${d.supersededById ? ` → replaced by **${d.supersededById}**` : ''}`
      );
    }
  }

  const renderListXhtml = (items: string[], emptyMsg: string): string => {
    if (items.length === 0) {
      return `<p>${escapeHtml(emptyMsg)}</p>`;
    }
    return `<ul>${items.map((item) => `<li>${item}</li>`).join('')}</ul>`;
  };

  const storageXhtml = [
    `<p>Summary of team decisions for <strong>${escapeHtml(spaceKey)}</strong> covering ${escapeHtml(cutoffIsoDate)} to ${escapeHtml(todayDate)}.</p>`,
    `<h2>New Decisions (${newDecisions.length})</h2>`,
    renderListXhtml(
      newDecisions.map(
        (d) =>
          `<strong>${escapeHtml(d.id)}: ${escapeHtml(d.title)}</strong> — ${escapeHtml(d.statement)} <em>(Decided on ${escapeHtml(d.decidedOn)})</em>`
      ),
      'No new decisions confirmed in this period.'
    ),
    `<h2>Open Contradictions (${conflicts.length})</h2>`,
    renderListXhtml(
      conflicts.map(
        (c) =>
          `<strong>[${escapeHtml(c.severity.toUpperCase())}] ${escapeHtml(c.decisionA.id)} vs ${escapeHtml(c.decisionB.id)}</strong> — ${escapeHtml(c.reason)}`
      ),
      'No open decision conflicts.'
    ),
    `<h2>Stale Decisions Needing Review (${stale.length})</h2>`,
    renderListXhtml(
      stale.map(
        (d) =>
          `<strong>${escapeHtml(d.id)}: ${escapeHtml(d.title)}</strong> — ${escapeHtml(d.statement)}`
      ),
      'All active decisions are within their review window.'
    ),
    `<h2>Recently Superseded (${superseded.length})</h2>`,
    renderListXhtml(
      superseded.map(
        (d) =>
          `<strong>${escapeHtml(d.id)}: ${escapeHtml(d.title)}</strong>${
            d.supersededById ? ` → replaced by <strong>${escapeHtml(d.supersededById)}</strong>` : ''
          }`
      ),
      'No superseded decisions.'
    )
  ].join('\n');

  return {
    spaceKey,
    title,
    markdown: mdLines.join('\n'),
    storageXhtml,
    counts: {
      newDecisions: newDecisions.length,
      superseded: superseded.length,
      stale: stale.length,
      openConflicts: conflicts.length
    }
  };
}

export async function publishWeeklyDigestToConfluence(
  digest: Omit<GenerateWeeklyDigestOutput, 'publishedPageId' | 'publishedPageUrl'>,
  parentPageId?: string
): Promise<GenerateWeeklyDigestOutput> {
  const spaceLookup = await api
    .asApp()
    .requestConfluence(route`/wiki/api/v2/spaces?keys=${digest.spaceKey}&limit=1`);

  if (!spaceLookup.ok) {
    throw new QeelnoteError(
      'NOT_FOUND',
      `Unable to resolve Confluence space '${digest.spaceKey}' (HTTP ${spaceLookup.status}).`
    );
  }

  const spacePayload = (await spaceLookup.json()) as {
    results?: Array<{ id: string; key: string }>;
  };
  const spaceId = spacePayload.results?.[0]?.id;
  if (!spaceId) {
    throw new QeelnoteError('NOT_FOUND', `Confluence space '${digest.spaceKey}' was not found.`);
  }

  const createRes = await api.asApp().requestConfluence(route`/wiki/api/v2/pages`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      spaceId,
      status: 'current',
      title: digest.title,
      ...(parentPageId ? { parentId: parentPageId } : {}),
      body: {
        representation: 'storage',
        value: digest.storageXhtml
      }
    })
  });

  if (!createRes.ok) {
    throw new QeelnoteError(
      'INTERNAL_ERROR',
      `Failed to publish weekly digest page in '${digest.spaceKey}' (HTTP ${createRes.status}).`
    );
  }

  const created = (await createRes.json()) as {
    id?: string;
    _links?: { base?: string; webui?: string };
  };

  const publishedPageUrl =
    created._links?.base && created._links?.webui
      ? `${created._links.base}${created._links.webui}`
      : created._links?.webui;

  return {
    ...digest,
    publishedPageId: created.id,
    publishedPageUrl
  };
}
