import { getAppContext } from '@forge/api';
import { isJiraId, isRecord } from '../jira/normalize';
import { executeSql } from '../sql/client';
import { isSchemaReady } from '../sql/migrations';
import { readDemoActor } from './demo-access';
import { demoProjectKey, fixture, fixtureHash } from './fixture';
import { INSTALLATION_DEMO_SCHEMA_VERSION } from './installation-schema';

export const installationDemoProjectName = 'Patagonia Energy Development Demo';

type Runtime = Pick<ReturnType<typeof getAppContext>, 'environmentType' | 'installationAri'> & { installation?: unknown };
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
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

function matchesSite(entry: unknown, siteAri: string, cloudId: string) {
  if (typeof entry === 'string') return entry === siteAri;
  if (!isRecord(entry) || (entry.cloudId !== undefined && entry.cloudId !== cloudId) ||
      (entry.resourceOwner !== undefined && entry.resourceOwner !== 'jira')) return false;
  if (typeof entry.toString === 'function' && entry.toString !== Object.prototype.toString) {
    return entry.toString() === siteAri;
  }
  // A serialized ContextAri can lose its formatter. Cloud ID alone cannot identify the product.
  return entry.cloudId === cloudId && entry.resourceOwner === 'jira';
}

function matchesInstallationAri(ari: unknown, installationId: string) {
  const expected = `ari:cloud:ecosystem::installation/${installationId}`;
  if (typeof ari === 'string') return ari === expected;
  if (!isRecord(ari) || (ari.installationId !== undefined && ari.installationId !== installationId) ||
      (ari.resourceId !== undefined && ari.resourceId !== installationId)) return false;
  // Forge's generic ARI has a formatter and resourceId, but no installationId getter.
  if (typeof ari.toString === 'function' && ari.toString !== Object.prototype.toString) {
    return ari.toString() === expected;
  }
  return ari.installationId === installationId;
}

function matchesInstallation(summary: unknown, installationId: string, siteAri: string, cloudId: string) {
  if (summary === undefined || summary === null) return true;
  if (!isRecord(summary) || !Array.isArray(summary.contexts)) return false;
  return matchesInstallationAri(summary.ari, installationId) &&
    summary.contexts.some((entry: unknown) => matchesSite(entry, siteAri, cloudId));
}

function verifiedInstallationSite(
  context: unknown, runtime: () => Runtime = getAppContext, enabled = process.env.CTX_SELF_SERVICE_DEMO_ENABLED,
): InstallationSite | undefined {
  if (!isRecord(context)) return;
  const actor = readDemoActor(context);
  if (!actor) return;
  const current = runtime();
  if (current.environmentType !== 'STAGING' && current.environmentType !== 'PRODUCTION') return;
  function report(code: 'FLAG_DISABLED' | 'INVALID_JIRA_CONTEXT' | 'INVALID_INSTALLATION_ID' |
    'RUNTIME_INSTALLATION_CONTEXT_MISMATCH' | 'INVOCATION_INSTALLATION_CONTEXT_MISMATCH'): undefined {
    if (current.environmentType === 'STAGING') console.info(JSON.stringify({ operation: 'demo.installationGuard', code }));
    return undefined;
  }
  if (enabled !== 'true') return report('FLAG_DISABLED');
  // The resolver and Rovo handler supply these values from Forge's backend invocation context.
  // The client payload is never a source for this site or account.
  const [siteAri, cloudId] = typeof context.installContext === 'string' ? jiraSite.exec(context.installContext) ?? [] : [];
  if (!siteAri || !cloudId) return report('INVALID_JIRA_CONTEXT');
  const installationId = current.installationAri?.installationId;
  if (typeof installationId !== 'string' || !uuid.test(installationId)) return report('INVALID_INSTALLATION_ID');
  // Installation summaries are optional. Any summary Forge provides must agree with the invocation.
  if (!matchesInstallation(current.installation, installationId, siteAri, cloudId)) {
    return report('RUNTIME_INSTALLATION_CONTEXT_MISMATCH');
  }
  if (!matchesInstallation(context.installation, installationId, siteAri, cloudId)) {
    return report('INVOCATION_INSTALLATION_CONTEXT_MISMATCH');
  }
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
