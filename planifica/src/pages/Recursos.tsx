import React, { useState } from 'react';
import { useStore } from '../lib/store';
import { AREAS, LEVELS, levelLabel, type AreaKey, type LevelKey } from '../data/curriculum';
import { Area, Badge, Card, Empty, Field, Modal, Select, Text } from '../ui/kit';
import { uid } from '../lib/defaults';
import type { Resource } from '../lib/types';

const KINDS = ['Libro', 'Guía de aprendizaje', 'Texto literario', 'Texto no literario', 'Evaluación', 'Rúbrica', 'Presentación', 'Video', 'Videojuego educativo', 'Enlace', 'Material audiovisual', 'Actividad interdisciplinaria'];
const blank = (ownerId: string): Resource => ({ id: uid(), ownerId, shared: false, kind: 'Guía de aprendizaje', title: '', url: '', description: '', levels: [], oas: '', contenido: '', habilidad: '', area: '' });

export function Recursos() {
  const { state, update, teacher, shared, publishShared, mode, ask, toast } = useStore();
  const [tab, setTab] = useState<'mia' | 'compartida'>('mia'); const [edit, setEdit] = useState<Resource | null>(null);
  const [q, setQ] = useState(''); const [lv, setLv] = useState(''); const [kd, setKd] = useState('');
  const list = (tab === 'mia' ? state.resources : shared.resources).filter(r => (!q || (r.title + r.description + r.contenido + r.habilidad + r.oas).toLowerCase().includes(q.toLowerCase())) && (!lv || r.levels.includes(lv as LevelKey)) && (!kd || r.kind === kd));
  const save = async (r: Resource) => {
    update(d => { const i = d.resources.findIndex(x => x.id === r.id); if (i >= 0) d.resources[i] = r; else d.resources.unshift(r); });
    if (mode === 'nube') await publishShared('res', r, r.shared);
    setEdit(null); toast('Recurso guardado.');
  };
  return (
    <div className="stack">
      <div className="page-title row"><div><h1>Banco de recursos pedagógicos</h1><p className="muted">Biblioteca personal y biblioteca compartida del departamento. Los recursos se pueden insertar desde cualquier planificación por unidad.</p></div><div className="grow" /><button className="btn primary" onClick={() => setEdit(blank(teacher!.id))}>+ Recurso</button></div>
      <div className="seg"><button className={tab === 'mia' ? 'on' : ''} onClick={() => setTab('mia')}>Mi biblioteca ({state.resources.length})</button><button className={tab === 'compartida' ? 'on' : ''} onClick={() => setTab('compartida')}>Compartida ({shared.resources.length})</button></div>
      {tab === 'compartida' && mode !== 'nube' && <p className="warn">La biblioteca compartida requiere el guardado en la nube (abre la app con tu cuenta de Claude).</p>}
      <Card><div className="row wrap"><div className="grow"><Text value={q} onChange={setQ} placeholder="Buscar por título, OA, contenido o habilidad" /></div>
        <Select value={lv} onChange={setLv} empty="Todos los niveles" options={LEVELS.map(l => ({ value: l.key, label: l.label }))} />
        <Select value={kd} onChange={setKd} empty="Todos los tipos" options={KINDS.map(k => ({ value: k, label: k }))} /></div></Card>
      {!list.length ? <Empty>No hay recursos con estos filtros.</Empty> : <div className="tiles big">{list.map(r => (
        <div key={r.id} className="tile res">
          <div className="row wrap"><Badge tone="yellow">{r.kind}</Badge>{r.shared && <Badge tone="blue">Compartido</Badge>}</div>
          <b>{r.title}</b>
          {r.description && <span className="small">{r.description}</span>}
          <span className="muted small">{[r.levels.map(levelLabel).join(', '), r.oas && 'OA ' + r.oas, r.contenido, r.habilidad, r.area && AREAS.find(a => a.key === r.area)?.label].filter(Boolean).join(' · ')}</span>
          {r.url && /^https:\/\//.test(r.url) && <a href={r.url} target="_blank" rel="noreferrer" className="small">Abrir enlace</a>}
          {tab === 'mia' ? <div className="row"><button className="btn ghost xs" onClick={() => setEdit(JSON.parse(JSON.stringify(r)))}>Editar</button><button className="btn ghost xs danger" onClick={async () => { if (await ask(`¿Eliminar «${r.title}»?`, 'Eliminar')) { update(d => { d.resources = d.resources.filter(x => x.id !== r.id); }); if (r.shared) publishShared('res', r, false); } }}>Eliminar</button></div>
            : !state.resources.some(x => x.id === r.id) && <button className="btn ghost xs" onClick={() => { update(d => { d.resources.unshift({ ...r, id: uid(), ownerId: teacher!.id, shared: false }); }); toast('Copiado a tu biblioteca.'); }}>Copiar a mi biblioteca</button>}
        </div>))}</div>}
      {edit && <Modal title={state.resources.some(r => r.id === edit.id) ? 'Editar recurso' : 'Nuevo recurso'} onClose={() => setEdit(null)}>
        <div className="form-grid">
          <Field label="Tipo"><Select value={edit.kind} onChange={v => setEdit({ ...edit, kind: v })} options={KINDS.map(k => ({ value: k, label: k }))} /></Field>
          <Field label="Título" wide><Text value={edit.title} onChange={v => setEdit({ ...edit, title: v })} /></Field>
          <Field label="Enlace (https://…)" wide><Text value={edit.url} onChange={v => setEdit({ ...edit, url: v })} /></Field>
          <Field label="Descripción" wide><Area value={edit.description} onChange={v => setEdit({ ...edit, description: v })} rows={2} /></Field>
          <Field label="OA (números)"><Text value={edit.oas} onChange={v => setEdit({ ...edit, oas: v })} /></Field>
          <Field label="Contenido"><Text value={edit.contenido} onChange={v => setEdit({ ...edit, contenido: v })} /></Field>
          <Field label="Habilidad"><Text value={edit.habilidad} onChange={v => setEdit({ ...edit, habilidad: v })} /></Field>
          <Field label="Especialidad"><Select value={edit.area} onChange={v => setEdit({ ...edit, area: v as AreaKey | '' })} empty="Todas" options={AREAS.map(a => ({ value: a.key, label: a.label }))} /></Field>
        </div>
        <Field label="Niveles" wide><div className="chips">{LEVELS.map(l => { const on = edit.levels.includes(l.key); return <button key={l.key} className={'chip' + (on ? ' on' : '')} onClick={() => setEdit({ ...edit, levels: on ? edit.levels.filter(x => x !== l.key) : [...edit.levels, l.key] })}>{l.label}</button>; })}</div></Field>
        <label className="check"><input type="checkbox" checked={edit.shared} disabled={mode !== 'nube'} onChange={e => setEdit({ ...edit, shared: e.target.checked })} /> Compartir con los docentes del departamento{mode !== 'nube' ? ' (requiere guardado en la nube)' : ''}</label>
        <div className="row end"><button className="btn primary" disabled={!edit.title} onClick={() => save(edit)}>Guardar</button></div>
      </Modal>}
    </div>
  );
}
