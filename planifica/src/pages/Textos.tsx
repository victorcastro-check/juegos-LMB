import React, { useMemo, useState } from 'react';
import { useStore } from '../lib/store';
import { AREAS, LEVELS, SUBJECTS, levelLabel, type AreaKey } from '../data/curriculum';
import { Badge, Bar, Card, Empty, Field, Modal, Select, Text } from '../ui/kit';
import { PdfViewer, pagLabel, useTextoPages } from '../ui/PdfViewer';
import { extractAll, detectStructure, openPdf, pageImage } from '../lib/pdf';
import { loadPages, loadPdf, removeTexto, savePages, savePdf, uploadAsset } from '../lib/textstore';
import { aiAvailable, aiOcr } from '../lib/ai';
import { uid } from '../lib/defaults';
import type { TextoDoc } from '../lib/types';
import { formatRange } from '../lib/search';

export const KINDS_TX = ['Texto del estudiante', 'Guía didáctica del docente', 'Cuaderno de actividades', 'Programa de estudio', 'Antología literaria', 'Libro del plan lector', 'Guía de aprendizaje', 'Material complementario'];

const nuevo = (f: File, ownerId: string): TextoDoc => ({
  id: uid(), ownerId, title: f.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' '), kind: 'Texto del estudiante', subject: 'LL', levels: [], edicion: '', area: '', autor: '', unidadTematica: '', grupo: '',
  fileName: f.name, sizeBytes: f.size, numPages: 0, assetId: '', uploadedAt: Date.now(), indexedAt: 0, status: 'sin-indexar', scanned: [], ocrDone: [], offset: 0, offsetAuto: false,
  toc: [], unidades: [], lecturas: [], actividades: [], evaluaciones: [], conceptos: [], imagenes: [], bookmarks: [], notes: [],
});

export function useIndexer() {
  const { update, cloud, toast } = useStore();
  const [prog, setProg] = useState<Record<string, number>>({});
  const indexar = async (t: TextoDoc, blob?: Blob) => {
    const b = blob || await loadPdf(t.id, t.assetId); if (!b) { toast('No se encontró el PDF en este dispositivo.'); return; }
    update(d => { const x = d.textos.find(y => y.id === t.id); if (x) x.status = 'indexando'; });
    try {
      const pdf = await openPdf(await b.arrayBuffer());
      const ex = await extractAll(pdf, (i, n) => setProg(p => ({ ...p, [t.id]: i / n * 100 })));
      const st = detectStructure(ex.pages, ex.outline);
      await savePages(t.id, ex.pages, cloud.current);
      update(d => { const x = d.textos.find(y => y.id === t.id); if (!x) return; Object.assign(x, { numPages: pdf.numPages, status: 'indexado', indexedAt: Date.now(), toc: st.toc, unidades: st.unidades, lecturas: st.lecturas, actividades: st.actividades, evaluaciones: st.evaluaciones, conceptos: st.conceptos, imagenes: ex.images, scanned: st.scanned, ocrDone: [] }); if (!x.offset || x.offsetAuto) { x.offset = st.offset; x.offsetAuto = st.offsetAuto; } });
      toast(`«${t.title}» indexado: ${pdf.numPages} páginas${st.scanned.length ? `, ${st.scanned.length} escaneadas sin texto` : ''}.`);
    } catch (e: any) { update(d => { const x = d.textos.find(y => y.id === t.id); if (x) x.status = 'error'; }); toast('No se pudo leer el PDF: ' + (e?.message || e)); }
    setProg(p => { const q = { ...p }; delete q[t.id]; return q; });
  };
  return { prog, indexar };
}

function Clasificar({ t, onClose }: { t: TextoDoc; onClose: () => void }) {
  const { state, update } = useStore(); const [d, setD] = useState<TextoDoc>(JSON.parse(JSON.stringify(t)));
  const grupos = Array.from(new Set(state.textos.filter(x => x.id !== t.id).map(x => x.grupo || x.title)));
  return <Modal title="Clasificar documento" onClose={onClose}>
    <div className="form-grid">
      <Field label="Título" wide><Text value={d.title} onChange={v => setD({ ...d, title: v })} /></Field>
      <Field label="Tipo de documento"><Select value={d.kind} onChange={v => setD({ ...d, kind: v })} options={KINDS_TX.map(k => ({ value: k, label: k }))} /></Field>
      <Field label="Asignatura"><Select value={d.subject} onChange={v => setD({ ...d, subject: v })} options={SUBJECTS.map(s => ({ value: s.key, label: s.label }))} /></Field>
      <Field label="Año o edición"><Text value={d.edicion} onChange={v => setD({ ...d, edicion: v })} placeholder="Ej.: 2023" /></Field>
      <Field label="Área formativa"><Select value={d.area} onChange={v => setD({ ...d, area: v as AreaKey | '' })} empty="Todas" options={AREAS.map(a => ({ value: a.key, label: a.label }))} /></Field>
      <Field label="Autor o editorial"><Text value={d.autor} onChange={v => setD({ ...d, autor: v })} /></Field>
      <Field label="Unidad temática"><Text value={d.unidadTematica} onChange={v => setD({ ...d, unidadTematica: v })} /></Field>
      <Field label="Versión de (agrupar ediciones)" hint="Elige el texto del que este archivo es otra versión."><Select value={d.grupo} onChange={v => setD({ ...d, grupo: v })} empty="Documento independiente" options={grupos.map(g => ({ value: g, label: g }))} /></Field>
      <Field label="Página impresa 1 = página PDF" hint={t.offsetAuto ? 'Detectado automáticamente; verifica.' : 'Para distinguir la numeración impresa de la digital.'}><Text type="number" value={d.offset + 1} onChange={v => setD({ ...d, offset: Math.max(0, Number(v) - 1), offsetAuto: false })} /></Field>
    </div>
    <Field label="Niveles" wide><div className="chips">{LEVELS.map(l => { const on = d.levels.includes(l.key); return <button key={l.key} className={'chip' + (on ? ' on' : '')} onClick={() => setD({ ...d, levels: on ? d.levels.filter(x => x !== l.key) : [...d.levels, l.key] })}>{l.label}</button>; })}</div></Field>
    <div className="row end"><button className="btn primary" onClick={() => { update(s => { const i = s.textos.findIndex(x => x.id === t.id); if (i >= 0) s.textos[i] = { ...d, grupo: d.grupo }; }); onClose(); }}>Guardar</button></div>
  </Modal>;
}

function Analisis({ t, onClose, onOpen }: { t: TextoDoc; onClose: () => void; onOpen: () => void }) {
  const pages = useTextoPages(t);
  const L = (title: string, items: { title: string; page: number }[]) => items.length ? <details open={items.length < 15}><summary>{title} ({items.length})</summary><ul className="small">{items.map((m, i) => <li key={i}>{m.title} — {pagLabel(t, m.page)}</li>)}</ul></details> : null;
  const P = (title: string, ps: number[]) => ps.length ? <p className="small"><b>{title}:</b> PDF {formatRange(ps)}{ps.length > 0 && t.offset ? ` · impresas ${formatRange(ps.map(p => p - t.offset).filter(p => p > 0))}` : ''}</p> : null;
  return <Modal title={'Análisis · ' + t.title} onClose={onClose} wide>
    <p className="note">Estructura detectada automáticamente a partir del texto del PDF. Puede estar incompleta: verifica en el visor antes de usarla. Numeración: página impresa = página PDF − {t.offset}.</p>
    <div className="kpis">
      <div className="kpi"><b>{t.numPages}</b><span>páginas</span></div>
      <div className="kpi"><b>{t.unidades.length}</b><span>unidades</span></div>
      <div className="kpi"><b>{t.lecturas.length}</b><span>lecturas detectadas</span></div>
      <div className="kpi"><b>{t.actividades.length}</b><span>páginas con actividades</span></div>
      <div className="kpi"><b>{t.evaluaciones.length}</b><span>páginas de evaluación</span></div>
      <div className="kpi"><b>{t.imagenes.length}</b><span>páginas con imágenes</span></div>
    </div>
    {L('Índice', t.toc)}{L('Unidades', t.unidades)}{L('Lecturas literarias y no literarias', t.lecturas)}
    {P('Actividades', t.actividades)}{P('Evaluaciones', t.evaluaciones)}{P('Conceptos y glosario', t.conceptos)}{P('Imágenes e infografías', t.imagenes)}
    {P('Páginas escaneadas sin texto', t.scanned.filter(p => !t.ocrDone.includes(p)))}{P('Páginas con OCR', t.ocrDone)}
    <p className="muted small">{pages ? `Índice de texto: ${pages.reduce((x, p) => x + p.length, 0).toLocaleString('es-CL')} caracteres.` : ''}</p>
    <div className="row end"><button className="btn primary" onClick={onOpen}>Abrir visor</button></div>
  </Modal>;
}

export function Textos() {
  const { state, update, teacher, toast, ask, cloud, mode } = useStore();
  const { prog, indexar } = useIndexer();
  const [clas, setClas] = useState<TextoDoc | null>(null); const [ana, setAna] = useState<TextoDoc | null>(null); const [ver, setVer] = useState<TextoDoc | null>(null);
  const [lv, setLv] = useState(''); const [q, setQ] = useState(''); const [ocr, setOcr] = useState<Record<string, string>>({});
  const [ia, setIa] = useState(false); React.useEffect(() => { aiAvailable().then(setIa); }, []);
  const mine = state.textos.filter(t => (!lv || t.levels.includes(lv as any)) && (!q || (t.title + t.autor + t.kind + t.unidadTematica).toLowerCase().includes(q.toLowerCase())));
  const grupos = useMemo(() => { const g = new Map<string, TextoDoc[]>(); mine.forEach(t => { const k = t.grupo || t.title; g.set(k, [...(g.get(k) || []), t]); }); return Array.from(g.entries()); }, [mine]);

  const subir = async (files: FileList) => {
    for (const f of Array.from(files)) {
      if (!/pdf$/i.test(f.type) && !/\.pdf$/i.test(f.name)) { toast(`${f.name} no es un PDF.`); continue; }
      const t = nuevo(f, teacher!.id); update(d => { d.textos.unshift(t); });
      await savePdf(t.id, f);
      uploadAsset(f).then(id => { if (id) update(d => { const x = d.textos.find(y => y.id === t.id); if (x) x.assetId = id; }); });
      setClas(t); indexar(t, f);
    }
  };
  const correrOcr = async (t: TextoDoc) => {
    const pend = t.scanned.filter(p => !t.ocrDone.includes(p)); if (!pend.length) return;
    if (!(await ask(`Se reconocerá el texto de ${pend.length} páginas escaneadas usando la IA de Claude (una imagen por página). Puede tardar varios minutos.`, 'Iniciar OCR'))) return;
    const b = await loadPdf(t.id, t.assetId); if (!b) { toast('No se encontró el PDF en este dispositivo.'); return; }
    const pdf = await openPdf(await b.arrayBuffer()); const pages = (await loadPages(t.id, t.numPages, cloud.current)) || [];
    const done: number[] = [];
    for (let i = 0; i < pend.length; i++) {
      setOcr(o => ({ ...o, [t.id]: `OCR ${i + 1}/${pend.length}` }));
      try { const txt = await aiOcr(await pageImage(pdf, pend[i])); if (txt) { pages[pend[i] - 1] = txt; done.push(pend[i]); } }
      catch (e: any) { toast(e?.message || 'OCR interrumpido.'); break; }
    }
    if (done.length) {
      await savePages(t.id, pages, cloud.current);
      const st = detectStructure(pages, t.toc);
      update(d => { const x = d.textos.find(y => y.id === t.id); if (!x) return; x.ocrDone = Array.from(new Set([...x.ocrDone, ...done])); x.unidades = st.unidades.length ? st.unidades : x.unidades; x.lecturas = st.lecturas; x.actividades = st.actividades; x.evaluaciones = st.evaluaciones; x.conceptos = st.conceptos; x.indexedAt = Date.now(); });
      toast(`OCR listo en ${done.length} páginas. Revisa el texto reconocido en el visor.`);
    }
    setOcr(o => { const p = { ...o }; delete p[t.id]; return p; });
  };

  if (ver) return <div className="stack">
    <div className="page-title row"><div><h1>{ver.title}</h1><p className="muted">{ver.kind} · {ver.levels.map(levelLabel).join(', ')}</p></div><div className="grow" /><button className="btn" onClick={() => setVer(null)}>Volver a la biblioteca</button></div>
    <PdfViewer texto={state.textos.find(t => t.id === ver.id) || ver} />
  </div>;

  return (
    <div className="stack">
      <div className="page-title row"><div><h1>Textos escolares y documentos</h1><p className="muted">Carga textos del estudiante, guías didácticas, antologías y libros del plan lector en PDF. Se indexan por página para buscarlos y citarlos desde las planificaciones.</p></div>
        <div className="grow" /><label className="btn primary">+ Cargar PDF<input type="file" accept="application/pdf,.pdf" multiple hidden onChange={e => e.target.files && subir(e.target.files)} /></label></div>
      <p className="note small">Los documentos son privados de cada docente. Úsalos según sus permisos y derechos de autor: la app cita páginas y resume actividades, sin reproducir el libro. {mode === 'nube' ? 'Los PDF de hasta 32 MB también se guardan en la nube para abrirlos en otros dispositivos.' : 'Los PDF quedan guardados en este navegador.'}</p>
      <Card><div className="row wrap"><div className="grow"><Text value={q} onChange={setQ} placeholder="Buscar por título, autor o tipo" /></div><Select value={lv} onChange={setLv} empty="Todos los niveles" options={LEVELS.map(l => ({ value: l.key, label: l.label }))} /></div></Card>
      {!grupos.length && <Empty>Aún no hay documentos. Carga el PDF de un texto escolar para comenzar.</Empty>}
      {grupos.map(([g, docs]) => (
        <Card key={g} title={g} actions={docs.length > 1 ? <Badge tone="blue">{docs.length} versiones</Badge> : undefined}>
          {docs.map(t => (
            <div key={t.id} className="tx-row">
              <div>
                <div className="row wrap"><b>{t.title}</b><Badge tone="yellow">{t.kind}</Badge>{t.edicion && <Badge tone="grey">{t.edicion}</Badge>}
                  <Badge tone={t.status === 'indexado' ? 'green' : t.status === 'error' ? 'red' : 'grey'}>{{ 'sin-indexar': 'Sin indexar', indexando: 'Indexando', indexado: 'Indexado', error: 'Error' }[t.status]}</Badge>
                  {t.assetId ? <Badge tone="blue">En la nube</Badge> : <Badge tone="grey">Solo este navegador</Badge>}</div>
                <span className="muted small">{[t.levels.map(levelLabel).join(', '), t.autor, t.numPages ? `${t.numPages} páginas` : '', `${(t.sizeBytes / 1048576).toFixed(1)} MB`, t.offset ? `impresa = PDF − ${t.offset}` : ''].filter(Boolean).join(' · ')}</span>
                {prog[t.id] !== undefined && <Bar value={prog[t.id]} label="Indexando" />}
                {t.scanned.length > t.ocrDone.length && t.status === 'indexado' && <p className="small warn">{t.scanned.length - t.ocrDone.length} páginas escaneadas sin texto. {ia ? 'Usa OCR para reconocerlas.' : 'El OCR requiere abrir la app dentro de Claude.'}</p>}
              </div>
              <div className="row wrap">
                <button className="btn sm" disabled={t.status !== 'indexado'} onClick={() => setVer(t)}>Abrir visor</button>
                <button className="btn ghost sm" disabled={t.status !== 'indexado'} onClick={() => setAna(t)}>Análisis</button>
                <button className="btn ghost sm" onClick={() => setClas(t)}>Clasificar</button>
                {ia && t.scanned.length > t.ocrDone.length && <button className="btn ghost sm" disabled={!!ocr[t.id]} onClick={() => correrOcr(t)}>{ocr[t.id] || 'OCR'}</button>}
                <button className="btn ghost sm" disabled={t.status === 'indexando'} onClick={() => indexar(t)}>Reindexar</button>
                <button className="btn ghost sm danger" onClick={async () => { if (await ask(`¿Eliminar «${t.title}» de la biblioteca? Se borran el PDF guardado, su índice y sus notas. Las planificaciones conservan las referencias como texto.`, 'Eliminar')) { await removeTexto(t.id, t.numPages, t.assetId, cloud.current); update(d => { d.textos = d.textos.filter(x => x.id !== t.id); }); } }}>Eliminar</button>
              </div>
            </div>))}
        </Card>))}
      {clas && <Clasificar t={state.textos.find(x => x.id === clas.id) || clas} onClose={() => setClas(null)} />}
      {ana && <Analisis t={state.textos.find(x => x.id === ana.id) || ana} onClose={() => setAna(null)} onOpen={() => { setVer(ana); setAna(null); }} />}
    </div>
  );
}
