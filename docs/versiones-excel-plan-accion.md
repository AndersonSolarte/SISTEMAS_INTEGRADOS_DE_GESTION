# Versiones completas del Excel oficial por plan

La sincronización individual y la del repositorio anual conservan los archivos anteriores y generan archivos `..._V1.xlsx`, `..._V2.xlsx`, etc. Cada versión contiene todas las actividades oficiales y las corresponsabilidades, no solo la actividad corregida. Las propuestas pendientes no forman parte de esas versiones. Al aprobar una propuesta, la respuesta espera el resultado de la sincronización; un fallo de Drive no revierte una aprobación ya confirmada.

La secuencia es independiente por identificador de plan, que pertenece a una vigencia y dependencia. Un archivo anterior conocido se adopta como versión 1 conservando su nombre e identificador; la siguiente plantilla completa se genera como V2. No se eliminan ni se renombran los demás archivos históricos del repositorio.

`pei_official_workbook_versions` conserva el Excel generado, las huellas del contenido, su número y su identificador en Drive. La huella del contenido oficial evita generar versiones por volver a sincronizar los mismos datos; incluye los campos editables y la versión de las actividades, incluso cuando un cambio no altera una celda del formato normativo. Las claves de Drive identifican exactamente cada plan y versión: no se usa la búsqueda aproximada por prefijo para estos archivos y un contenido diferente no puede sobrescribir una versión existente.

La reserva de una versión y su publicación utilizan bloqueos del plan en PostgreSQL. Los bytes reservados quedan guardados antes de contactar Drive; si falla la subida se reintenta esa misma versión, sin generar otro número y sin cambiar el archivo vigente anterior. La publicación no puede hacer retroceder el puntero a una versión menor. Las credenciales y las llamadas reales de Google Drive no se usan en las pruebas.

Si se generan nuevas versiones durante una interrupción de Drive, la recuperación sube también las instantáneas intermedias pendientes, en orden. Los indicadores activos de resultado, logro e impacto y sus metas se incluyen juntos en la fila de cada actividad, para conservar la información corregida sin duplicar actividades en el formato.

La etapa de exportación muestra el historial y cuál es la versión más reciente. Las consultas de historial excluyen el contenido binario. La descarga oficial utiliza la última instantánea completa y conserva el nombre de archivo con su versión. Si Drive no está disponible, la nueva plantilla queda guardada y pendiente de sincronización, y las anteriores siguen accesibles.

La tabla se crea mediante el procedimiento existente de sincronización de modelos durante las migraciones y el arranque; no requiere eliminar ni reimportar planes. El despliegue en producción lo ejecuta únicamente el usuario.

## Validación local

- Pruebas de PostgreSQL: adopción del archivo previo, secuencia V2/V3, Excel completo, conservación de bytes antiguos, reintento tras fallo, cuota insuficiente y separación de vigencias.
- Prueba de concurrencia real en PostgreSQL: varios trabajadores producen una sola versión y un solo archivo por contenido. Sus fixtures identificados se eliminan al terminar.
- Pruebas del adaptador de Drive: búsqueda exacta, reutilización de contenido idéntico y rechazo de sobrescritura de una versión histórica.
- Pruebas del controlador de aprobación, historial visible y nombre versionado de la descarga.
