/**
 * Lane B — LLM Contradiction / Conflict Checker (Forge LLM, Haiku)
 *
 * Implements docs/extraction-spec.md §5.3 Conflict check:
 * 1. Candidate pairs: active decisions sharing the same topic, domain keyword overlap,
 *    or the same linked goal/project ARI.
 * 2. Haiku prompt: "Do these two decisions conflict? Answer JSON {conflict: bool, reason, severity}".
 * 3. Strictly validates JSON schema (with 1x repair retry) and opens a ConflictFlag
 *    only when `conflict === true`.
 */

import { DecisionRepository, getDefaultRepository } from '../registry/repository.js';
import { ConflictFlagDTO, ConflictSeverity, DecisionDTO } from '../registry/types.js';
import {
  DEFAULT_HAIKU_MODEL,
  defaultForgeLlmChat,
  extractAssistantText,
  extractResponseTokens,
  LlmChatCaller
} from './extract.js';

const STOPWORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'that',
  'this',
  'from',
  'will',
  'have',
  'has',
  'are',
  'was',
  'were',
  'decided',
  'agreed',
  'going',
  'approved',
  'our',
  'all',
  'any',
  'not',
  'into',
  'after',
  'before',
  'over',
  'under'
]);

export interface ParsedConflictVerdict {
  conflict: boolean;
  reason: string;
  severity: ConflictSeverity;
}

function extractSignificantTokens(decision: DecisionDTO): Set<string> {
  const combined = `${decision.title} ${decision.statement} ${decision.topicName ?? ''}`
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ');
  const tokens = new Set<string>();
  for (const word of combined.split(/\s+/)) {
    if (word.length >= 4 && !STOPWORDS.has(word)) {
      tokens.add(word);
    }
  }
  return tokens;
}

export function selectConflictCandidates(
  target: DecisionDTO,
  activeDecisions: readonly DecisionDTO[]
): DecisionDTO[] {
  if (target.status !== 'active') return [];

  const targetGoalOrProjectAris = new Set(
    target.links
      .filter((l) => l.targetType === 'goal' || l.targetType === 'project')
      .map((l) => l.targetAri)
  );
  const targetKeywords = extractSignificantTokens(target);

  const candidates: DecisionDTO[] = [];

  for (const other of activeDecisions) {
    if (other.id === target.id || other.status !== 'active') continue;
    if (target.supersedesId === other.id || other.supersedesId === target.id) continue;

    const sameTopic = Boolean(
      target.topicId && other.topicId && target.topicId === other.topicId
    );

    const sharedGoalOrProject = other.links.some(
      (l) =>
        (l.targetType === 'goal' || l.targetType === 'project') &&
        targetGoalOrProjectAris.has(l.targetAri)
    );

    let overlapCount = 0;
    if (!sameTopic && !sharedGoalOrProject) {
      const otherKeywords = extractSignificantTokens(other);
      for (const kw of targetKeywords) {
        if (otherKeywords.has(kw)) {
          overlapCount += 1;
          if (overlapCount >= 2) break;
        }
      }
    }

    if (sameTopic || sharedGoalOrProject || overlapCount >= 2) {
      candidates.push(other);
    }
  }

  return candidates;
}

export function parseAndValidateConflictVerdict(raw: string): ParsedConflictVerdict {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  const clean = fenced?.[1]?.trim() ?? trimmed;
  const parsed: unknown = JSON.parse(clean);

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Conflict response must be a JSON object.');
  }

  const obj = parsed as Record<string, unknown>;
  if (typeof obj.conflict !== 'boolean') {
    throw new Error("Field 'conflict' must be a boolean.");
  }
  const reason = typeof obj.reason === 'string' ? obj.reason.trim() : '';
  if (obj.conflict && reason.length === 0) {
    throw new Error("Field 'reason' is required when conflict is true.");
  }
  const rawSev = typeof obj.severity === 'string' ? obj.severity.toLowerCase() : 'medium';
  const severity: ConflictSeverity =
    rawSev === 'high' || rawSev === 'medium' || rawSev === 'low' ? rawSev : 'medium';

  return {
    conflict: obj.conflict,
    reason,
    severity
  };
}

const CONFLICT_SYSTEM_PROMPT = `You evaluate whether two active business decisions contradict each other (for example: opposing pricing/discount rules, incompatible policies, or mutually exclusive vendor commitments).
Do these two decisions conflict? Answer STRICT JSON ONLY:
{"conflict": boolean, "reason": "concise plain-language explanation", "severity": "high" | "medium" | "low"}`;

export interface CheckDecisionConflictsOptions {
  repo?: DecisionRepository;
  llmChat?: LlmChatCaller;
  model?: string;
}

export async function checkConflictsForDecision(
  decision: DecisionDTO,
  opts: CheckDecisionConflictsOptions = {}
): Promise<ConflictFlagDTO[]> {
  if (decision.status !== 'active') return [];

  const repo = opts.repo ?? getDefaultRepository();
  const llmChat = opts.llmChat ?? defaultForgeLlmChat;
  const model = opts.model ?? process.env.QEELNOTE_LLM_MODEL ?? DEFAULT_HAIKU_MODEL;

  const activeDecisions = await repo.listAllActiveDecisions();
  const candidates = selectConflictCandidates(decision, activeDecisions);
  if (candidates.length === 0) return [];

  const openedFlags: ConflictFlagDTO[] = [];

  for (const candidate of candidates) {
    const budget = await repo.getBudgetState();
    if (budget.paused) {
      break;
    }

    const userPrompt = [
      `Decision A (${decision.id}, ${decision.spaceOrProject ?? 'General'}, Topic: ${decision.topicName ?? 'None'}):`,
      `Title: ${decision.title}`,
      `Statement: ${decision.statement}`,
      decision.rationale ? `Rationale: ${decision.rationale}` : '',
      '',
      `Decision B (${candidate.id}, ${candidate.spaceOrProject ?? 'General'}, Topic: ${candidate.topicName ?? 'None'}):`,
      `Title: ${candidate.title}`,
      `Statement: ${candidate.statement}`,
      candidate.rationale ? `Rationale: ${candidate.rationale}` : ''
    ]
      .filter(Boolean)
      .join('\n');

    let verdict: ParsedConflictVerdict | null = null;

    try {
      const response = await llmChat({
        model,
        temperature: 0,
        max_completion_tokens: 300,
        messages: [
          { role: 'system', content: CONFLICT_SYSTEM_PROMPT },
          { role: 'user', content: userPrompt }
        ]
      });

      await repo.recordTokenUsage(extractResponseTokens(response, userPrompt));
      const rawText = extractAssistantText(response);

      try {
        verdict = parseAndValidateConflictVerdict(rawText);
      } catch {
        const repairPrompt =
          'Repair your output and return ONLY valid JSON matching {"conflict": boolean, "reason": string, "severity": "high" | "medium" | "low"}.';
        const retryRes = await llmChat({
          model,
          temperature: 0,
          max_completion_tokens: 300,
          messages: [
            { role: 'system', content: CONFLICT_SYSTEM_PROMPT },
            { role: 'user', content: userPrompt },
            { role: 'assistant', content: rawText || '(invalid)' },
            { role: 'user', content: repairPrompt }
          ]
        });
        await repo.recordTokenUsage(extractResponseTokens(retryRes, repairPrompt));
        verdict = parseAndValidateConflictVerdict(extractAssistantText(retryRes));
      }
    } catch {
      // Never block human decision creation if Forge LLM is temporarily unavailable
      verdict = null;
    }

    if (verdict?.conflict) {
      const flag = await repo.createConflictFlag({
        decisionAId: decision.id,
        decisionBId: candidate.id,
        reason: verdict.reason,
        severity: verdict.severity
      });
      openedFlags.push(flag);
    }
  }

  return openedFlags;
}
