# SDD-010 · Release y hackathon · tareas

Cada tarea entrega código y evidencia en la etapa de implementación. Mantener las tareas pendientes hasta demostrar los criterios.

### T010-01 · Candidato y reglas

- Dependencia. Dependencias declaradas del spec.
- Entrega. Preparar checklist de entrega, resumen de cambios y matriz de riesgos.
- Verificación. Ejecutar [CT010-01](tests.md#ct010-01) y guardar evidencia de [AC010-01](acceptance.md#ac010-01).
- Estado. El candidato `4553563` pasó 173 pruebas en local y en CI, y Forge lo publicó como staging **3.0.0**. Producción sigue en **2.0.0**, con el recorrido de aprobación y creación verificado en Forge development y los fallos controlados verificados en staging.

### T010-02 · Instalación como jurado

- Dependencia. Revisar salida de `T010-01`.
- Entrega. Ensayar en sitio comparable, corregir accesos y documentar las instrucciones verificadas.
- Verificación. Ejecutar [CT010-02](tests.md#ct010-02) y guardar evidencia de [AC010-02](acceptance.md#ac010-02).
- Estado. QA recibió Forge staging **3.0.0** con el nuevo permiso. Forge SQL confirmó la migración y Jira conservó los 120 ítems de PED. El ensayo anterior sin Rovo verificó S2, la aprobación por otra cuenta y el rechazo de escritura tras revocar el permiso. Quedan pendientes el recorrido con Rovo habilitado, la comprobación del proyecto de control y la validación del enlace para el jurado. [Tutorial ilustrado](../../docs/tutorial.md)

### T010-03 · Ensayo y evidencia

- Dependencia. Revisar salida de `T010-02`.
- Entrega. Cronometrar dos ensayos, capturar evidencias y producir el vídeo y las instrucciones.
- Verificación. Ejecutar [CT010-03](tests.md#ct010-03) y guardar evidencia de [AC010-03](acceptance.md#ac010-03).
- Estado. Guion e instrucciones en inglés preparados. Aprobación, creación y restricción por cuenta verificadas en development. Quedan pendientes dos recorridos cronometrados y el video real.

### T010-04 · Liberación y entrega

- Dependencia. Revisar salida de `T010-03`.
- Entrega. Publicar únicamente con autorización aplicable. Revisar el acceso de jurado y los campos del portal antes de enviar.
- Verificación. Ejecutar [CT010-04](tests.md#ct010-04) y guardar evidencia de [AC010-04](acceptance.md#ac010-04).
- Estado. Forge publicó producción **2.0.0** y se verificó que su enlace para Jira abre la ficha de instalación. La política de privacidad y el canal de soporte están publicados. La API de privacidad respondió `closed` al ensayo con la cuenta sintética de Atlassian. Staging **3.2.0** contiene el candidato limpio. Quedan pendientes la instalación independiente con Rovo, la promoción a producción y el envío del proyecto. [Ensayo de privacidad](tests.md#ensayo-de-privacidad-del-1-de-diciembre-de-2026)

[Plan](plan.md) · [Plantilla de tarea](../../docs/templates/TASK.md).
