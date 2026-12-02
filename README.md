# Jardinería Yáñez

Sitio corporativo autoadministrable para una empresa de jardinería y mantenimiento de áreas verdes en la Región del Maule, Chile. Desarrollado por **TenTen Labs**.

[**Sitio web**](https://jardineria-yanez.vercel.app/) · [**Administrador**](https://app.pagescms.org/github/kerryflod3d-cmd/jardineria-yanez/main) · [**Historial**](CHANGELOG.md)

![Vista del sitio Jardinería Yáñez](public/og-cover.jpg)

## Arquitectura

```text
Pages CMS → GitHub → Validación + FFmpeg → Astro → Sitio estático
```

- **Frontend:** Astro, TypeScript, JavaScript y CSS. Galerías multimedia, navegación adaptativa y fuentes locales.
- **Contenido:** Pages CMS, ocho documentos JSON y biblioteca de medios versionada en GitHub.
- **Integraciones:** WhatsApp para cotizaciones, FormSubmit para reseñas, MET Norway para pronósticos y Leaflet / OpenStreetMap para cobertura.
- **Infraestructura:** Vercel como alojamiento temporal de desarrollo. Cloudflare Pages previsto para producción comercial. Sin backend administrativo propio.

## Desarrollo

Requisitos: **Node.js 24.x** y npm.

```bash
npm ci
npm run dev
```

| Comando | Función |
| :-- | :-- |
| `npm run validate` | Valida contenidos y archivos multimedia. |
| `npm test` | Ejecuta pruebas unitarias. |
| `npm run build` | Valida, optimiza medios y genera `dist/`. |
| `npm run qa` | Ejecuta las comprobaciones anteriores. |

GitHub Actions incluye pruebas de navegador, publicación, procesamiento multimedia y auditorías Lighthouse.

## Estructura

```text
src/
  components/     Interfaz y comportamiento
  content/        Datos editoriales (Pages CMS)
  config/         Configuración del sitio
  data/           Coordenadas y lógica meteorológica
  layouts/        Plantillas de página
  lib/            Validación e integraciones
  pages/          Rutas y metadatos
  styles/         Estilos compartidos
public/
  brand/          Identidad visual
  media/          Biblioteca editable
tools/            Procesamiento y verificaciones
tests/            Pruebas automatizadas
.pages.yml        Configuración del CMS
```

## Edición y despliegue

Los colaboradores administran textos, servicios, fotografías, vídeos, contacto y testimonios desde Pages CMS. Los cambios se guardan en GitHub y el alojamiento reconstruye el sitio.

Durante la compilación, FFmpeg genera WebP de hasta 560, 720 y 1600 px, vídeos MP4 H.264/AAC y miniaturas. Los recursos originales se conservan. Se aceptan JPG, PNG, WebP y MP4; el validador aplica un límite de 25 MiB por archivo y el procesador limita los nuevos vídeos a 180 segundos.

**Configuración de alojamiento:** rama `main`, Node.js 24, comando `npm run build`, salida `dist/`. Definir `SITE_URL` al cambiar el dominio.

---

**Desarrollo y mantenimiento:** TenTen Labs · [GitHub](https://github.com/kerryflod3d-cmd).

La marca, los medios y los testimonios pertenecen a sus titulares. El código no cuenta con una licencia de redistribución.
