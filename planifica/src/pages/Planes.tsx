import React, { useState } from 'react';
import { useStore } from '../lib/store';
import { useNav } from '../App';
import { subjectLabel } from '../data/curriculum';
import type { ClassesPlan, Plan, PlanType, UnitPlan } from '../lib/types';
import { Badge, Card, Empty, Select, fmtDate } from '../ui/kit';
import { courseById, courseLabel, typeLabel } from '../lib/helpers';
import { docFor, mergeDocs } from '../export/model';
import { PreviewModal } from '../ui/Preview';
import { uid } from '../lib/defaults';
import { replicar } from '../lib/replicar';
import { Modal } from '../ui/kit';
import { subjectsFor } from '../lib/helpers';
import type { SubjectKey } from '../data/curriculum';

function PlanList({ plans, own = true }: { plans: Plan[]; own?: boolean }) {
  const { state, savePlan, deletePlan, ask, toast } = useStore(); const { go } = useNav();
  const [prev, setPrev] = useState<Plan | null>(null);
  if (!plans.length) return <Empty>No hay planificaciones en esta vista.</Empty>;
  return <>
    <div className="table-wrap"><table className="tbl stack">
      <thead><tr><th>Planificación</th><th>Tipo</th><th>Curso</th><th>Estado</th><th>Actualizada</th><th>Acciones</th></tr></thead>
      <tbody>{plans.map(p => (
        <tr key={p.id}>
          <td><button className="link" onClick={() => own ? go('editor', p.id) : setPrev(p)}>{p.title}</button>{p.type === 'clases' && <span className="muted small"> · {(p as ClassesPlan).classes.filter(c => c.done).length}/{(p as ClassesPlan).classes.length} realizadas</span>}</td>
          <td><Badge tone={p.type === 'anual' ? 'blue' : p.type === 'unidad' ? 'yellow' : p.type === 'clases' ? 'green' : 'grey'}>{typeLabel(p.type)}</Badge></td>
          <td>{courseLabel(courseById(state, p.courseId))} · {subjectLabel(p.subject)}</td>
          <td>{p.status === 'final' ? 'Final' : 'Borrador'}{p.shared ? ' · compartida' : ''}</td>
          <td>{fmtDate(p.updatedAt)}</td>
          <td className="row wrap">
            {own ? <>
              <button className="btn ghost xs" onClick={() => go('editor', p.id)}>Editar</button>
              <button className="btn ghost xs" onClick={() => setPrev(p)}>Descargar</button>
              <button className="btn ghost xs" onClick={() => { const c = { ...JSON.parse(JSON.stringify(p)), id: uid(), title: p.title + ' (copia)', history: [], createdAt: Date.now(), status: 'borrador', shared: false }; savePlan(c, 'Duplicada'); toast('Copia creada.'); }}>Duplicar</button>
              <button className="btn ghost xs danger" onClick={async () => { if (await ask(`¿Eliminar «${p.title}»? No se puede deshacer.`, 'Eliminar')) deletePlan(p.id); }}>Eliminar</button>
            </> : <button className="btn ghost xs" onClick={() => { const c = { ...JSON.parse(JSON.stringify(p)), id: uid(), teacherId: state.currentTeacherId, title: p.title + ' (copia)', history: [], createdAt: Date.now(), status: 'borrador', shared: false }; savePlan(c, 'Copiada de otro docente'); toast('Copiada a tus planificaciones.'); }}>Copiar a mis planificaciones</button>}
          </td>
        </tr>))}</tbody></table></div>
    {prev && <PreviewModal m={docFor(state, prev)} onClose={() => setPrev(null)} />}
  </>;
}

export function PlanesTipo({ tipo }: { tipo: PlanType }) {
  const { state, teacher } = useStore(); const { go } = useNav();
  const list = state.plans.filter(p => p.teacherId === teacher!.id && p.type === tipo).sort((a, b) => b.updatedAt - a.updatedAt);
  const t = { anual: ['Planificación anual', 'Distribución mensual de unidades, OA, evaluaciones, plan lector y diversificación.'], unidad: ['Planificación por unidad', 'Formato institucional del Liceo Manuel Bulnes: OA e indicadores, actividades, evaluación, material y lugar.'], clases: ['Clase a clase', 'Inicio, desarrollo y cierre con minutos, objetivo observable, ticket de salida y registro de clases realizadas.'], instrumento: ['Instrumentos de evaluación', 'Rúbricas, listas de cotejo, escalas de apreciación y pautas de auto y coevaluación construidas con los indicadores de cada unidad, con tabla de conversión a nota.'], proyecto: ['Proyectos semestrales y anuales', 'Aprendizaje basado en proyectos: pregunta guía, OA integrados, fases con fechas del calendario, entregables y evaluación.'] }[tipo];
  return (
    <div className="stack">
      <div className="page-title row"><div><h1>{t[0]}</h1><p className="muted">{t[1]}</p></div><div className="grow" /><button className="btn primary" onClick={() => go('asistente', '', { tipo })}>+ Nueva</button></div>
      <PlanList plans={list} />
    </div>
  );
}

export function MisPlanes() {
  const { state, teacher, shared } = useStore();
  const [tab, setTab] = useState<'mias' | 'compartidas'>('mias'); const [cf, setCf] = useState(''); const [tf, setTf] = useState('');
  const [full, setFull] = useState<{ m: any } | null>(null); const [rep, setRep] = useState(false);
  const mine = state.plans.filter(p => p.teacherId === teacher!.id && (!cf || p.courseId === cf) && (!tf || p.type === tf)).sort((a, b) => b.updatedAt - a.updatedAt);
  const others = shared.plans.filter(p => p.teacherId !== teacher!.id);
  const courses = Array.from(new Set(state.plans.filter(p => p.teacherId === teacher!.id).map(p => p.courseId)));
  const completa = () => {
    const ps = state.plans.filter(p => p.teacherId === teacher!.id && p.courseId === cf);
    const order = [...ps.filter(p => p.type === 'anual'), ...ps.filter(p => p.type === 'proyecto'), ...(ps.filter(p => p.type === 'unidad') as UnitPlan[]).sort((a, b) => a.unitN - b.unitN).flatMap(u => [u, ...ps.filter(c => (c.type === 'clases' || c.type === 'instrumento') && (c as any).unitPlanId === u.id)])];
    if (!order.length) return;
    setFull({ m: mergeDocs(`Planificación completa ${courseLabel(courseById(state, cf))}`, `Planificacion completa ${courseLabel(courseById(state, cf))} ${state.calendar.year}`, order.map(p => docFor(state, p))) });
  };
  return (
    <div className="stack">
      <div className="page-title"><h1>Mis planificaciones</h1></div>
      <div className="seg"><button className={tab === 'mias' ? 'on' : ''} onClick={() => setTab('mias')}>Mías ({state.plans.filter(p => p.teacherId === teacher!.id).length})</button><button className={tab === 'compartidas' ? 'on' : ''} onClick={() => setTab('compartidas')}>Compartidas por otros docentes ({others.length})</button></div>
      {tab === 'mias' ? <>
        <Card>
          <div className="row wrap">
            <Select value={cf} onChange={setCf} empty="Todos los cursos" options={courses.map(id => ({ value: id, label: courseLabel(courseById(state, id)) }))} />
            <Select value={tf} onChange={setTf} empty="Todos los tipos" options={[{ value: 'anual', label: 'Anual' }, { value: 'unidad', label: 'Unidad' }, { value: 'clases', label: 'Clase a clase' }, { value: 'instrumento', label: 'Instrumento' }, { value: 'proyecto', label: 'Proyecto' }]} />
            <div className="grow" />
            <button className="btn" disabled={!cf} onClick={() => setRep(true)} title={!cf ? 'Elige un curso' : ''}>Replicar en cursos paralelos</button>
            <button className="btn" disabled={!cf} onClick={completa} title={!cf ? 'Elige un curso' : ''}>Descargar planificación completa del curso</button>
          </div>
        </Card>
        <PlanList plans={mine} />
      </> : <PlanList plans={others} own={false} />}
      {full && <PreviewModal m={full.m} onClose={() => setFull(null)} />}
      {rep && cf && <Replicar from={cf} onClose={() => setRep(false)} />}
    </div>
  );
}

function Replicar({ from, onClose }: { from: string; onClose: () => void }) {
  const { state, teacher, savePlan, toast } = useStore();
  const src = courseById(state, from)!;
  const subjects = Array.from(new Set(state.plans.filter(p => p.teacherId === teacher!.id && p.courseId === from).map(p => p.subject))) as SubjectKey[];
  const [subject, setSubject] = useState<SubjectKey>(subjects[0] || 'LL');
  const [to, setTo] = useState<string[]>([]);
  const [tipos, setTipos] = useState<Plan['type'][]>(['anual', 'unidad', 'clases', 'instrumento', 'proyecto']);
  const targets = state.courses.filter(c => c.id !== from && c.level === src.level && subjectsFor(state, c.level).includes(subject));
  const n = state.plans.filter(p => p.teacherId === teacher!.id && p.courseId === from && p.subject === subject && tipos.includes(p.type)).length;
  return <Modal title={`Replicar la planificación de ${courseLabel(src)}`} onClose={onClose}>
    <div className="stack">
      <p className="small">Copia las planificaciones a cursos del mismo nivel. Se mantienen OA, contenidos y actividades; las adecuaciones se recalculan con la ficha de cada curso y las fechas de las clases con su horario. Las copias quedan como borrador.</p>
      {subjects.length > 1 && <Select value={subject} onChange={setSubject} options={subjects.map(x => ({ value: x, label: subjectLabel(x) }))} />}
      <div className="chips">{(['anual', 'unidad', 'clases', 'instrumento', 'proyecto'] as Plan['type'][]).map(t => <button key={t} className={'chip' + (tipos.includes(t) ? ' on' : '')} onClick={() => setTipos(tipos.includes(t) ? tipos.filter(x => x !== t) : [...tipos, t])}>{typeLabel(t)}</button>)}</div>
      {targets.length ? <div className="chips">{targets.map(c => <button key={c.id} className={'chip' + (to.includes(c.id) ? ' on' : '')} onClick={() => setTo(to.includes(c.id) ? to.filter(x => x !== c.id) : [...to, c.id])}>{courseLabel(c)}</button>)}</div>
        : <p className="warn small">No hay otros cursos de {courseLabel(src).split(' ').slice(0, 2).join(' ')} registrados.</p>}
      {to.some(id => !teacher!.assignments.some(a => a.courseId === id && a.subject === subject)) && <p className="warn small">Algún curso de destino no tiene horario en tu perfil: las fechas de sus clases quedarán vacías hasta que lo registres y reprogrames.</p>}
      <div className="row end"><button className="btn primary" disabled={!to.length || !n} onClick={() => {
        let total = 0; to.forEach(id => { const ps = replicar(state, teacher!.id, from, subject, id, tipos); ps.forEach(p => savePlan(p, 'Replicada')); total += ps.length; });
        toast(`${total} planificaciones replicadas en ${to.length} curso(s).`); onClose();
      }}>Replicar {n} planificaciones</button></div>
    </div>
  </Modal>;
}

export function Evaluacion() {
  return <div className="stack"><PlanesTipo tipo="instrumento" /><PlanesTipo tipo="proyecto" /></div>;
}
