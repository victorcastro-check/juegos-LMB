// Exportación a Word (.docx) completamente editable, replicando el formato institucional del Liceo Manuel Bulnes
// (carta horizontal, márgenes de la plantilla, Calibri 11, celdas de rótulo en amarillo claro, encabezado con logos).
import {
  AlignmentType, BorderStyle, Document, Footer, Header, ImageRun, PageBreak, PageNumber, PageOrientation, Packer, Paragraph,
  ShadingType, Table, TableCell, TableRow, TextRun, VerticalAlign, WidthType,
} from 'docx';
import type { Block, DocModel } from './model';
import { applyTemplate, b64ToBytes } from './template';

const LABEL_FILL = 'FFF2CC';
const HEAD_FILL = '1F3A8A';
const FONT = 'Calibri';

function dataUrlToBytes(u: string): { data: Uint8Array; type: 'png' | 'jpg' } {
  const [meta, b64] = u.split(',');
  const bin = atob(b64); const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return { data: out, type: /png/.test(meta) ? 'png' : 'jpg' };
}
async function imgSize(u: string): Promise<[number, number]> {
  return new Promise(res => { const i = new Image(); i.onload = () => res([i.naturalWidth, i.naturalHeight]); i.onerror = () => res([100, 100]); i.src = u; });
}

const paras = (text: string, opts: { bold?: boolean; color?: string; size?: number; italics?: boolean } = {}) =>
  (text || '').split('\n').map(line => new Paragraph({ spacing: { after: 40 }, children: [new TextRun({ text: line, bold: opts.bold, color: opts.color, size: opts.size ?? 20, italics: opts.italics, font: FONT })] }));

const border = { style: BorderStyle.SINGLE, size: 4, color: '7F7F7F' };
const borders = { top: border, bottom: border, left: border, right: border, insideHorizontal: border, insideVertical: border };
const cell = (text: string, width: number, fill?: string, bold = false, color?: string) => new TableCell({
  width: { size: width, type: WidthType.PERCENTAGE }, verticalAlign: VerticalAlign.TOP,
  shading: fill ? { type: ShadingType.CLEAR, color: 'auto', fill } : undefined,
  margins: { top: 60, bottom: 60, left: 100, right: 100 },
  children: paras(text, { bold, color }),
});

function block(b: Block): (Paragraph | Table)[] {
  switch (b.k) {
    case 'heading': return [new Paragraph({ spacing: { before: 200, after: 120 }, alignment: AlignmentType.CENTER, children: [new TextRun({ text: b.text, bold: true, size: 26, font: FONT, color: '1F3A8A' })] })];
    case 'kv': {
      const lw = b.labelWidth ?? 20;
      return [new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, borders, rows: b.rows.map(([l, v]) => new TableRow({ cantSplit: v.length < 1400, children: [cell(l, lw, LABEL_FILL, true), cell(v, 100 - lw)] })) }), new Paragraph({ text: '', spacing: { after: 120 } })];
    }
    case 'table':
      return [new Table({
        width: { size: 100, type: WidthType.PERCENTAGE }, borders,
        rows: [new TableRow({ tableHeader: true, cantSplit: true, children: b.headers.map((h, i) => cell(h, b.widths[i], LABEL_FILL, true)) }),
          ...b.rows.map(r => new TableRow({ cantSplit: r.join('').length < 1400, children: r.map((v, i) => cell(v, b.widths[i])) }))],
      }), new Paragraph({ text: '', spacing: { after: 120 } })];
    case 'text': return [...(b.label ? [new Paragraph({ spacing: { after: 60 }, children: [new TextRun({ text: b.label, bold: true, font: FONT, size: 22 })] })] : []), ...paras(b.text), new Paragraph({ text: '' })];
    case 'note': return paras(b.text, { italics: true, size: 16, color: '595959' });
    case 'pagebreak': return [new Paragraph({ children: [new PageBreak()] })];
  }
}

export async function buildDocx(m: DocModel): Promise<Blob> {
  const L = dataUrlToBytes(m.header.logoLeft), R = dataUrlToBytes(m.header.logoRight);
  const [lw, lh] = await imgSize(m.header.logoLeft); const [rw, rh] = await imgSize(m.header.logoRight);
  const H = 62; // alto en px de los logos
  const none = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
  const nob = { top: none, bottom: none, left: none, right: none, insideHorizontal: none, insideVertical: none };
  const header = new Header({
    children: [new Table({
      width: { size: 100, type: WidthType.PERCENTAGE }, borders: nob,
      rows: [new TableRow({ children: [
        new TableCell({ width: { size: 25, type: WidthType.PERCENTAGE }, borders: nob, children: [new Paragraph({ children: [new ImageRun({ type: L.type, data: L.data, transformation: { width: Math.round(H * lw / lh * 0.85), height: Math.round(H * 0.85) } })] })] }),
        new TableCell({ width: { size: 50, type: WidthType.PERCENTAGE }, borders: nob, verticalAlign: VerticalAlign.CENTER, children: [
          new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: m.header.title, bold: true, size: 24, font: FONT })] }),
          new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: m.header.subtitle, bold: true, size: 20, font: FONT })] }),
          ...(m.provisional ? [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Formato provisional editable', italics: true, size: 16, color: '7F7F7F', font: FONT })] })] : []),
        ] }),
        new TableCell({ width: { size: 25, type: WidthType.PERCENTAGE }, borders: nob, children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new ImageRun({ type: R.type, data: R.data, transformation: { width: Math.round(H * rw / rh), height: H } })] })] }),
      ] })],
    })],
  });
  const footer = new Footer({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ children: ['Página ', PageNumber.CURRENT, ' de ', PageNumber.TOTAL_PAGES], size: 16, font: FONT, color: '7F7F7F' })] })] });
  const land = m.orientation === 'landscape';
  const doc = new Document({
    creator: 'Planifica LMB', title: m.title,
    styles: { default: { document: { run: { font: FONT, size: 22 } } } },
    sections: [{
      properties: { page: { size: { width: 12240, height: 15840, orientation: land ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT }, margin: land ? { top: 1701, right: 1417, bottom: 1417, left: 1417, header: 708, footer: 708 } : { top: 1701, right: 1134, bottom: 1417, left: 1134, header: 708, footer: 708 } } },
      ...(m.templateB64 ? {} : { headers: { default: header }, footers: { default: footer } }),
      children: m.blocks.flatMap(block),
    }],
  });
  const blob = await Packer.toBlob(doc);
  if (!m.templateB64) return blob;
  try { return await applyTemplate(b64ToBytes(m.templateB64), blob); } catch { return blob; }
}
export { HEAD_FILL };
