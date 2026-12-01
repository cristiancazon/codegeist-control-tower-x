import { makeInvoke, view } from '@forge/bridge';
import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { HEALTH_OPERATION, type HealthResponse, type HealthStatus } from '../../../src/shared/health.js';
import { DemoBootstrap } from './demo-bootstrap';
import { DecisionsDashboard } from './decisions';
import { IntegrationsPanel } from './integrations-panel';
import { OverviewDashboard } from './overview';
import { OperationsDashboard } from './operations';
import { FuturosRunner } from './futuros-runner';
import type { OperationsTarget } from '../../../src/shared/operations';
import { projectPath, projectRoute, type ProjectRoute } from '../../../src/shared/futuros-navigation';
import './styles.css';

const invoke = makeInvoke<{ [HEALTH_OPERATION]: () => HealthResponse | undefined }>();

type HealthCheck =
  | { state: 'loading' }
  | { state: 'complete'; response: HealthResponse }
  | { state: 'unreachable' };

const statusLabels: Record<HealthStatus, string> = {
  READY: 'Operativa',
  DEGRADED: 'Degradada',
  UNAVAILABLE: 'No disponible',
};

function ForgeConnection({ onDemoComplete }: { onDemoComplete: () => void }) {
  const [attempt, setAttempt] = useState(0);
  const [check, setCheck] = useState<HealthCheck>({ state: 'loading' });

  useEffect(() => {
    let active = true;

    async function checkConnection() {
      try {
        const response = await invoke(HEALTH_OPERATION);
        if (active) {
          setCheck(response ? { state: 'complete', response } : { state: 'unreachable' });
        }
      } catch {
        if (active) {
          setCheck({ state: 'unreachable' });
        }
      }
    }

    void checkConnection();
    return () => {
      active = false;
    };
  }, [attempt]);

  const response = check.state === 'complete' ? check.response : undefined;
  const retryable =
    check.state === 'unreachable' ||
    (response && (response.ok ? response.data.status !== 'READY' : response.error.retryable));

  function retry() {
    setCheck({ state: 'loading' });
    setAttempt((current) => current + 1);
  }

  return (
    <>
      <section className="connection" aria-labelledby="connection-heading">
        <h2 id="connection-heading">Conexión con Forge</h2>
        <div className="connection-result" role="status" aria-atomic="true">
          {check.state === 'loading' && <p>Verificando la conexión…</p>}
          {check.state === 'unreachable' && (
            <p className="message-error">No se pudo conectar con Forge. Volvé a intentarlo.</p>
          )}
          {response?.ok && (
            <>
              <p className="connection-state" data-status={response.data.status}>
                <span className="state-indicator" aria-hidden="true" />
                {statusLabels[response.data.status]}
              </p>
              <dl className="details">
                <dt>ID de proyecto Jira</dt>
                <dd><code>{response.data.projectId}</code></dd>
              </dl>
            </>
          )}
          {response && !response.ok && (
            <>
              <p className="message-error">{response.error.message}</p>
              <dl className="details">
                <dt>Referencia de soporte</dt>
                <dd><code>{response.requestId}</code></dd>
              </dl>
            </>
          )}
        </div>
        {retryable && <button type="button" onClick={retry}>Reintentar</button>}
      </section>
      {response?.ok && response.data.status === 'READY' && <><IntegrationsPanel /><DemoBootstrap onComplete={onDemoComplete} /></>}
    </>
  );
}

function App() {
  const [hasOpenedTools, setHasOpenedTools] = useState(false);
  const [route, setRoute] = useState<ProjectRoute>({ view: 'overview' });
  const [fixtureRevision, setFixtureRevision] = useState(0);
  const [target, setTarget] = useState<OperationsTarget>();
  const history = useRef<Awaited<ReturnType<typeof view.createHistory>>>(null);
  const operationsNavigation = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let active = true;
    let unlisten: (() => void) | undefined;
    void view.createHistory().then((navigation) => {
      if (!active) return;
      history.current = navigation;
      setRoute(projectRoute(navigation.location.pathname));
      unlisten = navigation.listen(({ pathname }) => setRoute(projectRoute(pathname)));
    }).catch(() => undefined);
    return () => { active = false; unlisten?.(); history.current = null; };
  }, []);

  function navigate(next: ProjectRoute) {
    setRoute(next);
    const pathname = projectPath(next);
    if (history.current?.location.pathname !== pathname) history.current?.push(pathname);
  }

  function openOperations(next?: OperationsTarget) {
    setTarget(next);
    navigate({ view: 'operations' });
    operationsNavigation.current?.focus();
  }

  return (
    <main className="page">
      <nav className="app-navigation" aria-label="Vistas de Control Tower X">
        <button type="button" aria-current={route.view === 'overview' ? 'page' : undefined}
          onClick={() => navigate({ view: 'overview' })}>Vista general</button>
        <button type="button" ref={operationsNavigation} aria-current={route.view === 'operations' ? 'page' : undefined}
          onClick={() => openOperations()}>Explorar proyecto</button>
        <button type="button" aria-current={route.view === 'futuros' ? 'page' : undefined}
          onClick={() => navigate({ view: 'futuros' })}>Futuros</button>
        <button type="button" aria-current={route.view === 'decisions' ? 'page' : undefined}
          onClick={() => navigate({ view: 'decisions' })}>Decisiones</button>
      </nav>
      {route.view === 'overview' && <OverviewDashboard key={fixtureRevision}
        onOpenLogistics={(code) => openOperations({ section: 'logistics', code })} />}
      {route.view === 'operations' && <OperationsDashboard initialTarget={target} />}
      {route.view === 'futuros' && <FuturosRunner focusedRunId={route.runId}
        onFocusRun={(runId) => navigate({ view: 'futuros', runId })}
        onPrepareDecision={(runId) => navigate({ view: 'decisions', runId })} />}
      {route.view === 'decisions' && <DecisionsDashboard decisionId={route.decisionId} runId={route.runId}
        onOpen={(decisionId) => navigate({ view: 'decisions', decisionId })} onBack={() => navigate({ view: 'decisions' })}
        onOpenRun={(runId) => navigate({ view: 'futuros', runId })} />}
      <details className="installation-tools" onToggle={(event) => {
        if (event.currentTarget.open) {
          setHasOpenedTools(true);
        }
      }}>
        <summary>Estado de la instalación</summary>
        {hasOpenedTools && <ForgeConnection onDemoComplete={() => setFixtureRevision((current) => current + 1)} />}
      </details>
    </main>
  );
}

// The health check remains available if the host theme cannot be loaded.
void view.theme.enable().catch(() => undefined);

const root = document.getElementById('root');
if (root) {
  createRoot(root).render(<App />);
}
