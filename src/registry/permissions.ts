/**
 * Lane A — Source View Permission Enforcement (`asUser`)
 *
 * Implements Trust & Privacy Invariant #2 (docs/data-contract.md & docs/checklists.md §14.2):
 * Users only see source excerpts for Confluence pages and Jira issues they have permission
 * to view (`api.asUser()`). If access is denied (401/403/404), `excerpt` is stripped and
 * `accessRestricted: true` is returned on the DecisionSourceDTO.
 */

import api, { route } from '@forge/api';
import { DecisionDTO, DecisionSourceDTO } from './types.js';

export interface SourcePermissionChecker {
  canViewSource(source: DecisionSourceDTO): Promise<boolean>;
}

export function extractConfluencePageId(source: DecisionSourceDTO): string | null {
  if (source.contentAri) {
    const ariMatch = source.contentAri.match(/page\/(\d+)/);
    if (ariMatch?.[1]) return ariMatch[1];
    if (/^\d+$/.test(source.contentAri)) return source.contentAri;
  }
  const urlMatch = source.url.match(/\/pages\/(\d+)/);
  if (urlMatch?.[1]) return urlMatch[1];
  return null;
}

export function extractJiraIssueKey(source: DecisionSourceDTO): string | null {
  if (source.contentAri) {
    const keyMatch = source.contentAri.match(/\b([A-Z][A-Z0-9_]+-\d+)\b/);
    if (keyMatch?.[1]) return keyMatch[1];
  }
  const browseMatch = source.url.match(/\/browse\/([A-Z][A-Z0-9_]+-\d+)/i);
  if (browseMatch?.[1]) return browseMatch[1].toUpperCase();
  return null;
}

export class ForgeAsUserPermissionChecker implements SourcePermissionChecker {
  private readonly cache = new Map<string, boolean>();

  async canViewSource(source: DecisionSourceDTO): Promise<boolean> {
    if (source.type === 'confluence_page') {
      const pageId = extractConfluencePageId(source);
      if (!pageId) return false;
      const cacheKey = `conf:${pageId}`;
      const cached = this.cache.get(cacheKey);
      if (cached !== undefined) return cached;

      try {
        const res = await api
          .asUser()
          .requestConfluence(route`/wiki/api/v2/pages/${pageId}`);
        const allowed = res.ok;
        this.cache.set(cacheKey, allowed);
        return allowed;
      } catch {
        this.cache.set(cacheKey, false);
        return false;
      }
    }

    if (source.type === 'jira_comment' || source.type === 'jira_issue') {
      const issueKey = extractJiraIssueKey(source);
      if (!issueKey) return false;
      const cacheKey = `jira:${issueKey}`;
      const cached = this.cache.get(cacheKey);
      if (cached !== undefined) return cached;

      try {
        const res = await api
          .asUser()
          .requestJira(route`/rest/api/3/issue/${issueKey}?fields=summary`);
        const allowed = res.ok;
        this.cache.set(cacheKey, allowed);
        return allowed;
      } catch {
        this.cache.set(cacheKey, false);
        return false;
      }
    }

    // Manual or Rovo chat entries without restricted page/issue backing are visible to workspace users
    return true;
  }
}

export class PermissiveTestPermissionChecker implements SourcePermissionChecker {
  constructor(private readonly deniedUrlSubstrings: string[] = []) {}

  async canViewSource(source: DecisionSourceDTO): Promise<boolean> {
    return !this.deniedUrlSubstrings.some(
      (sub) =>
        source.url.includes(sub) ||
        (source.contentAri ? source.contentAri.includes(sub) : false)
    );
  }
}

/**
 * Redacts `excerpt` and sets `accessRestricted: true` on any source the calling user cannot view.
 */
export async function redactDecisionForViewer(
  decision: DecisionDTO,
  checker: SourcePermissionChecker
): Promise<{ decision: DecisionDTO; canViewAtLeastOneSource: boolean }> {
  if (decision.sources.length === 0) {
    return { decision, canViewAtLeastOneSource: true };
  }

  let visibleCount = 0;
  const redactedSources: DecisionSourceDTO[] = [];

  for (const src of decision.sources) {
    const allowed = await checker.canViewSource(src);
    if (allowed) {
      visibleCount += 1;
      redactedSources.push({ ...src, accessRestricted: false });
    } else {
      redactedSources.push({
        id: src.id,
        decisionId: src.decisionId,
        type: src.type,
        url: src.url,
        contentAri: src.contentAri,
        contentVersion: src.contentVersion,
        excerpt: undefined,
        title: undefined,
        accessRestricted: true
      });
    }
  }

  return {
    decision: {
      ...decision,
      sources: redactedSources
    },
    canViewAtLeastOneSource: visibleCount > 0
  };
}
