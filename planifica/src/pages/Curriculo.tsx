import React, { useState } from 'react';
import { LEVELS, PROGRAMS, SOURCES, type ProgramKey } from '../data/curriculum';
import { Badge, Card, Text } from '../ui/kit';

const KEYS: { key: ProgramKey; label: string; marco: string }[] = [
  ...LEVELS.map(l => ({ key: l.key as ProgramKey, label: `Lengua y Literatura ${l.label}`, marco: l.marco })),
  { key: 'lee', label: 'Lectura y Escritura Especializadas (FD)', marco: 'Bases Curriculares 3° y 4° medio (2019)' },
  { key: 'tl', label: 'Taller de Literatura (FD)', marco: 'Bases Curriculares 3° y 4° medio (2019)' },
];

export function Curriculo() {
  const [k, setK] = useState<ProgramKey>('1m'); const [q, setQ] = useState(''); const [tab, setTab] = useState<'oa' | 'unidades' | 'actitudes'>('oa');
  const p = PROGRAMS[k]; const src = SOURCES[k]; const marco = KEYS.find(x => x.key === k)!.marco;
  const ql = q.toLowerCase();
  return (
    <div className="stack">
      <div className="page-title"><h1>Currículum nacional</h1><p className="muted">Objetivos de Aprendizaje, unidades, indicadores sugeridos y actitudes transcritos de los programas de estudio oficiales del MINEDUC cargados en la aplicación.</p></div>
      <div className="chips">{KEYS.map(x => <button key={x.key} className={'chip' + (k === x.key ? ' on' : '')} onClick={() => setK(x.key)}>{x.label}</button>)}</div>
      <Card>
        <p><b>{src.doc}</b><br /><span className="muted small">{src.version} · Marco: {marco} · <a href={src.url} target="_blank" rel="noreferrer">curriculumnacional.cl</a></span></p>
        <div className="row wrap"><div className="seg"><button className={tab === 'oa' ? 'on' : ''} onClick={() => setTab('oa')}>OA ({p.oas.length})</button><button className={tab === 'unidades' ? 'on' : ''} onClick={() => setTab('unidades')}>Unidades ({p.units.length})</button><button className={tab === 'actitudes' ? 'on' : ''} onClick={() => setTab('actitudes')}>Actitudes ({p.actitudes.length})</button></div>
          <div className="grow" /><div style={{ minWidth: 220 }}><Text value={q} onChange={setQ} placeholder="Buscar en el programa…" /></div></div>
      </Card>
      {tab === 'oa' && <div className="stack">{p.oas.filter(o => !ql || (o.text + o.items.join(' ')).toLowerCase().includes(ql)).map(o => (
        <Card key={o.n}><div className="row wrap"><b className="xl">OA {o.n}</b>{o.eje && <Badge tone="grey">{o.eje}</Badge>}<Badge tone="blue">Oficial</Badge><span className="muted small">Unidades: {p.units.filter(u => u.oas.includes(o.n)).map(u => u.n).join(', ') || '—'}</span></div>
          <p>{o.text}</p>{o.items.length > 0 && <ul>{o.items.map((i, j) => <li key={j}>{i}</li>)}</ul>}</Card>))}</div>}
      {tab === 'unidades' && <div className="stack">{p.units.map(u => (
        <Card key={u.n} title={`Unidad ${u.n}: ${u.title}`} actions={u.hours ? <Badge tone="yellow">{u.hours} horas pedagógicas</Badge> : undefined}>
          {u.proposito && <p><b>Propósito:</b> {u.proposito}</p>}
          <p><b>OA:</b> {u.oas.map(n => 'OA ' + n).join(', ')}</p>
          {Object.keys(u.indicadores).length > 0 && <details><summary>Indicadores de evaluación sugeridos ({Object.values(u.indicadores).flat().length})</summary>
            {Object.entries(u.indicadores).filter(([n, v]) => v.some(x => !ql || x.toLowerCase().includes(ql))).map(([n, v]) => <div key={n}><b>OA {n}</b><ul>{v.map((x, j) => <li key={j}>{x}</li>)}</ul></div>)}</details>}
        </Card>))}</div>}
      {tab === 'actitudes' && <Card><ul>{p.actitudes.map(a => <li key={a.id}>{/^[A-H]$/.test(a.id) ? <b>{a.id}. </b> : null}{a.text}</li>)}</ul>
        <p className="muted small">{k === 'lee' || k === 'tl' || k === '3m' || k === '4m' ? 'Actitudes de las Bases Curriculares de 3° y 4° medio declaradas en las actividades de los programas.' : 'Actitudes de las Bases Curriculares 7° básico a 2° medio.'}</p></Card>}
      <p className="muted small">Actualización: el administrador puede cargar nuevas versiones de los programas en «Configuración». La extracción automática de indicadores desde tablas del PDF puede contener cortes de texto: verifica con el programa antes de entregar.</p>
    </div>
  );
}
