/**
 * Lane A — Forge SQL Schema & Migration Definitions
 * Uses @forge/sql migrationRunner to initialize relational tables for decisions,
 * sources, links, stakeholders, suggestions, conflict_flags,topics, and audit history.
 */

import { migrationRunner, sql as defaultSqlClient } from '@forge/sql';

export type SqlClientLike = typeof defaultSqlClient;

export interface SqlMigrationStep {
  name: string;
  statement: string;
}

export const QEELNOTE_SQL_MIGRATIONS: readonly SqlMigrationStep[] = [
  {
    name: 'v001_create_topics',
    statement: `
      CREATE TABLE IF NOT EXISTS topics (
        id VARCHAR(64) PRIMARY KEY,
        name VARCHAR(160) NOT NULL,
        keywords_json TEXT NOT NULL
      )
    `
  },
  {
    name: 'v002_create_decisions',
    statement: `
      CREATE TABLE IF NOT EXISTS decisions (
        id VARCHAR(32) PRIMARY KEY,
        seq_num INT NOT NULL,
        title VARCHAR(300) NOT NULL,
        statement TEXT NOT NULL,
        rationale TEXT NULL,
        alternatives_json TEXT NOT NULL,
        status VARCHAR(32) NOT NULL,
        decided_by_account_id VARCHAR(128) NOT NULL,
        decided_on VARCHAR(16) NOT NULL,
        review_on VARCHAR(16) NULL,
        topic_id VARCHAR(64) NULL,
        topic_name VARCHAR(160) NULL,
        supersedes_id VARCHAR(32) NULL,
        superseded_by_id VARCHAR(32) NULL,
        space_or_project VARCHAR(64) NULL,
        statement_hash VARCHAR(64) NOT NULL,
        created_at VARCHAR(40) NOT NULL,
        updated_at VARCHAR(40) NOT NULL,
        INDEX idx_decisions_status (status),
        INDEX idx_decisions_topic (topic_id),
        INDEX idx_decisions_space (space_or_project),
        INDEX idx_decisions_hash (statement_hash)
      )
    `
  },
  {
    name: 'v003_create_decision_sources',
    statement: `
      CREATE TABLE IF NOT EXISTS decision_sources (
        id VARCHAR(64) PRIMARY KEY,
        decision_id VARCHAR(32) NOT NULL,
        type VARCHAR(32) NOT NULL,
        url TEXT NOT NULL,
        title VARCHAR(300) NULL,
        content_ari VARCHAR(255) NULL,
        excerpt TEXT NULL,
        content_version VARCHAR(64) NULL,
        INDEX idx_sources_decision (decision_id),
        INDEX idx_sources_ari (content_ari)
      )
    `
  },
  {
    name: 'v004_create_decision_links',
    statement: `
      CREATE TABLE IF NOT EXISTS decision_links (
        id VARCHAR(64) PRIMARY KEY,
        decision_id VARCHAR(32) NOT NULL,
        target_type VARCHAR(32) NOT NULL,
        target_ari VARCHAR(255) NOT NULL,
        target_label VARCHAR(300) NULL,
        target_url TEXT NULL,
        relation VARCHAR(32) NOT NULL,
        INDEX idx_links_decision (decision_id),
        INDEX idx_links_target (target_ari)
      )
    `
  },
  {
    name: 'v005_create_stakeholders',
    statement: `
      CREATE TABLE IF NOT EXISTS stakeholders (
        decision_id VARCHAR(32) NOT NULL,
        account_id VARCHAR(128) NOT NULL,
        display_name VARCHAR(200) NULL,
        avatar_url TEXT NULL,
        role VARCHAR(32) NOT NULL,
        PRIMARY KEY (decision_id, account_id, role)
      )
    `
  },
  {
    name: 'v006_create_suggestions',
    statement: `
      CREATE TABLE IF NOT EXISTS suggestions (
        id VARCHAR(64) PRIMARY KEY,
        source_type VARCHAR(32) NOT NULL,
        source_ari VARCHAR(255) NOT NULL,
        source_url TEXT NOT NULL,
        source_title VARCHAR(300) NOT NULL,
        space_or_project VARCHAR(64) NULL,
        content_version VARCHAR(64) NOT NULL,
        proposed_statement TEXT NOT NULL,
        proposed_rationale TEXT NULL,
        proposed_owner_account_id VARCHAR(128) NULL,
        proposed_date VARCHAR(16) NULL,
        excerpt TEXT NOT NULL,
        statement_hash VARCHAR(64) NOT NULL,
        confidence DOUBLE NOT NULL,
        status VARCHAR(32) NOT NULL,
        found_at VARCHAR(40) NOT NULL,
        INDEX idx_suggestions_status (status),
        INDEX idx_suggestions_ari (source_ari),
        INDEX idx_suggestions_hash (statement_hash)
      )
    `
  },
  {
    name: 'v007_create_conflict_flags',
    statement: `
      CREATE TABLE IF NOT EXISTS conflict_flags (
        id VARCHAR(64) PRIMARY KEY,
        decision_a_id VARCHAR(32) NOT NULL,
        decision_b_id VARCHAR(32) NOT NULL,
        reason TEXT NOT NULL,
        severity VARCHAR(16) NOT NULL,
        status VARCHAR(32) NOT NULL,
        resolution_note TEXT NULL,
        resolved_by_account_id VARCHAR(128) NULL,
        resolved_at VARCHAR(40) NULL,
        created_at VARCHAR(40) NOT NULL,
        INDEX idx_conflicts_status (status),
        INDEX idx_conflicts_a (decision_a_id),
        INDEX idx_conflicts_b (decision_b_id)
      )
    `
  },
  {
    name: 'v008_create_decision_history',
    statement: `
      CREATE TABLE IF NOT EXISTS decision_history (
        id VARCHAR(64) PRIMARY KEY,
        decision_id VARCHAR(32) NOT NULL,
        actor_account_id VARCHAR(128) NOT NULL,
        action VARCHAR(32) NOT NULL,
        from_status VARCHAR(32) NULL,
        to_status VARCHAR(32) NOT NULL,
        note TEXT NULL,
        created_at VARCHAR(40) NOT NULL,
        INDEX idx_history_decision (decision_id)
      )
    `
  }
];

let schemaInitialized = false;

export async function ensureForgeSqlSchema(
  client: SqlClientLike = defaultSqlClient
): Promise<boolean> {
  if (schemaInitialized) {
    return true;
  }
  try {
    if (client === defaultSqlClient) {
      let runner = migrationRunner;
      const alreadyEnqueued = new Set(runner.getEnqueued().map((m) => m.name));
      for (const step of QEELNOTE_SQL_MIGRATIONS) {
        if (!alreadyEnqueued.has(step.name)) {
          runner = runner.enqueue(step.name, step.statement);
        }
      }
      await runner.run();
    } else {
      for (const step of QEELNOTE_SQL_MIGRATIONS) {
        await client.executeDDL(step.statement);
      }
    }
    schemaInitialized = true;
    return true;
  } catch {
    // Forge SQL may not be provisioned yet on a fresh dev/judge site (see docs/data-model.md);
    // callers fall back gracefully to the KVS-backed repository adapter.
    return false;
  }
}

export function resetSchemaCacheForTests(): void {
  schemaInitialized = false;
}
