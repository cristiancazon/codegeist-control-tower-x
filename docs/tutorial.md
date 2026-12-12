# Control Tower X · Guía de usuario

<img src="branding/control-tower-x-logo.png" alt="Control Tower X" width="240">

**Jira Cloud** es la aplicación web de Atlassian donde un equipo registra tareas y sigue su estado. Cada tarea es un ítem que pertenece a un proyecto, también llamado **espacio** en Jira. Por ejemplo, `PED-48` identifica la tarea de recepción del kit A-17 en el espacio `PED` de la demo. [Qué es un ítem de trabajo de Jira](https://support.atlassian.com/jira-software-cloud/docs/what-is-a-work-item/)

**Control Tower X** se abre dentro de ese espacio y relaciona las tareas con envíos, equipos y contratistas. En **Patagonia Energy Development**, un proyecto ficticio, vas a seguir el atraso del envío A-17, comparar escenarios con Futuros, consultar la evidencia en Agent X y registrar un correctivo con aprobación de otra cuenta. Usá un sitio de prueba y los datos sintéticos de la app.

Abrí la versión HTML ilustrada en un navegador desde tu copia local. [Español](tutorial.html#es) · [English](tutorial.html#en)

## Versiones disponibles

Estado registrado al **8 de diciembre de 2026**. [Evidencia de entrega](../specs/010-release/tests.md)

| Entorno | Qué se verificó |
| --- | --- |
| **Forge staging 3.7.0** | Un sitio Jira independiente confirmó la carga de 120 ítems, los tres escenarios con 4.000 muestras, la cita de Agent X, la aprobación por otra cuenta y un único correctivo. |
| **Forge producción 3.0.0** | El código del ensayo quedó publicado. El enlace de Jira abrió la ficha, los tres permisos y el selector del sitio desde la cuenta administradora independiente. Usá un sitio de prueba dedicado a una primera instalación para completar el proceso por enlace. |

## 1. Instalá la app en Jira

1. Con una cuenta **administradora del sitio Jira**, abrí el enlace de distribución de **Control Tower X** que te entregó el responsable de la demo.
2. En la ficha de Atlassian, revisá el nombre de la app, los permisos de la versión que estás instalando y el aviso de privacidad. Elegí **Get app** y seleccioná un sitio Jira Cloud de prueba dedicado a una primera instalación de Control Tower X. Confirmá la instalación para **Jira** y abrí el espacio de prueba.
3. Si ya hay una instalación de una versión mayor anterior, su administrador debe revisar y autorizar la actualización para que reciba los permisos nuevos. En el candidato **3.0.0**, `report:personal-data` se suma a `read:jira-work` y `write:jira-work`. La app usa el permiso nuevo para reportar a Atlassian los identificadores de cuenta almacenados y sus fechas de obtención, y procesar las respuestas de privacidad. [Distribución de Forge](https://developer.atlassian.com/platform/forge/distribute-your-apps/#start-sharing-your-app) · [Actualizaciones de Forge](https://developer.atlassian.com/platform/forge/versions/) · [Aviso de privacidad](../PRIVACY.md)

![Ficha de Atlassian con el botón Get app, el aviso de privacidad y los permisos de Jira](tutorial-capturas/instalacion.jpg)

*Captura histórica de la ficha de producción 2.0.0.*

## 2. Prepará el espacio y cargá Patagonia

1. En Jira, creá un espacio de software **Kanban gestionado por el equipo**. Escribí **Patagonia Energy Development Demo** como nombre y reemplazá la clave sugerida por **`PED`**. Usá un espacio privado, vacío y dedicado a esta prueba. Agregá la cuenta revisora como **Lector** para que pueda ver los ítems. [Crear un espacio de Jira](https://support.atlassian.com/jira-software-cloud/docs/create-edit-and-delete-team-managed-projects/) · [Acceso y roles de Jira](https://support.atlassian.com/jira-software-cloud/docs/manage-how-people-access-your-team-managed-project/)
2. Verificá que la app pueda identificar el tipo de trabajo **Tarea** (**Task**) y que ese tipo permita editar resumen, descripción y etiquetas al crear. Dejá la fecha de vencimiento como opcional. Cualquier otro campo obligatorio debe tener valor predeterminado.
3. Con la cuenta que operará la demo, abrí `PED` en Jira y elegí **Control Tower X** desde la navegación del espacio. En staging, la pestaña puede mostrar **Control Tower X Entorno de ensayo**. Si no aparece entre las primeras pestañas, buscala en el menú de pestañas adicionales. **Resumen** es la vista propia de Jira. El panel de la app se abre desde **Control Tower X → Vista general**. La cuenta operadora necesita permisos Jira para ver el espacio, administrarlo y crear ítems. Si Jira o Forge pide consentimiento para acceder con tu cuenta, revisalo y autorizalo para continuar.
4. Abrí **Estado de la instalación → Datos de demostración → Ver plan de carga**. Confirmá que `PED` está dedicado a la demo y autorizá la creación de **120 ítems sintéticos**. Elegí **Cargar datos**. La carga establece el rol `ADMIN` de Control Tower X para la cuenta que la inició. [Perfil de evaluación](../specs/010-release/plan.md#perfil-de-evaluación)
5. Si ves **Guardando el modelo en Forge**, usá **Actualizar estado** hasta ver **Carga completa · 120 de 120 ítems vinculados**. Si la carga se interrumpe, consultá el estado y elegí **Reanudar carga** con la misma cuenta. Los vínculos se guardan por instalación.

### Qué se carga en Jira

La carga crea **120 tareas ficticias**, 20 por fase. Buscá el código `WP` en el título de la tarea o en **Explorar proyecto → Proyectos**. El código identifica el paquete de trabajo en la demo. Jira asigna su propia clave al crear cada ítem, por lo que los números `PED` pueden variar entre sitios.

| Fase | Ejemplo de tarea | Qué representa |
| --- | --- | --- |
| Planificación | `[WP-001] Revisión de alcance` | Revisar qué trabajo incluye el plan. |
| Permisos y accesos | `[WP-022] Validación documental` | Comprobar la documentación necesaria para gestionar el acceso. |
| Suministro | `[WP-048] Recepción del kit A-17` | Recibir el kit que necesita el montaje. |
| Montaje | `[WP-064] Montaje con EQ-017` | Realizar el montaje con el equipo de izaje `EQ-017`. |
| Comisionado | `[WP-083] Comisionado posterior al montaje` | Preparar la puesta en servicio después del montaje. |
| Entrega | `[WP-120] Hito de entrega del proyecto` | Marcar la entrega final tras el trabajo asociado. |

La app también carga catálogos de **80 activos** y **15 contratistas** en Forge SQL. Podés consultarlos en **Explorar proyecto → Activos** y **Explorar proyecto → Contratistas**. En la demo verificada, el correctivo `PED-121` se agregó después de las 120 tareas iniciales. [Datos de prueba de Patagonia](../specs/002-data-model/tests.md#ct002-03) · [Prueba del correctivo](../specs/010-release/tests.md#instalación-y-primer-acceso-en-el-sitio-independiente-del-8-de-diciembre-de-2026)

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

En **Vista general** vas a ver la fecha de corte, las alertas prioritarias, los indicadores del proyecto y el estado de las fuentes.

1. Abrí **Vista general**, buscá **Demora del suministro A-17** y seleccioná **Ver cadena de impacto**. Si estás en el detalle de **Logística**, volvés al panel con **Vista general** en la barra superior de la app. Desde una tarea de Jira, volvé al espacio `PED` y abrí **Control Tower X → Vista general**.
2. Seguí los enlaces desde la recepción **WP-048** hasta el equipo de izaje **EQ-017**, la tarea de montaje **WP-064** y el comisionado **WP-083**. Si se demora la recepción del kit, el montaje puede quedar a la espera y mover la puesta en servicio. Las claves Jira se consultan en la instalación actual.
3. Elegí **Abrir A-17 en Logística** para ver el envío. También podés llegar desde **Explorar proyecto → Logística** y buscar `A-17`. [Prueba de la cadena A-17](../specs/003-dashboard/tests.md)

![Cadena A-17 con el equipo EQ-017, los enlaces PED-48, PED-64 y PED-83 y el insumo de 15 días para Futuros](tutorial-capturas/vista-general.jpg)

*Cadena de impacto del envío de prueba A-17 en Vista general.*

### Cómo leer el detalle de Logística

![Detalle de A-17 en Logística con las dos fechas estimadas, la cantidad, el contratista, el equipo y la fase de Suministro](tutorial-capturas/logistica-a17.png)

*El envío A-17 lleva un kit para el equipo EQ-017 en Planta Horizonte. El detalle muestra al Contratista sintético 03 como proveedor principal.*

- **ETA original** es la fecha estimada de llegada del plan base, el **28 de noviembre de 2026**. **ETA vigente** es la estimación actualizada, el **13 de diciembre de 2026**. Entre ambas hay **15 días corridos**. **Estado al corte · Riesgo por cambio de ETA** señala ese corrimiento y **Arribo observado · Sin dato** indica que al corte aún no hay una fecha de llegada registrada.
- **Cantidad**, **Activo asociado**, **Área de recepción** y **Fase de recepción** ubican el envío. En la captura corresponden a **1 KIT**, **EQ-017**, **Planta Horizonte** y **Suministro**. En **Referencias vinculadas**, abrí **Trabajo WP-048** para seguir la recepción dentro de la app o **Jira PED-48 · WP-048** para ver la misma tarea en Jira. Los paquetes `WP-064` y `WP-083` enlazan con el montaje y el comisionado.
- El **corte del 24 de noviembre de 2026** identifica el estado de los datos usado en la demo. Futuros toma una copia fija de esos datos, llamada **snapshot**, para calcular las corridas. En S1 aplica los 15 días sobre la ETA original una sola vez.
- S2 conserva el atraso del proveedor principal y simula un kit equivalente de **CON-08**. La alternativa usa una ETA **5 días después de la original**. El modelo toma la primera llegada de cada muestra e incluye un compromiso hipotético de **USD 60.000** en el costo de S2. [Supuestos del motor Futuros](../specs/005-futuros-engine/plan.md)

## 5. Compará las corridas en Futuros

Desde cualquier vista de la app, abrí **Futuros**. Un escenario es una versión del plan. Una corrida lo simula muchas veces con distintas duraciones de tareas y entregas, respeta las dependencias del proyecto y estima plazo, costo y esperas. En **Escenarios publicados → Escenario** podés elegir entre las cinco opciones de la demo.

| Escenario | Qué cambia |
| --- | --- |
| **S0 · Plan base** | Mantiene las fechas y los recursos del plan original. |
| **S1 · Retraso de suministro A-17** | Agrega 15 días corridos a la ETA original del kit. |
| **S2 · Mitigación de suministro A-17** | Simula el atraso de S1 con la opción de usar un kit equivalente de `CON-08`. |
| **S3 · Mantenimiento extendido** | Extiende el mantenimiento del equipo `EQ-017` hasta el día 12 del modelo. |
| **S4 · Capacidad reducida de cuadrilla** | Reduce la capacidad de trabajo de `CR-01` durante una ventana acotada. |

1. Como A con `PLANNER`, abrí **Futuros**. Escribí **4000** en **Muestras** y usá la **Semilla compartida** `00000000000000000000000020261125`. La semilla fija el punto de partida de los sorteos de la simulación para que las corridas se puedan reproducir y comparar. Tiene 32 caracteres hexadecimales en minúscula.
2. Seleccioná **Ejecutar S0, S1 y S2** para repetir la comparación del atraso y la mitigación. Para calcular S3 o S4, elegilo en **Escenario** y pulsá **Ejecutar escenario**. Esperá **Resultado publicado** y usá **Actualizar corridas activas** si querés comprobar el estado.
3. En **Comparar corridas**, elegí la corrida de S0 como base y las de S1 y S2 como alternativas. Pulsá **Comparar resultados**. Contrastá plazo y costo P80, objetivos, cobertura y el efecto de la alternativa. Abrí una corrida para ver su fecha de corte, modelo, semilla y huella del resultado. [Corridas verificadas y metodología](../specs/005-futuros-engine/tests.md)

Si ordenás 100 resultados simulados de menor a mayor, **P80** es el valor cercano a la posición 80. Futuros lo calcula por separado para el plazo y el costo.

![Corrida S2 publicada con 4.000 muestras, plazo P80 de 30 días y costo P80 de USD 46.177.500](tutorial-capturas/futuros.jpg)

*Resultado de S2 en el sitio de desarrollo. El plazo P80 corresponde a 30 días a partir del corte.*

### Ejemplo · Probá un atraso de 10 días

El editor permite poner nombre a una variante del plan base y elegir el atraso de A-17.

1. Con el rol `PLANNER`, elegí **S0 · Plan base** en **Escenario** y pulsá **Clonar S0**.
2. En **Nombre del escenario**, escribí **A-17 con atraso de 10 días**. En **Atraso de A-17 en días corridos**, ingresá **10**. El editor admite números enteros de **0 a 365** días.
3. Pulsá **Publicar revisión**. Verificá que esté seleccionada la variante recién publicada y conservá **4000** muestras y la misma semilla que usaste para S0. Pulsá **Ejecutar escenario** para obtener su resultado.
4. Cuando se publique la corrida, comparala con S0 usando **Comparar corridas**. El corte, el modelo, la semilla y la cantidad de muestras deben coincidir para calcular diferencias emparejadas. Cada revisión publicada conserva sus propios resultados. [Pruebas del editor y comparador](../specs/006-futuros-ui/tests.md)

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
