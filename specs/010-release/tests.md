# SDD-010 · Release y hackathon · pruebas

<img src="../../docs/branding/control-tower-x-logo.png" alt="Control Tower X" width="240">

## Preparación

Ejecutar gates de build, contratos, regresiones, seguridad y oráculos. Preparar evidencias sanitizadas y verificar enlaces. Repetir instalación y seed en un sitio de demo fresco comparable al del jurado. Usar dos identidades para el ensayo y preparar instalación de producción según autorización.

## Casos

### CT010-01

**Candidato y reglas / AC010-01.** CI y revisión documental. Revisar links desde un entorno de invitado y reconstruir el candidato desde lockfile.

### CT010-02

**Instalación como jurado / AC010-02.** Forge staging y método de distribución autorizado. Repetir desde sitio fresco y registrar resultados de manejo sin Rovo y con Rovo elegible. Confirmar que el proyecto de control permanece intacto.

### CT010-03

**Ensayo y evidencia / AC010-03.** Sitio de demo y validación del medio. Reproducir dos veces desde fixtures, medir duración, contrastar `runId` e issue y abrir el video desde un navegador sin sesión.

### CT010-04

**Liberación y entrega / AC010-04.** Entorno de distribución y portal oficial. Abrir ruta de instalación y video desde el contexto correspondiente. Revisar recepción del portal y copia saneada del envío.

## Registro

Por cada caso guardar versión, fecha, entorno, fixture o comandos, resultado esperado y observado, y vínculo a evidencia. Evitar material sensible en capturas y logs. [Aceptación](acceptance.md) · [Plantilla de prueba](../../docs/templates/TEST.md).

### Resultados técnicos del 27 de noviembre de 2026

| Caso | Resultado observado | Evidencia pendiente |
| --- | --- | --- |
| CT010-01 | Revisión candidata `50121f86f9d57df44639d16521f2089f4d7268d7`. `npm run check` aprobó 156 pruebas, lint, tipos y build en local. GitHub Actions reconstruyó con `npm ci` en Node 22.23.4 y pasó el mismo control. Las reglas y la categoría propuesta se contrastaron en el portal oficial. [Ejecución de GitHub Actions](https://github.com/cristiancazon/codegeist-control-tower-x/actions/runs/45938718052) · [Reglas oficiales](https://codegeist2026.devpost.com/rules). | Enlace de instalación para una sesión de invitado. |
| CT010-02 | `forge deploy -e staging --non-interactive` publicó **2.3.0** con `forge lint` sin incidencias. `forge install list -e staging` mostró la instalación Jira existente actualizada a la línea mayor 2. Con la cuenta actual, PED mostró corridas de 4.000 muestras conservadas. Decisiones informó que necesita un destino configurado. El opt-in de evaluación siguió inactivo en staging. [Jira staging en PED](https://one-atlas-wjzw.atlassian.net/jira/software/projects/PED/apps/262d9dea-7d8b-4b70-ab88-f868960c2e09/1917a6a1-3453-4085-a00e-e7998f91d7c5). | Sitio fresco de evaluación y validación con la cuenta de jurado. |
| CT010-03 | Forge development **3.14.0** verificó la aprobación de la propuesta de S2 por otra cuenta, la creación de **PED-121** por el proponente y la denegación para una cuenta Jira sin rol de la app. Jira devolvió una coincidencia por el marcador exacto. Guion de 4:48 planificado. [Propuesta, incidencia y pruebas](../009-decisions/tests.md) · [Borrador en inglés](submission.md). | Dos recorridos cronometrados y grabación pública autorizada. |
| CT010-04 | Lista de comprobación y campos de envío documentados. | Autorización de producción, enlace compartido validado y confirmación oficial del envío. |

### Verificación de la revisión integrada

La revisión `d628426` pasó `npm run check` con **157 pruebas** y se desplegó en Forge staging **2.4.0**. La instalación existente habilitó Decisiones para PED y reutilizó el fixture sintético. El ensayo temporal en **2.5.0** recuperó una única incidencia tras perder el resultado de creación. Forge **2.6.0** volvió a desplegar el código limpio de `d628426` en la misma instalación. La propuesta, su auditoría y el vínculo a PED-122 se conservaron. [CI de la revisión integrada](https://github.com/cristiancazon/codegeist-control-tower-x/actions/runs/46050985111) · [Ensayo de conciliación](../009-decisions/tests.md#respuesta-perdida-y-creaciones-concurrentes-en-staging).

### Instalación en sitio fresco del 28 de noviembre de 2026

CT010-02 abrió Control Tower X en un sitio nuevo de Jira Cloud Standard para desarrollo. El espacio Kanban `PED` está gestionado por el equipo y se creó con **Acceso limitado**. Los metadatos del tipo Tarea confirmaron que título, descripción y etiquetas se pueden escribir y que la fecha de vencimiento es opcional. [Cloud Developer Bundle](https://www.atlassian.com/try/cloud/signup?developer=true) · [Acceso de espacios en Jira](https://support.atlassian.com/jira-software-cloud/docs/manage-how-people-access-your-team-managed-project/).

`forge install -e staging --site control-tower-x-qa.atlassian.net --product jira --confirm-scopes --non-interactive` creó una instalación propia de Jira. La revisión `33d0e29` se desplegó como Forge **2.7.0** con el perfil de evaluación ajustado temporalmente a QA. El diagnóstico mostró **Operativa** para Forge, **Verificada** para Jira y **Sin habilitar** para Rovo Chat. El plan indicó **Listo para cargar · 0 de 120 ítems vinculados**. [Control Tower X en PED QA](https://control-tower-x-qa.atlassian.net/jira/software/projects/PED/apps/262d9dea-7d8b-4b70-ab88-f868960c2e09/1917a6a1-3453-4085-a00e-e7998f91d7c5).

Una cuenta de prueba distinta de la instaladora recibió acceso de usuario Jira y el rol de administrador únicamente en el espacio PED QA. Jira confirmó `BROWSE_PROJECTS`, `ADMINISTER_PROJECTS` y `CREATE_ISSUES` para esa cuenta. Desde ella se confirmó la carga autorizada de Patagonia. Forge mostró **Carga completa · 120 de 120 ítems vinculados** y Jira devolvió **120** actividades al filtrar por `project = PED`. La cuenta proponente activó `PLANNER` y publicó S2 con **4.000 de 4.000 muestras** en el sitio con Rovo Chat deshabilitado. Otra cuenta aprobó la propuesta y Jira denegó la creación tras retirar el permiso al proponente. [Listado de Jira QA](https://control-tower-x-qa.atlassian.net/issues/?jql=project%20%3D%20PED%20ORDER%20BY%20key%20ASC) · [Corrida S2 de QA](https://control-tower-x-qa.atlassian.net/jira/software/projects/PED/apps/262d9dea-7d8b-4b70-ab88-f868960c2e09/1917a6a1-3453-4085-a00e-e7998f91d7c5/futuros/4fbe7fb6-86b6-4e85-8057-7de55f2414ea) · [Prueba de revocación](../009-decisions/tests.md#revocación-de-create-issues-en-ped-qa).

Forge **2.8.0** volvió a vincular el perfil de staging al sitio de demostración original. Las dos instalaciones siguieron registradas y se verificaron los 120 ítems Jira de QA y la consulta del vínculo a **PED-122** en la instalación original. La propuesta QA se consulta con el perfil de staging dirigido a ese destino. La instalación mediante el enlace de distribución por un administrador independiente, el recorrido con Rovo habilitado y el control de alcance en un segundo proyecto siguen pendientes. [Auditoría de PED-122](https://one-atlas-wjzw.atlassian.net/jira/software/projects/PED/apps/262d9dea-7d8b-4b70-ab88-f868960c2e09/1917a6a1-3453-4085-a00e-e7998f91d7c5/decisiones/8e9fb3ee-238a-4297-a321-52e0f1a0fa8a).

### Despliegue autorizado a producción del 28 de noviembre de 2026

`npm run check` pasó lint, TypeScript, build y **157 pruebas** con Node.js 22.23.4 en `fe5e795`. `forge deploy -e production --non-interactive` aprobó Forge lint y publicó **2.0.0**. `forge install list -e production` devolvió cero instalaciones. El entorno se desplegó con el perfil de evaluación cerrado por defecto. [CI de la revisión desplegada](https://github.com/cristiancazon/codegeist-control-tower-x/actions/runs/46177688729).

Developer Console confirmó el despliegue y mostró **Not sharing**. Para la distribución externa, el formulario exige una URL de soporte, una URL de privacidad y declarar el almacenamiento de datos personales. La app conserva identificadores de Atlassian y datos de actividad asociados en Forge SQL. El candidato carece de la integración con la API de reporte de datos personales descrita por Forge. [Distribución Forge](https://developer.atlassian.com/platform/forge/distribute-your-apps/) · [Guía de privacidad de Forge](https://developer.atlassian.com/platform/forge/user-privacy-guidelines/).

El equipo de Forge confirmó que los jueces instalarán en sus propios sitios de prueba con Rovo. CT010-02 sigue pendiente del enlace y del recorrido en una instalación independiente. El perfil actual de evaluación exige un sitio y un proyecto exactos configurados por entorno. [Reglas de Codegeist](https://codegeist2026.devpost.com/rules) · [Confirmación de Atlassian](https://community.developer.atlassian.com/t/codegeist-2026-will-judges-test-sites-have-rovo-enabled-and-is-the-forge-llm-module-available-on-them/103823).

### Verificación local y habilitación del enlace del 30 de noviembre de 2026

CT010-01 pasó `npm run check` con Node.js 22.23.4, **173 pruebas**, lint, verificación de tipos y compilación. La suite comprueba el registro ordenado de las migraciones v4 y v5, la vinculación del proyecto demo y del revisor a su instalación, y la eliminación de identificadores de cuenta en el almacenamiento de la app sin modificar incidencias de Jira.

En CT010-02 se habilitó la distribución por enlace para Jira de producción **2.0.0**, con el canal de soporte y la política de privacidad. El enlace generado abrió la ficha de instalación de Control Tower X con los permisos de la app, el soporte y la política de privacidad. El recorrido de instalación, consentimiento y activación del demo con Rovo en un sitio independiente sigue pendiente. [Política de privacidad](../../PRIVACY.md) · [Soporte](https://github.com/cristiancazon/codegeist-control-tower-x/issues).

### Candidato de staging del 30 de noviembre de 2026

La revisión `4553563` aprobó GitHub Actions y Forge publicó **3.0.0** con `forge deploy -e staging --non-interactive --approve MAJOR_VERSION_RULE`. El permiso `report:personal-data` requiere una versión mayor. Forge confirmó que ambas instalaciones de staging siguen en la versión mayor 2 y que producción sigue con cero instalaciones. Quedan pendientes el consentimiento del sitio de QA, la validación de las migraciones en Forge SQL y el ensayo de la API de privacidad. [CI del candidato](https://github.com/cristiancazon/codegeist-control-tower-x/actions/runs/46543853726) · [Versiones de Forge](https://developer.atlassian.com/platform/forge/versions/).

### Actualización del sitio QA a 3.0.0

El 30 de noviembre de 2026, el administrador autorizó la actualización de la instalación staging existente en `control-tower-x-qa.atlassian.net`. Forge confirmó `report:personal-data` como el único permiso nuevo y la versión mayor **3** en QA. La instalación del sitio demo original siguió en la versión mayor **2**. Antes de actualizar se comprobó la ausencia de `CTX_PRIVACY_REPORTING_ENABLED` en staging, por lo que el envío a la API de privacidad quedó desactivado durante el ensayo.

El consumidor `run-schema-migrations` registró `data.migrations READY` a las 23:43 de Argentina tras aplicar las migraciones y verificar el esquema v5. Jira devolvió **120 ítems** al filtrar `project = PED`. Control Tower X abrió con Forge **Operativa** y Jira **Verificada**. La sesión administradora del sitio recibió la restricción de acceso al abrir la corrida histórica de otra cuenta en Futuros. Quedan pendientes repetir el recorrido de autoservicio en un sitio nuevo con Rovo y ensayar el reporte de privacidad en vivo. [Listado QA](https://control-tower-x-qa.atlassian.net/issues/?jql=project%20%3D%20PED%20ORDER%20BY%20key%20ASC) · [Tutorial ilustrado](../../docs/tutorial.md).

### Ensayo de privacidad del 1 de diciembre de 2026

Forge staging **3.1.0** incorporó temporalmente una prueba limitada a la instalación Jira QA. La consulta de salud de una cuenta autorizada envió por el transporte real de la app una única cuenta sintética de cierre publicada por Atlassian. A las 00:01 de Argentina el registro mostró `privacy.qaSmoke CLOSED_CONFIRMED`. El ensayo verificó el permiso `report:personal-data`, el envío y la interpretación de la respuesta `closed`. La prueba directa no usó el inventario de cuentas ni escribió datos en Jira o Forge SQL. La gestión de solicitudes de eliminación tiene cobertura automatizada. [Cuentas de prueba de Forge](https://developer.atlassian.com/platform/forge/user-privacy-guidelines/#testing) · [Pruebas del transporte](../../src/server/privacy/transport.test.ts) · [Pruebas de persistencia y eliminación](../../src/server/privacy/privacy.test.ts).

Después del ensayo, Forge staging **3.2.0** volvió a publicar el código de `fdcadda` con Forge lint aprobado. Se retiró el código temporal y se confirmó que `CTX_PRIVACY_REPORTING_ENABLED` seguía ausente en staging. Producción conserva **2.0.0** hasta validar la instalación independiente.

Para el ensayo de instalación independiente se consultó si la organización del sitio demo podía crear un sandbox sin copiar datos. Atlassian Administration rechazó el nombre sugerido por su propia interfaz y las variantes probadas. El listado de entornos siguió vacío. Continúa pendiente un sitio Jira limpio con Rovo activo y una cuenta administradora del sitio. [Aprovisionamiento de demos Forge](https://developer.atlassian.com/platform/forge/provision-a-demo-development-site/) · [Creación de sandboxes Jira](https://support.atlassian.com/organization-administration/docs/create-a-sandbox/).

### Candidato de staging del 4 de diciembre de 2026

La revisión `aa908af` amplió las referencias de Futuros en Agent X a las demos vinculadas por instalación. `npm run check` pasó 175 pruebas, lint, tipos y compilación. GitHub Actions aprobó la revisión. `forge deploy -e staging --non-interactive` publicó **3.3.0** con Forge lint sin incidencias. La validación en Rovo Chat del sitio independiente queda pendiente. [Pruebas de Agent X](../007-agent-x/tests.md#referencias-en-instalaciones-independientes) · [CI del candidato](https://github.com/cristiancazon/codegeist-control-tower-x/actions/runs/47394286172).

### Preparación del sitio Jira independiente

El 4 de diciembre, Forge confirmó una demo independiente activa. Una sesión administradora de esa demo abrió Jira y vio **Preguntar a Rovo**. La búsqueda de `PED` devolvió cero coincidencias antes de crear el proyecto **Patagonia Energy Development Demo**, un Kanban gestionado por el equipo con acceso privado. La vista Lista mostró **0 actividades** después de la creación.

Se configuró `CTX_SELF_SERVICE_DEMO_ENABLED=true` en staging y `forge deploy -e staging --non-interactive` publicó **3.4.0** con Forge lint aprobado. Se verificó la ausencia de `CTX_PRIVACY_REPORTING_ENABLED`. El siguiente control de CT010-02 requiere instalar en el sitio independiente con una cuenta que reúna permisos de colaborador de la app y de administrador del sitio. La carga y la aceptación con Rovo siguen pendientes. [Permisos de colaboradores en Forge](https://developer.atlassian.com/platform/forge/contributors/) · [Variables de entorno](https://developer.atlassian.com/platform/forge/cli-reference/variables-set/).

### Instalación y primer acceso en el sitio independiente del 8 de diciembre de 2026

`forge install -e staging --product jira --major-version 3 --confirm-scopes --non-interactive` confirmó la instalación de **3.4.0** en el sitio Jira independiente y pidió los tres permisos del perfil de evaluación. Se retiró la administración temporal del sitio a la cuenta instaladora y se comprobó que conservaba el rol Lector en el proyecto privado de prueba. Desde la cuenta administradora del proyecto, **Estado de la instalación** mostró **Operativa**, con Jira y Rovo verificados.

El primer intento de consultar el plan de carga devolvió `FORBIDDEN` antes de iniciar la carga. El proyecto conservó sus **0 ítems**. Se volvió a comprobar que `CTX_SELF_SERVICE_DEMO_ENABLED=true` estaba configurado en staging.

La regresión de validación de instalación cubre invocaciones legítimas sin el resumen opcional, resúmenes incompatibles, valores inyectados en el contexto del cliente y el vínculo por instalación en Agent X. [Pruebas de validación](../../src/server/data/bootstrap/installation.test.ts).

Staging **3.5.0** se desplegó desde `7f28412`, con **177 pruebas** y Forge lint aprobados. El plan siguió bloqueado en el sitio independiente. El registro de staging confirmó que la invocación traía un ARI Jira y un identificador de instalación válidos. El bloqueo se produjo al leer el resumen del runtime. [CI de 3.5.0](https://github.com/cristiancazon/codegeist-control-tower-x/actions/runs/48001855431).

Staging **3.6.0** se desplegó desde `4989fd9`, con **178 pruebas** y Forge lint aprobados. Jira volvió a rechazar el plan al comprobar el resumen del runtime. Se verificó por separado que la cuenta revisora podía abrir `PED` y Control Tower X con su acceso de Lector. [CI de 3.6.0](https://github.com/cristiancazon/codegeist-control-tower-x/actions/runs/48003063469).

Staging **3.7.0** se desplegó desde `aaf218e`, con **179 pruebas** y Forge lint aprobados. El administrador del proyecto vio el plan **0 de 120**, confirmó el destino y autorizó la carga sintética. La interfaz informó una respuesta inesperada al mostrar 44 vínculos. Al actualizar el estado, la app recuperó 45 vínculos guardados y la carga se reanudó hasta **120 de 120**, con el modelo Forge publicado. El inventario nativo de Jira confirmó un total de 120 y la app mostró **PED-48** como referencia del envío A-17. [CI de 3.7.0](https://github.com/cristiancazon/codegeist-control-tower-x/actions/runs/48163547399).

**Futuros y Agent X.** El titular activó PLANNER en `PED` y publicó S0, S1 y S2 con la semilla `00000000000000000000000020261125` y 4.000 muestras por escenario. La comparación mostró P80 de plazo de **26, 40 y 30 días**, respectivamente. S2 dio P80 de costo de **USD 46.177.500** y cumplimiento conjunto de **93,475 %**, mostrado como **93,48 %** en Futuros. Agent X abrió desde S2 y recuperó el resultado por ID numérico de proyecto y por clave `PED`. Se abrió la cita de Rovo y mostró el mismo resultado publicado. En Operaciones se siguió la dependencia del kit A-17 (`PED-48`) al montaje (`PED-64`) y al comisionado (`WP-083`).

**Decisiones.** El proponente registró la revisión 1 de **Evaluar mitigación del atraso A-17** con la evidencia de S2 y destino `PED`. La segunda cuenta generó el código temporal, el titular la vinculó y la cuenta revisora activó su rol. La persona revisora aprobó la revisión 1 con su sesión Jira. Se comprobó que la huella seguía siendo `a54c07de191a030a6ee6829357d95608f8c296e569df5670cef402b7863a21f5` y que Jira seguía mostrando 120 ítems después de aprobar. El proponente confirmó la creación desde su propia cuenta. Decisiones mostró **Incidencia confirmada** con la misma huella. Jira mostró 121 ítems en total y una sola coincidencia por el marcador de la propuesta, **PED-121**, con la referencia a `PED-48`, S2 y su P80 en la descripción.

**Proyecto de control.** En `MSD`, la misma instalación de staging rechazó el plan de carga con el mensaje de alcance exclusivo de `PED`. Futuros denegó la consulta y Decisiones solicitó un destino Jira configurado. El ensayo en `MSD` consistió en consultas de lectura.

### Producción 3.0.0 y enlace de Jira

El 8 de diciembre de 2026 se verificó que Forge registraba cero instalaciones de producción antes de promover el candidato. Se configuró `CTX_SELF_SERVICE_DEMO_ENABLED=true` en producción y se comprobó que el código, el manifiesto y las dependencias coincidían con `aaf218e`. `forge deploy -e production --non-interactive --approve MAJOR_VERSION_RULE` aprobó Forge lint y publicó **3.0.0**. El reporte de privacidad se activa por entorno en producción y su transporte se comprobó en el ensayo de staging. [CI del código desplegado](https://github.com/cristiancazon/codegeist-control-tower-x/actions/runs/48163547399) · [Ensayo de privacidad](#ensayo-de-privacidad-del-1-de-diciembre-de-2026).

Developer Console mantuvo **Sharing with anyone** para Jira con el enlace vigente. La cuenta administradora del sitio independiente abrió la ficha, verificó el soporte, la política de privacidad y los permisos de lectura, escritura y reporte de datos personales, y seleccionó el sitio. El instalador detectó la app de staging presente y deshabilitó **Install**. La comprobación del enlace llegó al selector y a la validación del sitio. Una instalación nueva de producción por enlace queda por verificar en un sitio de prueba sin la app. [Distribución Forge](https://developer.atlassian.com/platform/forge/distribute-your-apps/).
