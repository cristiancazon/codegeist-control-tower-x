import { getAppContext } from '@forge/api';
import { isSchemaReady } from '../data/sql/migrations';
import { erasePrivacyAccount } from './erase';
import { privacySchemaVersion } from './schema';
import { createPrivacyStore } from './store';
import { PrivacyReportError, reportPrivacyAccounts, type PrivacyAccount, type PrivacyReport, type PrivacyUpdate } from './transport';

const invocationBudgetMs = 28_000;
const failureDelaySeconds = 60 * 60;

type Dependencies = {
  ready(): Promise<boolean>;
  store: ReturnType<typeof createPrivacyStore>;
  report(accounts: readonly PrivacyAccount[]): Promise<PrivacyReport>;
  erase(update: PrivacyUpdate): Promise<boolean>;
  now(): number;
};

export function createPrivacyRunner({ ready, store, report, erase, now }: Dependencies) {
  return async (reportingEnabled = true) => {
    if (!await ready()) return { code: 'SCHEMA_PENDING', reported: 0, erased: 0, deferred: 0 };
    const lease = await store.claim();
    if (!lease) return { code: 'BUSY', reported: 0, erased: 0, deferred: 0 };
    const started = now();
    let erased = 0;
    let deferred = 0;
    try {
      await store.pruneExpiredReviewRequests();
      if (!reportingEnabled) return { code: 'REPORTING_DISABLED', reported: 0, erased, deferred };
      for (const update of await store.listPending()) {
        if (now() - started >= invocationBudgetMs) break;
        let complete: boolean;
        try {
          complete = await erase(update);
        } catch {
          complete = false;
        }
        if (await store.finishAction(update, complete)) erased += 1;
        else deferred += 1;
      }
      if (now() - started >= invocationBudgetMs) return { code: 'DEFERRED', reported: 0, erased, deferred };

      await store.pruneExpiredReports();
      const accounts = await store.dueAccounts(lease);
      if (!accounts.length) return { code: 'READY', reported: 0, erased, deferred };
      let response: PrivacyReport;
      try {
        response = await report(accounts);
      } catch (error) {
        const code = error instanceof PrivacyReportError ? error.code : 'RETRYABLE';
        const retry = error instanceof PrivacyReportError ? error.retrySeconds : failureDelaySeconds;
        await store.pauseReporting(lease, retry);
        return { code, reported: 0, erased, deferred };
      }
      await store.recordReport(lease, accounts, response);
      return { code: 'READY', reported: accounts.length, erased, deferred };
    } finally {
      await store.release(lease);
    }
  };
}

const run = createPrivacyRunner({
  ready: () => isSchemaReady(privacySchemaVersion),
  store: createPrivacyStore(),
  report: reportPrivacyAccounts,
  async erase({ accountId }) {
    // The app stores identifiers and authored content, without cached Atlassian profile attributes to refresh.
    const erased = await erasePrivacyAccount(accountId);
    return erased && process.env.CTX_DEMO_APPROVER_ACCOUNT_ID !== accountId;
  },
  now: () => performance.now(),
});

export async function runPrivacyReporting(): Promise<void> {
  try {
    const production = getAppContext().environmentType === 'PRODUCTION';
    const result = await run(production || process.env.CTX_PRIVACY_REPORTING_ENABLED === 'true');
    console.info(JSON.stringify({ operation: 'privacy.report', ...result }));
  } catch {
    console.warn(JSON.stringify({ operation: 'privacy.report', code: 'FAILED' }));
  }
}
