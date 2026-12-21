import React, { useMemo, useState } from 'react';
import { useStore } from '../lib/store';
import { Badge, Card, Empty, Field, Text } from '../ui/kit';
import { DAYS, effectiveWeeks, fmtLong, fmtShort, isSchoolDay, parseD, fmtISO, sessions, today } from '../lib/calendar';
import { asgLabel } from '../lib/helpers';
import { reprogramar } from '../lib/generator';
import type { CalendarDay, ClassesPlan } from '../lib/types';

function DayList({ title, items, onChange, kind }: { title: string; items: CalendarDay[]; onChange: (v: CalendarDay[]) => void; kind: string }) {
  const [d, setD] = useState(''); const [n, setN] = useState('');
  return <Card title={title}>
    <ul className="list compact">{items.slice().sort((a, b) => a.date.localeCompare(b.date)).map(h => <li key={h.date + h.name} className="row"><span><b>{fmtShort(h.date)}</b> · {h.name}</span><div className="grow" /><button className="btn ghost xs danger" onClick={() => onChange(items.filter(x => x !== h))} aria-label="Quitar">✕</button></li>)}</ul>
    <div className="row wrap"><Text type="date" value={d} onChange={setD} /><Text value={n} onChange={setN} placeholder={kind} /><button className="btn sm" disabled={!d} onClick={() => { onChange([...items, { date: d, name: n || kind }]); setD(''); setN(''); }}>Agregar</button></div>
  </Card>;
}

export function Calendario() {
  const { state, update, teacher, toast, ask, savePlan } = useStore(); const cal = state.calendar;
  const set = (fn: (c: typeof cal) => void) => update(d => fn(d.calendar));
  const [month, setMonth] = useState(() => { const t = today(); return t >= cal.start && t <= cal.end ? t.slice(0, 7) : cal.start.slice(0, 7); });
  const weeks = useMemo(() => effectiveWeeks(cal), [cal]);
  const asgs = teacher!.assignments;
  const importIcs = async (file: File) => {
    const txt = await file.text(); const ev = txt.split('BEGIN:VEVENT').slice(1);
    const days: CalendarDay[] = [];
    ev.forEach(e => { const m = e.match(/DTSTART[^:]*:(\d{4})(\d{2})(\d{2})/); const s = e.match(/SUMMARY[^:]*:(.*)/); if (m) days.push({ date: `${m[1]}-${m[2]}-${m[3]}`, name: (s?.[1] || 'Evento').trim() }); });
    if (!days.length) { toast('No se encontraron eventos en el archivo.'); return; }
    if (await ask(`Se encontraron ${days.length} fechas. ¿Agregarlas como días sin clases (feriados o interferiados)?`, 'Agregar')) { set(c => { c.holidays = [...c.holidays, ...days.filter(x => !c.holidays.some(h => h.date === x.date))]; c.verified = false; }); toast('Fechas importadas. Revisa y marca el calendario como verificado.'); }
  };
  const reprogramarTodo = async () => {
    const mine = state.plans.filter(p => p.type === 'clases' && p.teacherId === teacher!.id) as ClassesPlan[];
    if (!mine.length) { toast('No tienes planificaciones clase a clase.'); return; }
    if (!(await ask(`Se recalcularán las fechas de las clases no realizadas de ${mine.length} planificaciones según el calendario actual. El contenido de las clases no cambia.`, 'Reprogramar'))) return;
    mine.forEach(p => { const a = teacher!.assignments.find(x => x.courseId === p.courseId && x.subject === p.subject); savePlan(reprogramar(state, p, a), 'Reprogramación por calendario'); });
    toast('Clases reprogramadas.');
  };
  // mes
  const [y, m] = month.split('-').map(Number); const first = new Date(y, m - 1, 1); const cells: (string | null)[] = [];
  for (let i = 0; i < (first.getDay() + 6) % 7; i++) cells.push(null);
  for (let d = 1; d <= new Date(y, m, 0).getDate(); d++) cells.push(fmtISO(new Date(y, m - 1, d)));
  const classOn = (iso: string) => asgs.flatMap(a => sessions(cal, a, iso, iso).map(() => asgLabel(state, a)));
  const reason = (iso: string) => cal.holidays.find(h => h.date === iso)?.name || cal.suspensions.find(h => h.date === iso)?.name || (iso >= cal.winterStart && iso <= cal.winterEnd ? 'Vacaciones de invierno' : '');
  return (
    <div className="stack">
      <div className="page-title"><h1>Calendario escolar {cal.year} · Región de Ñuble</h1></div>
      <Card title="Vigencia" actions={<Badge tone={cal.verified ? 'green' : 'yellow'}>{cal.verified ? 'Verificado' : 'Por verificar'}</Badge>}>
        <p className="small">{cal.source}</p>
        <div className="row wrap">
          <label className="check"><input type="checkbox" checked={cal.verified} onChange={e => set(c => { c.verified = e.target.checked; })} /> Confirmo que las fechas coinciden con la resolución oficial vigente</label>
          <div className="grow" />
          <label className="btn sm">Importar calendario (.ics)<input type="file" accept=".ics,text/calendar" hidden onChange={e => e.target.files?.[0] && importIcs(e.target.files[0])} /></label>
        </div>
      </Card>
      <Card title="Períodos">
        <div className="form-grid">
          <Field label="Año"><Text type="number" value={cal.year} onChange={v => set(c => { c.year = Number(v); })} /></Field>
          <Field label="Inicio de clases"><Text type="date" value={cal.start} onChange={v => set(c => { c.start = v; })} /></Field>
          <Field label="Término del primer semestre"><Text type="date" value={cal.sem1End} onChange={v => set(c => { c.sem1End = v; })} /></Field>
          <Field label="Inicio vacaciones de invierno"><Text type="date" value={cal.winterStart} onChange={v => set(c => { c.winterStart = v; })} /></Field>
          <Field label="Término vacaciones de invierno"><Text type="date" value={cal.winterEnd} onChange={v => set(c => { c.winterEnd = v; })} /></Field>
          <Field label="Inicio del segundo semestre"><Text type="date" value={cal.sem2Start} onChange={v => set(c => { c.sem2Start = v; })} /></Field>
          <Field label="Término de clases"><Text type="date" value={cal.end} onChange={v => set(c => { c.end = v; })} /></Field>
        </div>
        <p className="muted">Semanas efectivas de clases: <b>{weeks}</b></p>
      </Card>
      <Card title="Clases disponibles según tu horario">
        {asgs.length ? <table className="tbl"><thead><tr><th>Curso y asignatura</th><th>Horario</th><th>Clases en el año</th><th>Horas pedagógicas</th></tr></thead><tbody>
          {asgs.map(a => { const s = sessions(cal, a); return <tr key={a.id}><td>{asgLabel(state, a)}</td><td>{a.schedule.map(x => `${DAYS[x.day].slice(0, 3)} ${x.minutes}′`).join(', ') || 'Sin horario'}</td><td>{s.length}</td><td>{Math.round(s.reduce((x, y) => x + y.minutes, 0) / 45)}</td></tr>; })}
        </tbody></table> : <Empty>Registra tus cursos y horario en «Perfiles docentes».</Empty>}
        <button className="btn" onClick={reprogramarTodo}>Reprogramar mis clases según el calendario</button>
        <p className="muted small">Úsalo después de registrar una suspensión: las clases no realizadas pasan a la siguiente fecha disponible sin borrar lo planificado.</p>
      </Card>
      <Card title="Vista mensual" actions={<div className="row"><button className="btn ghost sm" onClick={() => { const d = new Date(y, m - 2, 1); setMonth(fmtISO(d).slice(0, 7)); }} aria-label="Mes anterior">‹</button><b>{first.toLocaleDateString('es-CL', { month: 'long', year: 'numeric' })}</b><button className="btn ghost sm" onClick={() => { const d = new Date(y, m, 1); setMonth(fmtISO(d).slice(0, 7)); }} aria-label="Mes siguiente">›</button></div>}>
        <div className="cal-grid">{['L', 'M', 'X', 'J', 'V', 'S', 'D'].map(d => <div key={d} className="cal-h">{d}</div>)}
          {cells.map((iso, i) => { if (!iso) return <div key={i} />; const sch = isSchoolDay(cal, iso); const r = reason(iso); const cl = sch ? classOn(iso) : []; const wd = parseD(iso).getDay();
            return <div key={i} className={'cal-d' + (sch ? ' sch' : '') + (r ? ' off' : '') + (wd === 0 || wd === 6 ? ' we' : '') + (iso === today() ? ' today' : '')} title={r || cl.join('\n')}><span>{Number(iso.slice(8))}</span>{r && <small>{r}</small>}{cl.length > 0 && <small className="cl">{cl.length} clase{cl.length > 1 ? 's' : ''}</small>}</div>; })}
        </div>
      </Card>
      <div className="grid2">
        <DayList title="Feriados y días sin clases" items={cal.holidays} kind="Feriado" onChange={v => set(c => { c.holidays = v; })} />
        <DayList title="Suspensiones y jornadas institucionales" items={cal.suspensions} kind="Suspensión de clases" onChange={v => set(c => { c.suspensions = v; })} />
      </div>
      <Card title="Evaluaciones y actividades del establecimiento">
        <ul className="list compact">{cal.events.slice().sort((a, b) => a.date.localeCompare(b.date)).map((e, i) => <li key={i} className="row"><span><b>{fmtLong(e.date)}</b> · {e.name} <Badge tone="grey">{e.kind}</Badge></span><div className="grow" /><button className="btn ghost xs danger" onClick={() => set(c => { c.events = c.events.filter(x => x !== e); })}>✕</button></li>)}</ul>
        <EventForm onAdd={e => set(c => { c.events.push(e); })} />
        <p className="muted small">Los eventos no suspenden clases; si un evento reemplaza clases, regístralo como suspensión.</p>
      </Card>
    </div>
  );
}
function EventForm({ onAdd }: { onAdd: (e: CalendarDay & { kind: string }) => void }) {
  const [d, setD] = useState(''); const [n, setN] = useState(''); const [k, setK] = useState('Evaluación');
  return <div className="row wrap"><Text type="date" value={d} onChange={setD} /><Text value={n} onChange={setN} placeholder="Descripción" />
    <select value={k} onChange={e => setK(e.target.value)}><option>Evaluación</option><option>Actividad del establecimiento</option><option>Jornada institucional</option><option>Reunión</option></select>
    <button className="btn sm" disabled={!d || !n} onClick={() => { onAdd({ date: d, name: n, kind: k }); setD(''); setN(''); }}>Agregar</button></div>;
}
