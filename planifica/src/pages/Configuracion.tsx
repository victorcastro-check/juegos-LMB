import React from 'react';
import { useStore } from '../lib/store';
import { LEVELS } from '../data/curriculum';
import { Card, Field, Text } from '../ui/kit';
import { saveFile } from '../lib/storage';
import { initialState } from '../lib/defaults';
import type { AppState } from '../lib/types';
import { CurriculoAdmin } from './CurriculoAdmin';

export function Configuracion() {
  const { state, update, teacher, mode, replaceAll, ask, toast } = useStore(); const s = state.settings; const admin = !!teacher?.admin;
  const respaldo = async () => { const r = await saveFile(`Respaldo Planifica LMB ${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(state, null, 1)); toast(r === 'saved' ? 'Respaldo descargado.' : r === 'declined' ? 'Descarga cancelada.' : 'No fue posible descargar en esta vista.'); };
  const importar = async (f: File) => {
    try { const data = JSON.parse(await f.text()) as AppState; if (!data.teachers || !data.plans) throw 0;
      if (await ask(`El respaldo contiene ${data.plans.length} planificaciones, ${data.courses?.length || 0} cursos y ${data.teachers.length} perfiles.\n¿Reemplazar los datos actuales por los del respaldo? Descarga antes un respaldo de lo actual si lo necesitas.`, 'Reemplazar')) { replaceAll(data); toast('Respaldo restaurado.'); } }
    catch { toast('El archivo no es un respaldo válido de Planifica LMB.'); }
  };
  return (
    <div className="stack">
      <div className="page-title"><h1>Configuración</h1></div>
      <Card title="Almacenamiento y respaldos">
        <p>{mode === 'nube' ? 'Tus datos se guardan en tu cuenta (privados para ti) y se sincronizan entre dispositivos; también hay una copia en este navegador.' : 'Tus datos se guardan en este navegador. Descarga respaldos periódicos para no perderlos.'}</p>
        <div className="row wrap"><button className="btn primary" onClick={respaldo}>Descargar respaldo (.json)</button>
          <label className="btn">Importar respaldo<input type="file" accept=".json,application/json" hidden onChange={e => e.target.files?.[0] && importar(e.target.files[0])} /></label></div>
        <p className="muted small">Las caracterizaciones de curso se registran de forma grupal, sin nombres de estudiantes. Cada docente decide qué planificaciones y recursos comparte.</p>
      </Card>
      <Card title="Establecimiento">
        <div className="form-grid">
          <Field label="Establecimiento"><Text value={s.school} onChange={v => admin && update(d => { d.settings.school = v; })} /></Field>
          <Field label="Sostenedor"><Text value={s.slep} onChange={v => admin && update(d => { d.settings.slep = v; })} /></Field>
          <Field label="Región"><Text value={s.region} onChange={v => admin && update(d => { d.settings.region = v; })} /></Field>
          <Field label="Duración habitual de la clase (min)"><Text type="number" value={s.classMinutes} onChange={v => update(d => { d.settings.classMinutes = Number(v) || 90; })} /></Field>
        </div>
        <Field label="Letras de curso disponibles" wide><div className="row wrap">{s.letters.map(l => <span key={l} className="chip on">{l}{admin && s.letters.length > 1 && <button className="x" onClick={() => update(d => { d.settings.letters = d.settings.letters.filter(x => x !== l); })} aria-label={'Quitar ' + l}>✕</button>}</span>)}
          {admin && <button className="btn ghost xs" onClick={() => { const next = String.fromCharCode(Math.max(...s.letters.map(l => l.charCodeAt(0))) + 1); update(d => { d.settings.letters.push(next); }); }}>+ Agregar letra</button>}</div></Field>
      </Card>
      <Card title="Asignaturas de formación diferenciada">
        <p className="small">Niveles en que se imparte cada asignatura diferenciada en el Liceo Manuel Bulnes. El administrador puede cambiar esta distribución en años posteriores.</p>
        {(['LEE', 'TL'] as const).map(k => <Field key={k} label={k === 'LEE' ? 'Lectura y Escritura Especializadas' : 'Taller de Literatura'} wide>
          <div className="chips">{LEVELS.filter(l => l.key === '3m' || l.key === '4m').map(l => { const on = s.diffMap[k].includes(l.key); return <button key={l.key} disabled={!admin} className={'chip' + (on ? ' on' : '')} onClick={() => update(d => { d.settings.diffMap[k] = on ? d.settings.diffMap[k].filter(x => x !== l.key) : [...d.settings.diffMap[k], l.key]; })}>{l.label}</button>; })}</div></Field>)}
      </Card>
      <Card title="Inteligencia artificial">
        <p className="small">Modo predeterminado: <b>plantillas y reglas pedagógicas</b> (sin IA), identificado en cada documento. Cuando la app se abre dentro de Claude, los botones «✦ IA» permiten reescribir una sección, proponer actividades o mejorar una clase usando la cuenta de quien la usa; no se guardan claves de API en el código.</p>
      </Card>
      {admin && <CurriculoAdmin />}
      {admin && <Card title="Zona de administración">
        <button className="btn ghost danger" onClick={async () => { if (await ask('¿Borrar todos los datos (perfiles, cursos, planificaciones y recursos) y volver al estado inicial? Esta acción no se puede deshacer.', 'Borrar todo')) { replaceAll(initialState()); toast('Datos reiniciados.'); } }}>Reiniciar todos los datos</button>
      </Card>}
    </div>
  );
}
