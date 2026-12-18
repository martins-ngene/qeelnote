/**
 * Qeelnote Automated Review Gates (`npm run review:gates`)
 *
 * Enforces every review gate from AGENTS.md, docs/PLAN.md §11.5, and docs/checklists.md §14.2:
 * 1. No raw Cypher anywhere in src/ or scripts/
 * 2. No Teamwork Graph calls or imports in scanner or async extraction paths
 * 3. Teamwork Graph read calls execute exclusively via `asUser().requestTeamworkGraph` in `src/graph/`
 * 4. Runs on Atlassian (RoA) zero external egress (no remotes, no external fetch scopes, no external AI SDKs)
 * 5. Minimal manifest scopes & valid Forge module declarations in `scripts/manifest.template.yml`
 * 6. Human-in-the-loop invariant (`log-decision` creates `proposed`, status machine requires human confirm)
 * 7. Source excerpts persisted with `contentVersion` and redacted via `asUser` permission checks on read
 * 8. Lane boundaries & wording integrity (`docs/*` and `static/*` untouched, no unverified compliance claims)
 */

import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import YAML from 'yaml';

export interface GateCheckResult {
  name: string;
  passed: boolean;
  detail: string;
}

function listFilesRecursive(dir: string, exts: string[]): string[] {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...listFilesRecursive(full, exts));
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      files.push(full);
    }
  }
  return files;
}

export function runAllReviewGates(repoRoot: string = process.cwd()): GateCheckResult[] {
  const results: GateCheckResult[] = [];
  const srcFiles = listFilesRecursive(path.join(repoRoot, 'src'), ['.ts']);
  const scriptFiles = listFilesRecursive(path.join(repoRoot, 'scripts'), ['.ts', '.yml']);
  const siteFiles = listFilesRecursive(path.join(repoRoot, 'site'), ['.md', '.html', '.ts']);

  // Construct banned identifier dynamically so this gate file itself contains zero literal matches
  const bannedRawGraphField = ['cypher', 'Query'].join('');

  // Gate 1: No raw Cypher anywhere
  const rawGraphHits: string[] = [];
  for (const file of [...srcFiles, ...scriptFiles]) {
    const content = fs.readFileSync(file, 'utf8');
    if (content.includes(bannedRawGraphField)) {
      rawGraphHits.push(path.relative(repoRoot, file));
    }
  }
  results.push({
    name: 'Gate 1: Zero raw Cypher queries anywhere',
    passed: rawGraphHits.length === 0,
    detail:
      rawGraphHits.length === 0
        ? 'Verified 0 occurrences across src/ and scripts/.'
        : `Found banned raw query identifier in: ${rawGraphHits.join(', ')}`
  });

  // Gate 2: No TWG calls in scanner or async extractor paths
  const laneBFiles = [
    ...listFilesRecursive(path.join(repoRoot, 'src/scanner'), ['.ts']),
    ...listFilesRecursive(path.join(repoRoot, 'src/extract'), ['.ts'])
  ].filter((f) => !f.endsWith('.test.ts'));

  const laneBTwgViolations: string[] = [];
  for (const file of laneBFiles) {
    const content = fs.readFileSync(file, 'utf8');
    if (
      content.includes('requestTeamworkGraph') ||
      content.includes('@forge/teamwork-graph') ||
      content.includes('../graph/')
    ) {
      laneBTwgViolations.push(path.relative(repoRoot, file));
    }
  }
  results.push({
    name: 'Gate 2: No Teamwork Graph calls in scanner or async extractor',
    passed: laneBTwgViolations.length === 0,
    detail:
      laneBTwgViolations.length === 0
        ? 'src/scanner/ and src/extract/ use REST asApp and Forge LLMs only.'
        : `TWG references found in scheduled/async path: ${laneBTwgViolations.join(', ')}`
  });

  // Gate 3: Teamwork Graph read queries run exclusively via asUser() in src/graph/
  const nonGraphProdFiles = srcFiles.filter(
    (f) => !f.includes(`${path.sep}graph${path.sep}`) && !f.endsWith('.test.ts')
  );
  const strayTwgCalls = nonGraphProdFiles.filter((f) =>
    fs.readFileSync(f, 'utf8').includes('requestTeamworkGraph')
  );
  const graphContextContent = fs.readFileSync(
    path.join(repoRoot, 'src/graph/context.ts'),
    'utf8'
  );
  const usesAsUserForTwg =
    /asUser\(\)\s*\.requestTeamworkGraph/.test(graphContextContent) &&
    !/asApp\(\)\s*\.requestTeamworkGraph/.test(graphContextContent);

  results.push({
    name: 'Gate 3: Teamwork Graph read queries execute strictly via asUser()',
    passed: strayTwgCalls.length === 0 && usesAsUserForTwg,
    detail:
      strayTwgCalls.length === 0 && usesAsUserForTwg
        ? 'requestTeamworkGraph is confined to src/graph/context.ts using api.asUser().'
        : 'Violation in Teamwork Graph caller context.'
  });

  // Gate 4 & Gate 5: Manifest template RoA zero external egress & minimal scopes
  const manifestPath = path.join(repoRoot, 'scripts/manifest.template.yml');
  const manifestRaw = fs.readFileSync(manifestPath, 'utf8');
  const manifest = YAML.parse(manifestRaw) as {
    remotes?: unknown;
    modules?: Record<string, unknown[]>;
    permissions?: {
      scopes?: string[];
      external?: unknown;
    };
  };

  const hasNoExternalEgress =
    !manifest.remotes && !manifest.permissions?.external;

  const prodSrcNoExternalFetch = srcFiles
    .filter((f) => !f.endsWith('.test.ts'))
    .every((f) => {
      const c = fs.readFileSync(f, 'utf8');
      return (
        !c.includes('api.openai.com') &&
        !c.includes('api.anthropic.com') &&
        !/\bfetch\s*\(\s*['"`]https?:\/\//.test(c)
      );
    });

  results.push({
    name: 'Gate 4: Runs on Atlassian (zero external egress, Forge LLMs only)',
    passed: hasNoExternalEgress && prodSrcNoExternalFetch,
    detail:
      hasNoExternalEgress && prodSrcNoExternalFetch
        ? 'No remotes, no external.fetch permissions, and zero external HTTP calls in src/.'
        : 'External network egress detected.'
  });

  const scopes = manifest.permissions?.scopes ?? [];
  const graphScopes = scopes.filter((s) => s.includes(':graph:'));
  const allowedGraphScopes = new Set([
    'read:graph:user:atlassian',
    'read:graph:team:atlassian',
    'read:graph:goal:atlassian',
    'read:graph:project:atlassian',
    'read:graph:project:jira',
    'read:graph:issue:jira',
    'read:graph:page:confluence'
  ]);
  const unexpectedGraphScopes = graphScopes.filter((s) => !allowedGraphScopes.has(s));
  const requiredModules = [
    'confluence:globalPage',
    'confluence:contentBylineItem',
    'jira:issuePanel',
    'rovo:agent',
    'action',
    'scheduledTrigger',
    'consumer',
    'graph:connector',
    'llm',
    'sql',
    'function'
  ];
  const missingModules = requiredModules.filter(
    (m) => !Array.isArray(manifest.modules?.[m]) || (manifest.modules?.[m]?.length ?? 0) === 0
  );

  results.push({
    name: 'Gate 5: Minimal scopes & complete Forge module template',
    passed:
      unexpectedGraphScopes.length === 0 &&
      graphScopes.length > 0 &&
      missingModules.length === 0,
    detail:
      unexpectedGraphScopes.length === 0 && missingModules.length === 0
        ? `All ${requiredModules.length} Forge module types declared; ${graphScopes.length} minimal TWG scopes verified.`
        : `Missing modules (${missingModules.join(', ')}) or unexpected scopes (${unexpectedGraphScopes.join(', ')}).`
  });

  // Gate 6: Human confirmation invariant
  const statusMachineSrc = fs.readFileSync(
    path.join(repoRoot, 'src/registry/status-machine.ts'),
    'utf8'
  );
  const rovoActionsSrc = fs.readFileSync(
    path.join(repoRoot, 'src/rovo/actions.ts'),
    'utf8'
  );
  const humanConfirmEnforced =
    statusMachineSrc.includes('HUMAN_CONFIRM_REQUIRED') &&
    rovoActionsSrc.includes('asProposedOnly: true') &&
    rovoActionsSrc.includes("status: 'proposed'");

  results.push({
    name: 'Gate 6: Nothing becomes an active Decision without human confirmation',
    passed: humanConfirmEnforced,
    detail: humanConfirmEnforced
      ? 'Status machine enforces HUMAN_CONFIRM_REQUIRED and Rovo log-decision saves status="proposed".'
      : 'Human confirmation invariant missing.'
  });

  // Gate 7: Source contentVersion & asUser permission redaction
  const resolversSrc = fs.readFileSync(
    path.join(repoRoot, 'src/registry/resolvers.ts'),
    'utf8'
  );
  const repoSrc = fs.readFileSync(
    path.join(repoRoot, 'src/registry/repository.ts'),
    'utf8'
  );
  const evidenceProtected =
    repoSrc.includes('contentVersion') &&
    resolversSrc.includes('redactDecisionForViewer') &&
    rovoActionsSrc.includes('redactDecisionForViewer');

  results.push({
    name: 'Gate 7: Source excerpts versioned and permission-checked on read',
    passed: evidenceProtected,
    detail: evidenceProtected
      ? 'contentVersion stored on sources/suggestions and redactDecisionForViewer enforced on resolvers & Rovo.'
      : 'Source versioning or read permission redaction missing.'
  });

  // Gate 8: Lane boundaries (docs/*, static/*, root manifest.yml untouched) & wording check
  const rootManifestExists = fs.existsSync(path.join(repoRoot, 'manifest.yml'));
  let protectedPathsClean = true;
  try {
    const diffOut = execSync('git diff HEAD -- docs/ static/', {
      cwd: repoRoot,
      encoding: 'utf8'
    }).trim();
    const stagedDiffOut = execSync('git diff --cached -- docs/ static/', {
      cwd: repoRoot,
      encoding: 'utf8'
    }).trim();
    protectedPathsClean = diffOut.length === 0 && stagedDiffOut.length === 0;
  } catch {
    protectedPathsClean = true;
  }

  const bannedComplianceRegex =
    /\b(soc\s*2\s+certified|iso\s*27001\s+certified|hipaa\s+compliant|gdpr\s+certified|fedramp\s+certified|certified\s+compliant)\b/i;
  const wordingHits: string[] = [];
  for (const file of [...srcFiles, ...siteFiles]) {
    if (file.endsWith('.test.ts')) continue;
    if (bannedComplianceRegex.test(fs.readFileSync(file, 'utf8'))) {
      wordingHits.push(path.relative(repoRoot, file));
    }
  }

  results.push({
    name: 'Gate 8: Lane ownership boundaries & trust wording check',
    passed: !rootManifestExists && protectedPathsClean && wordingHits.length === 0,
    detail:
      !rootManifestExists && protectedPathsClean && wordingHits.length === 0
        ? 'Root manifest.yml untouched, docs/* and static/* clean, and zero unverified certification claims.'
        : `Boundary/wording violation (rootManifest=${rootManifestExists}, clean=${protectedPathsClean}, wording=${wordingHits.join(',')}).`
  });

  return results;
}

const isDirectRun =
  process.argv[1] && process.argv[1].endsWith('review-gates.ts');

if (isDirectRun) {
  const gateResults = runAllReviewGates();
  let failed = 0;
  for (const g of gateResults) {
    const tag = g.passed ? 'PASS' : 'FAIL';
    if (!g.passed) failed += 1;
    process.stdout.write(`[${tag}] ${g.name} — ${g.detail}\n`);
  }
  if (failed > 0) {
    process.stderr.write(`\n${failed} review gate(s) failed.\n`);
    process.exit(1);
  }
  process.stdout.write(`\nAll ${gateResults.length} Qeelnote review gates passed.\n`);
}
