import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { canonicalJson, sha256 } from '../../domain/futuros/digest';
import { fixture } from '../data/bootstrap/fixture';
import type { executeSql } from '../data/sql/client';
import { loadScenarioRevision } from '../futuros/scenario-editor';
import { erasePrivacyAccount } from './erase';
import { createPrivacyRunner } from './index';
import { createPrivacyStore } from './store';
import { defaultCycleSeconds, PrivacyReportError } from './transport';

const accountA = 'site:planner-a';
const accountB = 'site:reviewer-b';
const projectId = fixture.project.id;
const first = '2026-11-24 03:20:00.000';
const second = '2026-11-25 03:20:00.000';

function database() {
  const db = new DatabaseSync(':memory:');
  let now = Date.parse('2026-11-29T03:20:00.000Z');
  db.function('db_now', () => new Date(now).toISOString().replace('T', ' ').replace('Z', ''));
  db.function('add_seconds', (seconds, timestamp) => {
    const base = Date.parse(`${String(timestamp).replace(' ', 'T')}Z`);
    return new Date(base + Number(seconds) * 1_000).toISOString().replace('T', ' ').replace('Z', '');
  });
  db.function('regexp', (pattern, value) => new RegExp(String(pattern)).test(String(value)) ? 1 : 0);
  db.exec(`CREATE TABLE ctx_privacy_job (id INTEGER PRIMARY KEY, lease_token TEXT, lease_until TEXT, next_report_at TEXT);
    CREATE TABLE ctx_privacy_account (account_id TEXT PRIMARY KEY, next_report_at TEXT, pending_action TEXT,
      action_not_before TEXT, action_erased INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE ctx_project (id TEXT PRIMARY KEY, jira_project_id TEXT, data_mode TEXT, status TEXT);
    CREATE TABLE ctx_project_role (account_id TEXT, granted_by TEXT, granted_at TEXT);
    CREATE TABLE ctx_fixture_import (owner_account_id TEXT, updated_at TEXT);
    CREATE TABLE ctx_data_snapshot (id TEXT PRIMARY KEY, project_id TEXT, state TEXT, access_class TEXT, expires_at TEXT,
      as_of_date TEXT, created_by TEXT, sealed_at TEXT, collected_at TEXT);
    CREATE TABLE ctx_scenario (id TEXT PRIMARY KEY, project_id TEXT, snapshot_id TEXT, root_id TEXT, baseline_id TEXT,
      previous_id TEXT, revision INTEGER, schema_version INTEGER, editor_definition_jcs TEXT, content_hash TEXT,
      request_hash TEXT, idempotency_key TEXT, name TEXT, created_by TEXT, created_at TEXT, state TEXT);
    CREATE TABLE ctx_simulation_run (id TEXT PRIMARY KEY, project_id TEXT, scenario_id TEXT, requested_by TEXT, created_at TEXT,
      status TEXT, finished_at TEXT, fence INTEGER, lease_owner TEXT, lease_until TEXT, next_dispatch_at TEXT, idempotency_key TEXT);
    CREATE TABLE ctx_decision (id TEXT PRIMARY KEY, project_id TEXT, correlation_key TEXT, payload_jcs TEXT, payload_hash TEXT,
      proposed_by TEXT, proposed_at TEXT, reviewed_by TEXT, reviewed_at TEXT, approved_by TEXT, approved_at TEXT,
      executor_id TEXT, execution_started_at TEXT, reconciled_by TEXT, applied_at TEXT, request_hash TEXT,
      approved_payload_hash TEXT, idempotency_key TEXT, privacy_redacted INTEGER DEFAULT 0, expires_at TEXT, status TEXT,
      review_reason TEXT, attempt_count INTEGER, external_issue_key TEXT);
    CREATE TABLE ctx_audit_log (actor_kind TEXT, actor_account_id TEXT, occurred_at TEXT, before_hash TEXT, after_hash TEXT,
      entity_kind TEXT, entity_id TEXT);
    CREATE TABLE ctx_demo_setup (reviewer_account_id TEXT, reviewer_assigned_at TEXT, created_at TEXT, reviewer_claimed INTEGER);
    CREATE TABLE ctx_demo_review_request (account_id TEXT, created_at TEXT, expires_at TEXT, project_id TEXT);
    CREATE TABLE ctx_sync_state (source_system TEXT, cursor_value TEXT, state TEXT, fence INTEGER);`);
  db.prepare('INSERT INTO ctx_project VALUES (?, ?, ?, ?)').run(projectId, '10202', 'DEMO', 'ACTIVE');
  const query: typeof executeSql = async (statement, parameters) => {
    const prepared = db.prepare(statement.replace(/UTC_TIMESTAMP\(3\)/g, 'db_now()')
      .replace(/TIMESTAMPADD\(SECOND,\s*/g, 'add_seconds(')
      .replace(/\bLEAST\(/g, 'MIN(')
      .replace(/ AS CHAR\)/g, ' AS TEXT)')
      .replace(/ON DUPLICATE KEY UPDATE id = ctx_privacy_job.id/g, 'ON CONFLICT(id) DO NOTHING')
      .replace(/ON DUPLICATE KEY UPDATE next_report_at = VALUES\(next_report_at\), action_not_before = VALUES\(action_not_before\),\s*pending_action = VALUES\(pending_action\), action_erased = 0/,
        'ON CONFLICT(account_id) DO UPDATE SET next_report_at = excluded.next_report_at, action_not_before = excluded.action_not_before, pending_action = excluded.pending_action, action_erased = 0')
      .replace(/DELETE FROM ctx_privacy_account\s+WHERE pending_action IS NULL AND next_report_at <= db_now\(\)\s+ORDER BY next_report_at, account_id LIMIT 90/,
        `DELETE FROM ctx_privacy_account WHERE account_id IN (SELECT account_id FROM ctx_privacy_account
          WHERE pending_action IS NULL AND next_report_at <= db_now() ORDER BY next_report_at, account_id LIMIT 90)`)
      .replace(/DELETE FROM ctx_demo_review_request WHERE expires_at <= db_now\(\)\s+ORDER BY expires_at, project_id, account_id LIMIT 120/,
        `DELETE FROM ctx_demo_review_request WHERE rowid IN (SELECT rowid FROM ctx_demo_review_request
          WHERE expires_at <= db_now() ORDER BY expires_at, project_id, account_id LIMIT 120)`));
    const bindings = parameters.map((parameter) => typeof parameter === 'boolean' ? Number(parameter) : parameter);
    if (/^SELECT/.test(statement)) return prepared.all(...bindings) as never;
    return { affectedRows: Number(prepared.run(...bindings).changes) } as never;
  };
  return { db, query, advance: (seconds: number) => { now += seconds * 1_000; } };
}

test('enumerates oldest account references, caps batches and resumes without repeating recently reported subjects', async () => {
  const { db, query } = database();
  const grant = db.prepare('INSERT INTO ctx_project_role VALUES (?, ?, ?)');
  grant.run(accountA, accountB, second);
  grant.run('unknown', accountB, second);
  db.prepare('INSERT INTO ctx_audit_log (actor_account_id, occurred_at) VALUES (?, ?)').run(accountA, first);
  db.prepare('INSERT INTO ctx_demo_review_request (account_id, created_at) VALUES (?, ?)').run('site:requested-review', second);
  for (let i = 0; i < 91; i += 1) grant.run(`other-${i}`, accountB, second);
  const store = createPrivacyStore(query);
  const lease = await store.claim();
  assert.ok(lease);
  assert.equal(await store.claim(), undefined);
  const initial = await store.dueAccounts(lease);
  assert.equal(initial.length, 90);
  await store.recordReport(lease, initial, { cycleSeconds: defaultCycleSeconds, updates: [] });
  const rest = await store.dueAccounts(lease);
  assert.equal(rest.length, 4);
  assert.deepEqual(rest.find((account) => account.accountId === accountA),
    { accountId: accountA, updatedAt: '2026-11-24T03:20:00.000Z' });
  assert.ok(rest.some((account) => account.accountId === 'site:requested-review'));
  await store.release(lease);
  const replacementLease = await store.claim();
  assert.ok(replacementLease);
  await store.recordReport(lease, rest, { cycleSeconds: defaultCycleSeconds, updates: [] });
  assert.deepEqual(await store.dueAccounts(replacementLease), rest);
});

test('durably delays reporting after 429 and resumes erasure without reporting closed or updated accounts again', async () => {
  const { db, query, advance } = database();
  db.prepare('INSERT INTO ctx_project_role VALUES (?, ?, ?)').run(accountA, accountB, first);
  let requests = 0;
  const applied: string[] = [];
  const run = createPrivacyRunner({ ready: async () => true, store: createPrivacyStore(query), now: () => 0,
    async report(accounts) {
      requests += 1;
      assert.equal(accounts.length, 2);
      if (requests === 1) throw new PrivacyReportError('RETRYABLE', 120);
      return { cycleSeconds: defaultCycleSeconds,
        updates: [{ accountId: accountA, status: 'closed' }, { accountId: accountB, status: 'updated' }] };
    },
    async erase({ accountId, status }) {
      applied.push(`${accountId} ${status}`);
      return erasePrivacyAccount(accountId, query);
    },
  });
  assert.equal((await run()).code, 'RETRYABLE');
  advance(119);
  assert.equal((await run()).reported, 0);
  advance(1);
  assert.equal((await run()).reported, 2);
  assert.deepEqual(applied, []);
  assert.equal((await run()).deferred, 2);
  assert.deepEqual(applied, [`${accountA} closed`, `${accountB} updated`]);
  advance(3_600);
  assert.equal((await run()).erased, 2);
  assert.equal((await run()).reported, 0);
  assert.equal(requests, 2);
});

test('keeps an erased subject pending until late in-flight storage is removed and verified again', async () => {
  const { db, query, advance } = database();
  const fixtureOwner = db.prepare('INSERT INTO ctx_fixture_import VALUES (?, ?)');
  fixtureOwner.run(accountA, first);
  let reports = 0;
  const makeRunner = () => createPrivacyRunner({ ready: async () => true, store: createPrivacyStore(query), now: () => 0,
    async report() {
      reports += 1;
      return { cycleSeconds: defaultCycleSeconds, updates: [{ accountId: accountA, status: 'closed' }] };
    },
    erase: ({ accountId }) => erasePrivacyAccount(accountId, query),
  });
  const firstRun = makeRunner();
  assert.equal((await firstRun()).reported, 1);
  assert.equal((await firstRun()).deferred, 1);
  assert.equal(db.prepare('SELECT owner_account_id FROM ctx_fixture_import').get()?.owner_account_id, null);
  fixtureOwner.run(accountA, second);
  const resumedRun = makeRunner();
  advance(3_599);
  assert.equal((await resumedRun()).reported, 0);
  assert.equal((await resumedRun()).erased, 0);
  assert.equal(db.prepare('SELECT action_erased FROM ctx_privacy_account').get()?.action_erased, 1);
  advance(1);
  assert.equal((await resumedRun()).erased, 1);
  assert.equal(reports, 1);
  assert.equal(db.prepare('SELECT account_id FROM ctx_privacy_account').get(), undefined);
  assert.ok(db.prepare('SELECT owner_account_id FROM ctx_fixture_import').all().every((row) => row.owner_account_id === null));
});

test('expires pairing requests even when staging reporting is disabled', async () => {
  const { db, query } = database();
  const insert = db.prepare('INSERT INTO ctx_demo_review_request VALUES (?, ?, ?, ?)');
  insert.run(accountA, first, second, projectId);
  insert.run(accountB, second, '2026-12-01 00:00:00.000', projectId);
  const run = createPrivacyRunner({ ready: async () => true, store: createPrivacyStore(query), now: () => 0,
    async report() { return assert.fail('reporting is disabled'); },
    async erase() { return assert.fail('reporting is disabled'); },
  });
  assert.equal((await run(false)).code, 'REPORTING_DISABLED');
  assert.equal(db.prepare('SELECT account_id FROM ctx_demo_review_request').get()?.account_id, accountB);
});

test('erases actor data, authored free text and old fingerprints while preserving unresolved and confirmed Jira records', async () => {
  const { db, query } = database();
  db.prepare('INSERT INTO ctx_project_role VALUES (?, ?, ?)').run(accountB, accountA, first);
  db.prepare('INSERT INTO ctx_fixture_import VALUES (?, ?)').run(accountA, first);
  db.prepare('INSERT INTO ctx_demo_setup VALUES (?, ?, ?, 1)').run(accountA, second, first);
  db.prepare('INSERT INTO ctx_sync_state VALUES (?, ?, ?, 10)').run('JIRA_RECONCILE',
    JSON.stringify({ actorHash: sha256(accountA), checkpoint: {} }), 'PENDING');
  db.prepare('INSERT INTO ctx_simulation_run (id, requested_by, status, fence) VALUES (?, ?, ?, ?)')
    .run('owned-active', accountA, 'RUNNING', 4);
  const insertDecision = db.prepare(`INSERT INTO ctx_decision (id, project_id, correlation_key, payload_jcs, payload_hash,
    proposed_by, proposed_at, reviewed_by, reviewed_at, approved_by, approved_payload_hash, status, expires_at, review_reason,
    attempt_count, external_issue_key) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const insertAudit = db.prepare('INSERT INTO ctx_audit_log VALUES (?, ?, ?, ?, ?, ?, ?)');
  const personalText = 'Personal content supplied for the regression test';
  const payload = canonicalJson({ summary: personalText, description: personalText, target: { projectKey: 'PED', issueTypeId: '10207' } });
  const oldHash = sha256(payload);
  for (const [id, status, issue] of [['pending', 'APPROVED', null], ['uncertain', 'RECONCILIATION_REQUIRED', null],
    ['linked', 'APPLIED', 'PED-999']] as const) {
    insertDecision.run(id, projectId, `ctx-decision-${id}`, payload, oldHash, accountA, first, accountB, second, accountB,
      oldHash, status, '2030-11-30 00:00:00.000', 'Reason from reviewer B', 1, issue);
    insertAudit.run('USER', accountA, first, oldHash, oldHash, 'DECISION', id);
  }
  insertDecision.run('reviewed', projectId, 'ctx-decision-reviewed', payload, oldHash, accountB, first, accountA, second,
    accountA, oldHash, 'APPROVED', '2030-11-30 00:00:00.000', personalText, 0, null);

  assert.equal(await erasePrivacyAccount(accountA, query), true);
  assert.equal(await erasePrivacyAccount(accountA, query), true);
  for (const row of db.prepare("SELECT * FROM ctx_decision WHERE id != 'reviewed'").all()) {
    assert.equal(row.proposed_by, null);
    assert.equal(row.privacy_redacted, 1);
    assert.equal(row.review_reason, 'Reason from reviewer B');
    assert.equal(row.attempt_count, 1);
    assert.equal(row.correlation_key, `ctx-decision-${row.id}`);
    assert.equal(row.approved_payload_hash, null);
    assert.equal(sha256(String(row.payload_jcs)), row.payload_hash);
    assert.doesNotMatch(String(row.payload_jcs), new RegExp(personalText));
  }
  assert.equal(db.prepare("SELECT status FROM ctx_decision WHERE id = 'uncertain'").get()?.status, 'RECONCILIATION_REQUIRED');
  assert.equal(db.prepare("SELECT external_issue_key FROM ctx_decision WHERE id = 'linked'").get()?.external_issue_key, 'PED-999');
  assert.equal(db.prepare("SELECT expires_at FROM ctx_decision WHERE id = 'pending'").get()?.expires_at, '2026-11-29 03:20:00.000');
  const reviewed = db.prepare("SELECT proposed_by, approved_by, review_reason FROM ctx_decision WHERE id = 'reviewed'").get();
  assert.equal(reviewed?.proposed_by, accountB);
  assert.equal(reviewed?.approved_by, null);
  assert.equal(reviewed?.review_reason, null);
  assert.equal(db.prepare('SELECT actor_kind FROM ctx_audit_log').get()?.actor_kind, 'USER');
  assert.equal(db.prepare('SELECT before_hash FROM ctx_audit_log').get()?.before_hash, null);
  assert.equal(db.prepare('SELECT reviewer_claimed FROM ctx_demo_setup').get()?.reviewer_claimed, 1);
  assert.equal(db.prepare('SELECT granted_by FROM ctx_project_role').get()?.granted_by, null);
  assert.equal(db.prepare('SELECT cursor_value FROM ctx_sync_state').get()?.cursor_value, null);
  assert.equal(db.prepare('SELECT status FROM ctx_simulation_run').get()?.status, 'CANCELED');
});

test('redacts an authored scenario without changing its canonical operational variables or deleting runs', async () => {
  const { db, query } = database();
  const baseline = fixture.scenarios.find(({ code }) => code === 'S0')!;
  const shipment = fixture.shipments.find(({ code }) => code === 'A-17')!;
  const scenarioId = '01234567-89ab-4def-8012-012345678901';
  const snapshotId = fixture.snapshot.id;
  const version = fixture.snapshot.schemaVersion;
  const definition = { profileVersion: 'patagonia-a17-delay-v1', variable: {
    ordinal: 1, variableCode: 'SUPPLY_DELAY_DAYS', targetKind: 'SHIPMENT', targetId: shipment.id,
    unitCode: 'DAY', value: 9, sourceRefs: [shipment.sourceRef],
    reason: 'Demora adicional de planificación sobre la ETA base de A-17.', assumption: true,
  } };
  const originalName = 'Name from the erased user';
  const originalHash = sha256(canonicalJson({ id: scenarioId, project_id: projectId, snapshot_id: snapshotId,
    root_id: scenarioId, baseline_id: baseline.id, previous_id: baseline.id, revision: 1,
    name: originalName, schema_version: version, definition }));
  db.prepare('INSERT INTO ctx_data_snapshot VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').run(snapshotId, projectId,
    'SEALED', 'SYNTHETIC_DEMO', '2030-12-01 00:00:00.000', fixture.snapshot.asOfDate, accountA, second, first);
  db.prepare('INSERT INTO ctx_scenario VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(scenarioId,
    projectId, snapshotId, scenarioId, baseline.id, baseline.id, 1, version, canonicalJson(definition), originalHash,
    originalHash, 'original-key', originalName, accountA, first, 'PUBLISHED');
  const run = db.prepare('INSERT INTO ctx_simulation_run (id, project_id, scenario_id, requested_by, status, fence) VALUES (?, ?, ?, ?, ?, ?)');
  run.run('historical', projectId, scenarioId, accountB, 'SUCCEEDED', 1);
  run.run('unpublished', projectId, scenarioId, accountB, 'RUNNING', 1);
  assert.equal((await loadScenarioRevision(projectId, scenarioId, query)).scenario.name, originalName);

  assert.equal(await erasePrivacyAccount(accountA, query), true);
  const archived = await loadScenarioRevision(projectId, scenarioId, query);
  assert.equal(archived.scenario.name, 'Escenario archivado');
  assert.notEqual(archived.scenario.scenarioHash, originalHash);
  assert.deepEqual(archived.variable, definition.variable);
  assert.equal(db.prepare("SELECT status FROM ctx_simulation_run WHERE id = 'historical'").get()?.status, 'SUCCEEDED');
  assert.equal(db.prepare("SELECT status FROM ctx_simulation_run WHERE id = 'unpublished'").get()?.status, 'CANCELED');
  assert.equal(db.prepare('SELECT created_by FROM ctx_data_snapshot').get()?.created_by, null);
});
