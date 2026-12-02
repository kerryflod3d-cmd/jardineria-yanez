# JY-04E.1 — Separación de repositorios

Repositorio candidato: kerryflod3d-cmd/jardineria-yanez-content, privado, inicializado con README. El conector actual no ofrece creación de repositorios; no se ha creado ni concedido acceso. Crear desde https://github.com/new e incluirlo en la instalación de GitHub si se exige. Desactivar Actions en el repositorio de contenidos (Settings > Actions > General). No instalar apps con permisos de escritura al repositorio del sistema para el cliente.

## Contrato
Solo cms-demo/content/ (8 JSON fijos) y media/ (archivos binarios permitidos). La exportación usa las variantes 1600 existentes como fuentes cuando están disponibles; conserva miniaturas y pósteres originales. El importador trabaja en un destino vacío, valida estructura, rutas, firmas, límites y referencias, y copia únicamente contenido. Rechaza directorios extra, symlinks, ejecutables y documentos faltantes. Límites experimentales: 25 MiB/archivo, 250 MiB/biblioteca, 1200 archivos. La comprobación de firma no sustituye decodificación ni sandbox de multimedia. El ZIP generado por CI solo contiene datos editoriales y README. No es el sitio ni un despliegue.

## Publicación posterior
El repositorio del sistema debe poseer el workflow de importación, fijar revisión de contenido por SHA, usar credenciales de lectura con alcance exclusivo a contenidos, no ejecutar workflows ni dependencias del repositorio editable, procesar multimedia en un job aislado sin secretos, y desplegar solamente artefactos validados. No se habilitan autenticación, publicación, secretos ni acciones remotas en esta etapa. No se modifica main.
