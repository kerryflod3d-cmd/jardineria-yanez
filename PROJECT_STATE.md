# Jardinería Yáñez

Pages CMS alojado conectado; edición de texto y carga de fotografía verificadas por commits. Datos de prueba restaurados. La compilación valida contenido y optimiza medios nuevos con FFmpeg: WebP de 560/720/1600 px, MP4 H.264/AAC y miniaturas. Los originales ya optimizados se conservan por identidad Git. Salida generada no versionada.

Despliegue: Cloudflare Pages, rama main, comando npm run build, salida dist, NODE_VERSION=24; SITE_URL opcional para URL canónica. La conexión de alojamiento debe realizarse en Cloudflare. No se necesita servidor CMS ni segundo repositorio.
