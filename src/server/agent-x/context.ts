import { getAppContext } from '@forge/api';
import { demoProjectKey, fixture } from '../data/bootstrap/fixture';
import { readInstallationDemoProjectId } from '../data/bootstrap/installation';
import { isJiraId, isRecord, isText } from '../data/jira/normalize';

const accountIdPattern = /^[^\s\p{Cc}]{1,128}$/u;
const uuidPattern = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;

type RovoActor = { accountId: string; installContext: string; installation?: unknown };
type AgentRouting = {
  readBoundProject: (context: RovoActor) => Promise<string | undefined>;
  runtime: () => Pick<ReturnType<typeof getAppContext>, 'appAri' | 'environmentAri'>;
  legacy: () => { cloudId?: string; jiraProjectId?: string };
};

export function actorFrom(context: unknown): RovoActor | undefined {
  if (!isRecord(context) || context.accountType === 'anonymous' || !isText(context.installContext, 512)) return;
  const direct = context.accountId;
  const principal = isRecord(context.principal) ? context.principal.accountId : undefined;
  if (direct !== undefined && principal !== undefined && direct !== principal) return;
  const accountId = direct ?? principal;
  if (typeof accountId !== 'string' || !accountIdPattern.test(accountId)) return;
  return { accountId, installContext: context.installContext,
    ...(context.installation === undefined ? {} : { installation: context.installation }) };
}

export function resolveJiraProjectReference(
  value: unknown,
  configuredProjectId = process.env.CTX_DEMO_JIRA_PROJECT_ID,
): string | undefined {
  if (typeof value !== 'string' || value.length > 64) return;
  const reference = value.trim();
  if (isJiraId(reference)) return reference;
  if ((reference === demoProjectKey || reference === fixture.project.id) && isJiraId(configuredProjectId)) {
    return configuredProjectId;
  }
}

export function rovoProjectContext(actor: RovoActor, jiraProjectId: string) {
  // The action input selects a project. The called resolver checks Jira and app
  // permissions independently, using the actor from the Forge function context.
  return { ...actor, extension: { project: { id: jiraProjectId } } };
}

export function isRunReference(value: unknown): value is string {
  return typeof value === 'string' && uuidPattern.test(value);
}

export function createAgentProjectRouting({
  readBoundProject = readInstallationDemoProjectId,
  runtime = getAppContext,
  legacy = () => ({ cloudId: process.env.CTX_DEMO_CLOUD_ID, jiraProjectId: process.env.CTX_DEMO_JIRA_PROJECT_ID }),
}: Partial<AgentRouting> = {}) {
  function legacyProject(actor: RovoActor) {
    const { cloudId, jiraProjectId } = legacy();
    if (cloudId && actor.installContext === `ari:cloud:jira::site/${cloudId}` && isJiraId(jiraProjectId)) {
      return jiraProjectId;
    }
  }

  return {
    async resolveProject(value: unknown, actor: RovoActor) {
      const numericId = resolveJiraProjectReference(value, '');
      if (numericId) return numericId;
      if (typeof value !== 'string' || value.length > 64 ||
          (value.trim() !== demoProjectKey && value.trim() !== fixture.project.id)) return;
      return legacyProject(actor) ?? await readBoundProject(actor);
    },

    // Call only after the existing per-user Futuros read or comparison succeeds.
    async authorizedRunCollectionPath(actor: RovoActor, jiraProjectId: string) {
      try {
        if (jiraProjectId !== legacyProject(actor) && jiraProjectId !== await readBoundProject(actor)) return;
        const { appAri, environmentAri } = runtime();
        if (!uuidPattern.test(appAri.appId) || !uuidPattern.test(environmentAri.environmentId)) return;
        return '/jira/software/projects/' + demoProjectKey + '/apps/' + appAri.appId +
          '/' + environmentAri.environmentId + '/futuros';
      } catch {
        return;
      }
    },
  };
}

export const agentProjectRouting = createAgentProjectRouting();
