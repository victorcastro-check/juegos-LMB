import React, { useEffect, useMemo, useState } from 'react';
import { useStore } from '../lib/store';
import { useNav } from '../App';
import { AREAS, LEVELS, METODOLOGIAS, PROGRAMS, PUNTOS_DE_PARTIDA, SUBJECTS, areaLabel, programFor, subjectLabel, type SubjectKey } from '../data/curriculum';
import { Area, Badge, Card, Chips, Field, Modal, Select, Text } from '../ui/kit';
import { courseLabel, subjectsFor } from '../lib/helpers';
import { ctxFrom, fichaResumen, generarAnual, generarClases, generarUnidad } from '../lib/generator';
import { aiActividades, aiAvailable } from '../lib/ai';
import { FichaForm, NewCourse } from './Cursos';
import { monthsBetween, sessions, splitRange } from '../lib/calendar';
import type { AnnualPlan, InstrumentKind, UnitPlan } from '../lib/types';
import { INSTRUMENTOS, generarInstrumento, generarProyecto, productosSugeridos } from '../lib/evaluacion';
import { MODALIDADES, actividadesTexto, refAuto } from './TextoUnidad';
import { loadPages } from '../lib/textstore';
import { oaText } from '../data/curriculum';
import type { ModalidadTexto } from '../lib/types';

type Tipo = 'anual' | 'unidad' | 'clases' | 'instrumento' | 'proyecto';

export function Asistente() {
  const { state, teacher, savePlan, update, toast, cloud } = useStore(); const { go, extra } = useNav();
  const [teacherId, setTeacherId] = useState(teacher!.id);
  const t = state.teachers.find(x => x.id === teacherId)!;
  const myCourseIds = t.assignments.map(a => a.courseId);
  const [courseId, setCourseId] = useState<string>(extra?.courseId || myCourseIds[0] || state.courses[0]?.id || '');
  const course = state.courses.find(c => c.id === courseId);
  const subjects = course ? subjectsFor(state, course.level) : ['LL' as SubjectKey];
  const [subject, setSubject] = useState<SubjectKey>(extra?.subject || 'LL');
  useEffect(() => { if (!subjects.includes(subject)) setSubject(subjects[0]); }, [courseId]);
  const [tipo, setTipo] = useState<Tipo>(extra?.tipo || 'unidad');
  const program = course ? programFor(subject, course.level) : null;
  const prog = program ? PROGRAMS[program] : null;
  const [unitN, setUnitN] = useState<number>(1);
  const [customTitle, setCustomTitle] = useState('');
  const [oas, setOas] = useState<number[]>([]);
  const [annualId, setAnnualId] = useState<string>('');
  const [unitPlanId, setUnitPlanId] = useState<string>(extra?.unitPlanId || '');
  const [partida, setPartida] = useState(PUNTOS_DE_PARTIDA[0]);
  const [detalle, setDetalle] = useState('');
  const [resIds, setResIds] = useState<string[]>([]);
  const [hours, setHours] = useState<number>(0);
  const [start, setStart] = useState('');
  const [minutes, setMinutes] = useState<number>(state.settings.classMinutes);
  const [mets, setMets] = useState<string[]>(t.preferencias);
  const [instr, setInstr] = useState('');
  const [modo, setModo] = useState<'reglas' | 'ia'>('reglas');
  const [ia, setIa] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fichaOpen, setFichaOpen] = useState(false);
  const [newCourse, setNewCourse] = useState(false);
  const [txIds, setTxIds] = useState<string[]>([]); const [modTx, setModTx] = useState<ModalidadTexto>('combinada');
  const [ikind, setIkind] = useState<InstrumentKind>('rubrica');
  const [producto, setProducto] = useState('');
  const [alcance, setAlcance] = useState<'semestral' | 'anual'>('semestral');
  const [semestre, setSemestre] = useState<1 | 2>(1);
  const [nombreP, setNombreP] = useState('');
  const [inter, setInter] = useState('');
  useEffect(() => { aiAvailable().then(setIa); }, []);

  const asg = t.assignments.find(a => a.courseId === courseId && a.subject === subject);
  const annuals = state.plans.filter(p => p.type === 'anual' && p.courseId === courseId && p.subject === subject && p.teacherId === teacherId) as AnnualPlan[];
  const unitPlans = state.plans.filter(p => p.type === 'unidad' && p.courseId === courseId && p.subject === subject && p.teacherId === teacherId) as UnitPlan[];
  const annualSel = annuals.find(a => a.id === annualId);
  const progUnit = prog?.units.find(u => u.n === unitN) || null;

  // valores sugeridos al cambiar de unidad
  useEffect(() => {
    if (!prog || tipo !== 'unidad') return;
    const au = annualSel?.units.find(u => u.n === unitN);
    if (unitN > 0 && progUnit) { setOas(au?.oas || progUnit.oas); setHours(au?.hours || progUnit.hours || Math.max(8, (asg?.hoursWeek || 6) * 5)); setStart(au?.start || ''); }
  }, [unitN, program, annualId, tipo]);
  useEffect(() => { if (tipo === 'instrumento') { const u = unitPlans.find(x => x.id === unitPlanId); setOas(u ? u.oas : []); } }, [tipo]);
  useEffect(() => { if (annuals.length && !annualId) setAnnualId(annuals[0].id); }, [courseId, subject]);

  const listo = !!course && !!program && (tipo === 'anual' || (tipo === 'unidad' && oas.length > 0) || (tipo === 'clases' && !!unitPlanId) || (tipo === 'instrumento' && (!!unitPlanId || oas.length > 0)) || (tipo === 'proyecto' && oas.length > 0 && !!producto));

  const generar = async () => {
    if (!course || !program) return;
    const ctx = ctxFrom(state, teacherId, courseId, subject, { metodologias: mets, partida, partidaDetalle: detalle, instrucciones: instr, minutes });
    if (!ctx) return;
    setBusy(true);
    try {
      if (tipo === 'anual') {
        const p = generarAnual(ctx, state.calendar.year); savePlan(p, 'Creada'); toast('Planificación anual generada.'); go('editor', p.id);
      } else if (tipo === 'unidad') {
        const title = unitN > 0 ? progUnit!.title : (customTitle || 'Unidad');
        const n = unitN > 0 ? unitN : (unitPlans.length + 1);
        const ses = sessions(state.calendar, asg, start || state.calendar.start);
        const needed = Math.max(1, Math.round(hours * 45 / minutes));
        const st = start || ses[0]?.date || state.calendar.start; const en = ses[needed - 1]?.date || ses[ses.length - 1]?.date || state.calendar.end;
        let p = generarUnidad(ctx, { unit: unitN > 0 ? progUnit : null, title, n, oas: [...oas].sort((a, b) => a - b), hours, start: st, end: en, annualId });
        const res = state.resources.filter(r => resIds.includes(r.id));
        if (res.length) p.recursos = res.map(r => `${r.title}${r.url ? ' (' + r.url + ')' : ''}`).join('; ') + '. ' + p.recursos;
        if (txIds.length && modTx !== 'independiente') {
          const q = [title, ...oas.map(n => oaText(program, n))].join(' '); const refs = []; let extra: any[] = [];
          for (const id of txIds) { const t = state.textos.find(x => x.id === id); if (!t) continue; const pg = await loadPages(t.id, t.numPages, cloud.current); const r = pg && modTx !== 'paginas' ? refAuto(t, pg, q) : { docId: t.id, titulo: t.title, unidadTexto: '', paginas: [], lecturas: '', actividades: '', complementarias: '', estrategias: '', evaluaciones: '' }; refs.push(r); extra = extra.concat(actividadesTexto(t, r, modTx)); }
          p = { ...p, textos: refs, modalidadTexto: modTx }; if (extra.length) p.actividades.splice(1, 0, ...extra);
        }
        if (modo === 'ia') {
          try { const acts = await aiActividades(ctx, p); if (acts.length) { p = { ...p, actividades: acts.map(a => ({ ...a, id: Math.random().toString(36).slice(2) })), origin: 'ia' }; } }
          catch (e: any) { toast('IA no disponible: se usó el modo de plantillas y reglas. ' + (e?.message || '')); }
        }
        savePlan(p, 'Creada'); toast('Planificación de unidad generada. Revísala y edítala.'); go('editor', p.id);
      } else if (tipo === 'instrumento') {
        const u = unitPlans.find(x => x.id === unitPlanId) || null;
        const p = generarInstrumento(ctx, u, ikind, u ? (oas.length ? oas.filter(n => u.oas.includes(n)) : u.oas) : oas, producto || (u ? u.evalSumativa.split(/[.:]/)[0] : ''));
        if (!p.criterios.length) { toast('No hay indicadores para los OA elegidos.'); return; }
        savePlan(p, 'Creado'); toast('Instrumento generado.'); go('editor', p.id);
      } else if (tipo === 'proyecto') {
        const p = generarProyecto(ctx, { alcance, semestre, nombre: nombreP, producto, oas: [...oas].sort((a, b) => a - b), interdisciplinario: inter });
        savePlan(p, 'Creado'); toast('Proyecto generado.'); go('editor', p.id);
      } else {
        const u = unitPlans.find(x => x.id === unitPlanId)!;
        const p = generarClases(ctx, u); savePlan(p, 'Creada'); toast(`${p.classes.length} clases generadas.`); go('editor', p.id);
      }
    } finally { setBusy(false); }
  };

  const sesCount = useMemo(() => sessions(state.calendar, asg).length, [state.calendar, asg]);

  return (
    <div className="stack">
      <div className="page-title"><h1>Asistente de planificación</h1><p className="muted">Completa los pasos; puedes volver a cualquiera antes de generar. Todo lo generado es editable.</p></div>
      <Card title={<><span className="step">1</span> Docente</>}>
        <Select value={teacherId} onChange={setTeacherId} options={state.teachers.map(x => ({ value: x.id, label: x.name }))} />
      </Card>
      <Card title={<><span className="step">2</span> Nivel y curso</>} actions={<button className="btn ghost sm" onClick={() => setNewCourse(true)}>+ Crear curso</button>}>
        {state.courses.length ? <div className="chips">{state.courses.slice().sort((a, b) => LEVELS.findIndex(l => l.key === a.level) - LEVELS.findIndex(l => l.key === b.level) || a.letter.localeCompare(b.letter)).map(c => <button key={c.id} className={'chip' + (c.id === courseId ? ' on' : '') + (myCourseIds.includes(c.id) ? ' mine' : '')} onClick={() => setCourseId(c.id)}>{courseLabel(c)}</button>)}</div>
          : <p className="muted">Aún no hay cursos. Crea el primero.</p>}
        {course && !asg && <p className="warn">Este curso no está asignado a {t.name} en {subjectLabel(subject)}. Puedes planificar igual, pero las fechas se calcularán sin horario. Asígnalo en «Perfiles docentes».</p>}
      </Card>
      {course && <Card title={<><span className="step">3</span> Área formativa y asignatura</>}>
        <div className="form-grid">
          <Field label="Área / especialidad del curso"><Select value={course.area} onChange={v => update(d => { d.courses.find(c => c.id === course.id)!.area = v; })} options={AREAS.filter(a => a.levels.includes(course.level)).map(a => ({ value: a.key, label: a.label }))} /></Field>
          <Field label="Asignatura"><Select value={subject} onChange={setSubject} options={SUBJECTS.filter(s => subjects.includes(s.key)).map(s => ({ value: s.key, label: `${s.label} — ${s.formacion}` }))} /></Field>
        </div>
        {program && <p className="muted small">Base curricular: {PROGRAMS[program].label} · {prog!.oas.length} OA oficiales · {prog!.units.length} unidades propuestas por el MINEDUC.</p>}
      </Card>}
      {course && <Card title={<><span className="step">4</span> Tipo de planificación</>}>
        <div className="seg">{(['anual', 'unidad', 'clases', 'instrumento', 'proyecto'] as Tipo[]).map(x => <button key={x} className={tipo === x ? 'on' : ''} onClick={() => { setTipo(x); if (x === 'proyecto') setOas([]); }}>{{ anual: 'Anual', unidad: 'Por unidad', clases: 'Clase a clase', instrumento: 'Instrumento de evaluación', proyecto: 'Proyecto semestral o anual' }[x]}</button>)}</div>
      </Card>}
      {course && prog && tipo === 'unidad' && <Card title={<><span className="step">5</span> Objetivos de Aprendizaje</>}>
        <div className="form-grid">
          {annuals.length > 0 && <Field label="Vincular a planificación anual"><Select value={annualId} onChange={setAnnualId} empty="Sin vincular" options={annuals.map(a => ({ value: a.id, label: a.title }))} /></Field>}
          <Field label="Unidad"><Select value={String(unitN)} onChange={v => setUnitN(Number(v))} options={[...prog.units.map(u => ({ value: String(u.n), label: `Unidad ${u.n}: ${u.title}` })), { value: '0', label: 'Unidad propia (definir nombre y OA)' }]} /></Field>
          {unitN === 0 && <Field label="Nombre de la unidad"><Text value={customTitle} onChange={setCustomTitle} /></Field>}
        </div>
        <div className="oa-pick">{prog.oas.map(o => { const on = oas.includes(o.n); const sug = progUnit?.oas.includes(o.n); return (
          <label key={o.n} className={'oa-opt' + (on ? ' on' : '')}><input type="checkbox" checked={on} onChange={() => setOas(on ? oas.filter(x => x !== o.n) : [...oas, o.n])} />
            <span><b>OA {o.n}</b> {o.eje && <Badge tone="grey">{o.eje}</Badge>} {sug && <Badge tone="yellow">sugerido en la unidad</Badge>}<br />{o.text}</span></label>); })}</div>
      </Card>}
      {course && tipo === 'clases' && <Card title={<><span className="step">5</span> Unidad de origen</>}>
        {unitPlans.length ? <Select value={unitPlanId} onChange={setUnitPlanId} empty="Elige una planificación de unidad" options={unitPlans.map(u => ({ value: u.id, label: `${u.title} · ${u.hours} h · OA ${u.oas.join(', ')}` }))} />
          : <p className="warn">Primero genera una planificación por unidad para este curso y asignatura.</p>}
      </Card>}
      {course && prog && tipo === 'instrumento' && <Card title={<><span className="step">5</span> Instrumento y OA evaluados</>}>
        <div className="form-grid">
          <Field label="Planificación de unidad"><Select value={unitPlanId} onChange={v => { setUnitPlanId(v); const u = unitPlans.find(x => x.id === v); setOas(u ? u.oas : []); }} empty="Sin unidad (elegir OA)" options={unitPlans.map(u => ({ value: u.id, label: u.title }))} /></Field>
          <Field label="Tipo de instrumento"><Select value={ikind} onChange={setIkind} options={INSTRUMENTOS.map(i => ({ value: i.key, label: i.label }))} /></Field>
          <Field label="Producto o desempeño evaluado" hint="Ej.: ensayo argumentativo, exposición oral, podcast."><Text value={producto} onChange={setProducto} /></Field>
        </div>
        <p className="muted small">{INSTRUMENTOS.find(i => i.key === ikind)!.desc} Los criterios se construyen con los indicadores de evaluación de la unidad.</p>
        <div className="chips">{(unitPlans.find(u => u.id === unitPlanId)?.oas || prog.oas.map(o => o.n)).map(n => <button key={n} className={'chip' + (oas.includes(n) ? ' on' : '')} onClick={() => setOas(oas.includes(n) ? oas.filter(x => x !== n) : [...oas, n])} title={prog.oas.find(o => o.n === n)?.text}>OA {n}</button>)}</div>
      </Card>}
      {course && prog && tipo === 'proyecto' && ctxFrom(state, teacherId, courseId, subject) && <Card title={<><span className="step">5</span> Proyecto y OA integrados</>}>
        <div className="form-grid">
          <Field label="Alcance"><Select value={alcance} onChange={setAlcance} options={[{ value: 'semestral', label: 'Semestral' }, { value: 'anual', label: 'Anual' }]} /></Field>
          {alcance === 'semestral' && <Field label="Semestre"><Select value={String(semestre)} onChange={v => setSemestre(Number(v) as 1 | 2)} options={[{ value: '1', label: 'Primer semestre' }, { value: '2', label: 'Segundo semestre' }]} /></Field>}
          <Field label="Nombre del proyecto"><Text value={nombreP} onChange={setNombreP} placeholder="Ej.: Voces de Bulnes" /></Field>
          <Field label="Producto final"><Text value={producto} onChange={setProducto} /></Field>
          <Field label="Asignaturas o módulos asociados (opcional)"><Text value={inter} onChange={setInter} placeholder="Ej.: Historia, módulo de Cocina" /></Field>
        </div>
        <div className="chips">{productosSugeridos(ctxFrom(state, teacherId, courseId, subject)!).map(x => <button key={x} className={'chip small' + (producto === x ? ' on' : '')} onClick={() => setProducto(x)}>{x}</button>)}</div>
        <div className="oa-pick">{prog.oas.map(o => { const on = oas.includes(o.n); return (
          <label key={o.n} className={'oa-opt' + (on ? ' on' : '')}><input type="checkbox" checked={on} onChange={() => setOas(on ? oas.filter(x => x !== o.n) : [...oas, o.n])} />
            <span><b>OA {o.n}</b> {o.eje && <Badge tone="grey">{o.eje}</Badge>}<br />{o.text}</span></label>); })}</div>
      </Card>}
      {course && tipo === 'anual' && <Card title={<><span className="step">5</span> Objetivos de Aprendizaje</>}><p>Se incluirán las {prog?.units.length} unidades del programa con sus OA oficiales. Después podrás cambiar cantidad, nombre, orden, duración y OA de cada unidad.</p></Card>}
      {course && <Card title={<><span className="step">6</span> Contexto del grupo curso</>} actions={<button className="btn ghost sm" onClick={() => setFichaOpen(true)}>Editar ficha</button>}>
        <p className={fichaResumen(course.ficha) ? '' : 'warn'}>{fichaResumen(course.ficha) || 'La ficha del curso está vacía. Completarla permite adecuar actividades, apoyos y alternativas sin tecnología.'}</p>
      </Card>}
      {course && (tipo === 'anual' || tipo === 'unidad' || tipo === 'proyecto') && <Card title={<><span className="step">7</span> Punto de partida, contenidos y recursos</>}>
        <div className="form-grid">
          <Field label="Generar a partir de"><Select value={partida} onChange={setPartida} options={PUNTOS_DE_PARTIDA.map(p => ({ value: p, label: p }))} /></Field>
          {partida !== PUNTOS_DE_PARTIDA[0] && <Field label="Título o descripción" hint="Ej.: título del libro, película, noticia o problemática."><Text value={detalle} onChange={setDetalle} /></Field>}
        </div>
        {tipo === 'unidad' && state.textos.some(t => t.status === 'indexado') && <>
          <Field label="Textos escolares de referencia" wide><Chips options={state.textos.filter(t => t.status === 'indexado' && (!t.levels.length || t.levels.includes(course.level))).map(t => t.title)} value={state.textos.filter(t => txIds.includes(t.id)).map(t => t.title)} onChange={v => setTxIds(state.textos.filter(t => v.includes(t.title)).map(t => t.id))} /></Field>
          {txIds.length > 0 && <Field label="Modalidad"><Select value={modTx} onChange={setModTx} options={MODALIDADES.map(m => ({ value: m.key, label: m.label }))} /></Field>}
        </>}
        {state.resources.length > 0 && <Field label="Recursos del banco"><Chips options={state.resources.map(r => r.title)} value={state.resources.filter(r => resIds.includes(r.id)).map(r => r.title)} onChange={v => setResIds(state.resources.filter(r => v.includes(r.title)).map(r => r.id))} /></Field>}
      </Card>}
      {course && (tipo === 'anual' || tipo === 'unidad' || tipo === 'clases') && <Card title={<><span className="step">8</span> Duración</>}>
        <div className="form-grid">
          {tipo === 'unidad' && <Field label="Horas pedagógicas de la unidad"><Text type="number" value={hours} onChange={v => setHours(Number(v))} /></Field>}
          {tipo === 'unidad' && <Field label="Fecha de inicio" hint="Vacío: primera clase disponible."><Text type="date" value={start} onChange={setStart} /></Field>}
          {tipo !== 'anual' && <Field label="Duración de cada clase (minutos)"><Select value={String(minutes)} onChange={v => setMinutes(Number(v))} options={[{ value: '45', label: '45 minutos' }, { value: '90', label: '90 minutos' }, { value: '60', label: '60 minutos' }, { value: '135', label: '135 minutos' }]} /></Field>}
          {tipo === 'anual' && <p className="muted">Clases disponibles en el año según calendario y horario: <b>{sesCount}</b>{!asg && ' (sin horario asignado: se usará una estimación)'}.</p>}
        </div>
      </Card>}
      {course && (tipo === 'anual' || tipo === 'unidad') && <Card title={<><span className="step">9</span> Estrategias metodológicas</>}><Chips options={METODOLOGIAS} value={mets} onChange={setMets} /></Card>}
      {course && <Card title={<><span className="step">10</span> Instrucciones y modo de generación</>}>
        <Field label="Instrucciones personalizadas (opcional)" wide><Area value={instr} onChange={setInstr} placeholder="Ej.: incluir una salida al CRA, trabajar con la comunidad, considerar evaluación con rúbrica de 4 niveles…" /></Field>
        {tipo === 'unidad' && <div className="seg">
          <button className={modo === 'reglas' ? 'on' : ''} onClick={() => setModo('reglas')}>Plantillas y reglas (sin IA)</button>
          <button className={modo === 'ia' ? 'on' : ''} disabled={!ia} onClick={() => setModo('ia')}>Actividades con IA{!ia ? ' (no disponible aquí)' : ''}</button>
        </div>}
        <p className="muted small">Los OA e indicadores oficiales se transcriben del programa. Las actividades y evaluaciones son propuestas pedagógicas y se marcan como tales en el documento.</p>
      </Card>}
      {course && <div className="row end sticky-gen">
        <button className="btn primary lg" disabled={!listo || busy} onClick={generar}>{busy ? 'Generando…' : <><span className="step inv">11</span> Generar planificación</>}</button>
      </div>}
      {fichaOpen && course && <Modal title={`Ficha de ${courseLabel(course)}`} onClose={() => setFichaOpen(false)} wide><FichaForm courseId={course.id} /></Modal>}
      {newCourse && <Modal title="Nuevo curso" onClose={() => setNewCourse(false)}><NewCourse onDone={id => { setCourseId(id); setNewCourse(false); }} /></Modal>}
    </div>
  );
}
