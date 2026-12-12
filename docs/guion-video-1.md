# Guion video 1 · Presentación de Control Tower X

<img src="branding/control-tower-x-logo.png" alt="Control Tower X" width="240">

**Duración objetivo del corte final** · 4 minutos y 50 segundos. **Formato** · Grabación de Control Tower X funcionando dentro de Jira, con voz en español y texto en inglés por escena para preparar los subtítulos. El tiempo de cada bloque incluye los clics y las pausas. Las instrucciones de pantalla quedan fuera de la locución. [Reglas de Codegeist](https://codegeist2026.devpost.com/rules)

La demo recorre dos ejemplos del proyecto ficticio Patagonia. En el primero, un atraso de **A-17** afecta el montaje y se evalúa a **CON-08** como proveedor alternativo. En el segundo, el planificador crea su propia variante con **10 días de atraso** y la compara con el plan base.

## Antes de grabar

1. **Dejá lista la sesión de planificación.** Abrí el Jira de ensayo y entrá a **Patagonia Energy Development Demo (`PED`)**. La cuenta A necesita el rol `PLANNER` de Control Tower X y permiso para crear ítems de Jira si vas a grabar una creación. Dejá la primera toma en la navegación del proyecto, con la pestaña **Control Tower X** a la vista. En staging puede figurar como **Control Tower X Entorno de ensayo**.
2. **Prepará las corridas del primer ejemplo.** En **Futuros**, usá **4.000 muestras** y la **Semilla compartida** `00000000000000000000000020261125`. Publicá los resultados con **Ejecutar S0, S1 y S2** y verificá que el comparador los acepte. Guardá el enlace de la corrida S2 y comprobá que la respuesta de Agent X abra una cita a esa misma corrida.
3. **Grabá la variante de 10 días en dos tomas.** La primera muestra el formulario, la publicación y el clic de ejecución. La segunda muestra el resultado real de esa misma variante. Si el cálculo tarda, recortá la espera entre tomas y dejá que se vea el nombre de la variante en las dos.
4. **Dejá lista la sesión revisora.** Abrí un perfil de navegador separado para la cuenta B, que debe tener acceso al proyecto y el rol `APPROVER`. Hacé la vinculación de la cuenta antes de grabar. Podés cerrar con el historial de una propuesta aplicada del ensayo. Si mostrás una acción nueva en pantalla, prepará una propuesta sintética distinta y compartí su enlace con B. [Configuración de las dos cuentas](tutorial.md#3-configurá-las-dos-cuentas)
5. **Encuadrá la aplicación.** Ajustá el zoom para que se lean el nombre de la vista y los campos que vas a señalar. En el cambio de sesión, usá rótulos **Planificador** y **Revisor**. Mantené fuera del encuadre correos, códigos de revisión y otras credenciales.

## 0:00–0:22 · Qué problema resuelve

**Abrí y mostrá.** Con el proyecto `PED` abierto en Jira, hacé clic en **Control Tower X → Vista general**. Dejá a la vista el nombre del proyecto, una tarjeta de avance y la alerta **Demora del suministro A-17**. Usá como rótulo inicial **Control Tower X · Control de proyectos de energía e infraestructura**.

**Decí**

> Cuando un repuesto llega tarde, logística conoce la nueva fecha, planificación necesita ajustar el cronograma y contratos necesita entender el costo. Control Tower X reúne esa información dentro de Jira. Ayuda a los equipos de energía e infraestructura a identificar el impacto, comparar respuestas y documentar una decisión.

**Subtítulos en inglés**

> When a part arrives late, logistics knows the new date, planners need to adjust the schedule, and the contracts team needs to understand the cost. Control Tower X brings that information together in Jira. It helps energy and infrastructure teams trace the impact, compare responses, and document a decision.

## 0:22–0:47 · Qué vas a demostrar y cómo se construyó

**Mostrá.** Señalá **Vista general**, **Futuros** y **Decisiones**. Dejá visible el proyecto y superponé **Patagonia · 120 tareas de demostración**. Cuando menciones el método de trabajo, podés insertar una toma breve del [plan maestro](../CONTROL_TOWER_X_MASTER_PLAN.md) o del [historial del repositorio](https://github.com/cristiancazon/codegeist-control-tower-x/commits/main/).

**Decí**

> Patagonia es un proyecto ficticio con ciento veinte tareas de Jira. Voy a evaluar un proveedor alternativo y probar un atraso propio. Desarrollé el cien por ciento de Control Tower X con vibe coding. Usé Codex para pasar de las especificaciones al código y verifiqué cada etapa con pruebas en Jira.

**Subtítulos en inglés**

> Patagonia is a fictional project with 120 Jira work items. I’ll evaluate an alternate supplier and test a delay of my own. I built 100 percent of Control Tower X using vibe coding. I used Codex to turn specifications into code and validated each stage through tests in Jira.

## 0:47–1:14 · Qué tecnologías usa

**Mostrá.** Mantené la app abierta y agregá cuatro rótulos sucesivos, en el orden de la voz. **Jira Cloud · Tareas y permisos** · **Atlassian Forge · App y ejecución** · **Forge SQL + Async Events · Datos y simulaciones** · **Rovo · Agent X**. Junto al segundo rótulo podés incluir **React + TypeScript · Node.js · Vite** en una línea aparte.

**Decí**

> Jira Cloud guarda las tareas y controla el acceso. Atlassian Forge aloja la app. Usamos React y TypeScript para la interfaz, Node.js para el servidor y Forge Bridge para conectarlos. Forge SQL guarda las corridas, y Async Events las pone en cola para procesarlas por lotes. Rovo ejecuta Agent X, que explica los resultados y cita su evidencia.

**Subtítulos en inglés**

> Jira Cloud stores work items and controls access. Atlassian Forge hosts the app. We use React and TypeScript for the interface, Node.js for the server, and Forge Bridge to connect them. Forge SQL stores runs, and Async Events queues them for batch processing. Rovo runs Agent X, which explains results and cites the evidence.

## 1:14–1:55 · Ejemplo 1. Del atraso de A-17 al proveedor alternativo

1. En **Vista general**, buscá **Demora del suministro A-17** y abrí **Ver cadena de impacto**. Señalá la recepción `WP-048`, el equipo de izaje `EQ-017`, el montaje `WP-064` y el comisionado `WP-083`. En esa toma, mové el puntero en el orden de las dependencias mientras hablás.
2. Pulsá **Abrir A-17 en Logística**. Encuadrá **ETA original**, **ETA vigente** y **Arribo observado**. Mostrá el cambio del **28/11/2026** al **13/12/2026**, y el corte del **24/11/2026**. Ambas fechas de llegada son estimaciones.
3. Bajá a **S2 · Hipótesis de proveedor alternativo**. Mostrá **+5 días** y **USD 60.000**. En **Referencias vinculadas**, hacé clic en **Proveedor alternativo en S2** y dejá visible **CON-08 · Contratista sintético 08**, con la especialidad **Suministro alternativo**.

**Decí**

> A-17 es el envío de un kit necesario para el montaje. Su llegada estimada pasó del veintiocho de noviembre al trece de diciembre, quince días después. Si el kit se atrasa, el equipo de izaje puede quedar esperando y mover el montaje y las pruebas de puesta en servicio. En S2 probamos un kit equivalente de CON-08, estimado cinco días después de la fecha original, con un compromiso hipotético de sesenta mil dólares.

**Subtítulos en inglés**

> A-17 is the shipment carrying a kit needed for installation. Its estimated arrival moved from November 28 to December 13, 15 days later. The delay can leave lifting equipment idle and push back installation and commissioning tests. In S2 we model an equivalent kit from CON-08, estimated five days after the original arrival date, with a hypothetical commitment of 60,000 dollars.

## 1:55–2:43 · Ejemplo 1. Compará las tres respuestas en Futuros

1. Hacé clic en **Futuros**. Mostrá **Muestras** y **Semilla compartida** con los valores preparados. Usá las corridas publicadas del ensayo para mantener el ritmo de la grabación.
2. En **Comparar corridas**, seleccioná **S0** como **Corrida base**, **S1** como **Primera alternativa** y **S2** como **Segunda alternativa**. Pulsá **Comparar resultados**. Señalá primero los tres plazos P80 y después el costo P80 y el cumplimiento conjunto de S2.
3. Dejá la comparación quieta unos segundos. Si la mostrás con un acercamiento, conservá visibles los nombres de los escenarios y sus unidades. El compromiso de USD 60.000 es un supuesto del proveedor alternativo. El costo P80 de la tabla corresponde al proyecto completo.

| Escenario | Supuesto | Plazo P80 desde el corte | Costo total P80 | Cumple ambos objetivos |
| --- | --- | ---: | ---: | ---: |
| **S0** | Plan base | 26 días | USD 46.065.000 | 100 % |
| **S1** | A-17 se atrasa 15 días | 40 días | USD 46.232.500 | 0 % |
| **S2** | S1 con la opción de CON-08 | 30 días | USD 46.177.500 | 93,48 % |

En la corrida verificada, los objetivos fueron **hasta 30 días** y **hasta USD 46.195.000**. Usá la tabla como referencia de grabación y cotejala con la pantalla. [Resultados publicados](../specs/005-futuros-engine/tests.md#resultados-en-jira-development-del-26-de-noviembre-de-2026)

**Decí**

> Futuros usa simulación Monte Carlo. Prueba cada plan con cuatro mil muestras, variando duraciones y entregas. S0 es el plan base. S1 espera el envío demorado. S2 toma, en cada muestra, la primera llegada entre el proveedor principal y la alternativa. Si ordenamos cien resultados de menor a mayor, P80 es el valor cercano al lugar ochenta. El plazo P80 pasa de veintiséis a cuarenta días con el atraso y baja a treinta con CON-08. En S2, el noventa y tres coma cuarenta y ocho por ciento de las muestras cumple los objetivos de plazo y costo.

**Subtítulos en inglés**

> Futuros uses Monte Carlo simulation. It tests each plan with 4,000 samples, varying task durations and deliveries. S0 is the baseline. S1 waits for the delayed shipment. In each sample, S2 uses whichever delivery arrives first. If we sort 100 results from lowest to highest, P80 is the value near position 80. The P80 schedule goes from 26 to 40 days with the delay and falls to 30 with CON-08. In S2, 93.48 percent of samples meet both schedule and cost targets.

## 2:43–3:26 · Ejemplo 2. Probá un atraso propio de 10 días

1. Volvé al selector **Escenario**, elegí **S0 · Plan base** y pulsá **Clonar S0**.
2. Completá **Nombre del escenario** con **A-17 con atraso de 10 días**. En **Atraso de A-17 en días corridos**, escribí **10**. Dejá el campo visible antes de pulsar **Publicar revisión**.
3. Con la variante seleccionada, mantené las **4.000 muestras** y la misma **Semilla compartida**. Pulsá **Ejecutar escenario**. Mostrá el estado inicial y cortá hasta **Resultado publicado** de esa corrida.
4. En **Comparar corridas**, elegí **S0** como base, la variante de **10 días** como primera alternativa y **Sin segunda alternativa** en el tercer selector si conservó un valor. Pulsá **Comparar resultados**. Mostrá el plazo y costo de la variante calculada. Las dos corridas deben usar el mismo corte, modelo, semilla y cantidad de muestras.

**Decí**

> Ahora planteo otra pregunta. ¿Qué pasaría si el mismo envío se atrasara diez días? Clono el plan base, le pongo un nombre a la variante y escribo diez días de atraso. Publico esa revisión y la ejecuto con los mismos datos y parámetros del plan base. Comparo las dos corridas para ver qué cambió en el plazo y en el costo cuando cambié esa única condición.

**Subtítulos en inglés**

> Now I’ll ask a different question. What if the same shipment were ten days late? I clone the baseline, name my variant, and enter a ten-day delay. I publish that revision and run it with the same baseline data and settings. Then I compare both runs to see what changed in schedule and cost when I changed that one assumption.

## 3:26–3:51 · Agent X explica el resultado y muestra su fuente

**Abrí y mostrá.** Volvé al resultado publicado de **S2** y abrí **Consultar a Agent X → Abrir Agent X**. Usá la consulta preparada. Podés pedir **«Explicá el plazo P80 y el cumplimiento conjunto de esta corrida S2. Citá el resultado publicado.»** Mostrá la respuesta y abrí una cita a la corrida. Si el acceso directo falla, elegí **Copiar consulta** y pegala en **Rovo Chat**, con **Agent X** seleccionado. Conservá el contexto o el ID de la corrida cuando uses tu propia pregunta.

**Decí**

> Desde el resultado de S2 puedo preguntarle a Agent X qué significa para el proyecto. El agente lee la evidencia disponible para mi cuenta, explica la estimación y deja una cita. Al abrirla, cualquiera con acceso puede comprobar de qué corrida salieron los números.

**Subtítulos en inglés**

> From the S2 result, I can ask Agent X what it means for the project. The agent reads evidence my account can access, explains the estimate, and cites its source. Anyone with access can open the citation and check which run produced those numbers.

## 3:51–4:35 · De la simulación a una decisión aprobada

1. **Sesión A · Planificador.** Desde la corrida de **S2**, hacé clic en **Preparar propuesta**. Mostrá el resumen, el destino `PED` y la referencia a S2. Si grabás un caso nuevo, usá un correctivo como **Validar la ventana de recepción e izaje de A-17**. Elegí **Enviar para aprobación** y pasá a la cuenta B con el enlace de esa propuesta abierta.
2. **Sesión B · Revisor.** Mostrá que está pendiente, la revisión y la huella que identifica el contenido. En **Motivo de aprobación o rechazo**, escribí **Verifiqué la evidencia de S2 y el destino PED**. Pulsá **Aprobar propuesta**.
3. **Sesión A · Planificador.** Elegí **Actualizar propuesta → Preparar creación en Jira** y pulsá una vez **Confirmar creación de incidencia**. Cuando aparezca **Incidencia confirmada en Jira**, abrí el vínculo. Mostrá la clave asignada por Jira y la referencia a S2 en el ítem.
4. **Si mostrás el caso ya aplicado**, usá el historial de aprobación y el vínculo al correctivo existente **PED-121** del ensayo independiente. Grabá ese tramo como una revisión de la evidencia y leé la locución en pasado. Si una nueva creación queda en conciliación, comprobá el estado con **Buscar incidencia en Jira** antes de cualquier reintento. [Evidencia del ensayo con dos cuentas](../specs/010-release/tests.md#instalación-y-primer-acceso-en-el-sitio-independiente-del-8-de-diciembre-de-2026)

**Decí**

> Para llevar la alternativa a la práctica, el planificador prepara una propuesta desde S2. Otra persona revisa la evidencia y aprueba esa revisión desde su cuenta. Después, el planificador confirma la creación. Jira registra la tarea correctiva y conserva el vínculo con la simulación que respaldó la decisión.

**Subtítulos en inglés**

> To put the alternative into practice, the planner prepares a proposal from S2. A different person reviews the evidence and approves that revision from their own account. The planner then confirms creation. Jira records the corrective work item and keeps the link to the simulation behind the decision.

## 4:35–4:50 · Cierre

**Mostrá.** Volvé a **Vista general** y terminá con el nombre visible. Podés cerrar con una placa que diga **Control Tower X · Demo Patagonia** y el enlace del repositorio. Dejá el enlace en pantalla el tiempo suficiente para leerlo.

**Decí**

> Con Control Tower X, el equipo puede seguir el impacto de una demora, probar una respuesta y dejar en Jira la decisión aprobada junto con su evidencia.

**Subtítulos en inglés**

> With Control Tower X, teams can trace the impact of a delay, test a response, and record the approved decision and its evidence in Jira.

## Revisión antes de exportar

- Confirmá que se leen el cambio de ETA de A-17, la ficha de CON-08, los tres resultados P80 y el campo de 10 días de la variante.
- Comprobá que el resultado propio corresponde a la variante publicada, que la cita de Agent X abre S2 y que el correctivo mostrado corresponde a la propuesta aprobada.
- Dividí el texto inglés de cada escena en subtítulos breves y sincronizalos con la voz. Revisá el corte completo con audio y subtítulos. Si lo usás para Codegeist, mantenelo por debajo de cinco minutos y comprobá que la versión subida a YouTube sea pública. [Reglas de Codegeist](https://codegeist2026.devpost.com/rules)

[Tutorial ilustrado](tutorial.html#es) · [Arquitectura de Control Tower X](architecture/ARQUITECTURA.md) · [Recorrido de evaluación](../specs/010-release/submission.md)
