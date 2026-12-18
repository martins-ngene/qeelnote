/**
 * Lane C — Teamwork Graph Connector (`graph:connector` module `decisions-connector`)
 *
 * Pushes confirmed Decision records into the Teamwork Graph via `@forge/teamwork-graph`
 * so Atlassian Search and Rovo can discover them alongside pages, goals, and work items.
 *
 * Safety & Trust rules:
 * 1. NEVER pushes `proposed` decisions or unconfirmed AI suggestions.
 * 2. Attaches workspace/stakeholder ACL `permissions` (`accessControls`) on every object.
 * 3. Gracefully falls back (without breaking human confirmation) if `graph:connector`
 *    EAP is not enabled on the host site (docs/PLAN.md §16 Risk #1).
 */

import type { types as TwgTypes } from '@forge/teamwork-graph';
import { DecisionRepository, getDefaultRepository } from '../registry/repository.js';
import { DecisionDTO } from '../registry/types.js';

export const DEFAULT_CONNECTOR_CONNECTION_ID = 'qeelnote-decisions-connection';

export interface TeamworkGraphConnectorClient {
  setObjects(request: TwgTypes.SetObjectsRequest): Promise<TwgTypes.BulkObjectResponse>;
  deleteObjectsByExternalId(
    request: TwgTypes.DeleteObjectsByExternalIdRequest
  ): Promise<TwgTypes.DeleteObjectsByExternalIdResponse>;
}

async function getDefaultConnectorClient(): Promise<TeamworkGraphConnectorClient> {
  const mod = await import('@forge/teamwork-graph');
  return mod.graph;
}

export function buildDecisionDocumentObject(
  decision: DecisionDTO,
  siteBaseUrl = 'https://atlassian.net'
): TwgTypes.DocumentObject {
  const primaryUrl =
    decision.sources[0]?.url ||
    `${siteBaseUrl.replace(/\/$/, '')}/wiki/apps/qeelnote/decision-register?decision=${encodeURIComponent(
      decision.id
    )}`;

  const markdownSummary = [
    `# ${decision.id}: ${decision.title}`,
    `Status: ${decision.status.toUpperCase()} | Decided on: ${decision.decidedOn}`,
    '',
    `## Decision Statement`,
    decision.statement,
    decision.rationale ? `\n## Rationale\n${decision.rationale}` : '',
    decision.alternatives.length > 0
      ? `\n## Alternatives Considered\n${decision.alternatives.map((a) => `- ${a}`).join('\n')}`
      : ''
  ]
    .filter(Boolean)
    .join('\n');

  const updateSequenceNumber = Math.max(1, Date.parse(decision.updatedAt) || Date.now());
  const labels = [
    'qeelnote-decision',
    `status:${decision.status}`,
    ...(decision.topicId ? [`topic:${decision.topicId}`] : []),
    ...(decision.spaceOrProject ? [`scope:${decision.spaceOrProject.toLowerCase()}`] : [])
  ];

  // Workspace-scoped ACL so only authenticated users in the tenant's Atlassian workspace can search/read
  const permissions: TwgTypes.Permissions = {
    accessControls: [
      {
        principals: [{ type: 'ATLASSIAN_WORKSPACE' }]
      }
    ]
  };

  return {
    schemaVersion: '1.0',
    id: decision.id,
    updateSequenceNumber,
    displayName: `${decision.id}: ${decision.title}`,
    description: decision.statement,
    url: primaryUrl,
    createdAt: decision.createdAt,
    lastUpdatedAt: decision.updatedAt,
    createdBy: {
      accountId: decision.decidedByAccountId,
      externalId: decision.decidedByAccountId
    },
    owners: [
      {
        accountId: decision.decidedByAccountId,
        externalId: decision.decidedByAccountId
      }
    ],
    permissions,
    'atlassian:document': {
      type: {
        category: 'DOCUMENT',
        mimeType: 'text/markdown'
      },
      content: {
        mimeType: 'text/plain',
        text: markdownSummary
      },
      extractedText: markdownSummary,
      byteSize: Buffer.byteLength(markdownSummary, 'utf8'),
      labels
    }
  };
}

export interface PushDecisionConnectorResult {
  pushed: boolean;
  decisionId: string;
  fallbackReason?: 'PROPOSED_NOT_ELIGIBLE' | 'CONNECTOR_EAP_UNAVAILABLE' | 'CONNECTOR_REJECTED';
  errorMessage?: string;
}

export interface PushDecisionConnectorOptions {
  client?: TeamworkGraphConnectorClient;
  connectionId?: string;
  siteBaseUrl?: string;
}

export async function pushDecisionToTeamworkGraph(
  decision: DecisionDTO,
  opts: PushDecisionConnectorOptions = {}
): Promise<PushDecisionConnectorResult> {
  // Never push unconfirmed proposals into Teamwork Graph
  if (decision.status === 'proposed') {
    return {
      pushed: false,
      decisionId: decision.id,
      fallbackReason: 'PROPOSED_NOT_ELIGIBLE'
    };
  }

  try {
    const client = opts.client ?? (await getDefaultConnectorClient());
    const connectionId =
      opts.connectionId ??
      process.env.QEELNOTE_TWG_CONNECTION_ID ??
      DEFAULT_CONNECTOR_CONNECTION_ID;

    const docObject = buildDecisionDocumentObject(decision, opts.siteBaseUrl);
    const response = await client.setObjects({
      connectionId,
      objects: [docObject]
    });

    if (!response.success || (response.results?.rejected?.length ?? 0) > 0) {
      return {
        pushed: false,
        decisionId: decision.id,
        fallbackReason: 'CONNECTOR_REJECTED',
        errorMessage:
          response.error ??
          response.results?.rejected?.[0]?.errors?.[0]?.message ??
          'Rejected by Teamwork Graph connector'
      };
    }

    return {
      pushed: true,
      decisionId: decision.id
    };
  } catch (err) {
    return {
      pushed: false,
      decisionId: decision.id,
      fallbackReason: 'CONNECTOR_EAP_UNAVAILABLE',
      errorMessage: err instanceof Error ? err.message : 'Connector EAP unavailable'
    };
  }
}

/**
 * Forge `graph:connector` connection validation handler.
 */
export async function validateConnectorConnectionHandler(): Promise<TwgTypes.ValidateConnectionResponse> {
  return {
    success: true,
    message: 'Qeelnote Decision Registry connector is ready.'
  };
}

/**
 * Forge `graph:connector` full/backfill sync handler.
 */
export async function backfillConfirmedDecisionsToGraph(
  opts: PushDecisionConnectorOptions & { repo?: DecisionRepository } = {}
): Promise<{ pushedCount: number; skippedCount: number }> {
  const repo = opts.repo ?? getDefaultRepository();
  const all = await repo.listDecisions({ limit: 100 });
  let pushedCount = 0;
  let skippedCount = 0;

  for (const decision of all.items) {
    if (decision.status === 'proposed') {
      skippedCount += 1;
      continue;
    }
    const res = await pushDecisionToTeamworkGraph(decision, opts);
    if (res.pushed) {
      pushedCount += 1;
    } else {
      skippedCount += 1;
    }
  }

  return { pushedCount, skippedCount };
}
