# SDD-010 · Release y hackathon · tareas

<img src="../../docs/branding/control-tower-x-logo.png" alt="Control Tower X" width="240">

Cada tarea entrega código y evidencia en la etapa de implementación. Mantener las tareas pendientes hasta demostrar los criterios.

### T010-01 · Candidato y reglas

- Dependencia. Dependencias declaradas del spec.
- Entrega. Preparar checklist de entrega, resumen de cambios y matriz de riesgos.
- Verificación. Ejecutar [CT010-01](tests.md#ct010-01) y guardar evidencia de [AC010-01](acceptance.md#ac010-01).
- Estado. El candidato `aaf218e` pasó 179 pruebas en local y en CI. Forge publicó staging **3.7.0** y se verificó el recorrido completo en una instalación Jira independiente. [Evidencia del ensayo](tests.md#instalación-y-primer-acceso-en-el-sitio-independiente-del-8-de-diciembre-de-2026)

### T010-02 · Instalación como jurado

- Dependencia. Revisar salida de `T010-01`.
- Entrega. Ensayar en sitio comparable, corregir accesos y documentar las instrucciones verificadas.
- Verificación. Ejecutar [CT010-02](tests.md#ct010-02) y guardar evidencia de [AC010-02](acceptance.md#ac010-02).
- Estado. En staging **3.7.0**, una instalación independiente confirmó 120 ítems, Futuros, Agent X, la aprobación humana y un único correctivo. El proyecto de control confirmó el alcance de `PED`. El enlace de producción abrió la ficha y el selector desde la cuenta administradora del sitio independiente. Una instalación nueva por enlace requiere un sitio de prueba sin la app. [Evidencia del ensayo](tests.md#instalación-y-primer-acceso-en-el-sitio-independiente-del-8-de-diciembre-de-2026) · [Tutorial ilustrado](../../docs/tutorial.md)

### T010-03 · Ensayo y evidencia

- Dependencia. Revisar salida de `T010-02`.
- Entrega. Cronometrar dos ensayos, capturar evidencias y producir el vídeo y las instrucciones.
- Verificación. Ejecutar [CT010-03](tests.md#ct010-03) y guardar evidencia de [AC010-03](acceptance.md#ac010-03).
- Estado. Guion e instrucciones en inglés preparados. Staging verificó el recorrido de dos cuentas hasta la creación de `PED-121` con evidencia de A-17 y S2. Quedan pendientes dos recorridos cronometrados y el video real.

### T010-04 · Liberación y entrega

- Dependencia. Revisar salida de `T010-03`.
- Entrega. Publicar únicamente con autorización aplicable. Revisar el acceso de jurado y los campos del portal antes de enviar.
- Verificación. Ejecutar [CT010-04](tests.md#ct010-04) y guardar evidencia de [AC010-04](acceptance.md#ac010-04).
- Estado. Forge publicó producción **3.0.0** y el enlace vigente para Jira abrió la ficha y el selector del sitio con los permisos esperados. La política de privacidad y el canal de soporte están accesibles. Quedan pendientes la instalación por enlace en un sitio de prueba sin la app y la confirmación del envío al portal. [Publicación de producción](tests.md#producción-300-y-enlace-de-jira) · [Ensayo de privacidad](tests.md#ensayo-de-privacidad-del-1-de-diciembre-de-2026)

[Plan](plan.md) · [Plantilla de tarea](../../docs/templates/TASK.md).
