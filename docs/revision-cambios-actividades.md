# Revisión de modificaciones de actividades

## Funcionamiento

La edición de una actividad existente desde un administrador guarda una propuesta en `pei_action_item_changes`. No reemplaza el registro oficial, no modifica su versión ni sincroniza el borrador con Drive. La actividad del líder permanece igual hasta que Planeación y Efectividad aprueba.

Administrador y Planeación pueden guardar nuevas revisiones de una propuesta pendiente desde el mismo formulario. La pantalla conserva el formulario editable original. La evidencia enviada por correo contiene los valores anteriores y nuevos; el historial y los autores se conservan internamente. Solo `planeacion_efectividad` puede aprobar. La edición directa de Planeación sin una propuesta pendiente conserva el comportamiento anterior.

«Modificar propuesta» inserta el formulario editable original dentro de esa revisión, con sus mismos controles. No sustituye los campos editables por la comparación de solo lectura. No se muestran en el formulario comparaciones anterior/nuevo, trazabilidad completa ni historiales de aprobaciones.

El formulario envía únicamente los campos realmente editados. Comas, espacios iniciales/finales y espacios repetidos se conservan y generan revisión cuando cambian. Guardar sin diferencias no genera aviso. Las notificaciones y los correos detallan los campos cambiados en ese guardado; la comparación acumulada con la actividad oficial se conserva internamente para validar la aprobación. Los campos almacenados también mediante un alias no se duplican en el reporte.

Cada guardado y aprobación genera notificaciones exclusivamente para cuentas activas de Planeación y Efectividad y envía una evidencia al buzón `planeacionestrategica@unicesmag.edu.co`, sin CC ni BCC. Incluye actor, plan, vigencia, código de actividad y valores modificados. Los correos de una propuesta comparten asunto y referencias de hilo. Si no se confirma el envío, la pantalla advierte que la revisión está guardada pero el correo no está confirmado.

Al aprobar, la actualización oficial, su versión histórica, la aprobación y las notificaciones se guardan en la misma transacción. El líder recibe una notificación solamente cuando se publica un cambio real. Después del commit se solicita la actualización del repositorio y del Excel oficial. Los historiales de seguimiento, evidencias, observaciones y procedencia no son editables mediante la propuesta.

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

`ActionItemChangeReviewPanel.test.jsx` comprueba campos editables, permisos de aprobación y ausencia de historiales o comparaciones en pantalla. No se realizan envíos reales de correo ni operaciones en Drive durante estas pruebas.
