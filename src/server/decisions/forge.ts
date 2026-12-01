import { randomUUID } from 'node:crypto';
import { getAppContext, NeedsAuthenticationError } from '@forge/api';
import type { DecisionsResult } from '../../shared/decisions';
import { isConfiguredDemoProject, isConfiguredEvaluationProject, readDemoActor } from '../data/bootstrap/demo-access';
import { demoProjectKey, fixture } from '../data/bootstrap/fixture';
import { readInstallationDemoProfile } from '../data/bootstrap/installation';
import { readImport } from '../data/bootstrap/store';
import { createForgeJiraProjectAdapter } from '../data/jira';
import { isDateOnly, isJiraId, isRecord } from '../data/jira/normalize';
import { enqueue } from '../data/migration-events';
import { executeSql } from '../data/sql/client';
import { PRIVACY_SCHEMA_VERSION, isSchemaReady } from '../data/sql/migrations';
import { getProjectAccess } from '../data/sql/projects';
import { authorizeDecisionEvidence, readDecisionRun } from '../futuros/resolvers';
import { confirmFuturosVisibility } from '../futuros/snapshot';
import { readVisibleJiraIssues } from '../overview/resolvers';
import { hasReviewerHistory } from './reviewer-pairing';
import { createDecisionResolvers, DecisionFailure } from './resolvers';
import { decisionStore } from './store';

const s2 = fixture.scenarios.find(({ code }) => code === 'S2')!;

async function demoTarget(context: unknown) {
  const actor = readDemoActor(context);
  if (!actor) throw new DecisionFailure('AUTH_REQUIRED');
  const project = isRecord(context) && isRecord(context.extension) ? context.extension.project : undefined;
  const cloudId = process.env.CTX_DEMO_CLOUD_ID;
  const jiraProjectId = process.env.CTX_DEMO_JIRA_PROJECT_ID;
  const issueTypeId = process.env.CTX_DECISIONS_ISSUE_TYPE_ID;
  if (isRecord(context) && isRecord(project) && isJiraId(project.id) && cloudId && isJiraId(issueTypeId) &&
      context.installContext === `ari:cloud:jira::site/${cloudId}`) {
    const runtime = getAppContext();
    if (isConfiguredDemoProject(runtime, project.id, { cloudId, jiraProjectId }) ||
        isConfiguredEvaluationProject(runtime, project.id, { cloudId, jiraProjectId, enabled: process.env.CTX_EVALUATION_DEMO_ENABLED })) {
      return { actor, jiraProjectId: project.id, issueTypeId, paired: false,
        reviewerAccountId: process.env.CTX_DEMO_APPROVER_ACCOUNT_ID };
    }
  }
  const profile = await readInstallationDemoProfile(context);
  if (!profile) throw new DecisionFailure('DISABLED');
  return { actor, ...profile, paired: true };
}

async function ensureTables() {
  if (!await isSchemaReady(PRIVACY_SCHEMA_VERSION)) {
    await enqueue();
    throw new DecisionFailure('SCHEMA_PENDING');
  }
}

export async function activateDemoApprover(request: { payload?: unknown; context?: unknown }): Promise<DecisionsResult<{ granted: true }>> {
  const requestId = randomUUID();
  const { payload, context } = request;
  if (!isRecord(payload) || Reflect.ownKeys(payload).length !== 1 || payload.confirmed !== true) {
    return { ok: false, error: { code: 'INVALID_REQUEST', message: 'Confirmá la activación en esta cuenta.', retryable: false }, requestId };
  }
  try {
    const { actor, jiraProjectId, reviewerAccountId, paired } = await demoTarget(context);
    const jira = createForgeJiraProjectAdapter(context);
    await jira.assertBrowsePermission();
    await ensureTables();
    if (reviewerAccountId !== actor || await hasReviewerHistory(actor, jiraProjectId)) throw new DecisionFailure('FORBIDDEN');
    const coverage = await readVisibleJiraIssues(jira);
    if (coverage.state !== 'READY' || !coverage.issues || !await confirmFuturosVisibility(fixture.project.id, jiraProjectId, coverage.issues)) {
      throw new DecisionFailure('FORBIDDEN');
    }
    const grantedBy = paired ? (await readImport(fixture.project.id, jiraProjectId))?.owner_account_id : actor;
    if (!grantedBy || (paired && grantedBy === actor)) throw new DecisionFailure('FORBIDDEN');
    const binding = paired ? `AND EXISTS (SELECT 1 FROM ctx_demo_setup s JOIN ctx_fixture_import i ON i.project_id = s.project_id
      WHERE s.project_id = p.id AND s.jira_project_id = p.jira_project_id AND s.reviewer_account_id = ?
        AND i.owner_account_id = ? AND i.state = 'COMPLETE')` : '';
    await executeSql(
      `INSERT INTO ctx_project_role (project_id, account_id, role_code, granted_by, granted_at)
       SELECT p.id, ?, roles.role_code, ?, UTC_TIMESTAMP(3)
       FROM ctx_project p CROSS JOIN (SELECT 'APPROVER' AS role_code UNION ALL SELECT 'VIEWER') roles
       WHERE p.id = ? AND p.jira_project_id = ? AND p.data_mode = 'DEMO' AND p.status = 'ACTIVE'
         AND NOT EXISTS (SELECT 1 FROM ctx_project_role r WHERE r.project_id = p.id AND r.account_id = ?
           AND r.role_code IN ('APPROVER', 'PLANNER', 'ADMIN'))
         ${binding}
       ON DUPLICATE KEY UPDATE role_code = ctx_project_role.role_code`,
      [actor, grantedBy, fixture.project.id, jiraProjectId, actor, ...(paired ? [actor, grantedBy] : [])],
    );
    const access = await getProjectAccess(jiraProjectId, actor);
    if (access?.projectId !== fixture.project.id || !access.roles.includes('APPROVER')) throw new DecisionFailure('FORBIDDEN');
    return { ok: true, data: { granted: true }, requestId };
  } catch (error) {
    if (error instanceof NeedsAuthenticationError) throw error;
    const code = error instanceof DecisionFailure ? error.code : 'UNAVAILABLE';
    console.info(JSON.stringify({ operation: 'decisions.activateDemoApprover', requestId, code }));
    return { ok: false, error: { code, message: 'No se pudo activar el rol de revisión en esta cuenta.',
      retryable: code === 'UNAVAILABLE' || code === 'SCHEMA_PENDING' }, requestId };
  }
}

export const decisionsResolvers = createDecisionResolvers({
  now: Date.now,
  store: decisionStore,
  async authorize(context) {
    const target = await demoTarget(context);
    if (target.reviewerAccountId === target.actor) {
      await createForgeJiraProjectAdapter(context).assertBrowsePermission();
      if (!await hasReviewerHistory(target.actor, target.jiraProjectId)) throw new DecisionFailure('APPROVER_SETUP');
    }
    const scope = await authorizeDecisionEvidence(context);
    await ensureTables();
    return { ...scope, target: { projectKey: demoProjectKey, issueTypeId: target.issueTypeId } };
  },
  async evidence(scope, runId) {
    const run = await readDecisionRun(scope.projectId, runId);
    const days = run.result?.finishDay.percentiles.p80;
    const cost = run.result?.costCents.percentiles.p80;
    if (run.scenarioId !== s2.id || run.snapshotId !== fixture.snapshot.id || run.status !== 'SUCCEEDED' ||
        !run.resultHash || !isDateOnly(run.snapshotAsOf) || typeof days !== 'number' || !Number.isFinite(days) ||
        typeof cost !== 'string' || !/^\d{1,18}$/.test(cost)) {
      throw new DecisionFailure('STALE_INPUT');
    }
    const [anchor] = await executeSql<{ issue_id: string; expires_at: string }>(
      `SELECT w.jira_issue_id AS issue_id, CAST(s.expires_at AS CHAR) AS expires_at
       FROM ctx_work_package w INNER JOIN ctx_data_snapshot s ON s.project_id = w.project_id AND s.id = ?
       INNER JOIN ctx_source_mapping m ON m.project_id = w.project_id AND m.entity_id = w.id AND m.source_id = w.jira_issue_id
       WHERE w.project_id = ? AND w.code = 'WP-048' AND w.tombstoned_at IS NULL
         AND m.source_system = 'JIRA' AND m.source_scope = ? AND m.entity_kind = 'WORK_PACKAGE' AND m.tombstoned_at IS NULL
         AND s.state = 'SEALED' AND s.access_class = 'SYNTHETIC_DEMO' AND s.expires_at > UTC_TIMESTAMP(3) LIMIT 1`,
      [run.snapshotId, scope.projectId, scope.jiraProjectId],
    );
    if (!anchor || !isJiraId(anchor.issue_id)) throw new DecisionFailure('STALE_INPUT');
    const issue = await scope.jira.getWorkItem(anchor.issue_id);
    const expiresAt = new Date(`${anchor.expires_at.replace(' ', 'T')}Z`).toISOString();
    return { expiresAt, data: { runId, scenario: 'S2', snapshotId: run.snapshotId, asOf: run.snapshotAsOf,
      modelVersion: run.modelVersion, resultHash: run.resultHash, sourceIssueKey: issue.key,
      durationP80Days: days, costP80Cents: cost } };
  },
});
