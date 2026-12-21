// Inserta el contenido generado en una plantilla Word cargada por el administrador:
// se conservan su encabezado, membrete, logos, pie de página, márgenes, orientación y estilos;
// se reemplaza solo el cuerpo del documento.
import { unzipSync, zipSync, strFromU8, strToU8 } from 'fflate';

export function b64ToBytes(b64: string) { const bin = atob(b64.includes(',') ? b64.split(',')[1] : b64); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
export function bytesToB64(u: Uint8Array) { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); }

function bodyInner(xml: string) { const a = xml.indexOf('<w:body>'); const b = xml.lastIndexOf('</w:body>'); return xml.slice(a + 8, b); }
function lastSect(body: string) { const i = body.lastIndexOf('<w:sectPr'); return i >= 0 ? body.slice(i) : ''; }

export async function applyTemplate(template: Uint8Array, generated: Blob): Promise<Blob> {
  const t = unzipSync(template); const g = unzipSync(new Uint8Array(await generated.arrayBuffer()));
  const tDoc = strFromU8(t['word/document.xml']); const gDoc = strFromU8(g['word/document.xml']);
  const tBody = bodyInner(tDoc); const sect = lastSect(tBody);
  let gBody = bodyInner(gDoc); const gSect = gBody.lastIndexOf('<w:sectPr'); if (gSect >= 0) gBody = gBody.slice(0, gSect);
  const start = tDoc.indexOf('<w:body>') + 8; const end = tDoc.lastIndexOf('</w:body>');
  const out = tDoc.slice(0, start) + gBody + sect + tDoc.slice(end);
  t['word/document.xml'] = strToU8(out);
  return new Blob([zipSync(t, { level: 6 })], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}

/** Rótulos en mayúsculas detectados en una plantilla (celdas de tabla). */
export function detectarRotulos(bytes: Uint8Array) {
  const z = unzipSync(bytes); const xml = z['word/document.xml'] ? strFromU8(z['word/document.xml']) : '';
  const cells = xml.split('</w:tc>').map(c => Array.from(c.matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)).map(m => m[1]).join('').trim()).filter(Boolean);
  const labels = Array.from(new Set(cells.filter(t => t.length < 60 && t === t.toUpperCase() && /[A-ZÁÉÍÓÚÑ]/.test(t))));
  return { labels, orientation: (/w:orient="landscape"/.test(xml) ? 'landscape' : 'portrait') as 'landscape' | 'portrait', hasHeader: Object.keys(z).some(k => /word\/header\d*\.xml/.test(k)) };
}
