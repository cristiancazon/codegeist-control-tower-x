import { randomUUID } from 'node:crypto';
import type { UpdateQueryResponse } from '@forge/sql';
import { executeSql, type SqlParameter } from '../data/sql/client';
import { readDuePrivacyAccounts } from './inventory';
import { validPrivacyAccountId, type PrivacyAccount, type PrivacyReport, type PrivacyUpdate } from './transport';

const leaseSeconds = 120;
const actionRetrySeconds = 60 * 60;

export function createPrivacyStore(query = executeSql) {
  async function claim() {
    await query<UpdateQueryResponse>(`INSERT INTO ctx_privacy_job (id) VALUES (1)
      ON DUPLICATE KEY UPDATE id = ctx_privacy_job.id`, []);
    const token = randomUUID();
    const result = await query<UpdateQueryResponse>(`UPDATE ctx_privacy_job
      SET lease_token = ?, lease_until = TIMESTAMPADD(SECOND, ${leaseSeconds}, UTC_TIMESTAMP(3))
      WHERE id = 1 AND (lease_until IS NULL OR lease_until <= UTC_TIMESTAMP(3))`, [token]);
    return result.affectedRows === 1 ? token : undefined;
  }

  async function release(token: string) {
    await query<UpdateQueryResponse>(`UPDATE ctx_privacy_job SET lease_token = NULL, lease_until = NULL
      WHERE id = 1 AND lease_token = ?`, [token]);
  }

  async function listPending(): Promise<PrivacyUpdate[]> {
    const rows = await query<{ account_id: string; pending_action: string }>(`SELECT account_id, pending_action
      FROM ctx_privacy_account WHERE pending_action IS NOT NULL AND action_not_before <= UTC_TIMESTAMP(3)
      ORDER BY action_not_before, account_id LIMIT 3`, []);
    return rows.map(({ account_id: accountId, pending_action: status }) => {
      if (!validPrivacyAccountId(accountId) || (status !== 'closed' && status !== 'updated')) {
        throw new Error('INVALID_PRIVACY_QUEUE');
      }
      return { accountId, status };
    });
  }

  async function finishAction({ accountId, status }: PrivacyUpdate, complete: boolean) {
    if (complete) {
      const result = await query<UpdateQueryResponse>(`DELETE FROM ctx_privacy_account
        WHERE account_id = ? AND pending_action = ? AND action_erased = 1`,
        [accountId, status]);
      if (result.affectedRows === 1) return true;
    }
    // Keep the request pending for a second pass after older Forge invocations have settled.
    await query<UpdateQueryResponse>(`UPDATE ctx_privacy_account
      SET action_not_before = TIMESTAMPADD(SECOND, ${actionRetrySeconds}, UTC_TIMESTAMP(3)),
          action_erased = CASE WHEN ? THEN 1 ELSE action_erased END
      WHERE account_id = ? AND pending_action = ?`, [complete, accountId, status]);
    return false;
  }

  async function dueAccounts(token: string): Promise<PrivacyAccount[]> {
    const [ready] = await query<{ id: number }>(`SELECT id FROM ctx_privacy_job WHERE id = 1 AND lease_token = ?
      AND lease_until > UTC_TIMESTAMP(3) AND (next_report_at IS NULL OR next_report_at <= UTC_TIMESTAMP(3))`, [token]);
    return ready ? readDuePrivacyAccounts(query) : [];
  }

  async function pauseReporting(token: string, seconds: number) {
    await query<UpdateQueryResponse>(`UPDATE ctx_privacy_job
      SET next_report_at = TIMESTAMPADD(SECOND, CAST(? AS SIGNED), UTC_TIMESTAMP(3))
      WHERE id = 1 AND lease_token = ?`, [seconds, token]);
  }

  async function pruneExpiredReports() {
    await query<UpdateQueryResponse>(`DELETE FROM ctx_privacy_account
      WHERE pending_action IS NULL AND next_report_at <= UTC_TIMESTAMP(3)
      ORDER BY next_report_at, account_id LIMIT 90`, []);
  }

  async function pruneExpiredReviewRequests() {
    await query<UpdateQueryResponse>(`DELETE FROM ctx_demo_review_request WHERE expires_at <= UTC_TIMESTAMP(3)
      ORDER BY expires_at, project_id, account_id LIMIT 120`, []);
  }

  async function recordReport(token: string, accounts: readonly PrivacyAccount[], report: PrivacyReport) {
    if (accounts.length === 0) return;
    const actions = new Map(report.updates.map(({ accountId, status }) => [accountId, status] as const));
    const parameters: SqlParameter[] = [];
    const rows = accounts.map(({ accountId }) => {
      const action = actions.get(accountId) ?? null;
      parameters.push(accountId, report.cycleSeconds, action);
      return 'SELECT ? AS account_id, ? AS cycle_seconds, ? AS pending_action';
    });
    await query<UpdateQueryResponse>(`INSERT INTO ctx_privacy_account (account_id, next_report_at, pending_action, action_not_before)
      SELECT batch.account_id, TIMESTAMPADD(SECOND, CAST(batch.cycle_seconds AS SIGNED), UTC_TIMESTAMP(3)),
        batch.pending_action, CASE WHEN batch.pending_action IS NULL THEN NULL ELSE UTC_TIMESTAMP(3) END
      FROM (${rows.join('\nUNION ALL\n')}) AS batch
      INNER JOIN ctx_privacy_job job ON job.id = 1 AND job.lease_token = ? AND job.lease_until > UTC_TIMESTAMP(3)
      ON DUPLICATE KEY UPDATE next_report_at = VALUES(next_report_at), action_not_before = VALUES(action_not_before),
        pending_action = VALUES(pending_action), action_erased = 0`, [...parameters, token]);
  }

  return { claim, release, listPending, finishAction, dueAccounts, pauseReporting, pruneExpiredReports,
    pruneExpiredReviewRequests, recordReport };
}
