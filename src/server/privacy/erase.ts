import { canonicalJson, sha256 } from '../../domain/futuros/digest';
import { fixture } from '../data/bootstrap/fixture';
import { isJiraId, isRecord, isIssueKey } from '../data/jira/normalize';
import { executeSql } from '../data/sql/client';
import { hasPrivacyReferences } from './inventory';
import { validPrivacyAccountId } from './transport';

const archiveName = 'Escenario archivado';
const scrubPageSize = 25;
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const digest = /^[0-9a-f]{64}$/;
const shipment = fixture.shipments.find(({ code }) => code === 'A-17')!;

type AuthoredDecision = { id: string; correlation_key: string; payload_jcs: string; payload_hash: string; jira_project_id: string };
type AuthoredScenario = {
  id: string; project_id: string; snapshot_id: string; root_id: string; baseline_id: string | null;
  previous_id: string | null; revision: number; schema_version: number; editor_definition_jcs: string; content_hash: string;
};

function parseStoredJson(json: string, limit: number): Record<string, unknown> {
  try {
    if (Buffer.byteLength(json) > limit) return {};
    const value: unknown = JSON.parse(json);
    return isRecord(value) ? value : {};
  } catch {
    return {};
  }
}

function preservedEvidence(value: unknown) {
  if (!isRecord(value)) return null;
  const { runId, snapshotId, asOf, modelVersion, resultHash, sourceIssueKey, durationP80Days, costP80Cents } = value;
  if (typeof runId !== 'string' || !uuid.test(runId) || typeof snapshotId !== 'string' || !uuid.test(snapshotId) ||
      typeof asOf !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(asOf) ||
      typeof modelVersion !== 'string' || !/^cpm-pert-v\d{1,8}$/.test(modelVersion) ||
      typeof resultHash !== 'string' || !digest.test(resultHash) || !isIssueKey(sourceIssueKey) ||
      typeof durationP80Days !== 'number' || !Number.isFinite(durationP80Days) ||
      typeof costP80Cents !== 'string' || !/^\d{1,18}$/.test(costP80Cents) || value.scenario !== 'S2') return null;
  return { runId, snapshotId, asOf, modelVersion, resultHash, sourceIssueKey, durationP80Days, costP80Cents, scenario: 'S2' };
}

export function redactedDecisionPayload(row: AuthoredDecision) {
  const original = parseStoredJson(row.payload_jcs, 32 * 1024);
  const target = isRecord(original.target) && original.target.projectKey === 'PED' && isJiraId(original.target.issueTypeId)
    ? { projectKey: 'PED', issueTypeId: original.target.issueTypeId } : null;
  return canonicalJson({
    summary: 'Propuesta archivada', description: 'Contenido retirado por privacidad.',
    jiraProjectId: row.jira_project_id, marker: row.correlation_key, target,
    evidence: preservedEvidence(original.evidence),
  });
}

function archivedScenarioHash(row: AuthoredScenario): string | undefined {
  const original = parseStoredJson(row.editor_definition_jcs, 4096);
  const { variable } = original;
  if (!isRecord(variable) || !Number.isSafeInteger(variable.value) ||
      typeof variable.value !== 'number' || variable.value < 0 || variable.value > 365 ||
      canonicalJson(original) !== row.editor_definition_jcs) return undefined;
  const definition = { profileVersion: 'patagonia-a17-delay-v1', variable: {
    ordinal: 1, variableCode: 'SUPPLY_DELAY_DAYS', targetKind: 'SHIPMENT', targetId: shipment.id,
    unitCode: 'DAY', value: variable.value, sourceRefs: [shipment.sourceRef],
    reason: 'Demora adicional de planificación sobre la ETA base de A-17.', assumption: true,
  } };
  if (canonicalJson(definition) !== row.editor_definition_jcs) return undefined;
  const { id, project_id, snapshot_id, root_id, baseline_id, previous_id, revision, schema_version } = row;
  return sha256(canonicalJson({ id, project_id, snapshot_id, root_id, baseline_id, previous_id, revision,
    name: archiveName, schema_version, definition }));
}

const expirePendingDecision = `CASE WHEN status IN ('PROPOSED', 'APPROVED', 'FAILED')
  THEN LEAST(COALESCE(expires_at, UTC_TIMESTAMP(3)), UTC_TIMESTAMP(3)) ELSE expires_at END`;

async function scrubAuthoredDecisions(accountId: string, query: typeof executeSql) {
  const rows = await query<AuthoredDecision>(`SELECT d.id, d.correlation_key, d.payload_jcs, d.payload_hash, p.jira_project_id
    FROM ctx_decision d INNER JOIN ctx_project p ON p.id = d.project_id
    WHERE d.proposed_by = ? ORDER BY d.id LIMIT ${scrubPageSize}`, [accountId]);
  for (const row of rows) {
    const payload = redactedDecisionPayload(row);
    const hash = sha256(payload);
    await query(`UPDATE ctx_decision SET payload_jcs = ?, payload_hash = ?, request_hash = ?, approved_payload_hash = NULL,
      idempotency_key = id, privacy_redacted = 1, expires_at = ${expirePendingDecision}, proposed_by = NULL
      WHERE id = ? AND proposed_by = ? AND payload_hash = ?`, [payload, hash, hash, row.id, accountId, row.payload_hash]);
    await query(`UPDATE ctx_audit_log SET before_hash = NULL, after_hash = NULL
      WHERE entity_kind = 'DECISION' AND entity_id = ?`, [row.id]);
  }
}

async function scrubScenarios(accountId: string, query: typeof executeSql) {
  const rows = await query<AuthoredScenario>(`SELECT id, project_id, snapshot_id, root_id, baseline_id, previous_id,
      revision, schema_version, editor_definition_jcs, content_hash
    FROM ctx_scenario WHERE created_by = ? AND editor_definition_jcs IS NOT NULL ORDER BY id LIMIT ${scrubPageSize}`, [accountId]);
  for (const row of rows) {
    const newHash = archivedScenarioHash(row);
    await query(`UPDATE ctx_simulation_run SET status = 'CANCELED', finished_at = UTC_TIMESTAMP(3),
      fence = fence + 1, lease_owner = NULL, lease_until = NULL, next_dispatch_at = NULL
      WHERE scenario_id = ? AND project_id = ? AND status IN ('QUEUED', 'RUNNING')`, [row.id, row.project_id]);
    // Existing published results remain historical. A changed scenario hash invalidates their replay inputs.
    if (newHash) {
      await query(`UPDATE ctx_scenario SET name = ?, content_hash = ?, request_hash = ?, idempotency_key = id, created_by = NULL
        WHERE id = ? AND created_by = ? AND content_hash = ?`, [archiveName, newHash, newHash, row.id, accountId, row.content_hash]);
    } else {
      const fallbackHash = sha256(canonicalJson({ id: row.id, name: archiveName }));
      await query(`UPDATE ctx_scenario SET name = ?, content_hash = ?, request_hash = ?, idempotency_key = id,
        editor_definition_jcs = NULL, created_by = NULL WHERE id = ? AND created_by = ? AND content_hash = ?`,
      [archiveName, fallbackHash, fallbackHash, row.id, accountId, row.content_hash]);
    }
  }
  await query('UPDATE ctx_scenario SET created_by = NULL WHERE created_by = ? AND editor_definition_jcs IS NULL', [accountId]);
}

export async function erasePrivacyAccount(accountId: string, query: typeof executeSql = executeSql): Promise<boolean> {
  if (!validPrivacyAccountId(accountId)) throw new Error('INVALID_PRIVACY_ACCOUNT');
  await query('DELETE FROM ctx_project_role WHERE account_id = ?', [accountId]);
  await query('UPDATE ctx_project_role SET granted_by = NULL WHERE granted_by = ?', [accountId]);
  await query('UPDATE ctx_demo_setup SET reviewer_account_id = NULL, reviewer_assigned_at = NULL WHERE reviewer_account_id = ?', [accountId]);
  await query('DELETE FROM ctx_demo_review_request WHERE account_id = ?', [accountId]);
  await query('UPDATE ctx_fixture_import SET owner_account_id = NULL WHERE owner_account_id = ?', [accountId]);
  await query(`UPDATE ctx_sync_state SET cursor_value = NULL, state = 'IDLE', fence = fence + 1
    WHERE source_system = 'JIRA_RECONCILE' AND cursor_value LIKE ?`, [`{"actorHash":"${sha256(accountId)}","checkpoint":%`]);
  await query('UPDATE ctx_data_snapshot SET created_by = NULL WHERE created_by = ?', [accountId]);
  await scrubScenarios(accountId, query);
  await query(`UPDATE ctx_simulation_run SET
    finished_at = CASE WHEN status IN ('QUEUED', 'RUNNING') THEN UTC_TIMESTAMP(3) ELSE finished_at END,
    fence = CASE WHEN status IN ('QUEUED', 'RUNNING') THEN fence + 1 ELSE fence END,
    status = CASE WHEN status IN ('QUEUED', 'RUNNING') THEN 'CANCELED' ELSE status END,
    lease_owner = NULL, lease_until = NULL, next_dispatch_at = NULL, requested_by = NULL, idempotency_key = id
    WHERE requested_by = ?`, [accountId]);
  await scrubAuthoredDecisions(accountId, query);
  await query(`UPDATE ctx_decision SET
      expires_at = CASE WHEN reviewed_by = ? OR approved_by = ? THEN ${expirePendingDecision} ELSE expires_at END,
      approved_payload_hash = CASE WHEN approved_by = ? THEN NULL ELSE approved_payload_hash END,
      review_reason = CASE WHEN reviewed_by = ? THEN NULL ELSE review_reason END,
      reviewed_by = CASE WHEN reviewed_by = ? THEN NULL ELSE reviewed_by END,
      approved_by = CASE WHEN approved_by = ? THEN NULL ELSE approved_by END,
      executor_id = CASE WHEN executor_id = ? THEN NULL ELSE executor_id END,
      reconciled_by = CASE WHEN reconciled_by = ? THEN NULL ELSE reconciled_by END
    WHERE reviewed_by = ? OR approved_by = ? OR executor_id = ? OR reconciled_by = ?`, Array<string>(12).fill(accountId));
  await query('UPDATE ctx_audit_log SET actor_account_id = NULL WHERE actor_account_id = ?', [accountId]);
  return !await hasPrivacyReferences(accountId, query);
}
