import { asApp, route } from '@forge/api';

export const reportBatchSize = 90;
export const defaultCycleSeconds = 7 * 86_400;
const defaultRetrySeconds = 60 * 60;
const maxResponseBytes = 24 * 1024;

export type PrivacyAccount = { accountId: string; updatedAt: string };
export type PrivacyAction = 'closed' | 'updated';
export type PrivacyUpdate = { accountId: string; status: PrivacyAction };
export type PrivacyReport = { cycleSeconds: number; updates: PrivacyUpdate[] };

type PrivacyResponse = {
  status: number;
  headers: { get(name: string): string | null };
  text(): Promise<string>;
};

export type PrivacyRequest = (accounts: readonly PrivacyAccount[], signal: AbortSignal) => Promise<PrivacyResponse>;

export class PrivacyReportError extends Error {
  constructor(
    readonly code: 'INVALID_BATCH' | 'INVALID_RESPONSE' | 'REJECTED' | 'RETRYABLE',
    readonly retrySeconds = defaultRetrySeconds,
  ) {
    super(code);
  }
}

export function validPrivacyAccountId(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Za-z0-9:-]{1,128}$/.test(value) && value.toLowerCase() !== 'unknown';
}

function validTimestamp(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)) return false;
  const instant = Date.parse(value);
  return Number.isFinite(instant) && new Date(instant).toISOString() === value;
}

function readSeconds(header: string | null): number | undefined {
  if (header === null || !/^\d{1,10}$/.test(header.trim())) return;
  const value = Number(header);
  if (value >= 0 && value <= 2_147_483_647) return value;
}

function readUpdates(value: unknown, accounts: ReadonlySet<string>): PrivacyUpdate[] {
  const updates = typeof value === 'object' && value !== null && 'accounts' in value ? value.accounts : undefined;
  if (!Array.isArray(updates) || updates.length === 0 || updates.length > accounts.size) {
    throw new PrivacyReportError('INVALID_RESPONSE');
  }
  const reported = new Set<string>();
  return updates.map((update: unknown) => {
    if (typeof update !== 'object' || update === null || !('accountId' in update) || !('status' in update) ||
        !validPrivacyAccountId(update.accountId) || !accounts.has(update.accountId) || reported.has(update.accountId) ||
        (update.status !== 'closed' && update.status !== 'updated')) {
      throw new PrivacyReportError('INVALID_RESPONSE');
    }
    reported.add(update.accountId);
    return { accountId: update.accountId, status: update.status };
  });
}

// The Forge convenience helper drops the cycle header from successful responses.
const requestAtlassian: PrivacyRequest = (accounts, signal) => asApp().requestAtlassian(route`/app/report-accounts`, {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ accounts: accounts.map(({ accountId, updatedAt }) => ({ accountId, updatedAt })) }), signal,
});

export async function reportPrivacyAccounts(
  accounts: readonly PrivacyAccount[], request: PrivacyRequest = requestAtlassian,
): Promise<PrivacyReport> {
  if (!accounts.length || accounts.length > reportBatchSize) throw new PrivacyReportError('INVALID_BATCH');
  const ids = new Set<string>();
  for (const { accountId, updatedAt } of accounts) {
    if (!validPrivacyAccountId(accountId) || !validTimestamp(updatedAt) || ids.has(accountId)) {
      throw new PrivacyReportError('INVALID_BATCH');
    }
    ids.add(accountId);
  }

  let response: PrivacyResponse;
  try {
    response = await request(accounts, AbortSignal.timeout(8_000));
  } catch {
    throw new PrivacyReportError('RETRYABLE');
  }
  if (response.status === 429 || response.status >= 500) {
    throw new PrivacyReportError('RETRYABLE', readSeconds(response.headers.get('Retry-After')) ?? defaultRetrySeconds);
  }
  if (response.status !== 200 && response.status !== 204) throw new PrivacyReportError('REJECTED');

  const cycleHeader = response.headers.get('Cycle-Period');
  const cycleSeconds = cycleHeader === null ? defaultCycleSeconds : readSeconds(cycleHeader);
  if (cycleSeconds === undefined || cycleSeconds === 0) throw new PrivacyReportError('INVALID_RESPONSE');
  if (response.status === 204) return { cycleSeconds, updates: [] };

  let body: unknown;
  try {
    const raw = await response.text();
    if (Buffer.byteLength(raw) > maxResponseBytes) throw new PrivacyReportError('INVALID_RESPONSE');
    body = JSON.parse(raw);
  } catch {
    throw new PrivacyReportError('INVALID_RESPONSE');
  }
  return { cycleSeconds, updates: readUpdates(body, ids) };
}
