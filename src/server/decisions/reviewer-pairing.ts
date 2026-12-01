import { randomBytes, randomUUID } from 'node:crypto';
import { NeedsAuthenticationError } from '@forge/api';
import type { UpdateQueryResponse } from '@forge/sql';
import { sha256 } from '../../domain/futuros/digest';
import type { DecisionsResult, ReviewerPairState } from '../../shared/decisions';
import { readDemoActor } from '../data/bootstrap/demo-access';
import { fixture } from '../data/bootstrap/fixture';
import { readInstallationDemoProfile } from '../data/bootstrap/installation';
import { readImport } from '../data/bootstrap/store';
import { createForgeJiraProjectAdapter, JiraBoundaryError } from '../data/jira';
import { isRecord } from '../data/jira/normalize';
import { executeSql } from '../data/sql/client';
import { getProjectAccess } from '../data/sql/projects';
import { confirmFuturosVisibility } from '../futuros/snapshot';
import { readVisibleJiraIssues } from '../overview/resolvers';

type Request = { context?: unknown; payload?: unknown };
type Profile = NonNullable<Awaited<ReturnType<typeof readInstallationDemoProfile>>>;
const requestSeconds = 15 * 60;
const projectId = fixture.project.id;
const codePattern = /^[A-Za-z0-9_-]{24}$/;

const messages = {
  FORBIDDEN: 'La cuenta no puede configurar la revisión para este proyecto.',
  INVALID_REQUEST: 'Revisá el código y confirmá la acción.',
  CONFLICT: 'El código venció o el proyecto ya tiene una cuenta revisora designada.',
  UNAVAILABLE: 'No se pudo configurar la revisión. Volvé a intentar.',
} as const;
class PairingError extends Error {
  constructor(readonly code: keyof typeof messages) {
    super(messages[code]);
  }
}

async function asResult<T>(handle: () => Promise<T>): Promise<DecisionsResult<T>> {
  const requestId = randomUUID();
  try {
    return { ok: true, data: await handle(), requestId };
  } catch (error) {
    if (error instanceof NeedsAuthenticationError) throw error;
    const code = error instanceof PairingError ? error.code :
      error instanceof JiraBoundaryError && error.code === 'FORBIDDEN' ? 'FORBIDDEN' : 'UNAVAILABLE';
    return { ok: false, error: { code, message: messages[code], retryable: code === 'UNAVAILABLE' }, requestId };
  }
}

async function pairScope(context: unknown, profile?: Profile) {
  const actor = readDemoActor(context);
  const binding = profile ?? await readInstallationDemoProfile(context);
  if (!actor || !binding) throw new PairingError('FORBIDDEN');
  const jira = createForgeJiraProjectAdapter(context);
  await jira.assertBrowsePermission();
  return { actor, profile: binding, jira };
}

export async function hasReviewerHistory(actor: string, jiraProjectId: string) {
  const roles = await executeSql<{ role_code: string }>(
    `SELECT r.role_code FROM ctx_project_role r JOIN ctx_project p ON p.id = r.project_id
     WHERE p.id = ? AND p.jira_project_id = ? AND r.account_id = ?
       AND r.role_code IN ('APPROVER', 'PLANNER', 'ADMIN')`,
    [projectId, jiraProjectId, actor],
  );
  return roles.length > 0;
}

async function canAssignReviewer({ actor, profile, jira }: Awaited<ReturnType<typeof pairScope>>) {
  const [permissions, imported, access] = await Promise.all([
    jira.checkPermissions(['BROWSE_PROJECTS', 'ADMINISTER_PROJECTS']),
    readImport(projectId, profile.jiraProjectId),
    getProjectAccess(profile.jiraProjectId, actor),
  ]);
  return permissions.BROWSE_PROJECTS === true && permissions.ADMINISTER_PROJECTS === true &&
    imported?.owner_account_id === actor && access?.projectId === projectId && access.roles.includes('ADMIN');
}

export const reviewerPairState = (request: Request) => asResult<{ state: ReviewerPairState }>(async () => {
  const candidate = await readInstallationDemoProfile(request.context);
  if (!candidate) return { state: 'OFF' };
  const scope = await pairScope(request.context, candidate);
  const { actor, profile } = scope;
  const access = await getProjectAccess(profile.jiraProjectId, actor);
  if (profile.reviewerAccountId === actor && !await hasReviewerHistory(actor, profile.jiraProjectId)) {
    return { state: 'ACTIVATE' };
  }
  if (profile.reviewerClaimed) return { state: 'READY' };
  if (access?.projectId === projectId && access.roles.includes('ADMIN')) {
    return { state: await canAssignReviewer(scope) ? 'ASSIGN' : 'READY' };
  }
  return { state: await hasReviewerHistory(actor, profile.jiraProjectId) ? 'READY' : 'REQUEST' };
});

export const requestReviewerPair = (request: Request) => asResult<{ code: string; expiresAt: string }>(async () => {
  if (!isRecord(request.payload) || Reflect.ownKeys(request.payload).length !== 1 || request.payload.confirmed !== true) {
    throw new PairingError('INVALID_REQUEST');
  }
  const { actor, profile, jira } = await pairScope(request.context);
  if (profile.reviewerClaimed || await hasReviewerHistory(actor, profile.jiraProjectId)) throw new PairingError('FORBIDDEN');
  const coverage = await readVisibleJiraIssues(jira);
  if (coverage.state !== 'READY' || !coverage.issues ||
      !await confirmFuturosVisibility(projectId, profile.jiraProjectId, coverage.issues)) throw new PairingError('FORBIDDEN');
  await executeSql<UpdateQueryResponse>(
    'DELETE FROM ctx_demo_review_request WHERE project_id = ? AND expires_at <= UTC_TIMESTAMP(3)', [projectId],
  );
  const code = randomBytes(18).toString('base64url');
  const tokenHash = sha256(code);
  const result = await executeSql<UpdateQueryResponse>(
    `INSERT INTO ctx_demo_review_request (project_id, account_id, token_hash, created_at, expires_at)
     SELECT s.project_id, ?, ?, UTC_TIMESTAMP(3), TIMESTAMPADD(SECOND, ${requestSeconds}, UTC_TIMESTAMP(3))
     FROM ctx_demo_setup s WHERE s.project_id = ? AND s.cloud_id = ? AND s.jira_project_id = ?
       AND s.reviewer_claimed = FALSE
       AND NOT EXISTS (SELECT 1 FROM ctx_project_role r WHERE r.project_id = s.project_id
         AND r.account_id = ? AND r.role_code IN ('APPROVER', 'PLANNER', 'ADMIN'))
     ON DUPLICATE KEY UPDATE token_hash = VALUES(token_hash), expires_at = VALUES(expires_at)`,
    [actor, tokenHash, projectId, profile.cloudId, profile.jiraProjectId, actor],
  );
  if (result.affectedRows === 0) throw new PairingError('CONFLICT');
  return { code, expiresAt: new Date(Date.now() + requestSeconds * 1000).toISOString() };
});

export async function claimReviewer(profile: Profile, owner: string, applicant: string, tokenHash: string, query = executeSql) {
  if (owner === applicant) return false;
  const result = await query<UpdateQueryResponse>(
    `UPDATE ctx_demo_setup SET reviewer_account_id = ?, reviewer_claimed = TRUE, reviewer_assigned_at = UTC_TIMESTAMP(3)
     WHERE project_id = ? AND cloud_id = ? AND jira_project_id = ? AND reviewer_claimed = FALSE
       AND EXISTS (SELECT 1 FROM ctx_demo_review_request q WHERE q.project_id = ? AND q.account_id = ?
         AND q.token_hash = ? AND q.expires_at > UTC_TIMESTAMP(3))
       AND EXISTS (SELECT 1 FROM ctx_fixture_import i JOIN ctx_project_role a ON a.project_id = i.project_id
         WHERE i.project_id = ? AND i.owner_account_id = ? AND i.state = 'COMPLETE'
           AND a.account_id = ? AND a.role_code = 'ADMIN' AND a.revoked_at IS NULL)
       AND NOT EXISTS (SELECT 1 FROM ctx_project_role r WHERE r.project_id = ? AND r.account_id = ?
         AND r.role_code IN ('APPROVER', 'PLANNER', 'ADMIN'))`,
    [applicant, projectId, profile.cloudId, profile.jiraProjectId, projectId, applicant, tokenHash,
      projectId, owner, owner, projectId, applicant],
  );
  return result.affectedRows === 1;
}

export const assignReviewerPair = (request: Request) => asResult<{ assigned: true }>(async () => {
  const { payload, context } = request;
  if (!isRecord(payload) || Reflect.ownKeys(payload).length !== 2 || payload.confirmed !== true ||
      typeof payload.code !== 'string' || !codePattern.test(payload.code)) throw new PairingError('INVALID_REQUEST');
  const scope = await pairScope(context);
  const { actor, profile } = scope;
  if (!await canAssignReviewer(scope)) throw new PairingError('FORBIDDEN');
  if (profile.reviewerClaimed) throw new PairingError('CONFLICT');
  const tokenHash = sha256(payload.code);
  const [applicant] = await executeSql<{ account_id: string }>(
    `SELECT account_id FROM ctx_demo_review_request
     WHERE project_id = ? AND token_hash = ? AND expires_at > UTC_TIMESTAMP(3)`,
    [projectId, tokenHash],
  );
  if (!applicant || !await claimReviewer(profile, actor, applicant.account_id, tokenHash)) throw new PairingError('CONFLICT');
  return { assigned: true };
});
