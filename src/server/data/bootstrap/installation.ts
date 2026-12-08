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
const installationPrefix = 'ari:cloud:ecosystem::installation/';
const confluenceSitePrefix = 'ari:cloud:confluence::site/';
type SiteMatch = 'MATCH' | 'FOREIGN_JIRA' | 'CONFLUENCE' | 'UNKNOWN';
type SummaryProblem = 'WRONG_ARI' | 'WRONG_CONTEXTS' | 'OPAQUE_ARI' | 'OPAQUE_CONTEXTS';

function formattedAri(value: unknown): unknown {
  if (typeof value === 'string') return value;
  if (isRecord(value) && typeof value.toString === 'function' && value.toString !== Object.prototype.toString) {
    return value.toString();
  }
}

function compareSite(entry: unknown, siteAri: string, cloudId: string): SiteMatch {
  const text = formattedAri(entry) ?? (isRecord(entry) ? entry.id : undefined);
  const fields = isRecord(entry) ? entry : {};
  const cloudMatches = fields.cloudId == null || fields.cloudId === cloudId;
  const productMatches = fields.resourceOwner == null || fields.resourceOwner === 'jira';
  if (text === siteAri) return cloudMatches && productMatches ? 'MATCH' : 'FOREIGN_JIRA';
  if (typeof text === 'string' && jiraSite.test(text)) return 'FOREIGN_JIRA';
  if (fields.resourceOwner === 'jira' && typeof fields.cloudId === 'string' && uuid.test(fields.cloudId)) {
    return cloudMatches ? 'MATCH' : 'FOREIGN_JIRA';
  }
  if ((fields.resourceOwner === 'confluence' && typeof fields.cloudId === 'string' && uuid.test(fields.cloudId)) ||
      (typeof text === 'string' && text.startsWith(confluenceSitePrefix) && uuid.test(text.slice(confluenceSitePrefix.length)))) {
    return 'CONFLUENCE';
  }
  return 'UNKNOWN';
}

function checkInstallation(summary: unknown, installationId: string, siteAri: string, cloudId: string): SummaryProblem | undefined {
  if (summary == null) return;
  if (!isRecord(summary)) return 'OPAQUE_ARI';
  const { ari, contexts } = summary;
  const text = formattedAri(ari);
  const fields = isRecord(ari) ? ari : {};
  const expected = installationPrefix + installationId;
  if ((fields.installationId != null && fields.installationId !== installationId) ||
      (typeof text === 'string' && text.startsWith(installationPrefix) && text !== expected) ||
      ((text === expected || fields.resourceType === 'installation') && fields.resourceId != null &&
        fields.resourceId !== installationId)) return 'WRONG_ARI';
  const sites = Array.isArray(contexts) ? contexts.map((entry: unknown) => compareSite(entry, siteAri, cloudId)) : [];
  if (sites.includes('FOREIGN_JIRA') && !sites.includes('MATCH')) return 'WRONG_CONTEXTS';
  if (sites.length > 0 && sites.every((site) => site === 'CONFLUENCE')) return 'WRONG_CONTEXTS';
  if (text !== expected && fields.installationId !== installationId) return 'OPAQUE_ARI';
  if (!sites.includes('MATCH')) return 'OPAQUE_CONTEXTS';
}

function verifiedInstallationSite(
  context: unknown, runtime: () => Runtime, enabled: string | undefined,
): InstallationSite | undefined {
  if (!isRecord(context)) return;
  const actor = readDemoActor(context);
  if (!actor) return;
  const current = runtime();
  if (current.environmentType !== 'STAGING' && current.environmentType !== 'PRODUCTION') return;
  function report(code: 'FLAG_DISABLED' | 'INVALID_JIRA_CONTEXT' | 'INVALID_INSTALLATION_ID' | SummaryProblem,
    source?: 'RUNTIME' | 'INVOCATION'): undefined {
    if (current.environmentType === 'STAGING') console.info(JSON.stringify({ operation: 'demo.installationGuard', code, source }));
    return undefined;
  }
  if (enabled !== 'true') return report('FLAG_DISABLED');
  // The resolver and Rovo handler supply these values from Forge's backend invocation context.
  // The client payload is never a source for this site or account.
  const [siteAri, cloudId] = typeof context.installContext === 'string' ? jiraSite.exec(context.installContext) ?? [] : [];
  if (!siteAri || !cloudId) return report('INVALID_JIRA_CONTEXT');
  const installationId = current.installationAri?.installationId;
  if (typeof installationId !== 'string' || !uuid.test(installationId)) return report('INVALID_INSTALLATION_ID');
  // Forge's backend invocation is authoritative. An unreadable optional summary cannot corroborate it.
  const reported = [['RUNTIME', current.installation], ['INVOCATION', context.installation]] as const;
  for (const [source, summary] of reported) {
    const result = checkInstallation(summary, installationId, siteAri, cloudId);
    if (result === 'WRONG_ARI' || result === 'WRONG_CONTEXTS') return report(result, source);
    if (result) report(result, source);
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
