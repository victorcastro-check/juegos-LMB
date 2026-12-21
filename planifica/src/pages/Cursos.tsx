import React, { useState } from 'react';
import { useStore } from '../lib/store';
import { useNav } from '../App';
import { AREAS, LEVELS, areaLabel, subjectLabel, type AreaKey, type LevelKey } from '../data/curriculum';
import { Area, Badge, Card, Empty, Field, Modal, Select, Text } from '../ui/kit';
import { courseLabel } from '../lib/helpers';
import { emptyFicha, uid } from '../lib/defaults';
import type { Ficha, Nivel } from '../lib/types';

const NIV: { value: Nivel; label: string }[] = [{ value: 'bajo', label: 'Bajo' }, { value: 'medio-bajo', label: 'Medio bajo' }, { value: 'medio', label: 'Medio' }, { value: 'medio-alto', label: 'Medio alto' }, { value: 'alto', label: 'Alto' }];

export function NewCourse({ onDone }: { onDone: (id: string) => void }) {
  const { state, update, teacher } = useStore();
  const [level, setLevel] = useState<LevelKey>('1m'); const [letter, setLetter] = useState('A'); const [area, setArea] = useState<AreaKey>('general');
  const [assign, setAssign] = useState(true);
  const areas = AREAS.filter(a => a.levels.includes(level));
  const exists = state.courses.some(c => c.level === level && c.letter === letter);
  return (
    <div className="stack">
      <div className="form-grid">
        <Field label="Nivel"><Select value={level} onChange={v => { setLevel(v); setArea(AREAS.find(a => a.levels.includes(v))!.key); }} options={LEVELS.map(l => ({ value: l.key, label: l.label }))} /></Field>
        <Field label="Letra"><Select value={letter} onChange={setLetter} options={state.settings.letters.map(l => ({ value: l, label: l }))} /></Field>
        <Field label="Área formativa"><Select value={area} onChange={setArea} options={areas.map(a => ({ value: a.key, label: a.label }))} /></Field>
      </div>
      <label className="check"><input type="checkbox" checked={assign} onChange={e => setAssign(e.target.checked)} /> Asignarme este curso en Lengua y Literatura</label>
      {exists && <p className="warn">Ya existe {LEVELS.find(l => l.key === level)!.label} {letter}.</p>}
      <div className="row end"><button className="btn primary" disabled={exists} onClick={() => {
        const id = uid();
        update(d => {
          d.courses.push({ id, level, letter, area: areas.some(a => a.key === area) ? area : areas[0].key, ficha: emptyFicha() });
          if (assign && teacher) d.teachers.find(t => t.id === teacher.id)!.assignments.push({ id: uid(), courseId: id, subject: 'LL', hoursWeek: ['3m', '4m'].includes(level) ? 4 : 6, schedule: [] });
        });
        onDone(id);
      }}>Crear curso</button></div>
    </div>
  );
}

export function FichaForm({ courseId }: { courseId: string }) {
  const { state, update } = useStore();
  const c = state.courses.find(x => x.id === courseId); if (!c) return null;
  const f = c.ficha;
  const set = <K extends keyof Ficha>(k: K, v: Ficha[K]) => update(d => { (d.courses.find(x => x.id === courseId)!.ficha as any)[k] = v; });
  const niv = (k: keyof Ficha, l: string) => <Field label={l}><Select value={f[k] as Nivel} onChange={v => set(k, v as any)} options={NIV} empty="Sin dato" /></Field>;
  const txt = (k: keyof Ficha, l: string, ph = '') => <Field label={l} wide><Area value={f[k] as string} onChange={v => set(k, v as any)} rows={2} placeholder={ph} /></Field>;
  return (
    <div className="stack">
      <p className="note">Describe al curso como grupo. No registres nombres, RUT ni diagnósticos individuales: basta con una caracterización general (por ejemplo, «4 estudiantes PIE con apoyo en lectura»).</p>
      <div className="form-grid">
        <Field label="Cantidad de estudiantes"><Text type="number" value={f.estudiantes} onChange={v => set('estudiantes', v === '' ? '' : Number(v))} /></Field>
        {niv('comprension', 'Comprensión lectora')}{niv('fluidez', 'Fluidez lectora')}{niv('escritura', 'Habilidades de escritura')}{niv('oral', 'Expresión oral')}
        {niv('vocabulario', 'Vocabulario')}{niv('motivacion', 'Motivación hacia la lectura')}{niv('habitos', 'Hábitos de estudio')}{niv('autonomia', 'Autonomía')}
        <Field label="Acceso a tecnología"><Select value={f.tecnologia} onChange={v => set('tecnologia', v)} empty="Sin dato" options={[{ value: 'sin acceso', label: 'Sin acceso' }, { value: 'acceso limitado', label: 'Acceso limitado' }, { value: 'acceso adecuado', label: 'Acceso adecuado' }]} /></Field>
        <Field label="Contexto"><Select value={f.contexto} onChange={v => set('contexto', v)} empty="Sin dato" options={[{ value: 'urbano', label: 'Urbano' }, { value: 'rural', label: 'Rural' }, { value: 'mixto', label: 'Mixto' }]} /></Field>
        <Field label="Asistencia"><Text value={f.asistencia} onChange={v => set('asistencia', v)} placeholder="Ej.: 87 % promedio" /></Field>
      </div>
      <div className="form-grid">
        {txt('intereses', 'Intereses', 'Ej.: música urbana, videojuegos, fútbol, animé')}{txt('fortalezas', 'Fortalezas')}{txt('dificultades', 'Dificultades de aprendizaje')}
        {txt('nee', 'Necesidades educativas especiales (general)')}{txt('pie', 'Estudiantes PIE (cantidad y apoyos)')}{txt('convivencia', 'Convivencia escolar')}
        {txt('diagnostico', 'Resultados de evaluaciones diagnósticas')}{txt('simce', 'Resultados SIMCE o DIA (cuando corresponda)')}{txt('recursos', 'Recursos disponibles')}{txt('observaciones', 'Observaciones del docente')}
      </div>
      <p className="muted small">Los cambios se guardan automáticamente.</p>
    </div>
  );
}

export function Cursos() {
  const { state, update, ask, teacher } = useStore(); const { go } = useNav();
  const [open, setOpen] = useState<string>(''); const [nuevo, setNuevo] = useState(false);
  const sorted = state.courses.slice().sort((a, b) => LEVELS.findIndex(l => l.key === a.level) - LEVELS.findIndex(l => l.key === b.level) || a.letter.localeCompare(b.letter));
  return (
    <div className="stack">
      <div className="page-title row"><h1>Mis cursos</h1><div className="grow" /><button className="btn primary" onClick={() => setNuevo(true)}>+ Nuevo curso</button></div>
      {!sorted.length && <Empty>No hay cursos registrados. Crea el primero para caracterizarlo y planificar.</Empty>}
      <div className="tiles big">{sorted.map(c => {
        const who = state.teachers.filter(t => t.assignments.some(a => a.courseId === c.id));
        const filled = Object.values(c.ficha).filter(v => v !== '' && v !== 0).length;
        return (
          <div key={c.id} className="tile course">
            <div className="row"><b className="xl">{courseLabel(c)}</b><div className="grow" />{teacher && who.some(w => w.id === teacher.id) && <Badge tone="yellow">mío</Badge>}</div>
            <span>{areaLabel(c.area)}</span>
            <span className="muted small">{who.map(w => w.name + ' (' + w.assignments.filter(a => a.courseId === c.id).map(a => subjectLabel(a.subject)).join(', ') + ')').join(' · ') || 'Sin docente asignado'}</span>
            <span className="muted small">Ficha: {filled} de 22 campos</span>
            <div className="row wrap">
              <button className="btn sm" onClick={() => setOpen(c.id)}>Caracterizar</button>
              <button className="btn ghost sm" onClick={() => go('asistente', '', { courseId: c.id })}>Planificar</button>
              <button className="btn ghost sm danger" onClick={async () => { const n = state.plans.filter(p => p.courseId === c.id).length; if (await ask(`¿Eliminar ${courseLabel(c)}?${n ? `\nTiene ${n} planificaciones asociadas, que se conservarán sin curso.` : ''}`, 'Eliminar')) update(d => { d.courses = d.courses.filter(x => x.id !== c.id); d.teachers.forEach(t => { t.assignments = t.assignments.filter(a => a.courseId !== c.id); }); }); }}>Eliminar</button>
            </div>
          </div>
        );
      })}</div>
      {open && <Modal title={'Caracterización · ' + courseLabel(state.courses.find(c => c.id === open))} onClose={() => setOpen('')} wide>
        <Field label="Área formativa"><Select value={state.courses.find(c => c.id === open)!.area} onChange={v => update(d => { d.courses.find(c => c.id === open)!.area = v; })} options={AREAS.filter(a => a.levels.includes(state.courses.find(c => c.id === open)!.level)).map(a => ({ value: a.key, label: a.label }))} /></Field>
        <FichaForm courseId={open} /></Modal>}
      {nuevo && <Modal title="Nuevo curso" onClose={() => setNuevo(false)}><NewCourse onDone={id => { setNuevo(false); setOpen(id); }} /></Modal>}
    </div>
  );
}
