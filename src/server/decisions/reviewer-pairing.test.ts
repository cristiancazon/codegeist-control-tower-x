import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { fixture } from '../data/bootstrap/fixture';
import type { executeSql, SqlParameter } from '../data/sql/client';
import { claimReviewer } from './reviewer-pairing';

test('one scoped reviewer is bound only by the active fixture owner and an unexpired current code', async () => {
  const db = new DatabaseSync(':memory:');
  try {
    const now = '2026-11-29 12:00:00.000';
    db.function('now_utc', () => now);
    db.exec(`
      CREATE TABLE ctx_demo_setup (
        project_id TEXT PRIMARY KEY, cloud_id TEXT, jira_project_id TEXT,
        reviewer_claimed INTEGER, reviewer_account_id TEXT, reviewer_assigned_at TEXT
      );
      CREATE TABLE ctx_demo_review_request (project_id TEXT, account_id TEXT, token_hash TEXT, expires_at TEXT);
      CREATE TABLE ctx_fixture_import (project_id TEXT, owner_account_id TEXT, state TEXT);
      CREATE TABLE ctx_project_role (project_id TEXT, account_id TEXT, role_code TEXT, revoked_at TEXT);
    `);
    const projectId = fixture.project.id;
    const profile = { cloudId: 'site', jiraProjectId: '10000', issueTypeId: '10003', reviewerAccountId: null, reviewerClaimed: false };
    db.prepare('INSERT INTO ctx_demo_setup VALUES (?, ?, ?, 0, NULL, NULL)')
      .run(projectId, profile.cloudId, profile.jiraProjectId);
    db.prepare("INSERT INTO ctx_fixture_import VALUES (?, 'owner', 'COMPLETE')").run(projectId);
    db.prepare("INSERT INTO ctx_project_role VALUES (?, 'owner', 'ADMIN', NULL)").run(projectId);
    db.prepare("INSERT INTO ctx_project_role VALUES (?, 'revoked', 'APPROVER', ?)").run(projectId, now);
    const pending = db.prepare('INSERT INTO ctx_demo_review_request VALUES (?, ?, ?, ?)');
    pending.run(projectId, 'expired', 'expired-token', now);
    for (const account of ['first', 'second', 'owner', 'revoked']) {
      pending.run(projectId, account, `${account}-token`, '2026-11-29 12:15:00.000');
    }
    const query = (async (statement: string, values: readonly SqlParameter[]) =>
      ({ affectedRows: Number(db.prepare(statement.replaceAll('UTC_TIMESTAMP(3)', 'now_utc()'))
        .run(...values.map((value) => typeof value === 'boolean' ? Number(value) : value)).changes) })) as typeof executeSql;

    for (const [scope, owner, account, code] of [
      [{ ...profile, cloudId: 'other-site' }, 'owner', 'first', 'first-token'],
      [{ ...profile, jiraProjectId: '10001' }, 'owner', 'first', 'first-token'],
      [profile, 'unrelated-user', 'first', 'first-token'],
      [profile, 'owner', 'owner', 'owner-token'],
      [profile, 'owner', 'expired', 'expired-token'],
      [profile, 'owner', 'revoked', 'revoked-token'],
      [profile, 'owner', 'first', 'old-token'],
    ] as const) {
      assert.equal(await claimReviewer(scope, owner, account, code, query), false);
    }
    const results = await Promise.all([
      claimReviewer(profile, 'owner', 'first', 'first-token', query),
      claimReviewer(profile, 'owner', 'second', 'second-token', query),
    ]);
    assert.deepEqual(results, [true, false]);
    assert.equal(await claimReviewer(profile, 'owner', 'first', 'first-token', query), false);
    assert.equal(db.prepare('SELECT reviewer_account_id FROM ctx_demo_setup').get()?.reviewer_account_id, 'first');
    db.exec('UPDATE ctx_demo_setup SET reviewer_account_id = NULL');
    assert.equal(await claimReviewer(profile, 'owner', 'second', 'second-token', query), false);
  } finally {
    db.close();
  }
});
