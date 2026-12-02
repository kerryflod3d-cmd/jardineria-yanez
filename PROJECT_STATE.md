# PROJECT_STATE — Jardinería Yáñez

Actualizado: 2026-12-02. JY-03 publicado; main del sistema intacta en 198e51f58414be7fa492bfbf744e3a6bb6fe2fe3. No fusionar desarrollo ni habilitar publicación automática sin QA y aprobación.

## JY-04E.1 — migración en progreso
- Sistema: kerryflod3d-cmd/jardineria-yanez, rama development/jy-04a, semilla fijada en ac38afb8d155d007791936a9d920ca13c5174112.
- Contenido privado: kerryflod3d-cmd/jardineria-yanez-content, rama migration/jy-04e1, commit auditado 45b967e3ffa322b729baaab04a5460bf4288f9fc. Actions deshabilitadas según confirmación del propietario.
- 75/76 medios idénticos por SHA, 8/8 JSON comparados con las transformaciones de exportación previstas; 38 rutas multimedia únicas, 1 faltante. Total multimedia presente 18 943 337 bytes.
- Falta únicamente media/perfilado-ligustrinas-01.mp4, 3 836 707 bytes, blob Git 2646f5d59fe1d7ee5755a79da5bfa4cafc24e816. El conector leyó el archivo pero rechazó su escritura dos veces (error h2); referencia cruzada al blob también rechazada. Subir original sin recompresión desde public/media/perfilado-ligustrinas-01.mp4 del commit fuente a la rama de migración. Verificar SHA y ejecutar importador y QA antes de cerrar.
- logo.webp queda en el sistema: no forma parte de los 76 medios editoriales.

## JY-04E.2 — candidato de configuración
- docs/cms-remote.config.template.json conserva las colecciones y UX de la demo y apunta solo al repositorio de contenidos, rama aislada. Es una plantilla no desplegada: sustituir __ADDITIONS_WORKER_URL__ por URL real de Cloudflare antes de usarla. No publicar secretos ni ADMIN_SECRET en código o chat.
- Conservar demo; crear panel remoto independiente, noindex, CSP específica y versión CMS compatible y fijada tras verificar. No usar test-repo como producción. No dar acceso de escritura al repositorio del sistema.
- Setup oficial: https://sveltiacms.app/docs/additions/setup. Propietario despliega Worker gratuito, habilita URL, ejecuta asistente con secreto privado e instala GitHub App exclusivamente sobre contenidos. Probar roles, guardado, recarga y aislamiento antes de entregar al cliente. No se ha configurado autenticación real ni credenciales aún.

## Publicación pendiente
- Importador de contenido del sistema, checkout por SHA con credencial de solo lectura, multimedia procesada en job aislado sin secretos, validar formatos y referencias, Astro build, QA de interfaz, restauración y despliegue controlado. Nunca ejecutar código procedente de contenidos. Vercel actual permanece intacto. Evaluar infraestructura sin cambiar arquitectura acordada.
- Criterios: cero costos adicionales, sin regresiones, UX fluida y pruebas automatizadas, acceso mínimo, rollback. Estado de CI de este cambio: no ejecutado.
