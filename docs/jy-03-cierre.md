# JY-03 — Registro de cierre técnico
Fecha: 2 de diciembre de 2026. Referencia visual: JY-02 Final (Cinematic Nature), aprobada por el responsable del proyecto.
 
## Alcance
Portada modular en Astro; cinco servicios y sus 37 archivos multimedia originales; visor de fotos y videos; cotización por WhatsApp; opiniones moderadas; clima de cinco localidades; mapa interactivo de seis localidades; diseño responsivo. La página de producción y la rama main no se modifican en esta fase. Las fotografías definitivas se incorporarán por el cliente mediante la futura autoadministración.

## Evidencias verificadas
- [Calidad y compilación](https://github.com/kerryflod3d-cmd/jardineria-yanez/actions/runs/46909255406): 23 pruebas existentes, validación y compilación.
- [Auditoría de navegador](https://github.com/kerryflod3d-cmd/jardineria-yanez/actions/runs/46909255835): ocho grupos de pruebas, cinco resoluciones (320, 390, 768, 1440, 1920), galerías, cotización, menú, reseña simulada y clima.
- [Auditoría de seguridad](https://github.com/kerryflod3d-cmd/jardineria-yanez/actions/runs/46909255386): cero vulnerabilidades conocidas en npm audit tras integrar Astro 7.4.14 y Node.js 24.
- [Lighthouse](https://github.com/kerryflod3d-cmd/jardineria-yanez/actions/runs/46909255693): escritorio 98 rendimiento, 96 accesibilidad, 100 buenas prácticas, 100 SEO; móvil 93, 96, 100, 100. Supera objetivos acordados. La etiqueta ARIA del mapa se corrigió posteriormente; no atribuir a la revisión nueva puntajes de una anterior.
- [Candidato de recursos locales](https://github.com/kerryflod3d-cmd/jardineria-yanez/actions/runs/46910109691): instalación, auditoría sin vulnerabilidades, pruebas existentes y de navegador superadas; MET Norway 5/5 HTTP 200, OpenStreetMap 12/12 teselas y seis marcadores, sin excepciones JS. Inter y Cormorant Garamond de Fontsource 5.3.0 y Leaflet 1.9.4 integrados en el código. Se añadió exportación de licencias en postbuild.
- [PR #1](https://github.com/kerryflod3d-cmd/jardineria-yanez/pull/1) permanece en borrador; [vista de desarrollo](https://jardineria-yanez-git-development-jy-03-kerryflod3d-cmd.vercel.app).

## Límites y comprobaciones finales
La auditoría de navegador ejecuta la compilación en Chromium; las consultas reales al clima y mapa se verifican sin simular. La prueba remota de Vercel desde CI devolvió una página HTTP 200 sin los elementos esperados (no verificada); el responsable confirmó visualmente que la vista de desarrollo parecía funcionar. No se certificó equivalencia píxel a píxel con JY-02. No se envió una reseña ficticia ni un WhatsApp real; la recepción de correo debe comprobarse de forma controlada con autorización del cliente antes de la entrega. Los puntajes Lighthouse son de laboratorio, no métricas de campo ni garantía de accesibilidad integral.
 
Revisar las ejecuciones asociadas a la revisión final tras integrar recursos locales, exportación de licencias y corrección ARIA. Cualquier fallo se atiende dentro de JY-03; no fusionar main sin autorización. Se conservan los componentes anteriores para compatibilidad y pruebas históricas. Las fotos actuales son provisionales; no es necesario reemplazarlas para cerrar JY-03.

## Punto de detención
No se ha seleccionado ni instalado CMS ni iniciado JY-04. La siguiente decisión, tras la aceptación del cierre, es evaluar arquitectura de autoadministración y permisos del cliente. JY-05 (auditoría integral), JY-06 (entrega/despliegue) y JY-07 (caso de estudio) quedan fuera de este cierre.
