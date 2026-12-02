# Revisión local de exposición en el navegador

El JavaScript, las peticiones y los datos autorizados enviados al navegador siempre son visibles mediante DevTools. No se bloquea F12 ni se trata la minificación como control de acceso.

La configuración de producción desactiva mapas de código, permite únicamente variables públicas del frontend y verifica que el build no contenga archivos privados. Nginx bloquea mapas, archivos de entorno, respaldos, llaves y directorios internos. La imagen final recibe exclusivamente el build estático. La captura con `hot-update` corresponde a un entorno de desarrollo; el script de Kaspersky mostrado es un recurso del antivirus, no una prueba de exposición de credenciales de SIAC.

Se reforzaron los endpoints de lectura del detalle y exportación Excel de planes con una autorización previa al controlador. Administrador y los roles institucionales de Planeación conservan su acceso; se respeta el permiso explícito de consulta ejecutiva. Los demás usuarios deben ser el líder o tener la asignación activa actual, y el plan debe estar en una etapa de firma, ejecución, seguimiento o cierre. Cambiar el identificador de un plan ajeno no permite consultar su información. Los permisos de firmas y sus endpoints independientes no se modifican.

Los errores internos de Planeación devuelven un mensaje genérico al navegador. Los detalles técnicos permanecen en los registros del backend; los errores de validación y conflictos conservan los mensajes necesarios para el usuario.

Se validaron los permisos de lectura y exportación, la separación entre propuestas y datos oficiales, la privacidad de los chats y la ausencia de detalles internos en respuestas de error. También se inspeccionó el build local para detectar mapas y coincidencias con valores secretos configurados en el backend, sin imprimir dichos valores. Esta revisión es local y acotada; no certifica otros módulos ni comprueba la configuración efectiva del servidor de producción.
