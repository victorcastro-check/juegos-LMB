// Exportación a PDF con texto real (seleccionable), tablas que se dividen por filas sin cortar celdas cuando es posible,
// encabezado institucional en cada página y numeración.
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { DocModel } from './model';

const LABEL: [number, number, number] = [255, 242, 204];
const BLUE: [number, number, number] = [31, 58, 138];
const clean = (s: string) => (s || '').replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D«»]/g, '"').replace(/\u2026/g, '...').replace(/[^\x00-\xFF\u2013\u2014\u2022\u20AC]/g, '');

async function imgSize(u: string): Promise<[number, number]> {
  return new Promise(res => { const i = new Image(); i.onload = () => res([i.naturalWidth, i.naturalHeight]); i.onerror = () => res([100, 100]); i.src = u; });
}

export async function buildPdf(m: DocModel): Promise<Blob> {
  const land = m.orientation === 'landscape';
  const doc = new jsPDF({ orientation: land ? 'landscape' : 'portrait', unit: 'pt', format: 'letter' });
  const W = doc.internal.pageSize.getWidth(), Hh = doc.internal.pageSize.getHeight();
  const mx = land ? 71 : 57, top = 100, bottom = 60; const cw = W - mx * 2;
  const [lw, lh] = await imgSize(m.header.logoLeft); const [rw, rh] = await imgSize(m.header.logoRight);
  const drawHeader = () => {
    const h = 46;
    try { doc.addImage(m.header.logoLeft, mx, 26, h * 0.85 * lw / lh, h * 0.85); } catch { /* logo no válido */ }
    try { doc.addImage(m.header.logoRight, W - mx - h * rw / rh, 22, h * rw / rh, h); } catch { /* logo no válido */ }
    doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor(0); doc.text(clean(m.header.title), W / 2, 42, { align: 'center' });
    doc.setFontSize(10); doc.text(clean(m.header.subtitle), W / 2, 56, { align: 'center' });
    if (m.provisional) { doc.setFont('helvetica', 'italic'); doc.setFontSize(8); doc.setTextColor(120); doc.text('Formato provisional editable', W / 2, 68, { align: 'center' }); doc.setTextColor(0); }
  };
  let y = top;
  const common = { margin: { left: mx, right: mx, top, bottom }, styles: { font: 'helvetica', fontSize: 9, cellPadding: 4, lineColor: [127, 127, 127] as [number, number, number], lineWidth: 0.5, textColor: 20, overflow: 'linebreak' as const, valign: 'top' as const }, rowPageBreak: 'avoid' as const, theme: 'grid' as const, didDrawPage: () => drawHeader() };
  drawHeader();
  for (const b of m.blocks) {
    if (b.k === 'pagebreak') { doc.addPage(); y = top; continue; }
    if (b.k === 'heading') {
      if (y > Hh - bottom - 60) { doc.addPage(); y = top; }
      doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor(...BLUE); doc.text(clean(b.text), W / 2, y + 4, { align: 'center' }); doc.setTextColor(0); y += 16; continue;
    }
    if (b.k === 'note') {
      doc.setFont('helvetica', 'italic'); doc.setFontSize(7.5); doc.setTextColor(90);
      const lines = doc.splitTextToSize(clean(b.text), cw); if (y + lines.length * 9 > Hh - bottom) { doc.addPage(); y = top; }
      doc.text(lines, mx, y + 8); y += lines.length * 9 + 8; doc.setTextColor(0); continue;
    }
    if (b.k === 'kv') {
      const lw2 = (b.labelWidth ?? 20) / 100 * cw;
      autoTable(doc, { ...common, rowPageBreak: b.rows.some(r => r[1].length > 700) ? 'auto' : 'avoid', startY: y, body: b.rows.map(([l, v]) => [clean(l), clean(v)]), columnStyles: { 0: { cellWidth: lw2, fillColor: LABEL, fontStyle: 'bold' }, 1: { cellWidth: cw - lw2 } } });
    } else if (b.k === 'table') {
      const cs: Record<number, any> = {}; b.widths.forEach((w, i) => { cs[i] = { cellWidth: w / 100 * cw }; });
      autoTable(doc, { ...common, rowPageBreak: 'auto', startY: y, head: [b.headers.map(clean)], body: b.rows.map(r => r.map(clean)), headStyles: { fillColor: LABEL, textColor: 20, fontStyle: 'bold', lineColor: [127, 127, 127], lineWidth: 0.5 }, columnStyles: cs, showHead: 'everyPage' });
    } else if (b.k === 'text') {
      autoTable(doc, { ...common, startY: y, head: b.label ? [[clean(b.label)]] : undefined, body: [[clean(b.text)]], headStyles: { fillColor: LABEL, textColor: 20, fontStyle: 'bold' } });
    }
    y = ((doc as any).lastAutoTable?.finalY ?? y) + 12;
  }
  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) { doc.setPage(i); doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(120); doc.text(`Página ${i} de ${n}`, W - mx, Hh - 28, { align: 'right' }); }
  return doc.output('blob');
}
