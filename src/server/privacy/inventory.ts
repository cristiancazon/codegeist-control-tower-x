import { executeSql } from '../data/sql/client';
import { reportBatchSize, validPrivacyAccountId, type PrivacyAccount } from './transport';

const accountSources = [
  ['ctx_project_role', 'account_id', 'granted_at'],
  ['ctx_project_role', 'granted_by', 'granted_at'],
  ['ctx_fixture_import', 'owner_account_id', 'updated_at'],
  ['ctx_data_snapshot', 'created_by', 'COALESCE(sealed_at, collected_at)'],
  ['ctx_scenario', 'created_by', 'created_at'],
  ['ctx_simulation_run', 'requested_by', 'created_at'],
  ['ctx_decision', 'proposed_by', 'proposed_at'],
  ['ctx_decision', 'reviewed_by', 'COALESCE(reviewed_at, proposed_at)'],
  ['ctx_decision', 'approved_by', 'COALESCE(approved_at, proposed_at)'],
  ['ctx_decision', 'executor_id', 'COALESCE(execution_started_at, proposed_at)'],
  ['ctx_decision', 'reconciled_by', 'COALESCE(applied_at, proposed_at)'],
  ['ctx_audit_log', 'actor_account_id', 'occurred_at'],
  ['ctx_demo_setup', 'reviewer_account_id', 'COALESCE(reviewer_assigned_at, created_at)'],
  ['ctx_demo_review_request', 'account_id', 'created_at'],
] as const;

const sourceRows = accountSources.map(([table, id, age]) =>
  `SELECT ${id} AS account_id, ${age} AS known_since FROM ${table} WHERE ${id} IS NOT NULL`,
).join('\nUNION ALL\n');

export async function hasPrivacyReferences(accountId: string, query = executeSql): Promise<boolean> {
  const checks = accountSources.map(([table, id]) => `SELECT 1 AS present FROM ${table} WHERE ${id} = ?`);
  const [row] = await query<{ present: number }>(`${checks.join('\nUNION ALL\n')} LIMIT 1`, checks.map(() => accountId));
  return row !== undefined;
}

export async function readDuePrivacyAccounts(query = executeSql): Promise<PrivacyAccount[]> {
  const rows = await query<{ account_id: string; known_since: string }>(`SELECT refs.account_id,
     CAST(MIN(refs.known_since) AS CHAR) AS known_since
     FROM (${sourceRows}) AS refs
     LEFT JOIN ctx_privacy_account privacy ON privacy.account_id = refs.account_id
     WHERE refs.account_id REGEXP '^[a-zA-Z0-9:-]{1,128}$' AND LOWER(refs.account_id) <> 'unknown'
       AND privacy.pending_action IS NULL AND (privacy.next_report_at IS NULL OR privacy.next_report_at <= UTC_TIMESTAMP(3))
     GROUP BY refs.account_id ORDER BY refs.account_id LIMIT ${reportBatchSize}`, []);
  return rows.map(({ account_id: accountId, known_since: knownSince }) => {
    const sourceDate = typeof knownSince === 'string' ? knownSince.replace(' ', 'T') : '';
    const instant = Date.parse(sourceDate.endsWith('Z') ? sourceDate : `${sourceDate}Z`);
    if (!validPrivacyAccountId(accountId) || !Number.isFinite(instant)) throw new Error('INVALID_PRIVACY_INVENTORY');
    return { accountId, updatedAt: new Date(instant).toISOString() };
  });
}
