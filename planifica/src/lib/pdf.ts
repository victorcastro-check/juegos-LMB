// Lectura de PDF con pdf.js (incluido en la app; el worker se crea desde un blob).
import * as pdfjs from 'pdfjs-dist';
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.js?raw';
import type { Marca } from './types';

let ready = false;
function init() {
  if (ready) return; ready = true;
  try { (pdfjs as any).GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([workerSrc], { type: 'text/javascript' })); } catch { /* fallback a worker falso */ }
}
export type PDFDoc = any;
export async function openPdf(bytes: ArrayBuffer | Uint8Array): Promise<PDFDoc> {
  init();
  const data = bytes instanceof Uint8Array ? bytes.slice() : new Uint8Array(bytes.slice(0));
  return (pdfjs as any).getDocument({ data, isEvalSupported: false }).promise;
}
export async function renderPage(pdf: PDFDoc, n: number, canvas: HTMLCanvasElement, width: number) {
  const page = await pdf.getPage(n); const v1 = page.getViewport({ scale: 1 });
  const dpr = Math.min(2, window.devicePixelRatio || 1); const scale = width / v1.width;
  const vp = page.getViewport({ scale: scale * dpr });
  canvas.width = Math.floor(vp.width); canvas.height = Math.floor(vp.height);
  canvas.style.width = Math.floor(vp.width / dpr) + 'px'; canvas.style.height = Math.floor(vp.height / dpr) + 'px';
  await page.render({ canvasContext: canvas.getContext('2d')!, viewport: vp }).promise;
}
/** Imagen JPEG de una página (para OCR con IA). */
export async function pageImage(pdf: PDFDoc, n: number, width = 1400): Promise<Blob> {
  const c = document.createElement('canvas'); await renderPage(pdf, n, c, width / Math.min(2, window.devicePixelRatio || 1));
  return new Promise(res => c.toBlob(b => res(b!), 'image/jpeg', 0.85));
}

async function pageText(page: any) {
  const tc = await page.getTextContent(); let out = ''; let lastY: number | null = null;
  for (const it of tc.items as any[]) {
    if (!('str' in it)) continue;
    const y = it.transform?.[5];
    if (lastY !== null && y !== undefined && Math.abs(y - lastY) > 4) out += '\n'; else if (out && !out.endsWith(' ') && !out.endsWith('\n')) out += ' ';
    out += it.str; if (it.hasEOL) out += '\n'; lastY = y ?? lastY;
  }
  return out.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

export interface Extracted { pages: string[]; images: number[]; outline: Marca[] }
export async function extractAll(pdf: PDFDoc, onProgress: (i: number, n: number) => void, signal?: { cancel: boolean }): Promise<Extracted> {
  const n = pdf.numPages; const pages: string[] = []; const images: number[] = [];
  const OPS = (pdfjs as any).OPS;
  for (let i = 1; i <= n; i++) {
    if (signal?.cancel) throw new Error('cancelado');
    const page = await pdf.getPage(i);
    pages.push(await pageText(page));
    try { const ops = await page.getOperatorList(); if (ops.fnArray.some((f: number) => f === OPS.paintImageXObject || f === OPS.paintJpegXObject || f === OPS.paintInlineImageXObject)) images.push(i); } catch { /* sin datos de imágenes */ }
    page.cleanup?.(); onProgress(i, n);
  }
  let outline: Marca[] = [];
  try {
    const ol = await pdf.getOutline();
    const walk = async (items: any[], depth: number) => { for (const it of items || []) { try { const dest = typeof it.dest === 'string' ? await pdf.getDestination(it.dest) : it.dest; if (dest) { const idx = await pdf.getPageIndex(dest[0]); outline.push({ title: (depth ? '  '.repeat(depth) : '') + it.title, page: idx + 1 }); } } catch { /* destino inválido */ } if (depth < 1) await walk(it.items, depth + 1); } };
    await walk(ol || [], 0);
  } catch { outline = []; }
  return { pages, images, outline };
}

// ---------- detección de estructura (heurística; se marca como «detectado automáticamente») ----------
const firstLines = (t: string, k = 6) => t.split('\n').map(x => x.trim()).filter(Boolean).slice(0, k);
export function detectStructure(pages: string[], outline: Marca[]) {
  const unidades: Marca[] = []; const lecturas: Marca[] = []; const actividades: number[] = []; const evaluaciones: number[] = []; const conceptos: number[] = []; const scanned: number[] = [];
  const seenU = new Set<string>();
  pages.forEach((t, i) => {
    const p = i + 1;
    if (t.replace(/\s/g, '').length < 40) scanned.push(p);
    for (const l of firstLines(t, 8)) {
      const m = l.match(/^(Unidad|UNIDAD)\s+(\d{1,2})\b[\s.:–-]*(.{0,80})/);
      if (m && !seenU.has(m[2])) { seenU.add(m[2]); unidades.push({ title: `Unidad ${m[2]}${m[3] ? ': ' + m[3].trim() : ''}`, page: p }); break; }
    }
    const lines = t.split('\n').map(x => x.trim()).filter(Boolean);
    lines.forEach((l, j) => {
      if (/^(Lectura|Texto)\s*(\d+|literaria|no literaria|complementaria|central)?\s*:?\s*$/i.test(l) && lines[j + 1] && lines[j + 1].length < 90) lecturas.push({ title: `${l.replace(/:$/, '')}: ${lines[j + 1]}`, page: p });
      else { const m = l.match(/^(Lectura|Texto)\s+(\d+|literaria|no literaria|complementaria)\s*[:.–-]\s*(.{3,90})$/i); if (m) lecturas.push({ title: l, page: p }); }
    });
    if (/\b(Actividad(es)?|Desarrollo mis habilidades|Aplico|Practico|Responde)\b/i.test(t)) actividades.push(p);
    if (/\b(Evaluaci[oó]n( intermedia| final| de proceso| inicial)?|¿Qu[eé] aprend[ií]\?|Eval[uú]o mi aprendizaje|Sintetizo|Me eval[uú]o)\b/i.test(t)) evaluaciones.push(p);
    if (/\b(Glosario|Concepto clave|Definici[oó]n|¿Qu[eé] es (un|una|el|la)\b)/i.test(t)) conceptos.push(p);
  });
  const indice = pages.findIndex(t => /^\s*(Índice|ÍNDICE|Indice|Contenidos|CONTENIDOS)\b/m.test(t.slice(0, 400)));
  const toc = outline.length ? outline : (indice >= 0 ? [{ title: 'Índice del libro', page: indice + 1 }] : []);
  // página impresa: número suelto al inicio o final de la página
  const diffs: Record<number, number> = {};
  pages.forEach((t, i) => {
    const ls = t.split('\n').map(x => x.trim()).filter(Boolean); const cand = [ls[0], ls[ls.length - 1], ls[1], ls[ls.length - 2]];
    for (const c of cand) {
      const m = c && (c.match(/^(\d{1,3})$/) || c.match(/^(\d{1,3})\s+\D.{0,80}$/) || c.match(/^.{0,80}\D\s+(\d{1,3})$/));
      if (m) { const d = i + 1 - Number(m[1]); if (d >= -5 && d < 40) { diffs[d] = (diffs[d] || 0) + 1; break; } }
    }
  });
  const best = Object.entries(diffs).sort((a, b) => b[1] - a[1])[0];
  const offset = best && best[1] >= Math.max(3, pages.length * 0.15) ? Number(best[0]) : 0;
  return { toc, unidades, lecturas: lecturas.slice(0, 200), actividades, evaluaciones, conceptos, scanned, offset, offsetAuto: !!best && offset !== 0 };
}
