// Extracción de los Objetivos de Aprendizaje desde el texto de un programa de estudio oficial (PDF).
// El resultado SIEMPRE pasa por la validación del administrador antes de aplicarse.
import type { OA } from '../data/curriculum';

const EJES = ['INVESTIGACIÓN SOBRE', 'LECTURA', 'ESCRITURA', 'COMUNICACIÓN ORAL', 'INVESTIGACIÓN', 'COMPRENSIÓN', 'PRODUCCIÓN', 'INVESTIGACIÓN SOBRE LENGUA Y LITERATURA'];
const JUNK = /^(\*|Objetivos de aprendizaje para|[0-9º°]+\s*(básico|medio)\s*$|Unidad de Currículum|Ministerio de Educación|Programa de Estudio|Lengua y Literatura\s*(\||$)|\|\s*Programa|\d{1,3}$|Formación General$|Objetivos de [Aa]prendizaje$|OBJETIVOS DE APRENDIZAJE$|Se espera que los estudiantes)/i;

const loose = (p: string, tail = '') => new RegExp('\\s*' + p.split('').map(c => c === ' ' ? '' : c === 'ó' ? '[oó]' : c).filter(Boolean).join('\\s*') + tail + '\\s*$', 'i');
const LOOSE_INV = loose('investigación sobre lengua y literatura');
const LOOSE_OAA = loose('oa actitudinales', '[\\s\\S]*');

export interface ParseResult { oas: OA[]; start: number; end: number; avisos: string[] }

export function parsearOAs(pages: string[]): ParseResult {
  const lines = pages.join('\n').split('\n').map(l => l.trim());
  const avisos: string[] = [];
  const startRe = /(listado (único )?de Objetivos de Aprendizaje|Se espera que los estudiantes sean capaces de:|^Objetivos de aprendizaje\s*$|^ORGANIZACIÓN CURRICULAR)/i;
  const endRe = /^(A continuación se detallan|OA actitudinales|OA ACTITUDINALES|Objetivos de\s*$|Objetivos de Aprendizaje actitudinales|Aprendizaje actitudinales|Actitudes|ACTITUDES|VISIÓN GLOBAL|Visión global|Indicadores de objetivos actitudinales)/;
  // tomar la primera sección de inicio que contenga un «1.» poco después (salta el índice)
  let start = -1;
  for (let i = 0; i < lines.length; i++) {
    if (startRe.test(lines[i]) && lines.slice(i, i + 60).some(l => /^(OA\s*)?1\.(\s|$)/.test(l))) { start = i; break; }
  }
  if (start < 0) { avisos.push('No se encontró el listado de Objetivos de Aprendizaje. Revisa que el PDF sea un programa de estudio con texto seleccionable.'); return { oas: [], start: -1, end: -1, avisos }; }
  let end = lines.findIndex((l, i) => i > start + 5 && endRe.test(l)); if (end < 0) end = Math.min(lines.length, start + 1500);
  const oas: OA[] = []; let eje = ''; let cur: OA | null = null;
  for (const raw of lines.slice(start, end)) {
    const l = raw.trim(); if (!l || JUNK.test(l) || /^\d{1,3}\s*\S/.test(l) && /^\d{1,3}\s*(Lengua|Véase|Ver |Programa|Unidad de)/i.test(l) || /^\d{2} [A-ZÁÉ]/.test(l)) continue;
    const up = l.replace(/:$/, '').toUpperCase();
    const sk = (x: string) => x.normalize('NFD').replace(/[\u0300-\u036f\s]/g, '').toUpperCase();
    if (EJES.some(e => sk(e) === sk(l.replace(/:$/, ''))) && l.length < 45) { eje = up[0] + up.slice(1).toLowerCase(); continue; }
    const m = l.match(/^(?:OA\s*)?(\d{1,2})\.\s*(.*)$/);
    if (m && Number(m[1]) === oas.length + 1) { cur = { n: Number(m[1]), eje, text: m[2], items: [] }; oas.push(cur); continue; }
    if (!cur) continue;
    const b = l.match(/^(>>|>|•|-{2}|›|»|▪|\uf0a7|\uf0b7)\s*(.*)$/);
    if (b) { cur.items.push(b[2]); continue; }
    if (cur.items.length) cur.items[cur.items.length - 1] += ' ' + l; else cur.text += ' ' + l;
  }
  const clean = (s: string) => s.normalize('NFC').replace(/\s+/g, ' ').replace(/\s*\d{1,2}\s*Véase .*$/i, '').replace(/\s*\d{1,2}\s*\.\s*\d\s*$/, '.').replace(/([a-záéíóúñ])\s?\d{2}(\s*[.:])?\s*$/, '$1$2').replace(/\s*\d{1,3}\s*lengua y literatura\s*$/i, '').replace(LOOSE_INV, '').replace(LOOSE_OAA, '').replace(/\s+\d{1,2}\s*(\.\d)?\s*\.\s*$/, '.').replace(/\s*Programa de Estudio\b.*$/i, '').replace(/([a-záéíóúñ\)])\d{1,2}(\.\d)?(?=[.;:]?\s*$)/, '$1').replace(/\s*LENGUA Y LITERATURA\b.*$/i, '').trim();
  oas.forEach(o => { o.text = clean(o.text); o.items = o.items.map(clean).filter(Boolean); if (o.text.length > 700) avisos.push(`OA ${o.n}: el texto es muy largo; puede incluir contenido que no corresponde.`); });
  if (oas.length < 5) avisos.push(`Solo se reconocieron ${oas.length} OA; revisa el resultado.`);
  return { oas, start, end, avisos };
}

/** Comparación con la versión vigente. */
export function comparar(actual: OA[], nueva: OA[]) {
  const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ]/g, '');
  const iguales: number[] = [], cambiados: number[] = [], nuevos: number[] = [], eliminados: number[] = [];
  nueva.forEach(o => { const a = actual.find(x => x.n === o.n); if (!a) nuevos.push(o.n); else if (norm(a.text + a.items.join(' ')) === norm(o.text + o.items.join(' '))) iguales.push(o.n); else cambiados.push(o.n); });
  actual.forEach(a => { if (!nueva.some(o => o.n === a.n)) eliminados.push(a.n); });
  return { iguales, cambiados, nuevos, eliminados };
}
