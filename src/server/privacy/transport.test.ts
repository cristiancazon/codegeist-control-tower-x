import assert from 'node:assert/strict';
import test from 'node:test';
import { defaultCycleSeconds, PrivacyReportError, reportPrivacyAccounts, type PrivacyRequest } from './transport';

const accounts = [
  { accountId: 'known:account-a', updatedAt: '2026-11-24T01:02:03.000Z' },
  { accountId: 'known:account-b', updatedAt: '2026-11-25T01:02:03.000Z' },
];

function response(status: number, body: unknown, headers: Record<string, string> = {}): PrivacyRequest {
  return async (submitted, signal) => {
    assert.deepEqual(submitted, accounts);
    assert.equal(signal.aborted, false);
    return { status, headers: { get: (name) => headers[name] ?? null }, text: async () => JSON.stringify(body) };
  };
}

test('reports active IDs in one batch and decodes closed and updated responses and cadence', async () => {
  const updates = [
    { accountId: accounts[0]!.accountId, status: 'closed' },
    { accountId: accounts[1]!.accountId, status: 'updated' },
  ];
  assert.deepEqual(await reportPrivacyAccounts(accounts, response(200, { accounts: updates }, { 'Cycle-Period': '86400' })),
    { cycleSeconds: 86_400, updates });
  assert.deepEqual(await reportPrivacyAccounts(accounts, response(204, undefined)), { cycleSeconds: defaultCycleSeconds, updates: [] });
});

test('validates reporting batches before dispatch and rejects unrequested or duplicate actions', async () => {
  const invalid = [[], [...accounts, accounts[0]!], [{ ...accounts[0]!, accountId: 'unknown' }],
    [{ ...accounts[0]!, updatedAt: '2026-02-31T01:02:03.000Z' }],
    Array.from({ length: 91 }, (_, index) => ({ ...accounts[0]!, accountId: `account-${index}` }))];
  for (const batch of invalid) {
    await assert.rejects(reportPrivacyAccounts(batch, async () => assert.fail('invalid batch was sent')),
      (error) => error instanceof PrivacyReportError && error.code === 'INVALID_BATCH');
  }

  const close = { accountId: accounts[0]!.accountId, status: 'closed' };
  for (const updates of [[{ ...close, accountId: 'other' }], [close, close], [{ ...close, status: 'unrecognized' }]]) {
    await assert.rejects(reportPrivacyAccounts(accounts, response(200, { accounts: updates })),
      (error) => error instanceof PrivacyReportError && error.code === 'INVALID_RESPONSE');
  }
});

test('keeps Retry-After and avoids including server error bodies or identity details in thrown errors', async () => {
  const upstreamErrorBody = { errorMessage: 'known:account-b' };
  await assert.rejects(reportPrivacyAccounts(accounts, response(429, upstreamErrorBody, { 'Retry-After': '123' })),
    (error) => error instanceof PrivacyReportError && error.code === 'RETRYABLE' && error.retrySeconds === 123 &&
      !error.message.includes('known:account-b'));
  await assert.rejects(reportPrivacyAccounts(accounts, response(403, upstreamErrorBody)),
    (error) => error instanceof PrivacyReportError && error.code === 'REJECTED' && !error.cause);
});
