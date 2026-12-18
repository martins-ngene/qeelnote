/**
 * Lane B — Diff Paragraph Extractor, Token Chunker (<= 3,000 tokens), and Regex Pre-Filter
 *
 * Implements docs/extraction-spec.md §5.3:
 * - Diff-only scanning so unchanged sections of large Confluence pages are never re-sent to the LLM
 * - Max ~3,000 tokens per chunk
 * - Cheap regex pre-filter for decision/commitment language before enqueueing any LLM work
 */

import crypto from 'node:crypto';

export const MAX_CHUNK_TOKENS = 3_000;

/**
 * Broad pre-filter regex used by the scanner to identify candidate paragraphs containing
 * decision or policy commitment language.
 */
const DECISION_PREFILTER_PATTERNS: readonly RegExp[] = [
  /\bwe\s+(will|shall|have\s+decided|decided|agreed|are\s+going\s+with|chose|approved)\b/i,
  /\b(decided|agreed|approved|resolved)\s+(to|on|that)\b/i,
  /\bgoing\s+with\b/i,
  /\bdecision\s*:/i,
  /\bpolicy\s*(update|change|decision)?\s*:/i,
  /\bwill\s+(drop|keep|adopt|deprecate|require|standardi[sz]e|cap|sunset|enforce|switch\s+to)\b/i,
  /\bno\s+discounts?\s+in\b/i,
  /\b\d+%\s+(discount|off)\s+for\b/i,
  /\b(chose|chosen|selected|picking)\s+[\w\s-]+\s+over\s+[\w\s-]+\b/i
];

/**
 * Stricter commitment language check applied by the extractor on extracted candidate statements
 * per docs/extraction-spec.md ("we will", "decided", "agreed", "going with", "approved", etc.).
 */
const COMMITMENT_STATEMENT_REGEX =
  /\b(we\s+will|will\s+(?:not\s+)?(?:drop|keep|adopt|offer|use|require|cap|sunset|switch|enforce|maintain|charge|waive|freeze|grandfather)|decided|agreed|going\s+with|approved|selected|chose|chosen|no\s+discounts?)\b/i;

export function estimateTokenCount(text: string): number {
  if (!text) return 0;
  // Standard ~4 chars/token heuristic with conservative ceiling
  return Math.ceil(text.length / 4);
}

export function stripHtmlToParagraphs(htmlOrText: string): string[] {
  if (!htmlOrText) return [];

  const withBreaks = htmlOrText
    .replace(/<\/(p|div|li|tr|h[1-6]|blockquote|section|article)>/gi, '\n\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");

  return withBreaks
    .split(/\n{2,}|\r?\n/)
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter((p) => p.length >= 12);
}

export function hashParagraph(paragraph: string): string {
  return crypto
    .createHash('sha256')
    .update(paragraph.toLowerCase().replace(/\s+/g, ' ').trim(), 'utf8')
    .digest('hex')
    .slice(0, 20);
}

export interface ParagraphDiffResult {
  changedParagraphs: string[];
  allParagraphHashes: string[];
}

export function diffChangedParagraphs(
  rawContent: string,
  previousHashes: readonly string[] = []
): ParagraphDiffResult {
  const paragraphs = stripHtmlToParagraphs(rawContent);
  const prevSet = new Set(previousHashes);
  const allParagraphHashes: string[] = [];
  const changedParagraphs: string[] = [];

  for (const p of paragraphs) {
    const h = hashParagraph(p);
    allParagraphHashes.push(h);
    if (!prevSet.has(h)) {
      changedParagraphs.push(p);
    }
  }

  return { changedParagraphs, allParagraphHashes };
}

export function matchesDecisionPreFilter(text: string): boolean {
  if (!text || text.trim().length < 12) return false;
  return DECISION_PREFILTER_PATTERNS.some((re) => re.test(text));
}

export function hasCommitmentLanguage(statement: string): boolean {
  if (!statement || statement.trim().length < 8) return false;
  return COMMITMENT_STATEMENT_REGEX.test(statement);
}

function splitOversizedParagraph(paragraph: string, maxTokens: number): string[] {
  const sentences = paragraph.split(/(?<=[.!?])\s+/);
  const pieces: string[] = [];
  let current = '';

  for (const sentence of sentences) {
    if (estimateTokenCount(sentence) > maxTokens) {
      if (current) {
        pieces.push(current);
        current = '';
      }
      const maxChars = maxTokens * 4;
      for (let i = 0; i < sentence.length; i += maxChars) {
        pieces.push(sentence.slice(i, i + maxChars).trim());
      }
      continue;
    }

    const candidate = current ? `${current} ${sentence}` : sentence;
    if (estimateTokenCount(candidate) <= maxTokens) {
      current = candidate;
    } else {
      if (current) pieces.push(current);
      current = sentence;
    }
  }

  if (current) pieces.push(current);
  return pieces;
}

/**
 * Splits paragraphs into chunks of at most `maxTokens` (default 3,000 tokens).
 */
export function chunkParagraphsByTokens(
  paragraphs: readonly string[],
  maxTokens: number = MAX_CHUNK_TOKENS
): string[] {
  const normalizedUnits: string[] = [];
  for (const p of paragraphs) {
    const clean = p.trim();
    if (!clean) continue;
    if (estimateTokenCount(clean) > maxTokens) {
      normalizedUnits.push(...splitOversizedParagraph(clean, maxTokens));
    } else {
      normalizedUnits.push(clean);
    }
  }

  const chunks: string[] = [];
  let currentLines: string[] = [];
  let currentTokens = 0;

  for (const unit of normalizedUnits) {
    const unitTokens = estimateTokenCount(unit) + 1;
    if (currentLines.length > 0 && currentTokens + unitTokens > maxTokens) {
      chunks.push(currentLines.join('\n\n'));
      currentLines = [unit];
      currentTokens = unitTokens;
    } else {
      currentLines.push(unit);
      currentTokens += unitTokens;
    }
  }

  if (currentLines.length > 0) {
    chunks.push(currentLines.join('\n\n'));
  }

  return chunks;
}
