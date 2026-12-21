import React, { useState } from 'react';
import { useStore } from '../lib/store';
import { METODOLOGIAS, subjectLabel, SUBJECTS, type SubjectKey } from '../data/curriculum';
import { Area, Badge, Card, Chips, Field, Modal, Select, Text } from '../ui/kit';
import { courseLabel, subjectsFor } from '../lib/helpers';
import { DAYS } from '../lib/calendar';
import { uid } from '../lib/defaults';
import { NewCourse } from './Cursos';

export function Perfiles() {
  const { state, update, teacher, ask, toast } = useStore();
  const [sel, setSel] = useState(teacher!.id); const [nuevoCurso, setNuevoCurso] = useState(false);
  const t = state.teachers.find(x => x.id === sel) || state.teachers[0];
  const canEdit = teacher!.admin || teacher!.id === t.id;
  const set = (fn: (x: typeof t) => void) => canEdit && update(d => fn(d.teachers.find(x => x.id === t.id)!));
  const carga = t.assignments.reduce((x, a) => x + (Number(a.hoursWeek) || 0), 0);
  const plans = state.plans.filter(p => p.teacherId === t.id).length; const recs = state.resources.filter(r => r.ownerId === t.id).length;
  return (
    <div className="stack">
      <div className="page-title row"><h1>Perfiles docentes</h1><div className="grow" />{teacher!.admin && <button className="btn primary" onClick={() => { const id = uid(); update(d => { d.teachers.push({ id, name: 'Nuevo docente', email: '', admin: false, assignments: [], horario: '', preferencias: [], notas: '' }); }); setSel(id); }}>+ Docente</button>}</div>
      <div className="chips">{state.teachers.map(x => <button key={x.id} className={'chip' + (x.id === t.id ? ' on' : '')} onClick={() => setSel(x.id)}>{x.name}{x.admin ? ' ★' : ''}</button>)}</div>
      {!canEdit && <p className="note">Solo puedes editar tu propio perfil. El administrador puede editar todos.</p>}
      <Card title="Datos del perfil" actions={<>{t.id !== teacher!.id && <button className="btn sm" onClick={() => update(d => { d.currentTeacherId = t.id; })}>Usar este perfil</button>}
        {teacher!.admin && t.id !== teacher!.id && <button className="btn ghost sm danger" onClick={async () => { if (await ask(`¿Eliminar el perfil de ${t.name}?${plans ? `\nSus ${plans} planificaciones se conservarán sin docente asignado.` : ''}`, 'Eliminar')) { update(d => { d.teachers = d.teachers.filter(x => x.id !== t.id); }); setSel(teacher!.id); } }}>Eliminar perfil</button>}</>}>
        <div className="form-grid">
          <Field label="Nombre completo"><Text value={t.name} onChange={v => set(x => { x.name = v; })} /></Field>
          <Field label="Correo electrónico"><Text type="email" value={t.email} onChange={v => set(x => { x.email = v; })} /></Field>
          <Field label="Carga horaria semanal (Lengua y Literatura)"><input value={`${carga} horas pedagógicas`} readOnly /></Field>
          {teacher!.admin && <label className="check"><input type="checkbox" checked={t.admin} disabled={t.id === teacher!.id} onChange={e => set(x => { x.admin = e.target.checked; })} /> Administrador</label>}
        </div>
        <p className="muted small">{plans} planificaciones guardadas · {recs} recursos propios</p>
        <Field label="Preferencias metodológicas (se preseleccionan en el asistente)" wide><Chips options={METODOLOGIAS} value={t.preferencias} onChange={v => set(x => { x.preferencias = v; })} /></Field>
        <Field label="Notas sobre horario (otros cargos, horas no lectivas)" wide><Area value={t.horario} onChange={v => set(x => { x.horario = v; })} rows={2} /></Field>
      </Card>
      <Card title="Cursos asignados y horario" actions={<button className="btn ghost sm" onClick={() => setNuevoCurso(true)}>+ Crear curso</button>}>
        {t.assignments.map((a, i) => { const c = state.courses.find(x => x.id === a.courseId); return (
          <div key={a.id} className="asg">
            <div className="form-grid">
              <Field label="Curso"><Select value={a.courseId} onChange={v => set(x => { x.assignments[i].courseId = v; })} options={state.courses.map(c => ({ value: c.id, label: courseLabel(c) }))} /></Field>
              <Field label="Asignatura"><Select value={a.subject} onChange={v => set(x => { x.assignments[i].subject = v as SubjectKey; })} options={SUBJECTS.filter(s => !c || subjectsFor(state, c.level).includes(s.key)).map(s => ({ value: s.key, label: s.label }))} /></Field>
              <Field label="Horas pedagógicas semanales"><Text type="number" value={a.hoursWeek} onChange={v => set(x => { x.assignments[i].hoursWeek = Number(v); })} /></Field>
            </div>
            <div className="row wrap"><span className="lbl">Bloques semanales:</span>
              {a.schedule.map((s, j) => <span key={j} className="slot"><select value={s.day} onChange={e => set(x => { x.assignments[i].schedule[j].day = Number(e.target.value); })} aria-label="Día">{[1, 2, 3, 4, 5].map(d => <option key={d} value={d}>{DAYS[d]}</option>)}</select>
                <select value={s.minutes} onChange={e => set(x => { x.assignments[i].schedule[j].minutes = Number(e.target.value); })} aria-label="Duración">{[45, 90, 135].map(m => <option key={m} value={m}>{m} min</option>)}</select>
                <button className="btn ghost xs" onClick={() => set(x => { x.assignments[i].schedule.splice(j, 1); })} aria-label="Quitar bloque">✕</button></span>)}
              <button className="btn ghost xs" onClick={() => set(x => { x.assignments[i].schedule.push({ day: 1, minutes: 90 }); })}>+ Bloque</button>
              <div className="grow" />
              {a.schedule.reduce((x, s) => x + s.minutes, 0) / 45 !== a.hoursWeek && a.schedule.length > 0 && <Badge tone="yellow">Bloques: {a.schedule.reduce((x, s) => x + s.minutes, 0) / 45} h</Badge>}
              <button className="btn ghost xs danger" onClick={async () => { if (await ask(`¿Quitar ${courseLabel(c)} · ${subjectLabel(a.subject)} del perfil?`, 'Quitar')) set(x => { x.assignments.splice(i, 1); }); }}>Quitar asignación</button>
            </div>
          </div>); })}
        {state.courses.length ? <button className="btn sm" onClick={() => set(x => { x.assignments.push({ id: uid(), courseId: state.courses[0].id, subject: 'LL', hoursWeek: 6, schedule: [] }); })}>+ Asignar curso</button> : <p className="muted">Primero crea un curso.</p>}
      </Card>
      <Card title="Notas personales"><Area value={t.notas} onChange={v => set(x => { x.notas = v; })} rows={2} /></Card>
      {nuevoCurso && <Modal title="Nuevo curso" onClose={() => setNuevoCurso(false)}><NewCourse onDone={() => { setNuevoCurso(false); toast('Curso creado y asignado.'); }} /></Modal>}
    </div>
  );
}
