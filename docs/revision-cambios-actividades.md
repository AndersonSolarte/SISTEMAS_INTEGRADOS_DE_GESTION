# Revisión de modificaciones de actividades

## Funcionamiento

La edición de una actividad existente desde un administrador guarda una propuesta en `pei_action_item_changes`. No reemplaza el registro oficial, no modifica su versión ni sincroniza el borrador con Drive. La actividad del líder permanece igual hasta que Planeación y Efectividad aprueba.

Las tarjetas y la tabla de planes muestran una etiqueta ámbar con el número de actividades pendientes de revisión, solo para Administrador y Planeación. El contador se consulta agrupado exclusivamente para los planes listados y desaparece al no quedar solicitudes pendientes. Un punto pulsa suavemente respetando la preferencia de movimiento reducido; el texto se mantiene legible y fijo. Al guardar o aprobar desde el editor se recarga el listado para actualizar el contador.

El listado visible se actualiza también al regresar del editor, al recuperar el foco de la pestaña y cada 30 segundos. La consulta no admite caché. La actualización periódica se detiene mientras el editor está abierto, la pestaña está oculta o el usuario no tiene uno de los roles de revisión; no reinicia formularios ni modifica actividades. Si falla la conexión, conserva la última lista y reintenta en la siguiente actualización.

La barra del listado combina búsqueda por palabra clave, filtro de estado y vista de tarjetas/tabla. Incluye todos los estados del flujo, retroalimentación pendiente y dependencias sin plan creado. La retroalimentación es una condición independiente: un plan en ejecución o seguimiento también puede tener propuestas pendientes. Los contadores corresponden solo a las dependencias de la vigencia seleccionada, antes de aplicar la búsqueda; el resultado combina ambos filtros y se actualiza al aprobar propuestas. «Limpiar filtros» restaura búsqueda y estado sin cambiar la vista.

Administrador y Planeación pueden guardar nuevas revisiones de una propuesta pendiente desde el mismo formulario. La pantalla conserva el formulario editable original. La evidencia enviada por correo contiene los valores anteriores y nuevos; el historial y los autores se conservan internamente. Solo `planeacion_efectividad` puede aprobar. La edición directa de Planeación sin una propuesta pendiente conserva el comportamiento anterior.

«Modificar propuesta» inserta el formulario editable original dentro de esa revisión, con sus mismos controles. Encima de cada campo modificado, Planeación ve el valor anterior como texto con una etiqueta pastel; la propuesta está en la casilla editable inmediatamente debajo. Los indicadores y metas conservan su formulario y muestran cada valor anterior encima de su propio control. No hay un listado separado de comparaciones. Cada actividad pendiente tiene su propia tarjeta; se pueden revisar varias en el mismo panel. No se muestra el historial completo.

Desde Planeación, «Guardar y aprobar versión definitiva» guarda la revisión y solicita inmediatamente su aprobación con el número de revisión recién guardado. Si no se editó ningún campo, aprueba la revisión que se abrió. La publicación sigue siendo transaccional y valida conflictos. Si falla la aprobación después del guardado, la propuesta permanece pendiente y la pantalla lo advierte. Los administradores siguen guardando propuestas sin publicarlas.

El formulario envía únicamente los campos realmente editados. Comas, espacios iniciales/finales y espacios repetidos se conservan y generan revisión cuando cambian. Guardar sin diferencias no genera aviso. Las notificaciones y los correos detallan los campos cambiados en ese guardado; la comparación acumulada con la actividad oficial se conserva internamente para validar la aprobación. Los campos almacenados también mediante un alias no se duplican en el reporte.

Cada guardado y aprobación genera notificaciones exclusivamente para cuentas activas de Planeación y Efectividad y envía una evidencia al buzón `planeacionestrategica@unicesmag.edu.co`, sin CC ni BCC. Incluye actor, plan, vigencia, código de actividad y valores modificados. Los correos de una propuesta comparten asunto y referencias de hilo. Si no se confirma el envío, la pantalla advierte que la revisión está guardada pero el correo no está confirmado.

Al aprobar, la actualización oficial, su versión histórica, la aprobación y las notificaciones se guardan en la misma transacción. El líder recibe una notificación solamente cuando se publica un cambio real. Después del commit se solicita la actualización del repositorio y del Excel oficial. Los historiales de seguimiento, evidencias, observaciones y procedencia no son editables mediante la propuesta.

Después de aprobar, cada administrador activo que participó como proponente en esa solicitud recibe un correo individual con plan, vigencia, actividad y valores definitivos de los campos revisados. Se compara su última propuesta con la versión publicada para indicar si fue aceptada o ajustada por Planeación. No se envían copias a otros administradores ni al líder. Este correo es independiente de la evidencia institucional y se envía después de confirmar la transacción; un fallo de entrega no revierte la publicación y se informa en la respuesta.

## Concurrencia y trazabilidad

- Cada guardado exige la revisión de propuesta que el formulario estaba editando. Una revisión obsoleta recibe HTTP 409.
- La aprobación comprueba la versión oficial y cada campo que va a sustituir. No sobrescribe cambios concurrentes ni publica dos veces una aprobación.
- Si la actividad oficial cambió por otra operación, Planeación debe guardar una nueva revisión para reconstruir la comparación con la versión vigente y revisarla antes de aprobar. El historial conserva la base anterior.
- Una propuesta nueva después de una aprobación inicia otro registro; el historial aprobado permanece disponible.
- Un líder u otro rol no puede consultar, editar ni aprobar las propuestas pendientes mediante estos endpoints.

## Esquema y despliegue

`StrategicActionItemChange` forma parte del registro de modelos de Planeación. El procedimiento existente `syncStrategicPlanningModels`, ejecutado por las migraciones y el arranque, crea la tabla y su índice único de propuesta pendiente por actividad. La tabla no sustituye ni elimina actividades existentes.

El despliegue en producción corresponde exclusivamente al usuario. El asistente no ejecuta comandos en ese servidor.

## Validación

Las pruebas `actionItemChangePolicy.test.js` y `actionItemChangeController.test.js` verifican permisos, conflictos, separación entre propuesta y publicación y ausencia de sincronización prematura. `actionItemChangeLocal.test.js`, habilitada con `RUN_ACTIVITY_CHANGE_DB_TESTS=1`, usa PostgreSQL exclusivamente local, revierte todas sus cuentas/planes/actividades de prueba y simula el correo. Cubre revisiones alternadas, aprobación, rollback ante un error, conservación de seguimiento y reconstrucción de la comparación.

`ActionItemChangeReviewPanel.test.jsx` comprueba campos editables, permisos de aprobación, comparación por campo y listado de varias actividades pendientes sin historiales completos. No se realizan envíos reales de correo ni operaciones en Drive durante estas pruebas.
