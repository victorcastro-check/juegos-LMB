import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../lib/store';
import type { TextoDoc } from '../lib/types';
import { loadPages, loadPdf, savePdf } from '../lib/textstore';
import { openPdf, renderPage, type PDFDoc } from '../lib/pdf';
import { search, tokens } from '../lib/search';
import { Badge } from './kit';

export const impresa = (t: TextoDoc, pdfPage: number) => pdfPage - (t.offset || 0);
export const pagLabel = (t: TextoDoc, p: number) => t.offset && impresa(t, p) > 0 ? `p. ${impresa(t, p)} (PDF ${p})` : t.offset ? `PDF ${p}` : `p. ${p}`;

export function useTextoPages(t: TextoDoc | undefined) {
  const { cloud } = useStore(); const [pages, setPages] = useState<string[] | null>(null);
  useEffect(() => { let a = true; setPages(null); if (t && t.status === 'indexado') loadPages(t.id, t.numPages, cloud.current).then(p => { if (a) setPages(p); }); return () => { a = false; }; }, [t?.id, t?.indexedAt]);
  return pages;
}

/** Visor integrado: navegación, búsqueda, índice, zoom, marcadores, selección de páginas y anotaciones. */
export function PdfViewer({ texto, onUsePages, compact, startPage }: { texto: TextoDoc; onUsePages?: (pages: number[]) => void; compact?: boolean; startPage?: number }) {
  const { update, toast, teacher } = useStore();
  const [pdf, setPdf] = useState<PDFDoc | null>(null); const [missing, setMissing] = useState(false);
  const [page, setPage] = useState(startPage || 1); const [zoom, setZoom] = useState(compact ? 1 : 1.2);
  const [q, setQ] = useState(''); const [tab, setTab] = useState<'buscar' | 'indice' | 'notas' | 'texto'>('indice');
  const [sel, setSel] = useState<number[]>([]); const [nota, setNota] = useState('');
  const canvas = useRef<HTMLCanvasElement>(null); const box = useRef<HTMLDivElement>(null);
  const pages = useTextoPages(texto);
  useEffect(() => {
    let alive = true; setPdf(null); setMissing(false);
    loadPdf(texto.id, texto.assetId).then(async b => { if (!alive) return; if (!b) { setMissing(true); return; } try { const d = await openPdf(await b.arrayBuffer()); if (alive) setPdf(d); } catch { setMissing(true); } });
    return () => { alive = false; };
  }, [texto.id]);
  useEffect(() => {
    if (!pdf || !canvas.current || !box.current) return;
    const w = Math.max(260, (box.current.clientWidth - 8) * zoom);
    renderPage(pdf, Math.min(Math.max(1, page), pdf.numPages), canvas.current, w).catch(() => {});
  }, [pdf, page, zoom]);
  const hits = useMemo(() => pages && q.trim().length > 2 ? search([{ id: texto.id, pages }], q, 30) : [], [pages, q]);
  const go = (p: number) => setPage(Math.min(Math.max(1, p), texto.numPages || 1));
  const marked = texto.bookmarks.includes(page);
  const upd = (fn: (t: TextoDoc) => void) => update(d => { const t = d.textos.find(x => x.id === texto.id); if (t) fn(t); });
  const qt = tokens(q);
  const hl = (txt: string) => { if (!qt.length) return txt; const parts = txt.split(/(\s+)/); return parts.map((w, i) => qt.some(t => tokens(w)[0] === t) ? <mark key={i}>{w}</mark> : w); };

  if (missing) return <div className="viewer"><div className="warn">El PDF de «{texto.title}» no está guardado en este dispositivo{texto.assetId ? ' y no se pudo descargar' : ''}. Vuelve a adjuntar el mismo archivo:
    <label className="btn sm" style={{ marginLeft: 8 }}>Adjuntar PDF<input type="file" accept="application/pdf" hidden onChange={async e => { const f = e.target.files?.[0]; if (!f) return; if (texto.sizeBytes && Math.abs(f.size - texto.sizeBytes) > 1024) { toast('El archivo no coincide con el documento registrado.'); return; } await savePdf(texto.id, f); setMissing(false); setPdf(await openPdf(await f.arrayBuffer())); }} /></label></div></div>;
  return (
    <div className={'viewer' + (compact ? ' compact' : '')}>
      <div className="v-bar">
        <button className="btn ghost sm" onClick={() => go(page - 1)} aria-label="Página anterior">‹</button>
        <input className="pg-in" type="number" value={page} onChange={e => go(Number(e.target.value))} aria-label="Página del PDF" />
        <span className="small muted">/ {texto.numPages}{texto.offset && impresa(texto, page) > 0 ? ` · impresa ${impresa(texto, page)}` : ''}</span>
        <button className="btn ghost sm" onClick={() => go(page + 1)} aria-label="Página siguiente">›</button>
        <button className="btn ghost sm" onClick={() => setZoom(z => Math.max(0.6, z - 0.2))} aria-label="Reducir">−</button>
        <button className="btn ghost sm" onClick={() => setZoom(z => Math.min(3, z + 0.2))} aria-label="Ampliar">+</button>
        <button className={'btn ghost sm' + (marked ? ' on-mark' : '')} onClick={() => upd(t => { t.bookmarks = marked ? t.bookmarks.filter(b => b !== page) : [...t.bookmarks, page].sort((a, b) => a - b); })} title="Marcador">{marked ? '★' : '☆'}</button>
        <label className="check small"><input type="checkbox" checked={sel.includes(page)} onChange={() => setSel(s => s.includes(page) ? s.filter(x => x !== page) : [...s, page].sort((a, b) => a - b))} /> Seleccionar</label>
        {onUsePages && sel.length > 0 && <button className="btn primary sm" onClick={() => { onUsePages(sel); setSel([]); }}>Usar {sel.length} pág. en la planificación</button>}
      </div>
      <div className="v-body">
        <div className="v-page" ref={box}>{pdf ? <canvas ref={canvas} /> : <p className="muted">Abriendo PDF…</p>}</div>
        <div className="v-side">
          <div className="seg small-seg">{(['indice', 'buscar', 'notas', 'texto'] as const).map(k => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{{ indice: 'Índice', buscar: 'Buscar', notas: 'Notas', texto: 'Texto' }[k]}</button>)}</div>
          {tab === 'indice' && <div className="v-list">
            {texto.toc.length > 0 && <><b className="small">Índice</b>{texto.toc.map((m, i) => <button key={'t' + i} className="v-link" onClick={() => go(m.page)}>{m.title} <span className="muted">{pagLabel(texto, m.page)}</span></button>)}</>}
            {texto.unidades.length > 0 && <><b className="small">Unidades detectadas</b>{texto.unidades.map((m, i) => <button key={'u' + i} className="v-link" onClick={() => go(m.page)}>{m.title} <span className="muted">{pagLabel(texto, m.page)}</span></button>)}</>}
            {texto.lecturas.length > 0 && <><b className="small">Lecturas detectadas</b>{texto.lecturas.slice(0, 60).map((m, i) => <button key={'l' + i} className="v-link" onClick={() => go(m.page)}>{m.title} <span className="muted">{pagLabel(texto, m.page)}</span></button>)}</>}
            {texto.bookmarks.length > 0 && <><b className="small">Marcadores</b>{texto.bookmarks.map(b => <button key={'b' + b} className="v-link" onClick={() => go(b)}>★ {pagLabel(texto, b)}</button>)}</>}
            {!texto.toc.length && !texto.unidades.length && !texto.lecturas.length && <p className="muted small">Sin estructura detectada. Usa la búsqueda o agrega marcadores.</p>}
          </div>}
          {tab === 'buscar' && <div className="v-list">
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="Palabras a buscar…" />
            {!pages && <p className="muted small">{texto.status === 'indexado' ? 'Cargando índice…' : 'El documento aún no está indexado.'}</p>}
            {hits.map(h => <button key={h.page} className="v-link" onClick={() => { go(h.page); setTab('texto'); }}><b>{pagLabel(texto, h.page)}</b><br /><span className="small">{h.snippet}</span></button>)}
            {pages && q.trim().length > 2 && !hits.length && <p className="muted small">Sin resultados.</p>}
          </div>}
          {tab === 'notas' && <div className="v-list">
            {texto.notes.filter(n => n.page === page).map((n, i) => <div key={i} className="v-note">{n.text}<button className="btn ghost xs danger" onClick={() => upd(t => { t.notes = t.notes.filter(x => x !== texto.notes.find(y => y.at === n.at)); })} aria-label="Eliminar nota">✕</button></div>)}
            <textarea value={nota} onChange={e => setNota(e.target.value)} rows={3} placeholder={`Nota para la página ${page}…`} />
            <button className="btn sm" disabled={!nota.trim()} onClick={() => { upd(t => { t.notes.push({ page, text: nota.trim(), at: Date.now() }); }); setNota(''); }}>Guardar nota</button>
            {texto.notes.length > 0 && <><b className="small">Todas las notas</b>{texto.notes.slice().sort((a, b) => a.page - b.page).map((n, i) => <button key={i} className="v-link" onClick={() => go(n.page)}>{pagLabel(texto, n.page)}: {n.text.slice(0, 80)}</button>)}</>}
          </div>}
          {tab === 'texto' && <div className="v-list v-text">
            {texto.scanned.includes(page) && !texto.ocrDone.includes(page) && <Badge tone="yellow">Página escaneada sin texto: usa OCR en la biblioteca</Badge>}
            <div className="small pre">{pages ? hl(pages[page - 1] || '(sin texto)') : 'Sin índice de texto.'}</div>
          </div>}
          {sel.length > 0 && <p className="small">Seleccionadas: {sel.map(p => pagLabel(texto, p)).join(', ')}</p>}
        </div>
      </div>
    </div>
  );
}
