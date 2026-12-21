import React, { useState } from 'react';
import { useStore } from '../lib/store';
import { useNav } from '../App';
import { Badge, Bar, Card, Empty, Select } from '../ui/kit';
import { asgKey, asgLabel, coverage } from '../lib/helpers';

export function Cobertura() {
  const { state, teacher, update } = useStore(); const { go } = useNav();
  const asgs = teacher!.assignments;
  const [sel, setSel] = useState(asgs[0]?.id || '');
  const a = asgs.find(x => x.id === sel);
  if (!asgs.length) return <div className="stack"><div className="page-title"><h1>Cobertura curricular</h1></div><Empty>Registra tus cursos en «Perfiles docentes» para ver la cobertura.</Empty></div>;
  const cv = a ? coverage(state, teacher!.id, a.courseId, a.subject) : null;
  const key = a ? asgKey(a.courseId, a.subject) : '';
  const alerts: string[] = [];
  if (cv) {
    const pend = cv.rows.filter(r => !r.planificado); if (pend.length) alerts.push(`${pend.length} OA sin planificar: ${pend.map(r => 'OA ' + r.n).join(', ')}.`);
    const refuerzo = cv.rows.filter(r => r.logro !== undefined && r.logro < 60); if (refuerzo.length) alerts.push(`OA que requieren reforzamiento (logro bajo 60 %): ${refuerzo.map(r => 'OA ' + r.n).join(', ')}.`);
    if (cv.horas.disponibles && cv.horas.unidades > cv.horas.disponibles) alerts.push(`Las unidades planificadas suman ${cv.horas.unidades} horas y el calendario ofrece ${cv.horas.disponibles}.`);
    const plannedNotWorked = cv.rows.filter(r => r.planificado && !r.trabajado); if (cv.horas.realizadas > 0 && plannedNotWorked.length) alerts.push(`${plannedNotWorked.length} OA planificados aún no se trabajan en clases realizadas.`);
  }
  return (
    <div className="stack">
      <div className="page-title"><h1>Cobertura curricular</h1><p className="muted">La cobertura indica qué OA se planificaron, trabajaron y evaluaron. El logro efectivo es distinto: corresponde al porcentaje de estudiantes que alcanzó el OA, según tu registro.</p></div>
      <Card><Select value={sel} onChange={setSel} options={asgs.map(x => ({ value: x.id, label: asgLabel(state, x) }))} /></Card>
      {cv && <>
        <div className="kpis">
          <div className="kpi"><b>{cv.pct.planificado}%</b><span>OA planificados</span></div>
          <div className="kpi"><b>{cv.pct.trabajado}%</b><span>OA trabajados</span></div>
          <div className="kpi"><b>{cv.pct.evaluado}%</b><span>OA evaluados</span></div>
          <div className="kpi"><b>{cv.horas.realizadas}<small>/{cv.horas.planificadas}</small></b><span>Horas realizadas / planificadas</span></div>
          <div className="kpi"><b>{cv.horas.disponibles}</b><span>Horas disponibles en el año</span></div>
        </div>
        {alerts.length > 0 && <Card title="Alertas" className="alerts"><ul>{alerts.map((x, i) => <li key={i}>{x}</li>)}</ul></Card>}
        <Card title="Avance por unidad">
          {cv.unidades.length ? cv.unidades.map(({ u, tot, d, pct }) => <div key={u.id} className="cov-row click" onClick={() => go('editor', u.id)}><span>{u.title}</span><Bar value={pct} label={`${d} de ${tot} clases`} /><span className="muted small">{d}/{tot} clases</span></div>) : <Empty>Sin unidades planificadas.</Empty>}
        </Card>
        <Card title="Estado de cada OA">
          <div className="table-wrap"><table className="tbl stack"><thead><tr><th>OA</th><th>Descripción</th><th>Planificado</th><th>Trabajado</th><th>Evaluado</th><th>Logro registrado (%)</th></tr></thead><tbody>
            {cv.rows.map(r => <tr key={r.n}>
              <td><b>OA {r.n}</b></td><td className="small">{r.text.length > 140 ? r.text.slice(0, 138) + '…' : r.text}</td>
              <td>{r.planificado ? <Badge tone="blue">Sí</Badge> : <Badge tone="red">Pendiente</Badge>}</td>
              <td>{r.trabajado ? <Badge tone="green">Sí</Badge> : '—'}</td>
              <td>{r.evaluado ? <Badge tone="green">Sí</Badge> : '—'}</td>
              <td><input className={'pct-in' + (r.logro !== undefined && r.logro < 60 ? ' bad' : '')} type="number" min={0} max={100} value={r.logro ?? ''} onChange={e => update(d => { const v = e.target.value; d.logro[key] = d.logro[key] || {}; if (v === '') delete d.logro[key][r.n]; else d.logro[key][r.n] = Math.max(0, Math.min(100, Number(v))); })} aria-label={`Logro OA ${r.n}`} /></td>
            </tr>)}
          </tbody></table></div>
          <p className="muted small">«Trabajado» y «Evaluado» se calculan con las clases marcadas como realizadas (y con evaluación sumativa) en la planificación clase a clase.</p>
        </Card>
      </>}
    </div>
  );
}
