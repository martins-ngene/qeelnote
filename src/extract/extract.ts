/**
 * Lane B — Async LLM Extraction Consumer (`extract-queue`)
 *
 * Implements docs/PLAN.md §11.4 Extractor spec & docs/extraction-spec.md:
 * - Calls Forge LLM (Haiku by default, zero external egress)
 * - Strictly parses & validates JSON output `[{statement, decidedBy?, decidedOn?, rationale?, confidence, excerpt}]`
 * - On parse/schema failure, retries ONCE with an explicit repair instruction, then drops safely
 * - Keeps candidates only when `confidence >= 0.7` AND `hasCommitmentLanguage(statement)`
 * - Deduplicates against existing suggestions and decisions via normalized statement hash
 * - Saves Suggestion rows with `contentVersion` and logs token usage to the daily budget counter
 */

import type { AsyncEvent } from '@forge/events';
import type { ChatResponse, Prompt } from '@forge/llm';
import {
  DecisionRepository,
  getDefaultRepository,
  normalizeStatementHash
} from '../registry/repository.js';
import { estimateTokenCount, hasCommitmentLanguage } from '../scanner/prefilter.js';
import { ExtractionQueuePayload } from '../scanner/scan.js';

export const DEFAULT_HAIKU_MODEL = 'claude-haiku-4-5-20251001';
export const MIN_EXTRACTION_CONFIDENCE = 0.7;

export interface LlmChatCaller {
  (prompt: Prompt): Promise<ChatResponse>;
}

export async function defaultForgeLlmChat(prompt: Prompt): Promise<ChatResponse> {
  const { chat } = await import('@forge/llm');
  return chat(prompt);
}

export interface ExtractedCandidateItem {
  statement: string;
  decidedBy?: string;
  decidedOn?: string;
  rationale?: string;
  confidence: number;
  excerpt: string;
}

export const EXTRACTION_SYSTEM_PROMPT = `You extract explicit team or business decisions from Confluence pages and Jira comments.
Return STRICT JSON ONLY (no prose, no markdown explanation): a JSON array of objects matching:
[
  {
    "statement": "Clear, standalone commitment sentence (e.g., 'We will drop the free tier from Feb 1.')",
    "decidedBy": "optional owner name or account mention if stated",
    "decidedOn": "optional YYYY-MM-DD if stated",
    "rationale": "optional brief reason why this was decided if stated in text",
    "confidence": 0.0 to 1.0,
    "excerpt": "Exact verbatim quote from the source text supporting this decision"
  }
]
If the text contains open questions, brainstorming without a final choice, or status updates that are not commitments, return [].`;

export function extractAssistantText(response: ChatResponse): string {
  const content = response.choices?.[0]?.message?.content;
  if (typeof content === 'string') {
    return content.trim();
  }
  if (Array.isArray(content)) {
    return content
      .map((part) => (part && typeof part.text === 'string' ? part.text : ''))
      .join('')
      .trim();
  }
  return '';
}

export function extractResponseTokens(
  response: ChatResponse,
  fallbackInputText: string
): number {
  const usage = response.usage;
  if (usage?.total_tokens && usage.total_tokens > 0) {
    return usage.total_tokens;
  }
  if ((usage?.input_tokens ?? 0) + (usage?.output_tokens ?? 0) > 0) {
    return (usage?.input_tokens ?? 0) + (usage?.output_tokens ?? 0);
  }
  const outputText = extractAssistantText(response);
  return estimateTokenCount(fallbackInputText) + estimateTokenCount(outputText);
}

function stripJsonFences(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced?.[1]?.trim() ?? trimmed;
}

export function parseAndValidateExtractionJson(raw: string): ExtractedCandidateItem[] {
  const cleaned = stripJsonFences(raw);
  const parsed: unknown = JSON.parse(cleaned);

  if (!Array.isArray(parsed)) {
    throw new Error('Expected extraction output to be a JSON array.');
  }

  const validated: ExtractedCandidateItem[] = [];
  for (let i = 0; i < parsed.length; i += 1) {
    const item = parsed[i];
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new Error(`Candidate at index ${i} must be an object.`);
    }
    const rec = item as Record<string, unknown>;
    if (typeof rec.statement !== 'string' || rec.statement.trim().length === 0) {
      throw new Error(`Candidate at index ${i} has invalid 'statement'.`);
    }
    if (typeof rec.excerpt !== 'string' || rec.excerpt.trim().length === 0) {
      throw new Error(`Candidate at index ${i} has invalid 'excerpt'.`);
    }
    if (
      typeof rec.confidence !== 'number' ||
      Number.isNaN(rec.confidence) ||
      rec.confidence < 0 ||
      rec.confidence > 1
    ) {
      throw new Error(`Candidate at index ${i} has invalid 'confidence' (expected 0..1).`);
    }
    if (rec.decidedBy !== undefined && rec.decidedBy !== null && typeof rec.decidedBy !== 'string') {
      throw new Error(`Candidate at index ${i} has non-string 'decidedBy'.`);
    }
    if (rec.decidedOn !== undefined && rec.decidedOn !== null && typeof rec.decidedOn !== 'string') {
      throw new Error(`Candidate at index ${i} has non-string 'decidedOn'.`);
    }
    if (rec.rationale !== undefined && rec.rationale !== null && typeof rec.rationale !== 'string') {
      throw new Error(`Candidate at index ${i} has non-string 'rationale'.`);
    }

    validated.push({
      statement: rec.statement.trim(),
      decidedBy: typeof rec.decidedBy === 'string' ? rec.decidedBy.trim() : undefined,
      decidedOn:
        typeof rec.decidedOn === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(rec.decidedOn.trim())
          ? rec.decidedOn.trim()
          : undefined,
      rationale: typeof rec.rationale === 'string' ? rec.rationale.trim() : undefined,
      confidence: rec.confidence,
      excerpt: rec.excerpt.trim()
    });
  }

  return validated;
}

export interface ProcessExtractionOptions {
  repo?: DecisionRepository;
  llmChat?: LlmChatCaller;
  model?: string;
}

export interface ProcessExtractionResult {
  savedSuggestions: number;
  droppedLowConfidenceOrCommitment: number;
  droppedDuplicates: number;
  retriedParse: boolean;
  parseFailed: boolean;
  tokensUsed: number;
  budgetPaused: boolean;
}

export async function processExtractionChunk(
  payload: ExtractionQueuePayload,
  opts: ProcessExtractionOptions = {}
): Promise<ProcessExtractionResult> {
  const repo = opts.repo ?? getDefaultRepository();
  const llmChat = opts.llmChat ?? defaultForgeLlmChat;
  const model = opts.model ?? process.env.QEELNOTE_LLM_MODEL ?? DEFAULT_HAIKU_MODEL;

  const budget = await repo.getBudgetState();
  if (budget.paused) {
    return {
      savedSuggestions: 0,
      droppedLowConfidenceOrCommitment: 0,
      droppedDuplicates: 0,
      retriedParse: false,
      parseFailed: false,
      tokensUsed: 0,
      budgetPaused: true
    };
  }

  const userContent = [
    `Source Title: ${payload.sourceTitle}`,
    `Space/Project: ${payload.spaceOrProject}`,
    `--- TEXT CHUNK ---`,
    payload.chunkText
  ].join('\n');

  let tokensUsed = 0;
  let retriedParse = false;
  let candidates: ExtractedCandidateItem[] | null = null;

  const firstResponse = await llmChat({
    model,
    temperature: 0,
    max_completion_tokens: 1024,
    messages: [
      { role: 'system', content: EXTRACTION_SYSTEM_PROMPT },
      { role: 'user', content: userContent }
    ]
  });

  const firstTokens = extractResponseTokens(firstResponse, userContent);
  tokensUsed += firstTokens;
  await repo.recordTokenUsage(firstTokens);

  const firstRaw = extractAssistantText(firstResponse);

  try {
    candidates = parseAndValidateExtractionJson(firstRaw);
  } catch (firstErr) {
    // Retry ONCE with an explicit JSON repair instruction, then drop on failure
    retriedParse = true;
    const postFirstBudget = await repo.getBudgetState();
    if (postFirstBudget.paused) {
      return {
        savedSuggestions: 0,
        droppedLowConfidenceOrCommitment: 0,
        droppedDuplicates: 0,
        retriedParse: true,
        parseFailed: true,
        tokensUsed,
        budgetPaused: true
      };
    }

    const repairInstruction = `Your previous output failed strict JSON validation (${
      firstErr instanceof Error ? firstErr.message : 'invalid JSON'
    }). Repair it and output ONLY a valid JSON array matching [{ "statement": string, "decidedBy"?: string, "decidedOn"?: string, "rationale"?: string, "confidence": number, "excerpt": string }].`;

    const retryResponse = await llmChat({
      model,
      temperature: 0,
      max_completion_tokens: 1024,
      messages: [
        { role: 'system', content: EXTRACTION_SYSTEM_PROMPT },
        { role: 'user', content: userContent },
        { role: 'assistant', content: firstRaw || '(empty)' },
        { role: 'user', content: repairInstruction }
      ]
    });

    const retryTokens = extractResponseTokens(retryResponse, repairInstruction);
    tokensUsed += retryTokens;
    await repo.recordTokenUsage(retryTokens);

    try {
      candidates = parseAndValidateExtractionJson(extractAssistantText(retryResponse));
    } catch {
      return {
        savedSuggestions: 0,
        droppedLowConfidenceOrCommitment: 0,
        droppedDuplicates: 0,
        retriedParse: true,
        parseFailed: true,
        tokensUsed,
        budgetPaused: false
      };
    }
  }

  let savedSuggestions = 0;
  let droppedLowConfidenceOrCommitment = 0;
  let droppedDuplicates = 0;

  for (const candidate of candidates) {
    if (
      candidate.confidence < MIN_EXTRACTION_CONFIDENCE ||
      !hasCommitmentLanguage(candidate.statement)
    ) {
      droppedLowConfidenceOrCommitment += 1;
      continue;
    }

    const hash = normalizeStatementHash(candidate.statement);
    if (await repo.hasStatementHash(hash)) {
      droppedDuplicates += 1;
      continue;
    }

    const saved = await repo.saveSuggestion({
      sourceType: payload.sourceType,
      sourceAri: payload.sourceAri,
      sourceUrl: payload.sourceUrl,
      sourceTitle: payload.sourceTitle,
      spaceOrProject: payload.spaceOrProject,
      contentVersion: payload.contentVersion,
      proposedStatement: candidate.statement,
      proposedRationale: candidate.rationale,
      proposedOwnerAccountId: payload.authorAccountId,
      proposedDate: candidate.decidedOn,
      excerpt: candidate.excerpt,
      confidence: candidate.confidence
    });

    if (saved) {
      savedSuggestions += 1;
    } else {
      droppedDuplicates += 1;
    }
  }

  return {
    savedSuggestions,
    droppedLowConfidenceOrCommitment,
    droppedDuplicates,
    retriedParse,
    parseFailed: false,
    tokensUsed,
    budgetPaused: false
  };
}

/**
 * Forge async event `consumer` handler (`extract-queue`).
 */
export async function extractQueueConsumerHandler(
  event: AsyncEvent<ExtractionQueuePayload>
): Promise<void> {
  if (!event?.body?.chunkText) return;
  await processExtractionChunk(event.body);
}
