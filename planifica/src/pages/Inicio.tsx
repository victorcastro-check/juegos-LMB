import React from 'react';
import { useStore } from '../lib/store';
import { useNav } from '../App';
import { Badge, Bar, Card, Empty, fmtDate } from '../ui/kit';
import { asgLabel, courseById, courseLabel, coverage, proximasClases, typeLabel } from '../lib/helpers';
import { fmtLong, today } from '../lib/calendar';
import { subjectLabel } from '../data/curriculum';
import type { UnitPlan } from '../lib/types';

export function Inicio() {
  const { state, teacher } = useStore(); const { go } = useNav();
  if (!teacher) return null;
  const mine = state.plans.filter(p => p.teacherId === teacher.id).sort((a, b) => b.updatedAt - a.updatedAt);
  const prox = proximasClases(state, teacher.id);
  const t = today();
  const enDesarrollo = (mine.filter(p => p.type === 'unidad') as UnitPlan[]).filter(u => !u.end || u.end >= t).slice(0, 5);
  const pasos = [
    { ok: teacher.assignments.length > 0, txt: 'Registra tus cursos y horario en tu perfil', v: 'perfiles' as const },
    { ok: state.courses.some(c => teacher.assignments.some(a => a.courseId === c.id) && (c.ficha.comprension || c.ficha.estudiantes)), txt: 'Caracteriza al menos un curso', v: 'cursos' as const },
    { ok: mine.some(p => p.type === 'anual'), txt: 'Genera una planificación anual', v: 'asistente' as const },
    { ok: mine.some(p => p.type === 'unidad'), txt: 'Genera una unidad', v: 'asistente' as const },
    { ok: mine.some(p => p.type === 'clases'), txt: 'Genera las clases de la unidad', v: 'asistente' as const },
  ];
  return (
    <div className="stack">
      <section className="hero">
        <div>
          <h1>Hola, {teacher.name.split(' ')[0]}</h1>
          <p>{fmtLong(t)} · Año escolar {state.calendar.year} · {state.settings.school}</p>
        </div>
        <ol className="steps">{pasos.map((p, i) => <li key={i} className={p.ok ? 'ok' : ''}><button onClick={() => go(p.v)}>{p.ok ? '✓' : i + 1}. {p.txt}</button></li>)}</ol>
      </section>
      <div className="grid2">
        <Card title="Próximas clases" actions={<button className="btn ghost sm" onClick={() => go('calendario')}>Calendario</button>}>
          {prox.length ? <ul className="list">{prox.map((c, i) => <li key={i} onClick={() => c.planId && go('editor', c.planId)} className={c.planId ? 'click' : ''}><b>{fmtLong(c.date)}</b> · {c.course} · {c.subject}<br /><span className="muted">{c.classN ? `Clase ${c.classN}: ` : ''}{c.title}</span></li>)}</ul>
            : <Empty>Asigna cursos con horario en tu perfil para ver tus próximas clases.</Empty>}
        </Card>
        <Card title="Planificaciones recientes" actions={<button className="btn ghost sm" onClick={() => go('planificaciones')}>Ver todas</button>}>
          {mine.length ? <ul className="list">{mine.slice(0, 6).map(p => <li key={p.id} className="click" onClick={() => go('editor', p.id)}><Badge tone={p.type === 'anual' ? 'blue' : p.type === 'unidad' ? 'yellow' : 'green'}>{typeLabel(p.type)}</Badge> <b>{p.title}</b><br /><span className="muted">{courseLabel(courseById(state, p.courseId))} · {subjectLabel(p.subject)} · {fmtDate(p.updatedAt)}{p.status === 'borrador' ? ' · borrador' : ''}</span></li>)}</ul>
            : <Empty>Aún no tienes planificaciones. Usa «Nueva planificación».</Empty>}
        </Card>
        <Card title="Avance curricular" actions={<button className="btn ghost sm" onClick={() => go('cobertura')}>Detalle</button>}>
          {teacher.assignments.length ? teacher.assignments.map(a => { const cv = coverage(state, teacher.id, a.courseId, a.subject); return cv && <div key={a.id} className="cov-row"><span>{asgLabel(state, a)}</span><Bar value={cv.pct.planificado} label="OA planificados" /><Bar value={cv.pct.trabajado} tone="yellow" label="OA trabajados" /></div>; })
            : <Empty>Sin cursos asignados.</Empty>}
          {teacher.assignments.length > 0 && <p className="muted small legend"><i className="dot blue" /> OA planificados <i className="dot yellow" /> OA trabajados en clases realizadas</p>}
        </Card>
        <Card title="Unidades en desarrollo">
          {enDesarrollo.length ? <ul className="list">{enDesarrollo.map(u => <li key={u.id} className="click" onClick={() => go('editor', u.id)}><b>{u.title}</b><br /><span className="muted">{courseLabel(courseById(state, u.courseId))} · {u.months} · {u.hours} h</span></li>)}</ul> : <Empty>No hay unidades en curso.</Empty>}
        </Card>
        <Card title="Cursos asignados" className="span2" actions={<button className="btn ghost sm" onClick={() => go('perfiles')}>Editar</button>}>
          <div className="tiles">{teacher.assignments.map(a => <button key={a.id} className="tile" onClick={() => go('cursos')}><b>{courseLabel(courseById(state, a.courseId))}</b><span>{subjectLabel(a.subject)}</span><span className="muted">{a.hoursWeek} h/sem</span></button>)}
            {!teacher.assignments.length && <Empty>Agrega tus cursos en «Perfiles docentes».</Empty>}</div>
        </Card>
      </div>
    </div>
  );
}
