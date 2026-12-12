# SDD-010 · Release y hackathon · plan técnico

<img src="../../docs/branding/control-tower-x-logo.png" alt="Control Tower X" width="240">

## Dependencias

SDD-003, SDD-004 y SDD-009 cerrados. SDD-008 aporta únicamente opciones verificadas. §8 aporta permisos y §11 fechas oficiales.

## Capas y decisiones

### R010-01 · Candidato y reglas

Consolidar estado de capacidades, tests, evidencias, bases, elegibilidad y distinción de opciones. Verificar fecha y zona en el portal oficial.

### R010-02 · Instalación como jurado

Documentar requisitos Jira, Rovo y permisos. Preparar bootstrap ADMIN explícito sobre proyecto dedicado, asignación de roles y paso de instalación compartida cuando corresponda.

### R010-03 · Ensayo y evidencia

Usar corridas con snapshot verificable, mantener visible la procedencia y conservar una versión de respaldo medible en el sitio.

### R010-04 · Liberación y entrega

Comprobar entorno, permisos de distribución, versión y recuperación. Coordinar envío con responsable y registrar la confirmación oficial.

## Evidencia por entorno

- Local. Ejecutar gates de build, contratos, regresiones, seguridad y oráculos. Preparar evidencias sanitizadas y verificar enlaces.
- Entorno real. Repetir instalación y seed en un sitio de demo fresco comparable al del jurado. Usar dos identidades para el ensayo y preparar instalación de producción según autorización.

## Perfil de evaluación

Usar un sitio Jira con Rovo y un proyecto dedicado `PED`. El perfil pide `read:jira-work`, `write:jira-work` y `report:personal-data`. Agent X usa las cinco acciones de lectura verificadas. Las integraciones opcionales se configuran por separado. [Evidencias de Agent X](../007-agent-x/tests.md) · [Matriz de integraciones](../008-rovo-integrations/tests.md).

1. En el sitio de ensayo, crear un proyecto vacío con clave `PED`, nombre **Patagonia Energy Development Demo** y el tipo Tarea con descripción y etiquetas editables. El administrador del proyecto vincula el destino desde la app con su sesión Jira. El backend valida el ARI de Jira y el identificador de instalación que le entrega Forge, y comprueba el proyecto, los permisos y el tipo de incidencia. Si el resumen opcional de Forge identifica otro sitio Jira u otra instalación, la validación se bloquea. [Contexto de Forge](https://developer.atlassian.com/platform/forge/runtime-reference/app-context-api/).
2. El operador de Forge habilita `CTX_SELF_SERVICE_DEMO_ENABLED=true` para permitir esta configuración en staging o producción. El administrador Jira revisa el plan y confirma en la app el destino y la carga de 120 ítems sintéticos. Se puede seguir usando el perfil preconfigurado por sitio y proyecto para los entornos de ensayo existentes. En staging, `CTX_STAGING_ADOPT_FIXTURE=true` permite vincular las referencias existentes de ese perfil.
3. Reconstruir desde lockfile con `npm ci` y `npm run check`. Ejecutar `forge lint`. En staging, `forge deploy -e staging` y `forge install -e staging --site <sitio-de-ensayo> --product jira`. Confirmar versión e instalación con `forge install list -e staging`.
4. Tras publicar Patagonia, A activa `PLANNER` desde **Futuros**. B entra con su propia cuenta, abre **Decisiones**, genera un código y se lo comparte a A en privado. A confirma la designación como titular de la demo y administrador del proyecto. B actualiza el estado y activa su rol. La app valida el acceso Jira a la evidencia e impide elegir al proponente como revisor. Registrar la matriz de acceso antes de ejecutar la prueba.
5. Ensayar los tres escenarios con semilla común, Agent X, la propuesta de S2, aprobación separada y correctivo único. Registrar las dos duraciones y comparar la incidencia con la huella de aprobación. El [borrador en inglés](submission.md) acompaña el recorrido y las pruebas de permisos.
6. Con autorización expresa de producción, publicar la revisión candidata. En Developer Console, configurar el aviso de privacidad, el soporte y Sharing para Jira. Verificar el enlace desde un sitio de prueba fresco con un administrador independiente. Comprobar el manejo de la API de privacidad en un ensayo autorizado antes de compartir. [Aviso de privacidad](../../PRIVACY.md) · [Distribución en Forge](https://developer.atlassian.com/platform/forge/distribute-your-apps/) · [API de privacidad de Forge](https://developer.atlassian.com/platform/forge/user-privacy-guidelines/).

| Riesgo para evaluación | Control y evidencia |
| --- | --- |
| Otra instalación recibe configuración de Patagonia | El perfil se mantiene inactivo sin opt-in, cloud Jira y proyecto coincidentes. CI comprueba casos cruzados. |
| Otra cuenta puede aprobar o crear indebidamente | Comprobar actor separado, rol revocado y `Create Issues` en las cuentas de prueba. El caso incierto conserva conciliación. |
| Jurado sin Rovo o sin acceso a un origen opcional | Vista general, Operaciones y Futuros siguen disponibles para actores autorizados. Registrar si la sesión ofrece Agent X. La demo completa requiere Rovo. |
| Caducan snapshot o muestras durante la evaluación | Confirmar fechas de retención del fixture y de la corrida de referencia antes de grabar y antes del periodo de evaluación. Ensayar recuperación en staging y conservar una revisión conocida. |
| Enlaces de instalación o video inaccesibles | Verificar acceso con una sesión independiente y conservar enlaces y versión en el registro de envío. |

## Reglas contrastadas

El 27 de noviembre de 2026 se confirmó el cierre del 22 de diciembre a las **12:00 PST / 17:00 Buenos Aires**. La candidatura propuesta es **Apps for Specialized Industries**, con **Best Agents** sujeto al recorrido verificado. El envío requiere descripción e instrucciones en inglés, o sus traducciones, enlace de instalación y video público en YouTube. La duración objetivo de este proyecto es inferior a cinco minutos. La elegibilidad personal y del equipo se revisa con la persona titular antes de enviar. [Reglas de Codegeist](https://codegeist2026.devpost.com/rules) · [Recursos oficiales](https://codegeist2026.devpost.com/resources).

[Requisitos](spec.md) · [Tareas](tasks.md) · [Aceptación](acceptance.md).
