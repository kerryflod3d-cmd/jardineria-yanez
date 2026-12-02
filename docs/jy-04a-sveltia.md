# JY-04A — evaluación de Sveltia CMS

Panel de prueba: /admin-demo/. Sveltia 5.x utiliza el backend oficial test-repo con almacenamiento aislado en el navegador (OPFS). No requiere credenciales, no escribe en GitHub ni publica modificaciones. Datos iniciales extraídos de JY-03 (cinco servicios, 37 archivos multimedia, tres reseñas existentes y seis localidades). Las reseñas reproducen el sitio actual, no son nuevas ni verificadas. Se sirven imágenes originales ya optimizadas del proyecto y videos de ejemplo existentes. Los cambios de la demo no están conectados a la portada Astro, no constituyen una vista previa fiel del sitio y no se comparten entre dispositivos. El primer inicio puede descargar todos los videos para sembrar la biblioteca.

## Pruebas de aceptación manual
1. Abrir /admin-demo/ e iniciar la demo; comprobar idioma, cinco servicios y 37 elementos.
2. Editar el subtítulo, guardar, recargar y comprobar persistencia local.
3. Sustituir una portada, subir una fotografía JPEG, comprobar conversión WebP (1600px máx.) y reordenar dos elementos.
4. Subir un video MP4 menor de 25 MiB y comprobar selección; no hay transcodificación ni generación de póster automática en esta fase.
5. Probar reseñas y contacto sin realizar envíos reales.
6. Confirmar que la página pública no cambia.

## Siguiente decisión
Evaluar la experiencia de uso. Antes de habilitar publicación remota: repositorio de contenido separado, autenticación y permisos mínimos, validación de referencias y formatos, límites de almacenamiento, procesamiento de variantes, preview Astro y rollback. No se han configurado secretos ni OAuth. No fusionar esta rama en main.

## UX y criterios de aceptación
La interfaz del CMS debe estar en español según el idioma del navegador o los ajustes del usuario; Sveltia ignora la antigua opción locale. Se incorporan ayudas contextualizadas, límites de texto, validación anticipada de contacto y selección de localidades conocidas. La portada y las galerías deben mantener su contenido después de guardar y recargar. La prueba móvil debe comprobar edición efectiva, no solo la carga. Los tiempos de laboratorio se registran como diagnóstico; no equivalen a experiencia en red móvil real. Antes de entregar, verificar sustitución de portada, incorporación de nuevos elementos, rechazo de archivos excesivos, recuperación de errores y vista previa fiel a Astro. No usar CSS interno frágil ni bifurcar Sveltia mientras su configuración oficial sea suficiente.
