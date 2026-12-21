import React, { useEffect, useState } from 'react';
import { useStore } from '../lib/store';
import { CONTEXTO, PROGRAMS, levelLabel, oaText } from '../data/curriculum';
import type { Activity, ModalidadTexto, TextRef, TextoDoc, UnitPlan } from '../lib/types';
import { Area, Badge, Card, Chips, Field, Select, Text } from '../ui/kit';
import { loadPages } from '../lib/textstore';
import { formatRange, parseRange, search, verifica } from '../lib/search';
import { pagLabel, impresa } from '../ui/PdfViewer';
import { aiAdaptar, aiRelacionar } from '../lib/ai';
import { courseById } from '../lib/helpers';
import { uid } from '../lib/defaults';

export const MODALIDADES: { key: ModalidadTexto; label: string }[] = [
  { key: 'basada', label: 'Basada principalmente en el texto escolar' }, { key: 'combinada', label: 'Texto escolar con actividades complementarias' },
  { key: 'independiente', label: 'Independiente del texto escolar' }, { key: 'paginas', label: 'Páginas o capítulos seleccionados por el docente' },
];
const ADAPT = ['Simplificar instrucciones', 'Aumentar la complejidad', 'Estrategias de comprensión lectora', 'Actividades de reforzamiento', 'Transformar ejercicios en juegos didácticos', 'Trabajo colaborativo', 'Actividades diversificadas', 'Evaluaciones complementarias', 'Contextualizar según la especialidad TP'];

const emptyRef = (t: TextoDoc): TextRef => ({ docId: t.id, titulo: t.title, unidadTexto: '', paginas: [], lecturas: '', actividades: '', complementarias: '', estrategias: '', evaluaciones: '' });
export const pagsTxt = (t: TextoDoc | undefined, ps: number[]) => !ps.length ? '' : t && t.offset ? `pp. ${formatRange(ps.map(p => impresa(t, p)))} (PDF ${formatRange(ps)})` : `pp. ${formatRange(ps)}`;

/** Verificación de una referencia: páginas existentes e indexadas; lecturas cuyo título aparece en alguna página citada. */
export function verificar(t: TextoDoc | undefined, r: TextRef, pages: string[] | null) {
  const out: string[] = [];
  if (!t) { out.push('El documento ya no está en la biblioteca: las páginas no se pueden verificar.'); return out; }
  r.paginas.filter(p => p < 1 || p > t.numPages).forEach(p => out.push(`La página PDF ${p} no existe (el documento tiene ${t.numPages}).`));
  if (!pages) { if (r.paginas.length) out.push('El índice del documento no está disponible en este dispositivo: no se verificaron las páginas.'); return out; }
  r.paginas.filter(p => p <= t.numPages && !(pages[p - 1] || '').trim()).forEach(p => out.push(`La página ${pagLabel(t, p)} no tiene texto indexado (¿escaneada?).`));
  r.lecturas.split('\n').map(l => l.replace(/^[•\-\s]+/, '').split(/\s[—–-]\s|\(p/)[0].trim()).filter(l => l.length > 3).forEach(l => {
    if (!r.paginas.some(p => verifica(pages[p - 1], l))) out.push(`No se encontró «${l.slice(0, 60)}» en las páginas citadas.`);
  });
  return out;
}

/** Agrupa las páginas recuperadas en el tramo de 20 páginas con mayor puntaje (un capítulo o lección). */
export function cluster(h: { page: number; score: number }[]) {
  if (!h.length) return [] as number[]; let best = h[0].page, bs = -1;
  h.forEach(a => { const sc = h.filter(b => b.page >= a.page && b.page < a.page + 20).reduce((x, b) => x + b.score, 0); if (sc > bs) { bs = sc; best = a.page; } });
  return h.filter(b => b.page >= best && b.page < best + 20).slice(0, 6).map(b => b.page).sort((a, b) => a - b);
}
/** Referencia automática (sin IA): páginas recuperadas por coincidencia con los OA y estructura detectada del libro. */
export function refAuto(t: TextoDoc, pg: string[], q: string): TextRef {
  const r = emptyRef(t); const ps = cluster(search([{ id: t.id, pages: pg }], q, 12)); if (!ps.length) return r;
  const lo = ps[0], hi = ps[ps.length - 1];
  r.paginas = ps; const u = [...t.unidades].reverse().find(x => x.page <= lo); if (u) r.unidadTexto = u.title;
  const lect = t.lecturas.filter(l => l.page >= lo && l.page <= hi); if (lect.length) r.lecturas = lect.slice(0, 6).map(l => `• ${l.title} — ${pagLabel(t, l.page)}`).join('\n');
  const acts = t.actividades.filter(a => a >= lo && a <= hi + 2); if (acts.length) r.actividades = `Actividades del texto en ${pagsTxt(t, acts.slice(0, 8))}.`;
  const ev = t.evaluaciones.filter(a => a >= lo - 2 && a <= hi + 10); if (ev.length) r.evaluaciones = `Evaluación del texto en ${pagsTxt(t, ev.slice(0, 4))}.`;
  r.estrategias = 'Antes de leer: propósito y predicciones a partir del título e imágenes. Durante: preguntas de verificación y anotaciones al margen. Después: resumen, preguntas inferenciales y críticas.';
  return r;
}
export function actividadesTexto(t: TextoDoc, r: TextRef, m: ModalidadTexto): Activity[] {
  if (m === 'independiente' || !r.paginas.length) return [];
  const pgs = pagsTxt(t, r.paginas); const mat = `Texto escolar «${t.title}», ${pgs}.`;
  const a: Activity[] = [{ id: uid(), text: `Trabajo con el texto escolar «${t.title}» (${pgs}): lectura con estrategias de comprensión antes, durante y después, y desarrollo de las actividades del libro${r.unidadTexto ? ' de ' + r.unidadTexto : ''}.`, eval: 'Revisión de las actividades del libro con retroalimentación.', material: mat, lugar: 'Sala de clases' }];
  if (m === 'basada') a.push({ id: uid(), text: `Evaluación de proceso con las preguntas y evaluaciones del texto escolar${r.evaluaciones ? ' (' + r.evaluaciones.replace(/\.$/, '') + ')' : ''}, complementada con un ticket de salida.`, eval: 'Evaluación formativa del texto escolar.', material: mat, lugar: 'Sala de clases' });
  return a;
}

export function TextoUnidad({ p, set, ia, ctx, onViewer }: { p: UnitPlan; set: (fn: (p: UnitPlan) => void) => void; ia: boolean; ctx: any; onViewer: (id: string) => void }) {
  const { state, cloud, toast } = useStore();
  const level = courseById(state, p.courseId)?.level;
  const disponibles = state.textos.filter(t => t.status === 'indexado' && (!t.levels.length || !level || t.levels.includes(level)));
  const [add, setAdd] = useState(''); const [busy, setBusy] = useState(''); const [hits, setHits] = useState<Record<string, { page: number; snippet: string }[]>>({});
  const [opts, setOpts] = useState<string[]>(['Estrategias de comprensión lectora']);
  const [pagesMap, setPagesMap] = useState<Record<string, string[] | null>>({});
  const refs = p.textos || [];
  useEffect(() => { refs.forEach(r => { const t = state.textos.find(x => x.id === r.docId); if (t && pagesMap[r.docId] === undefined) loadPages(t.id, t.numPages, cloud.current).then(pg => setPagesMap(m => ({ ...m, [r.docId]: pg }))); }); }, [refs.map(r => r.docId).join()]);
  const query = () => [p.unitTitle, ...p.oas.map(n => oaText(p.program, n)), ...(p.conceptuales || '').split('\n').slice(0, 6)].join(' ');
  const setRef = (i: number, fn: (r: TextRef) => void) => set(x => { x.textos = x.textos || []; fn(x.textos[i]); });

  const relacionarReglas = (i: number) => {
    const r = refs[i]; const t = state.textos.find(x => x.id === r.docId); const pg = pagesMap[r.docId]; if (!t || !pg) return;
    const h = search([{ id: t.id, pages: pg }], query(), 12); setHits(m => ({ ...m, [t.id]: h }));
    if (!h.length) { toast('No se encontraron páginas relacionadas con los OA.'); return; }
    const ps = cluster(h); const lo = ps[0], hi = ps[ps.length - 1];
    const unidad = [...t.unidades].reverse().find(u => u.page <= lo);
    setRef(i, rr => {
      if (!rr.paginas.length) rr.paginas = ps;
      if (!rr.unidadTexto && unidad) rr.unidadTexto = unidad.title;
      const lect = t.lecturas.filter(l => rr.paginas.includes(l.page) || (l.page >= lo && l.page <= hi));
      if (!rr.lecturas && lect.length) rr.lecturas = lect.slice(0, 6).map(l => `• ${l.title} — ${pagLabel(t, l.page)}`).join('\n');
      const acts = t.actividades.filter(a => a >= lo && a <= hi + 2);
      if (!rr.actividades && acts.length) rr.actividades = `Actividades del texto en ${pagsTxt(t, acts.slice(0, 8))}.`;
      const ev = t.evaluaciones.filter(a => a >= lo - 2 && a <= hi + 10);
      if (!rr.evaluaciones && ev.length) rr.evaluaciones = `Evaluación del texto en ${pagsTxt(t, ev.slice(0, 4))}.`;
      if (!rr.estrategias) rr.estrategias = 'Antes de leer: propósito y predicciones a partir del título e imágenes. Durante: preguntas de verificación y anotaciones al margen. Después: resumen, preguntas inferenciales y críticas.';
    });
    toast('Páginas relacionadas encontradas por coincidencia con los OA. Revisa y ajusta.');
  };
  const relacionarIA = async (i: number) => {
    const r = refs[i]; const t = state.textos.find(x => x.id === r.docId); const pg = pagesMap[r.docId]; if (!t || !pg || !ctx) return;
    setBusy('rel' + i);
    try {
      const base = r.paginas.length ? r.paginas : search([{ id: t.id, pages: pg }], query(), 10).map(h => h.page);
      const disp = base.slice(0, 10).map(n => ({ pdf: n, impresa: impresa(t, n), texto: pg[n - 1] || '' }));
      const res = (await aiRelacionar(ctx, p, t.title, disp)).filter(x => base.includes(x.pagina));
      if (!res.length) { toast('La IA no encontró relaciones verificables en esas páginas.'); return; }
      const ok = (s?: string, n?: number) => s && n && verifica(pg[n - 1], s);
      setRef(i, rr => {
        rr.paginas = Array.from(new Set([...rr.paginas, ...res.map(x => x.pagina)])).sort((a, b) => a - b);
        const lect = res.filter(x => x.lectura).map(x => `• ${x.lectura} — ${pagLabel(t, x.pagina)}${ok(x.lectura, x.pagina) ? '' : ' (sin verificar)'}`);
        if (lect.length) rr.lecturas = lect.join('\n');
        rr.actividades = res.filter(x => x.actividad).map(x => `• ${x.actividad} (${pagLabel(t, x.pagina)})`).join('\n') || rr.actividades;
        rr.estrategias = Array.from(new Set(res.map(x => x.estrategia).filter(Boolean))).join(' ') || rr.estrategias;
        rr.evaluaciones = res.filter(x => x.evaluacion).map(x => `• ${x.evaluacion} (${pagLabel(t, x.pagina)})`).join('\n') || rr.evaluaciones;
      });
      set(x => { x.origin = 'ia'; });
      toast('Relación propuesta con IA a partir de las páginas recuperadas. Las referencias no encontradas en el texto quedan marcadas.');
    } catch (e: any) { toast(e?.message || 'IA no disponible.'); } finally { setBusy(''); }
  };
  const adaptar = async (i: number, conIA: boolean) => {
    const r = refs[i]; const t = state.textos.find(x => x.id === r.docId); if (!t) return;
    if (!r.paginas.length) { toast('Primero indica las páginas del texto escolar.'); return; }
    const pgs = pagsTxt(t, r.paginas); const pg = pagesMap[r.docId];
    let acts: Activity[] = [];
    if (conIA && pg && ctx) {
      setBusy('ad' + i);
      try { acts = (await aiAdaptar(ctx, p, t.title, r.paginas.slice(0, 8).map(n => ({ pdf: n, impresa: impresa(t, n), texto: pg[n - 1] || '' })), opts)).map(a => ({ ...a, id: uid() })); set(x => { x.origin = 'ia'; }); }
      catch (e: any) { toast(e?.message || 'IA no disponible.'); } finally { setBusy(''); }
    } else {
      const cx = CONTEXTO[courseById(state, p.courseId)?.area || 'general'];
      const T: Record<string, [string, string]> = {
        'Simplificar instrucciones': [`Actividades del texto escolar «${t.title}» (${pgs}) con instrucciones reescritas en pasos breves y numerados, vocabulario clave explicado y un ejemplo modelado por el docente.`, 'Verificación paso a paso; revisión en plenario.'],
        'Aumentar la complejidad': [`Extensión de las actividades de ${pgs}: preguntas de evaluación crítica, comparación con otro texto leído y una respuesta escrita argumentada.`, 'Rúbrica breve de respuesta argumentada.'],
        'Estrategias de comprensión lectora': [`Lectura de ${pgs} con estrategias explícitas: propósito y predicción (antes), preguntas y anotaciones al margen (durante), resumen y preguntas inferenciales (después).`, 'Ficha de estrategias y preguntas de verificación.'],
        'Actividades de reforzamiento': [`Guía de reforzamiento basada en ${pgs} para estudiantes con logro bajo: ejercicios graduados con ejemplos y retroalimentación inmediata.`, 'Revisión de la guía y nuevo intento.'],
        'Transformar ejercicios en juegos didácticos': [`Los ejercicios de ${pgs} se transforman en un juego por equipos (tarjetas de preguntas o trivia con puntaje) sobre la lectura.`, 'Registro de respuestas justificadas.'],
        'Trabajo colaborativo': [`Resolución en equipos con roles de las actividades de ${pgs}; cada equipo presenta una respuesta y la justifica con el texto.`, 'Coevaluación del trabajo en equipo.'],
        'Actividades diversificadas': [`Las actividades de ${pgs} se ofrecen en tres niveles: con apoyo (preguntas guiadas y glosario), base (actividad del libro) y desafío (producción propia).`, 'Lista de cotejo según nivel elegido.'],
        'Evaluaciones complementarias': [`Minicontrol y ticket de salida construidos a partir de ${pgs}, con preguntas de localización, inferencia y opinión fundamentada.`, 'Minicontrol con retroalimentación.'],
        'Contextualizar según la especialidad TP': [`Las actividades de ${pgs} se contextualizan con ${cx.textos.slice(0, 2).join(' y ')}: los estudiantes aplican lo leído a ${cx.situaciones[0]}.`, 'Producto contextualizado con pauta.'],
      };
      acts = opts.filter(o => T[o]).map(o => ({ id: uid(), text: T[o][0] + ` (adaptado del texto escolar, ${o.toLowerCase()})`, eval: T[o][1], material: `Texto escolar «${t.title}», ${pgs}.`, lugar: 'Sala de clases' }));
    }
    if (acts.length) { set(x => { const k = Math.max(1, x.actividades.length - 2); x.actividades.splice(k, 0, ...acts); }); toast(`${acts.length} actividades adaptadas agregadas a la secuencia.`); }
  };

  return (
    <Card title="Texto escolar y documentos" actions={disponibles.length ? <div className="row"><Select value={add} onChange={setAdd} empty="Agregar texto de la biblioteca…" options={disponibles.filter(t => !refs.some(r => r.docId === t.id)).map(t => ({ value: t.id, label: `${t.title}${t.edicion ? ' (' + t.edicion + ')' : ''}` }))} />
      <button className="btn sm" disabled={!add} onClick={() => { const t = state.textos.find(x => x.id === add)!; set(x => { x.textos = [...(x.textos || []), emptyRef(t)]; if (!x.modalidadTexto) x.modalidadTexto = 'combinada'; }); setAdd(''); }}>Agregar</button></div> : undefined}>
      <Field label="Modalidad de uso del texto escolar"><Select value={p.modalidadTexto || 'independiente'} onChange={v => set(x => { x.modalidadTexto = v; })} options={MODALIDADES.map(m => ({ value: m.key, label: m.label }))} /></Field>
      {!disponibles.length && !refs.length && <p className="muted small">No hay textos indexados para {level ? levelLabel(level) : 'este nivel'}. Cárgalos en «Textos escolares y documentos».</p>}
      {refs.map((r, i) => {
        const t = state.textos.find(x => x.id === r.docId); const pg = pagesMap[r.docId] ?? null; const warn = verificar(t, r, pg);
        return (
          <div key={r.docId} className="tx-ref">
            <div className="row wrap"><b>{r.titulo}</b>{t && <Badge tone="grey">{t.kind}</Badge>}{warn.length ? <Badge tone="yellow">{warn.length} por verificar</Badge> : r.paginas.length ? <Badge tone="green">Referencias verificadas</Badge> : null}<div className="grow" />
              {t && <button className="btn ghost sm" onClick={() => onViewer(t.id)}>Abrir visor al lado</button>}
              <button className="btn ghost sm" disabled={!pg} onClick={() => relacionarReglas(i)}>Buscar páginas por OA</button>
              {ia && <button className="btn ghost sm" disabled={!pg || !!busy} onClick={() => relacionarIA(i)}>{busy === 'rel' + i ? 'IA…' : '✦ Relacionar con IA'}</button>}
              <button className="btn ghost sm danger" onClick={() => set(x => { x.textos = (x.textos || []).filter(y => y.docId !== r.docId); })}>Quitar</button></div>
            {hits[r.docId]?.length ? <details><summary className="small">Páginas recuperadas ({hits[r.docId].length})</summary><ul className="small">{hits[r.docId].map(h => <li key={h.page}><button className="link" onClick={() => setRef(i, rr => { rr.paginas = Array.from(new Set([...rr.paginas, h.page])).sort((a, b) => a - b); })}>+ {t ? pagLabel(t, h.page) : h.page}</button> {h.snippet}</li>)}</ul></details> : null}
            <div className="form-grid">
              <Field label="Unidad del texto escolar"><Text value={r.unidadTexto} onChange={v => setRef(i, x => { x.unidadTexto = v; })} /></Field>
              <Field label="Páginas del PDF (ej.: 34-40, 52)" hint={t ? pagsTxt(t, r.paginas) : ''}><Text value={formatRange(r.paginas)} onChange={v => setRef(i, x => { x.paginas = parseRange(v, t?.numPages || 2000); })} /></Field>
            </div>
            <div className="grid2">
              <Field label="Lecturas seleccionadas"><Area value={r.lecturas} onChange={v => setRef(i, x => { x.lecturas = v; })} rows={2} /></Field>
              <Field label="Actividades recomendadas del libro"><Area value={r.actividades} onChange={v => setRef(i, x => { x.actividades = v; })} rows={2} /></Field>
              <Field label="Actividades complementarias"><Area value={r.complementarias} onChange={v => setRef(i, x => { x.complementarias = v; })} rows={2} /></Field>
              <Field label="Estrategias de comprensión"><Area value={r.estrategias} onChange={v => setRef(i, x => { x.estrategias = v; })} rows={2} /></Field>
              <Field label="Evaluaciones vinculadas"><Area value={r.evaluaciones} onChange={v => setRef(i, x => { x.evaluaciones = v; })} rows={2} /></Field>
            </div>
            {warn.length > 0 && <ul className="warn small">{warn.map((w, k) => <li key={k}>{w}</li>)}</ul>}
            <details><summary className="small">Adaptar actividades del libro al curso</summary>
              <Chips options={ADAPT} value={opts} onChange={setOpts} />
              <div className="row wrap"><button className="btn sm" disabled={!opts.length} onClick={() => adaptar(i, false)}>Agregar actividades adaptadas</button>
                {ia && <button className="btn ghost sm" disabled={!opts.length || !!busy} onClick={() => adaptar(i, true)}>{busy === 'ad' + i ? 'IA…' : '✦ Adaptar con IA leyendo las páginas'}</button>}</div>
            </details>
          </div>);
      })}
      <p className="muted small">El texto escolar complementa la planificación: los OA oficiales siguen siendo la referencia curricular principal.</p>
    </Card>
  );
}
