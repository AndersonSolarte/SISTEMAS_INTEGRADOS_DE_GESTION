# Proyección automática de planes de acción entre vigencias

## Alcance

El trabajador del backend se inicia después de sincronizar los modelos de
planeación. Al guardar una actividad, inicia la proyección inmediatamente después
del commit real de la transacción, con una agrupación breve de 250 ms. No espera
al ciclo periódico. Como respaldo, cada 30 segundos revisa los planes en ejecución,
seguimiento o cierre del año calendario actual en Colombia. Proyecta hacia el
año inmediatamente siguiente del mismo PED activo, sin recorrer anticipadamente
las demás vigencias. El PED debe tener configurada la vigencia destino, como lo
hace la configuración habitual del PED. Los años inactivos, archivados o cerrados
y los planes destino cerrados no se modifican.

No se requiere ninguna acción del usuario para iniciar el traslado. La revisión
de incorporaciones a planes oficiales conserva sus permisos de aprobación.
El primer ciclo también incorpora las
actividades existentes del año actual que todavía falten en el siguiente.

## Protección de la información

- Los planes ya existentes no cambian de responsable, estado, metadatos ni flujo.
- Si falta el plan, se crea en convocatoria con el esquema vigente del PED, sin
  acta, firmas, aprobación ni habilitación de ejecución. Se respeta el líder anual
  configurado; si no existe, se utiliza el líder activo del plan origen.
- Una coincidencia completa de formulación se conserva intacta. Sus claves y
  códigos internos no se utilizan como identidad entre años; los indicadores se
  comparan sin su prefijo anual y los códigos de las copias se asignan mediante
  el generador institucional del destino.
- Las dependencias históricas con código descriptivo `DEP-…`, sin un `Rxx`
  configurado, también se proyectan. Solo para la copia anual, se genera un
  código `año-DEP-…-consecutivo`, sin inventar códigos oficiales ni renumerar el
  origen. Las dependencias con `Rxx` conservan su formato institucional.
- Las fechas estructuradas se desplazan un año, conservando los intervalos que
  cruzan entre años; el 29 de febrero se
  ajusta al 28 cuando corresponde. Los años escritos dentro de textos libres
  no se reemplazan automáticamente.
- Solo se copian los campos de formulación y los campos adicionales configurados
  en el esquema. No se copian avances, conceptos, evidencias, actas, notas,
  firmas, historial ni enlaces de escritura a planes de mejoramiento.
- `pei_annual_carry_forward` registra origen, destino y huellas de contenido.
  Repetir el ciclo no duplica la misma versión. Esta tabla es nueva; no requiere
  alterar las tablas de actividades o las vigencias existentes.
- Cada modificación de formulación del origen llega como una actividad nueva al
  destino, con código propio. No se sobrescriben copias anteriores, aunque nadie
  las haya personalizado. Una versión con el mismo contenido se incorpora una
  sola vez. Los cambios del destino nunca se escriben en el origen.
- Eliminar en un año no borra registros de otro. Una versión eliminada en el
  destino no se recrea. Una versión nueva del origen sí puede agregarse. Un plan
  destino eliminado lógicamente no se recrea, salvo que se cree expresamente
  otro plan activo para esa dependencia y vigencia.
- Cada plan se procesa en una transacción, con bloqueo de concurrencia por
  vigencia destino y registro de auditoría. Un error revierte las escrituras de
  ese plan y se reintenta en el siguiente ciclo; los otros planes continúan.
- Las altas y cambios solicitan la actualización del repositorio a través de la
  cola habitual de Drive. No se envían invitaciones ni se publican actas.

## Cola persistente, cierre anual y revisión

`pei_annual_projection_jobs` guarda, dentro de la misma transacción de la
actividad, una instantánea de cada contenido distinto, sus campos configurados,
PED y vigencias de origen y destino. También registra los planes sin actividades.
Las versiones no se pierden por agrupar eventos rápidos, reiniciar el proceso o
procesar después de medianoche del cambio de año. El ciclo periódico recupera
tareas anteriores pendientes, sin depender del año que indique el reloj actual.
Los trabajos con una ejecución interrumpida recuperan su turno al vencer la
reserva de dos minutos. Cada traslado conserva su recibo para evitar duplicados
si el proceso se interrumpe después de insertar y antes de confirmar el trabajo.

Las instantáneas utilizan los campos del origen y del destino, incluidos los
alias de esquemas históricos. La activación de esta cola respeta los recibos de
la versión anterior y no vuelve a incorporar actividades ya trasladadas.

Cuando el destino sigue en convocatoria, formulación o ajustes, se agrega una
fila independiente automáticamente. Si pasó a revisión, aprobación o ejecución,
la incorporación queda en `pending_review`: todavía no se inserta en el plan.
Administración puede consultarla y solo Planeación y Efectividad puede aprobarla
o descartarla. La aprobación inserta la fila en la misma transacción que resuelve
la tarea; en ejecución se mantiene además la revisión habitual del líder, sin
copiar sus seguimientos anteriores. Una doble aprobación se rechaza con 409.
Descartar no borra actividades y no vuelve a proponer la misma versión.

Las revisiones trasladadas pueden compartir nombre y tener metas o indicadores
distintos. El editor comprueba su parentesco mediante los recibos persistidos,
sin confiar en banderas enviadas por el navegador, y permite editarlas. Sigue
rechazando un registro de formulación completamente idéntico y las actividades
manuales duplicadas que no pertenecen a esa familia.

La tabla de actividades registradas muestra una etiqueta temporal «Proviene de
2026» (o el año correspondiente) sobre el código de las copias automáticas que
aún no fueron modificadas en destino. Se calcula desde los recibos de traslado,
incluidas las copias anteriores a la incorporación de esta etiqueta; no se aplica
a coincidencias preexistentes que nunca se copiaron. Una edición de formulación
registra su revisión en `pei_annual_origin_reviews`, dentro de la misma transacción
de la actividad. Al retirar la etiqueta se conserva el historial de procedencia.
Abrir el editor, registrar avances u observaciones y las migraciones técnicas de
códigos no retiran la marca. Una edición revertida por error de guardado tampoco.

En Planes de Acción, el panel «Traslados entre vigencias» muestra colas, reintentos
y revisiones pendientes únicamente a Administración y Planeación y Efectividad.
Incluye la vista previa con las fechas del año destino y el motivo de pendientes
de configuración. No expone consultas ni errores internos de base de datos.
Consulta y revisión se ofrecen en `/annual-projections` y
`/annual-projections/:id/review`, con validación de roles en el backend.

## Operación y diagnóstico

`SIAC_ANNUAL_CARRY_FORWARD_ENABLED=false` permite detener el trabajador sin borrar
datos. Durante esa pausa se siguen guardando las instantáneas de las actividades
en la cola; al reactivar se procesan sin perder versiones intermedias. El valor
por defecto es habilitado. El intervalo se ajusta con
`SIAC_ANNUAL_CARRY_FORWARD_INTERVAL_MS` (mínimo 10 segundos, predeterminado 30000).

Los errores se registran con el prefijo `[Annual action plans]` o `[Annual queue]`.
Un líder inactivo, una dependencia deshabilitada o varios planes activos en un
mismo destino dejan el caso pendiente sin sobrescribir registros. Los reintentos
usan espera progresiva, hasta una hora, y no se descartan por agotar intentos.

`reconcileAnnualActionPlans({ dryRun: true })` proporciona conteos de diagnóstico
sin insertar planes, actividades, responsabilidades, auditorías ni recibos.
Es una función interna de soporte; no agrega pasos a los usuarios.

## Verificación local

Pruebas de contenido:

```powershell
node --test --experimental-test-isolation=none src/services/annualActionPlanContent.test.js
```

Prueba transaccional real, exclusivamente sobre PostgreSQL en loopback:

```powershell
$env:SIAC_TEST_LOCAL_ANNUAL='true'
node --test --experimental-test-isolation=none src/services/annualActionPlanService.integration.test.js
```

La prueba utiliza identificadores aislados y revierte sus datos al finalizar.
Solo sincroniza las tablas nuevas en la base local. No conecta a producción ni llama
a Drive. La activación en producción ocurre al desplegar manualmente el backend;
debe realizarse el respaldo habitual antes del despliegue.

La previsualización sobre los datos locales existentes se ejecuta con
`node src/scripts/previewAnnualActionPlans.js`. Compara las huellas de las tablas
antes y después y muestra únicamente conteos. No inicia el servidor ni el
trabajador, y rechaza conexiones a bases fuera de loopback.

## Validación de entrega

La prueba transaccional incluye un escenario de 60 planes en 2026 y 65 planes
preexistentes en 2027. Comprueba que los 65 permanecen intactos, incluidos los
cinco sin equivalente en 2026. Simula la medianoche de Colombia al iniciar 2027:
no aprueba los planes en convocatoria; cuando los 65 pasan a ejecución mediante
su flujo normal, se generan 65 planes en 2028 con sus 66 actividades de prueba.
Las valoraciones de 2027 quedan exclusivamente en 2027. Repetir el ciclo no
crea duplicados y no adelanta la proyección a 2029. Todo el escenario se revierte
al terminar; no se ejecuta en producción.

- Pruebas seleccionadas de proyección anual, seis versiones consecutivas,
  recuperación tras medianoche, compatibilidad con recibos previos, revisión de
  planes oficiales, duplicados por familia, permisos, reintentos, códigos,
  independencia del seguimiento y el panel de revisión.
- Compilación de producción del frontend y verificación de archivos públicos
  completadas correctamente.
- Comprobación HTTP local autenticada de bootstrap, listado de PED, listado de
  planes y detalle de un plan: HTTP 200, con el origen del navegador autorizado.
- El listado de tarjetas excluye `metadata.form_schema` mediante una proyección
  SQL de solo lectura. El detalle y las consultas completas conservan el esquema.
  En los datos locales revisados, la respuesta pasó de aproximadamente 36 MB a
  1,3 MB. Esto evita volver a transmitir el mismo esquema cientos de veces.

La nueva tabla se crea mediante el arranque/migración habitual de los modelos de
planeación. La sincronización comienza automáticamente después del inicio del
backend. No es necesario pulsar un botón de traslado ni modificar las vigencias
ya proyectadas. La entrega de código no sustituye el respaldo ni la verificación
manual posterior al despliegue que realiza el administrador del servidor.
