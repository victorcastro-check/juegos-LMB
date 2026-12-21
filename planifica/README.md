# Planifica LMB · Etapa 4

App de planificación de Lengua y Literatura para el Liceo Manuel Bulnes (SLEP Valle Diguillín). React + TypeScript + Vite.

## Uso
    npm install
    npm run dev      # desarrollo
    npm run build    # genera dist/index.html (un solo archivo)

## Estructura
- `src/data/` base curricular (OA, unidades, indicadores y actitudes extraídos de los programas MINEDUC), logos, catálogos.
- `src/lib/` tipos, almacenamiento (navegador + nube), calendario, generador pedagógico por reglas, IA, ayudantes.
- `src/export/` modelo de documento común, Word (docx) y PDF (jsPDF).
- `src/pages/`, `src/ui/` interfaz.

## Para la versión independiente (PWA, GitHub Pages)
- Quitar `viteSingleFile` en `vite.config.ts` si se prefieren archivos separados y agregar manifest + service worker.
- `lib/storage.ts`: reemplazar `CloudStore` por la base de datos elegida (Supabase, Firebase) con autenticación.
- `lib/ai.ts`: reemplazar `callModel` por una llamada a un servidor propio que guarde la clave de API (nunca en el cliente).
- `saveFile` ya descarga con un enlace normal fuera de Claude.

## Etapa 2
- Instrumentos de evaluación (rúbrica, lista de cotejo, escala de apreciación, auto y coevaluación) con tabla de conversión a nota (`src/lib/evaluacion.ts`).
- Proyectos semestrales y anuales con fases sobre el calendario.
- Word sobre la plantilla real: `src/export/template.ts` inserta el contenido en el .docx cargado (conserva encabezado, logos, márgenes y orientación). La plantilla oficial de unidad viene incluida en `src/data/templateUnidad.ts`.
- Asociación de campos por tipo de documento (Plantillas institucionales › Asociar campos).
- PWA: `public/manifest.webmanifest`, `public/sw.js` e íconos; se activan solo fuera de Claude, en HTTPS.

## Publicar en GitHub Pages
    npm run build
    # subir el contenido de dist/ a una carpeta del repositorio (por ejemplo juegos-LMB/planifica-lmb/)

## Etapa 3 · Textos escolares y documentos
- `src/lib/pdf.ts`: lectura con pdf.js (worker desde blob), extracción de texto por página, detección de imágenes, índice del PDF, unidades, lecturas, actividades, evaluaciones y desfase entre numeración impresa y del PDF.
- `src/lib/textstore.ts`: PDF e índice en IndexedDB; en la nube, índice en bloques y PDF ≤ 32 MB como archivo del artefacto.
- `src/lib/search.ts`: recuperación por páginas (BM25) usada como RAG: la IA solo recibe las páginas recuperadas y sus referencias se verifican contra el texto.
- OCR: dentro de Claude usa la visión de la IA (`aiOcr`). En la versión independiente, reemplazar por tesseract.js (`npm i tesseract.js`, idioma `spa`).
- `src/ui/PdfViewer.tsx`: visor con búsqueda, índice, zoom, marcadores, notas y selección de páginas; se abre al lado del editor de unidad.

## Etapa 4
- Actualización de la base curricular por el administrador (`src/lib/curriculoParser.ts`, `src/pages/CurriculoAdmin.tsx`): carga del programa en PDF, extracción de OA, comparación con la versión vigente y aplicación solo tras validar. Probado con los 8 programas: 104 de 106 OA coinciden con la base incluida.
- Generación en lote de unidades y clases desde la planificación anual.
- Replicación en cursos paralelos (`src/lib/replicar.ts`).
- Sección Ayuda con manual descargable en Word o PDF.
