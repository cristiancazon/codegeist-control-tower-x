# Control Tower X · Guía de usuario

Esta guía recorre la demostración de **Patagonia Energy Development** en Jira Cloud. Seguí el atraso del envío A-17, compará tres escenarios con Futuros, consultá la evidencia en Agent X y registrá un correctivo con aprobación de otra cuenta. Usá un sitio de prueba y datos sintéticos.

## Versiones disponibles

Estado registrado al **30 de noviembre de 2026**. [Evidencia de entrega](../specs/010-release/tests.md)

| Entorno | Qué se verificó |
| --- | --- |
| **QA Jira · Forge staging 2.7.0** | Instalación por CLI en un sitio limpio, carga de 120 ítems, corrida S2 con 4.000 muestras, aprobación por otra cuenta y denegación de creación tras retirar `Create Issues`. La sesión de QA tenía Rovo Chat deshabilitado. |
| **QA Jira · Forge staging 3.0.0** | La instalación se actualizó y Forge SQL confirmó la migración. La app abrió en Jira y el proyecto conservó sus 120 ítems. El envío de identificadores está desactivado en staging. El recorrido de autoservicio en un sitio nuevo con Rovo sigue pendiente de verificación. |
| **Forge producción 2.0.0** | El enlace abre la ficha de instalación para Jira. El registro muestra cero instalaciones de producción. La carga y el emparejamiento por autoservicio de esta guía corresponden al candidato de staging. La instalación independiente y el recorrido de producción siguen pendientes de verificación. |

## 1. Instalá la app en Jira

1. Con una cuenta **administradora del sitio Jira**, abrí el enlace de distribución de **Control Tower X** que te entregó el responsable de la demo.
2. En la ficha de Atlassian, revisá el nombre de la app, los permisos de la versión que estás instalando y el aviso de privacidad. Elegí **Get app** y seleccioná el sitio Jira Cloud de prueba. Confirmá la instalación para **Jira** y abrí el espacio de prueba.
3. Si ya hay una instalación de una versión mayor anterior, su administrador debe revisar y autorizar la actualización para que reciba los permisos nuevos. En el candidato **3.0.0**, `report:personal-data` se suma a `read:jira-work` y `write:jira-work`. La app usa el permiso nuevo para reportar a Atlassian los identificadores de cuenta almacenados y sus fechas de obtención, y procesar las respuestas de privacidad. [Distribución de Forge](https://developer.atlassian.com/platform/forge/distribute-your-apps/#start-sharing-your-app) · [Actualizaciones de Forge](https://developer.atlassian.com/platform/forge/versions/) · [Aviso de privacidad](../PRIVACY.md)

![Ficha de Atlassian con el botón Get app, el aviso de privacidad y los permisos de Jira](tutorial-capturas/instalacion.jpg)

*Ficha del enlace de distribución de producción 2.0.0.*

## 2. Prepará el espacio y cargá Patagonia

1. En Jira, creá un espacio de software **Kanban gestionado por el equipo**. Escribí **Patagonia Energy Development Demo** como nombre y reemplazá la clave sugerida por **`PED`**. Usá un espacio vacío y dedicado a esta prueba. **Acceso limitado** permite que la cuenta revisora vea los ítems como Viewer. [Crear un espacio de Jira](https://support.atlassian.com/jira-software-cloud/docs/create-edit-and-delete-team-managed-projects/) · [Acceso y roles de Jira](https://support.atlassian.com/jira-software-cloud/docs/manage-how-people-access-your-team-managed-project/)
2. Verificá que la app pueda identificar el tipo de trabajo **Tarea** (**Task**) y que ese tipo permita editar resumen, descripción y etiquetas al crear. Dejá la fecha de vencimiento como opcional. Cualquier otro campo obligatorio debe tener valor predeterminado.
3. Con la cuenta que operará la demo, abrí **Control Tower X** desde la navegación de `PED`. Esta cuenta necesita permisos Jira para ver el espacio, administrarlo y crear ítems. Si Jira o Forge pide consentimiento para acceder con tu cuenta, revisalo y autorizalo para continuar.
4. Abrí **Estado de la instalación → Datos de demostración → Ver plan de carga**. Confirmá que `PED` está dedicado a la demo y autorizá la creación de **120 ítems sintéticos**. Elegí **Cargar datos**. La carga establece el rol `ADMIN` de Control Tower X para la cuenta que la inició. [Perfil de evaluación](../specs/010-release/plan.md#perfil-de-evaluación)
5. Si ves **Guardando el modelo en Forge**, usá **Actualizar estado** hasta ver **Carga completa · 120 de 120 ítems vinculados**. Si la carga se interrumpe, consultá el estado y elegí **Reanudar carga** con la misma cuenta. Los vínculos se guardan por instalación.

## 3. Configurá las dos cuentas

| Cuenta | Qué hace |
| --- | --- |
| **A · Operador y proponente** | Es titular de la carga y tiene el rol `ADMIN` en la app. En **Futuros**, confirma la asignación y elige **Asignar mi rol PLANNER en PED**. Usa esta cuenta para ejecutar escenarios, proponer el correctivo y confirmar la creación en Jira. |
| **B · Persona revisora** | Entra con su propia cuenta Jira, con acceso a los 120 ítems. Una vez designada, activa `APPROVER` y `VIEWER` en la app. Revisa y decide sobre la propuesta desde su propia sesión. |

1. B abre **Decisiones → Configurar cuenta revisora → Generar código de revisión**. Comparte el código con A por un canal privado. Vence a los **15 minutos**.
2. A abre **Decisiones**, pega el código en **Código de la otra cuenta**, marca la confirmación y selecciona **Asignar cuenta revisora**.
3. B selecciona **Actualizar estado de revisión → Activar revisión para mi cuenta**. Usá perfiles de navegador o sesiones separadas para mantener identificada cada cuenta.

Con una sola cuenta podés llegar hasta **Pendiente de aprobación**. Para probar la aprobación y creación necesitás una segunda cuenta autorizada. [Flujo de Decisiones](../specs/009-decisions/plan.md)

## 4. Seguí A-17 en Vista general

1. Abrí **Vista general**, buscá **Demora del suministro A-17** y seleccioná **Ver cadena de impacto**.
2. Contrastá la fecha original, la fecha actualizada y el corte de datos. En la demo el corrimiento es de **15 días** y el arribo real figura sin dato. Seguí los enlaces que muestra la app desde la recepción **WP-048** al equipo **EQ-017**, el montaje **WP-064** y el comisionado **WP-083**. Las claves Jira se consultan en la instalación actual.
3. Elegí **Abrir A-17 en Logística** para ver el envío, el proveedor principal y las referencias operativas. **Explorar proyecto** permite consultar los catálogos de trabajo, activos y contratistas. [Prueba de la cadena A-17](../specs/003-dashboard/tests.md)

![Cadena A-17 con el equipo EQ-017, los enlaces PED-48, PED-64 y PED-83 y el insumo de 15 días para Futuros](tutorial-capturas/vista-general.jpg)

*Vista general del sitio de desarrollo con el fixture sintético de Patagonia.*

## 5. Compará las corridas en Futuros

1. Como A con `PLANNER`, abrí **Futuros**. Indicá **4.000** en **Muestras** y conservá la **Semilla compartida** que trae la app, o elegí una semilla de 32 caracteres hexadecimales en minúscula.
2. Seleccioná **Ejecutar S0, S1 y S2**. S0 usa el plan base, S1 simula 15 días de atraso en A-17 y S2 evalúa el suministro alternativo. Esperá **Resultado publicado** en las tres corridas. Podés usar **Actualizar corridas activas** para comprobar el estado.
3. En **Comparar corridas**, elegí la corrida de S0 como base y las de S1 y S2 como alternativas. Pulsá **Comparar resultados**. Contrastá plazo y costo P80, objetivos, cobertura y el efecto de la alternativa. Abrí una corrida para ver su fecha de corte, modelo, semilla y huella del resultado. [Corridas verificadas y metodología](../specs/005-futuros-engine/tests.md)

![Corrida S2 publicada con 4.000 muestras, plazo P80 de 30 días y costo P80 de USD 46.177.500](tutorial-capturas/futuros.jpg)

*Resultado de S2 en el sitio de desarrollo. En este ejemplo, al menos el 80 % de las muestras termina en 30 días o menos a partir del corte.*

## 6. Consultá la evidencia con Agent X

1. Desde la cadena de A-17 o el detalle de una corrida publicada, expandí **Consultar a Agent X** y elegí **Abrir Agent X**.
2. Usá la consulta preparada o pedile al agente que explique los resultados y cite su origen. Abrí una referencia y corroborá que corresponde al corte y la corrida que elegiste. El agente consulta evidencia accesible a la cuenta activa. Las estimaciones de plazo y costo provienen de Futuros.
3. Si el acceso directo falla y tu sitio ofrece **Rovo Chat**, seleccioná **Agent X** en el chat de Jira y pegá la consulta de **Copiar consulta**. Si Rovo está deshabilitado, seguí la traza desde Vista general y Futuros. Comprobá el estado en **Estado de la instalación → Integraciones del proyecto → Actualizar integraciones**. [Pruebas de Agent X](../specs/007-agent-x/tests.md) · [Acceso a Rovo](https://support.atlassian.com/organization-administration/docs/manage-rovo-access/)

## 7. Aprobá y creá el correctivo en Jira

1. **A** abre la corrida publicada de **S2** y elige **Preparar propuesta**. Revisa el resumen, la descripción, la evidencia y el destino `PED`, y selecciona **Enviar para aprobación**. Comparte con B el enlace directo a la propuesta.
2. **B** abre ese enlace en su sesión. Revisa la revisión y su huella, escribe un motivo y elige **Aprobar propuesta** o **Rechazar propuesta**.
3. Con la propuesta aprobada, **A** elige **Actualizar propuesta → Preparar creación en Jira → Confirmar creación de incidencia**. Jira vuelve a comprobar sus permisos con la cuenta activa. Abrí el vínculo bajo **Incidencia confirmada en Jira** y verificá la revisión, la evidencia y la actividad. [Pruebas de aprobación, creación y conciliación](../specs/009-decisions/tests.md)

## Solución de problemas

| Qué aparece | Qué hacer |
| --- | --- |
| No aparece el sitio en la ficha del instalador | Confirmá que estás en la sesión de un administrador del sitio Jira y que elegiste el sitio de prueba. |
| La carga está deshabilitada o el espacio no coincide | Verificá el nombre exacto, la clave `PED`, el tipo Tarea y que el espacio esté vacío antes de la primera carga. El perfil de autoservicio debe estar habilitado en el entorno de Forge. Si los datos ya están vinculados a otro espacio, consultá al responsable de la instalación. |
| Forge está preparando tablas o Jira limita solicitudes | Esperá el plazo indicado, elegí **Actualizar estado** y reanudá cuando la app lo permita. Ante conciliación del fixture, conservá el estado y pedí soporte. |
| A-17 sigue sin aparecer después de la carga | Confirmá **120 de 120**. Si la vista se había abierto durante la carga, volvé a **Vista general** o recargá la app si el estado anterior persiste. |
| La cuenta revisora todavía no puede activar su rol | Confirmá que B abre el mismo `PED` con su propia cuenta y ve los 120 ítems, que A asignó el código y que B actualizó el estado. Si el código venció antes de asignarlo, B puede generar otro. |
| Las corridas son incompatibles o las muestras vencieron | Volvé a ejecutar el trío con el mismo corte, modelo, semilla y cantidad de muestras. Las muestras individuales se conservan siete días. |
| Jira deniega la creación o venció la aprobación | Como proponente, comprobá **Crear ítems** (`Create Issues`) en el proyecto. Actualizá la propuesta. Si venció, prepará otra desde una corrida elegible y solicitá una revisión nueva. |
| La creación queda en **Conciliación pendiente** | Elegí **Buscar incidencia en Jira** desde la propuesta. Si Jira confirma la incidencia, la app muestra el vínculo. Mientras la búsqueda siga inconclusa, conservá la propuesta para evitar un duplicado. |

Informá fallos técnicos reproducibles mediante [soporte del proyecto](https://github.com/cristiancazon/codegeist-control-tower-x/issues). Incluí la versión, el paso y la referencia de soporte visible. Reservá los códigos de revisión, datos personales y contenido privado de Jira para el canal que corresponda. [Aviso de privacidad](../PRIVACY.md)
