import { getAppContext } from '@forge/api';
import { isJiraId, isRecord } from '../jira/normalize';
import { executeSql } from '../sql/client';
import { isSchemaReady } from '../sql/migrations';
import { readDemoActor } from './demo-access';
import { demoProjectKey, fixture, fixtureHash } from './fixture';
import { INSTALLATION_DEMO_SCHEMA_VERSION } from './installation-schema';

export const installationDemoProjectName = 'Patagonia Energy Development Demo';

type Runtime = { environmentType: string; installation?: { contexts: readonly { cloudId?: string; toString(): string }[] } };
type InstallationSite = { actor: string; cloudId: string };
export type InstallationDemoContext = InstallationSite & { jiraProjectId: string };
export type InstallationDemoProfile = {
  cloudId: string; jiraProjectId: string; issueTypeId: string; reviewerAccountId: string | null; reviewerClaimed: boolean;
};

type SetupRow = {
  jira_project_id: string; issue_type_id: string; reviewer_account_id: string | null; reviewer_claimed: number | string | boolean;
  project_status: string; import_state: string; owner_account_id: string | null;
};

const jiraSite = /^ari:cloud:jira::site\/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/;

function verifiedInstallationSite(
  context: unknown, runtime: () => Runtime = getAppContext, enabled = process.env.CTX_SELF_SERVICE_DEMO_ENABLED,
): InstallationSite | undefined {
  if (enabled !== 'true' || !isRecord(context) || typeof context.installContext !== 'string') return;
  const actor = readDemoActor(context);
  const [siteAri, cloudId] = jiraSite.exec(context.installContext) ?? [];
  if (!actor || !cloudId) return;
  const current = runtime();
  if ((current.environmentType !== 'STAGING' && current.environmentType !== 'PRODUCTION') ||
      !current.installation?.contexts.some((entry) => entry.cloudId === cloudId && entry.toString() === siteAri)) return;
  return { actor, cloudId };
}

export function installationDemoContext(
  context: unknown, runtime: () => Runtime = getAppContext, enabled = process.env.CTX_SELF_SERVICE_DEMO_ENABLED,
): InstallationDemoContext | undefined {
  const extension = isRecord(context) ? context.extension : undefined;
  const project = isRecord(extension) ? extension.project : undefined;
  if (!isRecord(project) || !isJiraId(project.id)) return;
  const site = verifiedInstallationSite(context, runtime, enabled);
  if (site) return { ...site, jiraProjectId: project.id };
}

export async function hasConflictingInstallationDemoSetup(scope: InstallationDemoContext, query = executeSql): Promise<boolean> {
  const rows = await query<{ id: string }>(`SELECT p.id FROM ctx_project p LEFT JOIN ctx_demo_setup d ON d.project_id = p.id
    WHERE p.id = ? AND (p.jira_project_id IS NULL OR p.jira_project_id <> ? OR p.jira_project_key IS NULL OR p.jira_project_key <> ? OR p.data_mode <> 'DEMO'
    OR (d.project_id IS NOT NULL AND (d.cloud_id <> ? OR d.jira_project_id <> ?)))`,
  [fixture.project.id, scope.jiraProjectId, demoProjectKey, scope.cloudId, scope.jiraProjectId]);
  return rows.length > 0;
}

async function readSetup(scope: InstallationSite & { jiraProjectId?: string }, query: typeof executeSql) {
  const [row] = await query<SetupRow>(`SELECT d.jira_project_id, d.issue_type_id, d.reviewer_account_id, d.reviewer_claimed,
    p.status AS project_status, i.state AS import_state, i.owner_account_id
    FROM ctx_demo_setup d INNER JOIN ctx_project p ON p.id = d.project_id AND p.jira_project_id = d.jira_project_id
    INNER JOIN ctx_fixture_import i ON i.project_id = p.id
    WHERE d.project_id = ? AND d.cloud_id = ? AND p.jira_project_key = ? AND p.data_mode = 'DEMO'
      AND i.fixture_hash = ? AND i.fixture_version = ? ${scope.jiraProjectId ? 'AND d.jira_project_id = ?' : ''}`,
  [fixture.project.id, scope.cloudId, demoProjectKey, fixtureHash, fixture.manifest.fixtureVersion,
    ...(scope.jiraProjectId ? [scope.jiraProjectId] : [])]);
  if (!row || !isJiraId(row.jira_project_id) || !isJiraId(row.issue_type_id) ||
      ![0, 1, '0', '1', true, false].includes(row.reviewer_claimed)) return;
  const reviewerClaimed = row.reviewer_claimed === 1 || row.reviewer_claimed === '1' || row.reviewer_claimed === true;
  if (row.reviewer_account_id !== null && (!reviewerClaimed || !readDemoActor({ accountId: row.reviewer_account_id }))) return;
  return {
    cloudId: scope.cloudId, jiraProjectId: row.jira_project_id, issueTypeId: row.issue_type_id,
    reviewerAccountId: row.reviewer_account_id, reviewerClaimed, projectStatus: row.project_status, importState: row.import_state,
    ownerAccountId: row.owner_account_id,
  };
}

export async function readInstallationDemoSetup(scope: InstallationDemoContext, query = executeSql) {
  return readSetup(scope, query);
}

export async function readInstallationDemoProfile(
  context: unknown, query = executeSql, resolveContext: (context: unknown) => InstallationDemoContext | undefined = installationDemoContext,
  ready = () => isSchemaReady(INSTALLATION_DEMO_SCHEMA_VERSION),
): Promise<InstallationDemoProfile | undefined> {
  const scope = resolveContext(context);
  if (!scope || !await ready()) return;
  const linked = await readSetup(scope, query);
  if (!linked || linked.projectStatus !== 'ACTIVE' || linked.importState !== 'COMPLETE') return;
  const { cloudId, jiraProjectId, issueTypeId, reviewerAccountId, reviewerClaimed } = linked;
  return { cloudId, jiraProjectId, issueTypeId, reviewerAccountId, reviewerClaimed };
}

// Action invocations know the site and actor before resolving an optional project alias.
// Use the published binding only as the selector for the caller's usual Jira and SQL checks.
export async function readInstallationDemoProjectId(
  context: unknown, query = executeSql, runtime: () => Runtime = getAppContext,
  ready = () => isSchemaReady(INSTALLATION_DEMO_SCHEMA_VERSION), enabled = process.env.CTX_SELF_SERVICE_DEMO_ENABLED,
): Promise<string | undefined> {
  const scope = verifiedInstallationSite(context, runtime, enabled);
  if (!scope || !await ready()) return;
  const linked = await readSetup(scope, query);
  if (linked?.projectStatus === 'ACTIVE' && linked.importState === 'COMPLETE') return linked.jiraProjectId;
}

export async function reserveInstallationDemoSetup(scope: InstallationDemoContext, issueTypeId: string, query = executeSql): Promise<boolean> {
  if (!isJiraId(issueTypeId)) return false;
  await query(`INSERT INTO ctx_demo_setup (project_id, cloud_id, jira_project_id, issue_type_id, created_at)
    SELECT p.id, ?, p.jira_project_id, ?, UTC_TIMESTAMP(3)
    FROM ctx_project p INNER JOIN ctx_fixture_import i ON i.project_id = p.id
    WHERE p.id = ? AND p.jira_project_id = ? AND p.jira_project_key = ? AND p.data_mode = 'DEMO' AND p.status = 'IMPORTING'
      AND i.owner_account_id = ? AND i.fixture_hash = ? AND i.fixture_version = ? AND i.state = 'LOADING'
    ON DUPLICATE KEY UPDATE project_id = ctx_demo_setup.project_id`,
  [scope.cloudId, issueTypeId, fixture.project.id, scope.jiraProjectId, demoProjectKey, scope.actor,
    fixtureHash, fixture.manifest.fixtureVersion]);
  const stored = await readSetup(scope, query);
  return stored?.issueTypeId === issueTypeId && stored.ownerAccountId === scope.actor && stored.projectStatus === 'IMPORTING' &&
    (stored.importState === 'LOADING' || stored.importState === 'IMPORTING');
}
