import React, { useEffect, useRef, useState } from 'react';
import { useStore } from '../lib/store';
import { useNav } from '../App';
import { PROGRAMS, levelLabel, subjectLabel } from '../data/curriculum';
import type { Activity, AnnualPlan, ClassPlan, ClassesPlan, InstrumentPlan, Plan, ProjectPlan, UnitPlan } from '../lib/types';
import { INSTRUMENTOS, nota, puntajeMax } from '../lib/evaluacion';
import { TextoUnidad } from './TextoUnidad';
import { PdfViewer } from '../ui/PdfViewer';
import { Area, Badge, Card, Empty, Field, Modal, Select, Text, fmtDate } from '../ui/kit';
import { PreviewModal, useExport } from '../ui/Preview';
import { docFor } from '../export/model';
import { courseById, courseLabel, typeLabel } from '../lib/helpers';
import { ctxFrom, generarClases, generarUnidad, indicadoresOficiales, indicadoresPropuestos, reprogramar, adecuaciones } from '../lib/generator';
import { aiAvailable, aiClase, aiSeccion } from '../lib/ai';
import { fmtLong, monthsBetween, sessions } from '../lib/calendar';
import { uid } from '../lib/defaults';

export function Editor({ id }: { id: string }) {
  const { state, savePlan, update, deletePlan, ask, toast, mode, publishShared } = useStore(); const { go } = useNav();
  const stored = state.plans.find(p => p.id === id);
  const [draft, setDraft] = useState<Plan | null>(stored ? JSON.parse(JSON.stringify(stored)) : null);
  const baseline = useRef<string>(stored ? JSON.stringify({ ...stored, history: [], updatedAt: 0 }) : '');
  const [preview, setPreview] = useState<number | 'all' | null>(null);
  const [hist, setHist] = useState(false); const [adapt, setAdapt] = useState(false);
  const [ia, setIa] = useState(false);
  const [saved, setSaved] = useState(true); const [visor, setVisor] = useState('');
  useEffect(() => { aiAvailable().then(setIa); }, []);
  useEffect(() => { if (stored && (!draft || draft.id !== stored.id)) { setDraft(JSON.parse(JSON.stringify(stored))); baseline.current = JSON.stringify({ ...stored, history: [], updatedAt: 0 }); } }, [id]);
  // Guardado automático (sin crear versión) para no perder trabajo
  useEffect(() => { if (!draft || saved) return; const t = setTimeout(() => { savePlan(draft, 'Autoguardado', false); setSaved(true); }, 1500); return () => clearTimeout(t); }, [draft, saved]);
  // Al salir del editor, la versión previa a la edición queda en el historial
  const draftRef = useRef(draft); draftRef.current = draft;
  useEffect(() => () => { const d = draftRef.current; if (d) pushVersion(d, 'Versión anterior a la edición'); }, []);

  function pushVersion(d: Plan, label: string) {
    const base = baseline.current; const cur = JSON.stringify({ ...d, history: [], updatedAt: 0 });
    if (!base || base === cur) return;
    update(s => { const i = s.plans.findIndex(p => p.id === d.id); if (i < 0) return; const next = JSON.parse(JSON.stringify(d)); next.history = [{ at: Date.now(), label, data: base }, ...(s.plans[i].history || [])].slice(0, 12); next.updatedAt = Date.now(); s.plans[i] = next; });
    baseline.current = cur;
  }
  if (!draft) return <Empty>La planificación no existe o fue eliminada. <button className="btn sm" onClick={() => go('planificaciones')}>Volver</button></Empty>;
  const set = (fn: (p: any) => void) => { setDraft(prev => { const n = JSON.parse(JSON.stringify(prev)); fn(n); return n; }); setSaved(false); };
  const course = courseById(state, draft.courseId);
  const ctx = ctxFrom(state, draft.teacherId, draft.courseId, draft.subject, { metodologias: draft.metodologias, partida: draft.partida, partidaDetalle: draft.partidaDetalle, instrucciones: draft.instrucciones, minutes: (draft as any).minutes || state.settings.classMinutes });

  const guardar = (final?: boolean) => {
    const d = { ...draft, status: final ? 'final' as const : draft.status };
    savePlan(d, '', false); setDraft(d); pushVersion(d, final ? 'Marcada como final' : 'Guardado manual'); setSaved(true); toast(final ? 'Guardada como versión final.' : 'Cambios guardados.');
  };
  const duplicar = () => { const c: Plan = { ...JSON.parse(JSON.stringify(draft)), id: uid(), title: draft.title + ' (copia)', createdAt: Date.now(), history: [], status: 'borrador', shared: false }; savePlan(c, 'Duplicada'); toast('Copia creada.'); go('editor', c.id); };

  return (
    <div className="stack">
      <div className="ed-head">
        <div>
          <div className="row wrap"><Badge tone={draft.type === 'anual' ? 'blue' : draft.type === 'unidad' ? 'yellow' : draft.type === 'clases' ? 'green' : 'grey'}>{typeLabel(draft.type)}</Badge><Badge tone={draft.status === 'final' ? 'green' : 'grey'}>{draft.status === 'final' ? 'Final' : 'Borrador'}</Badge><Badge tone="grey">{draft.origin === 'ia' ? 'Con apoyo de IA' : draft.origin === 'manual' ? 'Manual' : 'Plantillas y reglas'}</Badge>{draft.shared && <Badge tone="yellow">Compartida</Badge>}<span className="muted small">{saved ? 'Guardado' : 'Guardando…'}</span></div>
          <input className="title-in" value={draft.title} onChange={e => set(p => { p.title = e.target.value; })} aria-label="Título" />
          <p className="muted">{courseLabel(course)} · {subjectLabel(draft.subject)} · {state.teachers.find(t => t.id === draft.teacherId)?.name}</p>
        </div>
        <div className="row wrap ed-actions">
          <button className="btn primary" onClick={() => guardar()}>Guardar</button>
          <button className="btn" onClick={() => guardar(true)}>Guardar como final</button>
          <button className="btn yellow" onClick={() => { savePlan(draft, '', false); setSaved(true); setPreview('all'); }}>Vista previa y descarga</button>
          <details className="more"><summary className="btn ghost">Más acciones</summary><div className="menu">
            <button onClick={duplicar}>Duplicar</button>
            <button onClick={() => setAdapt(true)}>Adaptar a otro curso o especialidad</button>
            <button onClick={() => setHist(true)}>Historial de versiones ({draft.history?.length || 0})</button>
            <button disabled={mode !== 'nube'} title={mode !== 'nube' ? 'Requiere guardado en la nube' : ''} onClick={async () => { const on = !draft.shared; set(p => { p.shared = on; }); await publishShared('plan', { ...draft, shared: on }, on); toast(on ? 'Compartida con los docentes del departamento.' : 'Ya no se comparte.'); }}>{draft.shared ? 'Dejar de compartir' : 'Compartir con otros docentes'}</button>
            <button className="danger" onClick={async () => { if (await ask('¿Eliminar esta planificación? No se puede deshacer.', 'Eliminar')) { draftRef.current = null; deletePlan(draft.id); go('planificaciones'); } }}>Eliminar</button>
          </div></details>
        </div>
      </div>
      {draft.type === 'unidad' && <div className={visor ? 'split' : ''}><div className="stack"><UnitEditor p={draft} set={set} ia={ia} ctx={ctx} onViewer={setVisor} /></div>
        {visor && state.textos.find(t => t.id === visor) && <aside className="split-viewer"><div className="row"><b className="grow small">{state.textos.find(t => t.id === visor)!.title}</b><button className="btn ghost sm" onClick={() => setVisor('')}>Cerrar visor</button></div>
          <PdfViewer key={visor} compact startPage={(draft as UnitPlan).textos?.find(r => r.docId === visor)?.paginas[0]} texto={state.textos.find(t => t.id === visor)!} onUsePages={ps => { set((x: UnitPlan) => { x.textos = (x.textos || []).map(r => r.docId === visor ? { ...r, paginas: Array.from(new Set([...r.paginas, ...ps])).sort((a, b) => a - b) } : r); }); toast(`${ps.length} páginas vinculadas a la planificación.`); }} /></aside>}</div>}
      {draft.type === 'anual' && <AnnualEditor p={draft} set={set} ctx={ctx} />}
      {draft.type === 'instrumento' && <InstrumentEditor p={draft} set={set} />}
      {draft.type === 'proyecto' && <ProjectEditor p={draft} set={set} />}
      {draft.type === 'clases' && <ClassesEditor p={draft} set={set} ia={ia} ctx={ctx} onPreview={n => { savePlan(draft, '', false); setSaved(true); setPreview(n); }} />}
      {preview !== null && <PreviewModal m={docFor({ ...state, plans: state.plans.map(p => p.id === draft.id ? draft : p) }, draft, preview === 'all' ? undefined : preview)} onClose={() => setPreview(null)} />}
      {hist && <Modal title="Historial de versiones" onClose={() => setHist(false)}>
        {!draft.history?.length ? <Empty>Aún no hay versiones anteriores. Se crean al guardar cambios.</Empty> :
          <ul className="list">{draft.history.map((h, i) => <li key={i} className="row"><span><b>{h.label}</b><br /><span className="muted small">{fmtDate(h.at)}</span></span><div className="grow" />
            <button className="btn sm" onClick={async () => { if (await ask('¿Recuperar esta versión? La versión actual se guardará en el historial.', 'Recuperar')) { pushVersion(draft, 'Antes de recuperar una versión'); const old = JSON.parse(h.data); const r = { ...old, id: draft.id, history: draft.history }; setDraft(r); savePlan(r, '', false); baseline.current = JSON.stringify({ ...r, history: [], updatedAt: 0 }); setHist(false); toast('Versión recuperada.'); } }}>Recuperar</button></li>)}</ul>}
      </Modal>}
      {adapt && <AdaptModal p={draft} onClose={() => setAdapt(false)} />}
    </div>
  );
}

function AdaptModal({ p, onClose }: { p: Plan; onClose: () => void }) {
  const { state, savePlan, toast } = useStore(); const { go } = useNav();
  const [cid, setCid] = useState(''); const [regen, setRegen] = useState(true);
  const targets = state.courses.filter(c => c.id !== p.courseId);
  const target = state.courses.find(c => c.id === cid);
  const src = courseById(state, p.courseId);
  const sameLevel = target && src && target.level === src.level;
  return (
    <Modal title="Adaptar a otro curso o especialidad" onClose={onClose}>
      <div className="stack">
        <Field label="Curso de destino"><Select value={cid} onChange={setCid} empty="Elige un curso" options={targets.map(c => ({ value: c.id, label: `${courseLabel(c)} · ${c.area}` }))} /></Field>
        {target && !sameLevel && <p className="warn">El curso de destino es de otro nivel: los OA no coinciden. Se recomienda generar una planificación nueva con el asistente.</p>}
        {p.type === 'unidad' && <label className="check"><input type="checkbox" checked={regen} onChange={e => setRegen(e.target.checked)} /> Regenerar actividades y adecuaciones según la ficha y especialidad del curso de destino (los OA, fechas y horas se mantienen)</label>}
        <div className="row end"><button className="btn primary" disabled={!target || !sameLevel} onClick={() => {
          let c: Plan = { ...JSON.parse(JSON.stringify(p)), id: uid(), courseId: cid, title: p.title + ` (${courseLabel(target)})`, history: [], createdAt: Date.now(), status: 'borrador', shared: false };
          if (p.type === 'unidad' && regen) {
            const ctx = ctxFrom(state, p.teacherId, cid, p.subject, { metodologias: p.metodologias, partida: p.partida, partidaDetalle: p.partidaDetalle, instrucciones: p.instrucciones });
            if (ctx) { const u = p as UnitPlan; const g = generarUnidad(ctx, { unit: PROGRAMS[u.program].units.find(x => x.n === u.unitN) || null, title: u.unitTitle, n: u.unitN, oas: u.oas, hours: u.hours, start: u.start, end: u.end }); c = { ...g, id: c.id, title: c.title, proposito: u.proposito }; }
          }
          savePlan(c, 'Adaptada'); toast('Planificación adaptada.'); onClose(); go('editor', c.id);
        }}>Crear adaptación</button></div>
      </div>
    </Modal>
  );
}

// ---------- Unidad ----------
function Sec({ label, value, onChange, onRules, onIA, rows = 3 }: { label: string; value: string; onChange: (v: string) => void; onRules?: () => void; onIA?: () => void; rows?: number }) {
  const [busy, setBusy] = useState(false);
  return <div className="sec">
    <div className="sec-h"><span className="lbl">{label}</span>{onRules && <button className="btn ghost xs" onClick={onRules} title="Regenerar solo esta sección con plantillas y reglas">↻ Regenerar</button>}{onIA && <button className="btn ghost xs" disabled={busy} onClick={async () => { setBusy(true); try { await onIA(); } finally { setBusy(false); } }} title="Reescribir solo esta sección con IA">{busy ? 'IA…' : '✦ IA'}</button>}</div>
    <Area value={value} onChange={onChange} rows={rows} /></div>;
}

function UnitEditor({ p, set, ia, ctx, onViewer }: { p: UnitPlan; set: (fn: (p: UnitPlan) => void) => void; ia: boolean; ctx: any; onViewer: (id: string) => void }) {
  const { state, ask, toast } = useStore(); const { go } = useNav();
  const prog = PROGRAMS[p.program]; const unit = prog.units.find(u => u.n === p.unitN) || null;
  const classes = state.plans.filter(x => x.type === 'clases' && (x as ClassesPlan).unitPlanId === p.id);
  const regen = async (field: keyof UnitPlan, label: string) => {
    if (!ctx) return;
    if ((p as any)[field] && !(await ask(`¿Reemplazar «${label}» por una nueva propuesta? El texto actual quedará en el historial al guardar.`, 'Reemplazar'))) return;
    const g = generarUnidad(ctx, { unit, title: p.unitTitle, n: p.unitN, oas: p.oas, hours: p.hours, start: p.start, end: p.end });
    set(x => { (x as any)[field] = (g as any)[field]; });
  };
  const regenIA = async (field: keyof UnitPlan, label: string) => {
    if (!ctx) return;
    try { const t = await aiSeccion(ctx, p, field as string, label, String((p as any)[field] || '')); if (t) set(x => { (x as any)[field] = t; x.origin = 'ia'; }); } catch (e: any) { toast(e?.message || 'IA no disponible.'); }
  };
  const S = (field: keyof UnitPlan, label: string, rows = 3) => <Sec label={label} value={(p as any)[field]} onChange={v => set(x => { (x as any)[field] = v; })} onRules={() => regen(field, label)} onIA={ia ? () => regenIA(field, label) : undefined} rows={rows} />;
  const toggleOA = (n: number) => set(x => {
    if (x.oas.includes(n)) { x.oas = x.oas.filter(o => o !== n); delete x.indicadores[n]; delete x.indicadoresOrigen[n]; }
    else { x.oas = [...x.oas, n].sort((a, b) => a - b); const of = indicadoresOficiales(x.program, n, unit); x.indicadores[n] = of.length ? of.slice(0, 6) : indicadoresPropuestos(x.program, n); x.indicadoresOrigen[n] = of.length ? 'oficial' : 'propuesta'; }
  });
  const mv = (i: number, d: number) => set(x => { const a = x.actividades; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; });
  return (
    <div className="stack">
      <Card title="Datos de la unidad">
        <div className="form-grid">
          <Field label="N° unidad"><Text type="number" value={p.unitN} onChange={v => set(x => { x.unitN = Number(v); })} /></Field>
          <Field label="Nombre de la unidad"><Text value={p.unitTitle} onChange={v => set(x => { x.unitTitle = v; })} /></Field>
          <Field label="Inicio"><Text type="date" value={p.start} onChange={v => set(x => { x.start = v; x.months = monthsBetween(v, x.end); })} /></Field>
          <Field label="Término"><Text type="date" value={p.end} onChange={v => set(x => { x.end = v; x.months = monthsBetween(x.start, v); })} /></Field>
          <Field label="Mes(es)"><Text value={p.months} onChange={v => set(x => { x.months = v; })} /></Field>
          <Field label="Horas pedagógicas"><Text type="number" value={p.hours} onChange={v => set(x => { x.hours = Number(v); })} /></Field>
        </div>
        {S('proposito', 'Propósito de la unidad', 3)}
      </Card>
      <Card title="Objetivos de Aprendizaje e indicadores" actions={<Badge tone="blue">Texto oficial MINEDUC</Badge>}>
        <div className="chips">{prog.oas.map(o => <button key={o.n} className={'chip' + (p.oas.includes(o.n) ? ' on' : '')} onClick={() => toggleOA(o.n)} title={o.text}>OA {o.n}</button>)}</div>
        {p.oas.map(n => { const o = prog.oas.find(x => x.n === n)!; return (
          <div key={n} className="oa-row">
            <div className="oa-txt"><b>OA {n}</b> <span className="muted small">{o.eje}</span><p>{o.text}</p>{o.items.length > 0 && <ul>{o.items.map((i, k) => <li key={k}>{i}</li>)}</ul>}</div>
            <div className="oa-ind"><div className="sec-h"><span className="lbl">Indicadores de evaluación</span><Badge tone={p.indicadoresOrigen[n] === 'oficial' ? 'green' : 'yellow'}>{p.indicadoresOrigen[n] === 'oficial' ? 'Sugeridos por el programa' : 'Propuesta'}</Badge></div>
              <Area value={(p.indicadores[n] || []).join('\n')} onChange={v => set(x => { x.indicadores[n] = v.split('\n'); x.indicadoresOrigen[n] = x.indicadoresOrigen[n] === 'oficial' && v.split('\n').every(l => (indicadoresOficiales(x.program, n, unit)).includes(l)) ? 'oficial' : (x.indicadoresOrigen[n] === 'oficial' ? 'oficial' : 'propuesta'); })} rows={4} /></div>
          </div>); })}
        <Field label="Actitudes / Objetivos transversales" wide>
          <div className="chips">{prog.actitudes.map(a => { const t = /^[A-H]$/.test(a.id) ? `${a.id}. ${a.text}` : a.text; const on = p.actitudes.includes(t); return <button key={a.id} className={'chip small' + (on ? ' on' : '')} onClick={() => set(x => { x.actitudes = on ? x.actitudes.filter(y => y !== t) : [...x.actitudes, t]; })}>{t.length > 80 ? t.slice(0, 78) + '…' : t}</button>; })}</div>
        </Field>
      </Card>
      <Card title="Secuencia de actividades" actions={<button className="btn sm" onClick={() => set(x => { x.actividades.push({ id: uid(), text: '', eval: '', material: '', lugar: 'Sala de clases' }); })}>+ Actividad</button>}>
        <div className="acts">{p.actividades.map((a, i) => (
          <div key={a.id} className="act">
            <div className="act-n">{i + 1}<div className="col"><button className="btn ghost xs" onClick={() => mv(i, -1)} aria-label="Subir">↑</button><button className="btn ghost xs" onClick={() => mv(i, 1)} aria-label="Bajar">↓</button><button className="btn ghost xs danger" onClick={async () => { if (!a.text || await ask('¿Eliminar esta actividad?', 'Eliminar')) set(x => { x.actividades.splice(i, 1); }); }} aria-label="Eliminar">✕</button></div></div>
            <Field label="Actividad de enseñanza-aprendizaje" wide><Area value={a.text} onChange={v => set(x => { x.actividades[i].text = v; })} /></Field>
            <Field label="Estrategia de evaluación"><Area value={a.eval} onChange={v => set(x => { x.actividades[i].eval = v; })} rows={2} /></Field>
            <Field label="Material pedagógico / didáctico"><Area value={a.material} onChange={v => set(x => { x.actividades[i].material = v; })} rows={2} /></Field>
            <Field label="Lugar"><Text value={a.lugar} onChange={v => set(x => { x.actividades[i].lugar = v; })} /></Field>
          </div>))}</div>
      </Card>
      <TextoUnidad p={p} set={set} ia={ia} ctx={ctx} onViewer={onViewer} />
      <Card title="Contenidos y habilidades">
        <div className="grid2">{S('previos', 'Conocimientos previos')}{S('habilidades', 'Habilidades')}{S('conceptuales', 'Contenidos conceptuales', 4)}{S('procedimentales', 'Contenidos procedimentales', 4)}{S('actitudinales', 'Contenidos actitudinales')}{S('estrategias', 'Estrategias metodológicas')}</div>
      </Card>
      <Card title="Recursos y adecuaciones">
        <div className="grid2">
          <div>{S('recursos', 'Recursos')}<ResourcePicker onPick={t => set(x => { x.recursos = (x.recursos ? x.recursos + '\n' : '') + t; })} level={courseById(state, p.courseId)?.level} /></div>
          {S('adecuaciones', 'Adecuaciones pedagógicas', 4)}
        </div>
      </Card>
      <Card title="Evaluación">
        <div className="grid2">{S('evalDiagnostica', 'Evaluación diagnóstica')}{S('evalFormativa', 'Evaluación formativa')}{S('evalSumativa', 'Evaluación sumativa')}{S('instrumentos', 'Instrumentos de evaluación')}{S('retroalimentacion', 'Retroalimentación')}{S('evidencias', 'Evidencias de aprendizaje')}</div>
      </Card>
      <Card title="Clases de esta unidad">
        {classes.length ? <ul className="list">{classes.map(c => <li key={c.id} className="click" onClick={() => go('editor', c.id)}>{c.title} · {(c as ClassesPlan).classes.length} clases · {(c as ClassesPlan).classes.filter(k => k.done).length} realizadas</li>)}</ul> : <p className="muted">Aún no se generan las clases.</p>}
        <div className="row wrap"><button className="btn primary" onClick={() => go('asistente', '', { tipo: 'clases', unitPlanId: p.id, courseId: p.courseId, subject: p.subject })}>Generar clases de la unidad</button>
        <button className="btn" onClick={() => go('asistente', '', { tipo: 'instrumento', unitPlanId: p.id, courseId: p.courseId, subject: p.subject })}>Crear instrumento de evaluación</button></div>
        {state.plans.filter(x => x.type === 'instrumento' && (x as InstrumentPlan).unitPlanId === p.id).map(x => <button key={x.id} className="link" onClick={() => go('editor', x.id)}>{x.title}</button>)}
      </Card>
    </div>
  );
}

function ResourcePicker({ onPick, level }: { onPick: (t: string) => void; level?: string }) {
  const { state, shared } = useStore(); const [v, setV] = useState('');
  const all = [...state.resources, ...shared.resources.filter(r => !state.resources.some(x => x.id === r.id))].filter(r => !level || !r.levels.length || r.levels.includes(level as any));
  if (!all.length) return <p className="muted small">El banco de recursos está vacío.</p>;
  return <div className="row"><Select value={v} onChange={setV} empty="Insertar recurso del banco…" options={all.map(r => ({ value: r.id, label: `${r.kind} · ${r.title}` }))} /><button className="btn sm" disabled={!v} onClick={() => { const r = all.find(x => x.id === v)!; onPick(`${r.kind}: ${r.title}${r.url ? ' — ' + r.url : ''}`); setV(''); }}>Insertar</button></div>;
}

// ---------- Anual ----------
function AnnualEditor({ p, set, ctx }: { p: AnnualPlan; set: (fn: (p: AnnualPlan) => void) => void; ctx: any }) {
  const { state, savePlan, ask, toast } = useStore(); const { go } = useNav();
  const prog = PROGRAMS[p.program];
  const unitPlans = state.plans.filter(x => x.type === 'unidad' && (x as UnitPlan).annualId === p.id) as UnitPlan[];
  const total = p.units.reduce((x, u) => x + (Number(u.hours) || 0), 0);
  const mv = (i: number, d: number) => set(x => { const a = x.units; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; a.forEach((u, k) => { u.n = k + 1; }); });
  const crearUnidad = (i: number) => {
    if (!ctx) return; const u = p.units[i];
    const g = generarUnidad(ctx, { unit: prog.units.find(x => x.title === u.title) || null, title: u.title, n: u.n, oas: u.oas, hours: u.hours, start: u.start, end: u.end, annualId: p.id });
    savePlan(g, 'Creada'); toast('Unidad generada.'); go('editor', g.id);
  };
  const avail = Math.round(sessions(state.calendar, ctx?.assignment).reduce((x: number, s: any) => x + s.minutes, 0) / 45);
  const sinUnidad = p.units.filter(u => !unitPlans.some(x => x.unitN === u.n));
  const sinClases = unitPlans.filter(u => !state.plans.some(x => x.type === 'clases' && (x as ClassesPlan).unitPlanId === u.id));
  const generarTodo = async () => {
    if (!ctx) return;
    if (!(await ask(`Se generarán ${sinUnidad.length} planificaciones de unidad${sinUnidad.length ? '' : ''} y luego las clases de todas las unidades que aún no las tienen. Las existentes no se modifican.`, 'Generar'))) return;
    const nuevas: UnitPlan[] = sinUnidad.map(u => generarUnidad(ctx, { unit: prog.units.find(x => x.title === u.title) || null, title: u.title, n: u.n, oas: u.oas, hours: u.hours, start: u.start, end: u.end, annualId: p.id }));
    nuevas.forEach(u => savePlan(u, 'Creada en lote'));
    [...sinClases, ...nuevas].forEach(u => savePlan(generarClases(ctx, u), 'Creada en lote'));
    toast(`${nuevas.length} unidades y ${sinClases.length + nuevas.length} planificaciones clase a clase generadas.`);
  };
  return (
    <div className="stack">
      <Card title="Datos generales">
        <div className="form-grid">
          <Field label="Año escolar"><Text type="number" value={p.year} onChange={v => set(x => { x.year = Number(v); })} /></Field>
          <Field label="Horas pedagógicas semanales"><Text type="number" value={p.hoursWeek} onChange={v => set(x => { x.hoursWeek = Number(v); })} /></Field>
          <Field label="Semanas efectivas"><Text type="number" value={p.weeks} onChange={v => set(x => { x.weeks = Number(v); })} /></Field>
        </div>
        <Sec label="Caracterización del grupo curso" value={p.caracterizacion} onChange={v => set(x => { x.caracterizacion = v; })} />
      </Card>
      <Card title="Distribución de unidades" actions={<>{(sinUnidad.length > 0 || sinClases.length > 0) && <button className="btn sm primary" onClick={generarTodo}>Generar todas las unidades y clases</button>}<button className="btn sm" onClick={() => set(x => { x.units.push({ id: uid(), n: x.units.length + 1, title: 'Nueva unidad', months: '', start: '', end: '', hours: 8, oas: [], contenidos: '', evaluacion: '' }); })}>+ Unidad</button></>}>
        <p className={total > avail && avail ? 'warn' : 'muted small'}>Horas asignadas a unidades: <b>{total}</b>{avail ? <> · disponibles según calendario y horario: <b>{avail}</b>{total > avail ? ' — las unidades superan el tiempo disponible.' : ''}</> : ' · registra el horario del curso para comparar con el tiempo disponible.'}</p>
        <div className="units">{p.units.map((u, i) => {
          const up = unitPlans.find(x => x.unitN === u.n);
          return (
            <div key={u.id} className="unit-row">
              <div className="act-n">{u.n}<div className="col"><button className="btn ghost xs" onClick={() => mv(i, -1)} aria-label="Subir">↑</button><button className="btn ghost xs" onClick={() => mv(i, 1)} aria-label="Bajar">↓</button><button className="btn ghost xs danger" aria-label="Eliminar" onClick={async () => { if (await ask(`¿Quitar la unidad «${u.title}» de la planificación anual?`, 'Quitar')) set(x => { x.units.splice(i, 1); x.units.forEach((z, k) => { z.n = k + 1; }); }); }}>✕</button></div></div>
              <div className="form-grid">
                <Field label="Nombre" wide><Text value={u.title} onChange={v => set(x => { x.units[i].title = v; })} /></Field>
                <Field label="Inicio"><Text type="date" value={u.start} onChange={v => set(x => { x.units[i].start = v; x.units[i].months = monthsBetween(v, x.units[i].end); })} /></Field>
                <Field label="Término"><Text type="date" value={u.end} onChange={v => set(x => { x.units[i].end = v; x.units[i].months = monthsBetween(x.units[i].start, v); })} /></Field>
                <Field label="Horas"><Text type="number" value={u.hours} onChange={v => set(x => { x.units[i].hours = Number(v); })} /></Field>
                <Field label="OA (números separados por coma)"><Text value={u.oas.join(', ')} onChange={v => set(x => { x.units[i].oas = v.split(/[,\s]+/).map(Number).filter(n => n > 0 && prog.oas.some(o => o.n === n)); })} /></Field>
                <Field label="Contenidos" wide><Area value={u.contenidos} onChange={v => set(x => { x.units[i].contenidos = v; })} rows={2} /></Field>
                <Field label="Evaluación" wide><Area value={u.evaluacion} onChange={v => set(x => { x.units[i].evaluacion = v; })} rows={2} /></Field>
              </div>
              <div className="col">{up ? <button className="btn sm" onClick={() => go('editor', up.id)}>Abrir unidad</button> : <button className="btn sm primary" onClick={() => crearUnidad(i)}>Generar unidad</button>}</div>
            </div>);
        })}</div>
      </Card>
      <Card title="Componentes del año">
        <div className="grid2">
          {([['habilidades', 'Habilidades'], ['actividades', 'Actividades generales'], ['evaluaciones', 'Evaluaciones'], ['recursos', 'Recursos'], ['diversificacion', 'Estrategias de diversificación'], ['planLector', 'Plan lector'], ['periodos', 'Diagnóstico, retroalimentación y reforzamiento']] as [keyof AnnualPlan, string][]).map(([k, l]) =>
            <Sec key={k} label={l} value={(p as any)[k]} onChange={v => set(x => { (x as any)[k] = v; })} />)}
        </div>
      </Card>
    </div>
  );
}

// ---------- Clases ----------
function ClassesEditor({ p, set, ia, ctx, onPreview }: { p: ClassesPlan; set: (fn: (p: ClassesPlan) => void) => void; ia: boolean; ctx: any; onPreview: (n: number) => void }) {
  const { state, toast, ask } = useStore(); const { go } = useNav();
  const [open, setOpen] = useState<string>(p.classes[0]?.id || '');
  const [busy, setBusy] = useState('');
  const unit = state.plans.find(x => x.id === p.unitPlanId) as UnitPlan | undefined;
  const prog = PROGRAMS[p.program];
  const done = p.classes.filter(c => c.done).length;
  const upd = (i: number, fn: (c: ClassPlan) => void) => set(x => fn(x.classes[i]));
  return (
    <div className="stack">
      <Card title={`${p.classes.length} clases · ${done} realizadas`} actions={<>
        {unit && <button className="btn ghost sm" onClick={() => go('editor', unit.id)}>Ver unidad</button>}
        <button className="btn sm" onClick={async () => { if (await ask('Se recalcularán las fechas de las clases no realizadas según el calendario (feriados y suspensiones) y el horario del curso. Las planificaciones no se borran.', 'Reprogramar')) { const r = reprogramar(state, p, ctx?.assignment); set(x => { x.classes = r.classes; }); toast('Fechas reprogramadas.'); } }}>Reprogramar fechas</button>
        <button className="btn sm" onClick={() => set(x => { const last = x.classes[x.classes.length - 1]; x.classes.push({ ...(last || {} as ClassPlan), id: uid(), n: x.classes.length + 1, date: '', done: false, obs: '', sumativa: false }); })}>+ Clase</button></>}>
        {!ctx?.assignment?.schedule?.length && <p className="warn small">El curso no tiene horario registrado en el perfil: las fechas deben ingresarse a mano o registrar el horario para calcularlas.</p>}
        <div className="cls-strip">{p.classes.map(c => <button key={c.id} className={'cls-dot' + (c.done ? ' done' : '') + (open === c.id ? ' on' : '') + (c.sumativa ? ' sum' : '')} onClick={() => setOpen(c.id)} title={c.objetivo}>{c.n}</button>)}</div>
      </Card>
      {p.classes.map((c, i) => open === c.id && (
        <Card key={c.id} title={<>Clase {c.n}{c.date ? ' · ' + fmtLong(c.date) : ''}</>} actions={<>
          <label className="check"><input type="checkbox" checked={c.done} onChange={e => upd(i, k => { k.done = e.target.checked; })} /> Realizada</label>
          {ia && <button className="btn ghost sm" disabled={!!busy} onClick={async () => { if (!unit || !ctx) return; setBusy(c.id); try { const r = await aiClase(ctx, unit, c); upd(i, k => Object.assign(k, r)); set(x => { x.origin = 'ia'; }); } catch (e: any) { toast(e?.message || 'IA no disponible'); } setBusy(''); }}>{busy === c.id ? 'IA…' : '✦ Mejorar con IA'}</button>}
          <button className="btn ghost sm" onClick={() => onPreview(c.n)}>Descargar esta clase</button>
          <button className="btn ghost sm danger" onClick={async () => { if (await ask(`¿Eliminar la clase ${c.n}?`, 'Eliminar')) { set(x => { x.classes.splice(i, 1); x.classes.forEach((k, j) => { k.n = j + 1; }); }); setOpen(''); } }}>Eliminar</button></>}>
          <div className="form-grid">
            <Field label="Fecha"><Text type="date" value={c.date} onChange={v => upd(i, k => { k.date = v; })} /></Field>
            <Field label="Duración (min)"><Text type="number" value={c.minutes} onChange={v => upd(i, k => { k.minutes = Number(v); })} /></Field>
            <Field label="OA vinculado"><Select value={String(c.oa)} onChange={v => upd(i, k => { k.oa = Number(v); })} options={(unit?.oas.length ? unit.oas : prog.oas.map(o => o.n)).map(n => ({ value: String(n), label: `OA ${n}` }))} /></Field>
            <label className="check"><input type="checkbox" checked={c.sumativa} onChange={e => upd(i, k => { k.sumativa = e.target.checked; })} /> Incluye evaluación sumativa</label>
          </div>
          <p className="muted small oa-mini">OA {c.oa}: {prog.oas.find(o => o.n === c.oa)?.text}</p>
          <div className="grid2">
            <Sec label="Objetivo de la clase (observable y alcanzable)" value={c.objetivo} onChange={v => upd(i, k => { k.objetivo = v; })} rows={2} />
            <Sec label="Indicadores de logro" value={c.indicadores} onChange={v => upd(i, k => { k.indicadores = v; })} rows={2} />
            <Sec label="Contenidos" value={c.contenidos} onChange={v => upd(i, k => { k.contenidos = v; })} rows={2} />
            <Sec label="Habilidades" value={c.habilidades} onChange={v => upd(i, k => { k.habilidades = v; })} rows={2} />
          </div>
          <div className="moments">
            {([['inicio', 'mInicio', 'Inicio'], ['desarrollo', 'mDesarrollo', 'Desarrollo'], ['cierre', 'mCierre', 'Cierre']] as const).map(([f, m, l]) => (
              <div key={f} className="moment"><div className="sec-h"><span className="lbl">{l}</span><input className="min-in" type="number" value={c[m]} onChange={e => upd(i, k => { (k as any)[m] = Number(e.target.value); })} aria-label={`Minutos ${l}`} /> min</div>
                <Area value={c[f]} onChange={v => upd(i, k => { (k as any)[f] = v; })} rows={4} /></div>))}
          </div>
          {c.mInicio + c.mDesarrollo + c.mCierre !== c.minutes && <p className="warn small">La distribución suma {c.mInicio + c.mDesarrollo + c.mCierre} minutos y la clase dura {c.minutes}.</p>}
          <div className="grid2">
            <Sec label="Recursos" value={c.recursos} onChange={v => upd(i, k => { k.recursos = v; })} rows={2} />
            <Sec label="Evaluación formativa" value={c.evalFormativa} onChange={v => upd(i, k => { k.evalFormativa = v; })} rows={2} />
            <Sec label="Retroalimentación" value={c.retro} onChange={v => upd(i, k => { k.retro = v; })} rows={2} />
            <Sec label="Ticket de salida" value={c.ticket} onChange={v => upd(i, k => { k.ticket = v; })} rows={2} />
            <Sec label="Adecuaciones y diversificación" value={c.adecuaciones} onChange={v => upd(i, k => { k.adecuaciones = v; })} rows={2} />
            <Sec label="Evidencia de aprendizaje" value={c.evidencia} onChange={v => upd(i, k => { k.evidencia = v; })} rows={2} />
          </div>
          <Sec label="Observaciones posteriores a la clase" value={c.obs} onChange={v => upd(i, k => { k.obs = v; })} rows={2} />
        </Card>))}
    </div>
  );
}

// ---------- Instrumento ----------
function InstrumentEditor({ p, set }: { p: InstrumentPlan; set: (fn: (p: InstrumentPlan) => void) => void }) {
  const { ask } = useStore();
  const prog = PROGRAMS[p.program]; const max = puntajeMax(p);
  const mv = (i: number, d: number) => set(x => { const a = x.criterios; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; });
  return (
    <div className="stack">
      <Card title="Configuración" actions={<Badge tone="blue">{INSTRUMENTOS.find(i => i.key === p.kind)!.label}</Badge>}>
        <div className="form-grid">
          <Field label="Producto o desempeño evaluado" wide><Text value={p.producto} onChange={v => set(x => { x.producto = v; })} /></Field>
        </div>
        <Sec label="Instrucciones para el estudiante" value={p.instruccionesEst} onChange={v => set(x => { x.instruccionesEst = v; })} rows={2} />
        <div className="form-grid">
          {p.niveles.map((n, i) => <Field key={i} label={`Nivel ${i + 1}`}><div className="row"><Text value={n} onChange={v => set(x => { x.niveles[i] = v; })} /><input className="min-in" type="number" value={p.puntajes[i]} onChange={e => set(x => { x.puntajes[i] = Number(e.target.value); })} aria-label={`Puntaje nivel ${i + 1}`} /></div></Field>)}
        </div>
        <div className="form-grid">
          <label className="check"><input type="checkbox" checked={p.conTabla} onChange={e => set(x => { x.conTabla = e.target.checked; })} /> Incluir tabla de conversión a nota</label>
          <Field label="Exigencia (%)"><Text type="number" value={p.exigencia} onChange={v => set(x => { x.exigencia = Number(v); })} /></Field>
          <Field label="Nota mínima"><Text type="number" value={p.notaMin} onChange={v => set(x => { x.notaMin = Number(v); })} /></Field>
          <Field label="Nota de aprobación"><Text type="number" value={p.notaAprob} onChange={v => set(x => { x.notaAprob = Number(v); })} /></Field>
          <Field label="Nota máxima"><Text type="number" value={p.notaMax} onChange={v => set(x => { x.notaMax = Number(v); })} /></Field>
        </div>
        <p className="muted small">Puntaje máximo: <b>{max}</b> · nota {p.notaAprob.toFixed(1)} con {Math.round(max * p.exigencia / 10) / 10} puntos · ejemplo: {Math.round(max * 0.8)} puntos = nota {nota(Math.round(max * 0.8), max, p.exigencia, p.notaMin, p.notaMax, p.notaAprob).toFixed(1)}</p>
      </Card>
      <Card title={`Criterios e indicadores (${p.criterios.length})`} actions={<button className="btn sm" onClick={() => set(x => { x.criterios.push({ id: uid(), oa: x.criterios[0]?.oa || prog.oas[0].n, criterio: '', indicador: '', niveles: x.kind === 'rubrica' ? ['', '', '', ''] : [], puntaje: 1 }); })}>+ Criterio</button>}>
        {p.criterios.map((c, i) => (
          <div key={c.id} className="act crit">
            <div className="act-n">{i + 1}<div className="col"><button className="btn ghost xs" onClick={() => mv(i, -1)} aria-label="Subir">↑</button><button className="btn ghost xs" onClick={() => mv(i, 1)} aria-label="Bajar">↓</button><button className="btn ghost xs danger" onClick={async () => { if (await ask('¿Eliminar este criterio?', 'Eliminar')) set(x => { x.criterios.splice(i, 1); }); }} aria-label="Eliminar">✕</button></div></div>
            <div className="stack">
              <div className="form-grid">
                <Field label={p.kind === 'rubrica' ? 'Criterio' : 'Indicador'} wide><Area value={c.criterio} onChange={v => set(x => { x.criterios[i].criterio = v; })} rows={1} /></Field>
                <Field label="OA"><Select value={String(c.oa)} onChange={v => set(x => { x.criterios[i].oa = Number(v); })} options={prog.oas.map(o => ({ value: String(o.n), label: 'OA ' + o.n }))} /></Field>
                <Field label="Ponderación"><Text type="number" value={c.puntaje} onChange={v => set(x => { x.criterios[i].puntaje = Number(v) || 1; })} /></Field>
              </div>
              {p.kind === 'rubrica' && <div className="grid4">{p.niveles.map((n, j) => <Field key={j} label={`${n} (${p.puntajes[j] * c.puntaje} pts.)`}><Area value={c.niveles[j] || ''} onChange={v => set(x => { x.criterios[i].niveles[j] = v; })} rows={3} /></Field>)}</div>}
              {c.indicador && c.indicador !== c.criterio && <p className="muted small">Indicador de origen: {c.indicador}</p>}
            </div>
          </div>))}
      </Card>
    </div>
  );
}

// ---------- Proyecto ----------
function ProjectEditor({ p, set }: { p: ProjectPlan; set: (fn: (p: ProjectPlan) => void) => void }) {
  const { ask } = useStore(); const prog = PROGRAMS[p.program];
  const T = (k: keyof ProjectPlan, l: string, rows = 2) => <Sec label={l} value={(p as any)[k]} onChange={v => set(x => { (x as any)[k] = v; })} rows={rows} />;
  return (
    <div className="stack">
      <Card title="Diseño del proyecto">
        <div className="form-grid">
          <Field label="Nombre"><Text value={p.nombre} onChange={v => set(x => { x.nombre = v; })} /></Field>
          <Field label="Producto final"><Text value={p.producto} onChange={v => set(x => { x.producto = v; })} /></Field>
          <Field label="Audiencia"><Text value={p.audiencia} onChange={v => set(x => { x.audiencia = v; })} /></Field>
          <Field label="Asignaturas o módulos asociados"><Text value={p.interdisciplinario} onChange={v => set(x => { x.interdisciplinario = v; })} /></Field>
        </div>
        {T('preguntaGuia', 'Pregunta guía')}{T('justificacion', 'Justificación')}
      </Card>
      <Card title="Objetivos de Aprendizaje integrados" actions={<Badge tone="blue">Texto oficial MINEDUC</Badge>}>
        <div className="chips">{prog.oas.map(o => <button key={o.n} className={'chip' + (p.oas.includes(o.n) ? ' on' : '')} title={o.text} onClick={() => set(x => { x.oas = x.oas.includes(o.n) ? x.oas.filter(n => n !== o.n) : [...x.oas, o.n].sort((a, b) => a - b); })}>OA {o.n}</button>)}</div>
        <ul className="small">{p.oas.map(n => <li key={n}><b>OA {n}:</b> {prog.oas.find(o => o.n === n)?.text}</li>)}</ul>
      </Card>
      <Card title="Fases e hitos" actions={<button className="btn sm" onClick={() => set(x => { x.fases.push({ id: uid(), nombre: 'Nueva fase', inicio: '', fin: '', actividades: '', entregable: '', evaluacion: '' }); })}>+ Fase</button>}>
        {p.fases.map((f, i) => (
          <div key={f.id} className="unit-row">
            <div className="act-n">{i + 1}<div className="col"><button className="btn ghost xs danger" onClick={async () => { if (await ask(`¿Eliminar la fase «${f.nombre}»?`, 'Eliminar')) set(x => { x.fases.splice(i, 1); }); }} aria-label="Eliminar">✕</button></div></div>
            <div className="form-grid">
              <Field label="Fase" wide><Text value={f.nombre} onChange={v => set(x => { x.fases[i].nombre = v; })} /></Field>
              <Field label="Inicio"><Text type="date" value={f.inicio} onChange={v => set(x => { x.fases[i].inicio = v; })} /></Field>
              <Field label="Término"><Text type="date" value={f.fin} onChange={v => set(x => { x.fases[i].fin = v; })} /></Field>
              <Field label="Actividades" wide><Area value={f.actividades} onChange={v => set(x => { x.fases[i].actividades = v; })} rows={2} /></Field>
              <Field label="Entregable"><Text value={f.entregable} onChange={v => set(x => { x.fases[i].entregable = v; })} /></Field>
              <Field label="Evaluación"><Text value={f.evaluacion} onChange={v => set(x => { x.fases[i].evaluacion = v; })} /></Field>
            </div><div />
          </div>))}
      </Card>
      <Card title="Gestión y evaluación"><div className="grid2">{T('roles', 'Roles del equipo', 3)}{T('recursos', 'Recursos', 3)}{T('evaluacion', 'Evaluación', 3)}{T('difusion', 'Difusión', 2)}{T('adecuaciones', 'Adecuaciones', 3)}</div></Card>
    </div>
  );
}
