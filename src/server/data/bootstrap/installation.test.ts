import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import Resolver from '@forge/resolver';
import type { Result } from '@forge/sql';
import { actorFrom } from '../../agent-x/context';
import type { executeSql, SqlParameter } from '../sql/client';
import { demoProjectKey, fixture, fixtureHash } from './fixture';
import { fixtureMigrations } from './schema';
import { installationDemoMigrations } from './installation-schema';
import { hasConflictingInstallationDemoSetup, installationDemoContext, readInstallationDemoProfile, readInstallationDemoProjectId,
  readInstallationDemoSetup, reserveInstallationDemoSetup } from './installation';

const cloudId = '11111111-2222-3333-4444-555555555555';
const siteAri = `ari:cloud:jira::site/${cloudId}`;
const installationId = '33333333-2222-3333-4444-555555555555';
const installationAri = { installationId, toString: () => `ari:cloud:ecosystem::installation/${installationId}` };
const jiraProjectId = '10202';
const context = { installContext: siteAri, accountId: 'setup-owner', extension: { project: { id: jiraProjectId } } };
const scope = { actor: context.accountId, cloudId, jiraProjectId };
const runtime = (environmentType = 'STAGING', productAri = siteAri, runtimeCloud = cloudId) => () =>
  ({ environmentType, installationAri, installation: { ari: installationAri,
    contexts: [{ cloudId: runtimeCloud, toString: () => productAri }] } });
const withoutSummary = () => ({ environmentType: 'STAGING', installationAri });
const trusted = (received: unknown) => installationDemoContext(received, runtime(), 'true');
const ready = async () => true;

test('installation onboarding derives Jira site, project and actor from verified Forge context', () => {
  for (const env of ['STAGING', 'PRODUCTION']) assert.deepEqual(installationDemoContext(context, runtime(env), 'true'), scope);
  for (const flag of ['', 'false', 'TRUE']) assert.equal(installationDemoContext(context, runtime(), flag), undefined);
  assert.equal(installationDemoContext(context, runtime('DEVELOPMENT'), 'true'), undefined);
  assert.equal(installationDemoContext(context, runtime('STAGING', siteAri, 'different-cloud'), 'true'), undefined);
  assert.equal(installationDemoContext(context, runtime('STAGING', `ari:cloud:confluence::site/${cloudId}`), 'true'), undefined);
  assert.equal(trusted({ ...context, installContext: `ari:cloud:jira:${cloudId}:project/${jiraProjectId}` }), undefined);
  assert.equal(trusted({ ...context, accountType: 'anonymous' }), undefined);
  assert.equal(trusted({ ...context, extension: { project: { id: 'PED' } } }), undefined);
  assert.equal(trusted({ installContext: siteAri, payload: { accountId: 'setup-owner', jiraProjectId } }), undefined);
});

test('the server invocation binds optional installation summaries and rejects explicit disagreement', () => {
  assert.deepEqual(installationDemoContext(context, withoutSummary, 'true'), scope);
  const withoutCloudId = () => ({ ...withoutSummary(), installation: { ari: installationAri,
    contexts: [{ toString: () => siteAri }] } });
  assert.deepEqual(installationDemoContext(context, withoutCloudId, 'true'), scope);
  const summary = { ari: installationAri.toString(), contexts: [{ cloudId, resourceOwner: 'jira' }] };
  assert.deepEqual(installationDemoContext({ ...context, installation: summary }, runtime(), 'true'), scope);
  for (const wrong of [
    { ...summary, ari: 'ari:cloud:ecosystem::installation/other' },
    { ...summary, ari: { installationId, toString: () => 'ari:cloud:ecosystem::installation/other' } },
    { ...summary, contexts: [{ cloudId: '44444444-2222-3333-4444-555555555555', resourceOwner: 'jira' }] },
    { ...summary, contexts: [{ cloudId, resourceOwner: 'confluence' }] },
  ]) {
    assert.equal(installationDemoContext({ ...context, installation: wrong }, withoutSummary, 'true'), undefined);
  }
  const otherId = '44444444-2222-3333-4444-555555555555';
  assert.equal(installationDemoContext(context, () => ({ ...runtime()(),
    installationAri: { installationId: otherId, toString: () => `ari:cloud:ecosystem::installation/${otherId}` } }),
  'true'), undefined);
  assert.equal(installationDemoContext(context, () => ({ ...withoutSummary(),
    installationAri: { installationId: 'invalid', toString: () => 'invalid' } }), 'true'), undefined);
  assert.equal(installationDemoContext({ ...context, installContext: `ari:cloud:confluence::site/${cloudId}` },
    withoutSummary, 'true'), undefined);
});

test('an unreadable optional summary leaves the authenticated Jira invocation authoritative', () => {
  for (const installation of [
    null, {}, { ari: '[object Object]', contexts: [{ cloudId }] },
    { ari: installationAri, contexts: [] },
    { ari: installationAri, contexts: [{ cloudId, resourceOwner: 'confluence' }, {}] },
  ]) {
    const hostedRuntime = () => ({ ...withoutSummary(), installation });
    assert.deepEqual(installationDemoContext({ ...context, installation }, hostedRuntime, 'true'), scope);
    assert.equal(installationDemoContext({ ...context, installation, installContext: undefined }, hostedRuntime, 'true'), undefined);
  }
});

test('generic Forge ARIs bind by their exact formatter without the typed installationId or cloudId getters', () => {
  const jira = { resourceOwner: 'jira', resourceId: cloudId, toString: () => siteAri };
  const genericAri = { resourceId: installationId, toString: installationAri.toString };
  const installation = { ari: genericAri, contexts: [jira] };
  const hostedRuntime = () => ({ ...withoutSummary(), installation });
  assert.deepEqual(installationDemoContext(context, hostedRuntime, 'true'), scope);
  assert.deepEqual(installationDemoContext({ ...context, installation }, hostedRuntime, 'true'), scope);
  const differentFormat = { ...installation, ari: { ...genericAri, toString: () => siteAri } };
  const differentResource = { ...installation, ari: { ...genericAri, resourceId: cloudId } };
  const foreignProduct = { ...installation, contexts: [{ ...jira, resourceOwner: 'confluence' }] };
  assert.deepEqual(installationDemoContext(context, () => ({ ...withoutSummary(), installation: differentFormat }), 'true'), scope);
  for (const mismatch of [differentResource, foreignProduct]) {
    assert.equal(installationDemoContext(context, () => ({ ...withoutSummary(), installation: mismatch }), 'true'), undefined);
  }
});

test('the Forge resolver wrapper takes actor, installation ARI and summary from the backend invocation', async () => {
  const resolve = new Resolver().define('setup', ({ context: invocation }) =>
    installationDemoContext(invocation, withoutSummary, 'true')).getDefinitions();
  const forged = { ...context, installContext: 'ari:cloud:jira::site/22222222-2222-3333-4444-555555555555',
    accountId: 'forged-actor', installation: { ari: 'forged', contexts: [] } };
  const request = { call: { functionKey: 'setup', payload: forged }, context: forged };
  assert.deepEqual(await resolve(request, { installContext: siteAri, principal: { accountId: context.accountId } }), scope);
  assert.equal(await resolve({ ...request, context }, { principal: { accountId: context.accountId } }), undefined);
  assert.equal(await resolve({ ...request, context }, { installContext: siteAri }), undefined);
});

function localDatabase(t: { after(callback: () => void): void }) {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(`CREATE TABLE ctx_project (id TEXT PRIMARY KEY, jira_project_id TEXT UNIQUE, jira_project_key TEXT,
    data_mode TEXT NOT NULL, status TEXT NOT NULL)`);
  const [fixtureImport] = fixtureMigrations;
  assert.ok(fixtureImport);
  db.exec(fixtureImport[1]);
  const ddl = installationDemoMigrations[0][1];
  db.exec(ddl.replace(/,\s*UNIQUE KEY \w+ \(([^)]+)\)/, ', UNIQUE ($1)')
    .replace(/ DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin$/, ''));
  const query: typeof executeSql = async <Row>(statement: string, params: readonly SqlParameter[]) => {
    const prepared = db.prepare(statement.replace('ON DUPLICATE KEY UPDATE project_id = ctx_demo_setup.project_id',
      'ON CONFLICT DO NOTHING').replace('UTC_TIMESTAMP(3)', "'2026-11-29 12:00:00.000'"));
    const input = params.map((value) => typeof value === 'boolean' ? Number(value) : value);
    const result = statement.trimStart().startsWith('SELECT') ? prepared.all(...input) : { affectedRows: prepared.run(...input).changes };
    return result as Result<Row>['rows'];
  };
  function reserveImport(jira = jiraProjectId, actor = context.accountId, mode = 'DEMO') {
    db.prepare(`INSERT INTO ctx_project (id,jira_project_id,jira_project_key,data_mode,status)
      VALUES (?, ?, ?, ?, 'IMPORTING')`).run(fixture.project.id, jira, demoProjectKey, mode);
    db.prepare(`INSERT INTO ctx_fixture_import (project_id,fixture_hash,fixture_version,owner_account_id,state,updated_at)
      VALUES (?, ?, ?, ?, 'LOADING','2026-11-29 12:00:00.000')`)
      .run(fixture.project.id, fixtureHash, fixture.manifest.fixtureVersion, actor);
  }
  function finish() {
    db.exec("UPDATE ctx_project SET status = 'ACTIVE'; UPDATE ctx_fixture_import SET state = 'COMPLETE';");
  }
  return { db, query, reserveImport, finish };
}

test('a target is pinned only to the current reserved import owner and published fixture', async (t) => {
  const { db, query, reserveImport, finish } = localDatabase(t);
  assert.equal(await reserveInstallationDemoSetup(scope, '10001', query), false);
  reserveImport();
  assert.equal(await reserveInstallationDemoSetup({ ...scope, actor: 'other-actor' }, '10001', query), false);
  assert.equal(await reserveInstallationDemoSetup(scope, '10001', query), true);
  assert.equal(await reserveInstallationDemoSetup(scope, '10002', query), false);
  assert.equal(await reserveInstallationDemoSetup({ ...scope, actor: 'other-actor' }, '10001', query), false);
  assert.equal(await reserveInstallationDemoSetup(scope, '10001', query), true);
  assert.deepEqual(await readInstallationDemoSetup(scope, query), {
    cloudId, jiraProjectId, issueTypeId: '10001', reviewerAccountId: null, reviewerClaimed: false,
    projectStatus: 'IMPORTING', importState: 'LOADING', ownerAccountId: context.accountId,
  });
  assert.equal(await readInstallationDemoProfile(context, query, trusted, ready), undefined);
  finish();
  const profile = await readInstallationDemoProfile(context, query, trusted, ready);
  assert.deepEqual(profile, { cloudId, jiraProjectId, issueTypeId: '10001', reviewerAccountId: null, reviewerClaimed: false });
  db.exec('UPDATE ctx_demo_setup SET reviewer_claimed = 1;');
  assert.deepEqual(await readInstallationDemoProfile(context, query, trusted, ready), { ...profile, reviewerClaimed: true });
  db.exec("UPDATE ctx_demo_setup SET reviewer_account_id = 'reviewer';");
  assert.deepEqual(await readInstallationDemoProfile(context, query, trusted, ready), { ...profile, reviewerClaimed: true, reviewerAccountId: 'reviewer' });
  assert.equal(await readInstallationDemoProfile({ ...context, extension: { project: { id: '10203' } } }, query, trusted, ready), undefined);
  assert.equal(await readInstallationDemoProfile({ ...context, installContext: 'https://other.invalid' }, query, trusted, ready), undefined);
  assert.equal(await hasConflictingInstallationDemoSetup({ ...scope, cloudId: 'different-cloud' }, query), true);
});

test('a profile is unavailable until v4 is ready and surfaces actual SQL errors', async () => {
  const absent: typeof executeSql = async () => assert.fail('SQL must wait for v4');
  assert.equal(await readInstallationDemoProfile(context, absent, trusted, async () => false), undefined);
  const failing: typeof executeSql = async () => { throw new Error('SQL failed'); };
  await assert.rejects(readInstallationDemoProfile(context, failing, trusted, ready), /SQL failed/);
});

test('a Rovo invocation without project context resolves only its own completed installation binding', async (t) => {
  const { db, query, reserveImport, finish } = localDatabase(t);
  const actionContext = actorFrom({ principal: { accountId: 'rovo-actor' }, installContext: siteAri });
  const bound = (received: unknown) => readInstallationDemoProjectId(received, query, withoutSummary, ready, 'true');
  assert.ok(actionContext);
  assert.equal(await bound(actionContext), undefined);
  reserveImport();
  assert.equal(await reserveInstallationDemoSetup(scope, '10001', query), true);
  assert.equal(await bound(actionContext), undefined);
  finish();
  assert.equal(await bound(actionContext), jiraProjectId);
  const mismatchedSummary = actorFrom({ ...actionContext, installation: {
    ari: 'ari:cloud:ecosystem::installation/44444444-2222-3333-4444-555555555555', contexts: [siteAri],
  } });
  assert.ok(mismatchedSummary);
  assert.equal(await bound(mismatchedSummary), undefined);
  assert.equal(await bound({ ...actionContext, accountId: undefined, payload: actionContext }), undefined);
  assert.equal(await bound({ ...actionContext, installContext: siteAri.replace(cloudId, 'other') }), undefined);
  assert.equal(await readInstallationDemoProjectId(actionContext, query, runtime('DEVELOPMENT'), ready, 'true'), undefined);
  db.exec("UPDATE ctx_demo_setup SET cloud_id = '22222222-2222-3333-4444-555555555555'");
  assert.equal(await bound(actionContext), undefined);
});

test('a second destination cannot replace the fixture binding or use a legacy completed import', async (t) => {
  const { db, query, reserveImport, finish } = localDatabase(t);
  reserveImport('10203');
  assert.equal(await hasConflictingInstallationDemoSetup(scope, query), true);
  assert.equal(await reserveInstallationDemoSetup(scope, '10001', query), false);
  finish();
  const target = { ...scope, jiraProjectId: '10203' };
  assert.equal(await reserveInstallationDemoSetup(target, '10001', query), false);
  assert.equal(db.prepare('SELECT COUNT(*) AS count FROM ctx_demo_setup').get()?.count, 0);
});

test('concurrent proposals pin one issue type for the reserved owner', async (t) => {
  const { query, reserveImport } = localDatabase(t);
  reserveImport();
  const pinned = await Promise.all(['10001', '10002'].map((type) => reserveInstallationDemoSetup(scope, type, query)));
  assert.equal(pinned.filter(Boolean).length, 1);
  assert.equal((await readInstallationDemoSetup(scope, query))?.issueTypeId, pinned[0] ? '10001' : '10002');
});
