import React, { createContext, useContext, useEffect, useState } from 'react';
import { useStore } from './lib/store';
import { LOGO_LMB_UI, LOGO_SLEP_UI } from './data/logos';
import { Inicio } from './pages/Inicio';
import { Asistente } from './pages/Asistente';
import { PlanesTipo, MisPlanes, Evaluacion } from './pages/Planes';
import { Curriculo } from './pages/Curriculo';
import { Cursos } from './pages/Cursos';
import { Calendario } from './pages/Calendario';
import { Cobertura } from './pages/Cobertura';
import { Recursos } from './pages/Recursos';
import { Plantillas } from './pages/Plantillas';
import { Perfiles } from './pages/Perfiles';
import { Configuracion } from './pages/Configuracion';
import { Textos } from './pages/Textos';
import { Editor } from './pages/Editor';
import { Ayuda } from './pages/Ayuda';

export type View = 'inicio' | 'anual' | 'unidad' | 'clases' | 'curriculo' | 'cursos' | 'calendario' | 'cobertura' | 'recursos' | 'planificaciones' | 'plantillas' | 'perfiles' | 'configuracion' | 'textos' | 'asistente' | 'editor' | 'evaluacion' | 'ayuda';
export const NAV: { v: View; label: string; ic: string }[] = [
  { v: 'inicio', label: 'Inicio', ic: '⌂' }, { v: 'anual', label: 'Planificación anual', ic: '▦' }, { v: 'unidad', label: 'Planificación por unidad', ic: '▤' },
  { v: 'clases', label: 'Clase a clase', ic: '☰' }, { v: 'evaluacion', label: 'Evaluación y proyectos', ic: '✓' }, { v: 'curriculo', label: 'Currículum nacional', ic: '§' }, { v: 'cursos', label: 'Mis cursos', ic: '◎' },
  { v: 'calendario', label: 'Calendario escolar', ic: '▣' }, { v: 'cobertura', label: 'Cobertura curricular', ic: '◔' }, { v: 'recursos', label: 'Banco de recursos', ic: '❏' },
  { v: 'planificaciones', label: 'Mis planificaciones', ic: '✎' }, { v: 'textos', label: 'Textos escolares y documentos', ic: '▥' }, { v: 'plantillas', label: 'Plantillas institucionales', ic: '⎘' },
  { v: 'perfiles', label: 'Perfiles docentes', ic: '☺' }, { v: 'configuracion', label: 'Configuración', ic: '⚙' }, { v: 'ayuda', label: 'Ayuda', ic: '?' },
];
interface NavCtx { view: View; id: string; extra: any; go: (v: View, id?: string, extra?: any) => void }
const N = createContext<NavCtx>(null as any);
export const useNav = () => useContext(N);

function ProfileGate() {
  const { state, update } = useStore();
  return (
    <div className="gate">
      <div className="gate-card">
        <div className="gate-logos"><img src={LOGO_SLEP_UI} alt="SLEP Valle Diguillín" /><img src={LOGO_LMB_UI} alt="Liceo Manuel Bulnes" /></div>
        <h1>Planifica LMB</h1>
        <p>Planificaciones de Lengua y Literatura ajustadas al currículum nacional y al formato del Liceo Manuel Bulnes.</p>
        <h2>¿Quién está planificando?</h2>
        <div className="gate-list">
          {state.teachers.map(t => <button key={t.id} className="gate-btn" onClick={() => update(d => { d.currentTeacherId = t.id; })}>
            <span className="avatar">{t.name.split(' ').map(x => x[0]).join('').slice(0, 2)}</span><span>{t.name}{t.admin && <small> · administrador</small>}</span></button>)}
        </div>
        <p className="muted small">Etapa 1: selección de perfil sin contraseña. La autenticación por cuenta queda preparada para la versión independiente.</p>
      </div>
    </div>
  );
}

export default function App() {
  const { state, teacher, mode, update } = useStore();
  const init = (location.hash.slice(1) as View) || 'inicio';
  const [view, setView] = useState<View>(NAV.some(n => n.v === init) ? init : 'inicio');
  const [id, setId] = useState(''); const [extra, setExtra] = useState<any>(null);
  const [open, setOpen] = useState(false);
  const go = (v: View, i = '', ex: any = null) => { setView(v); setId(i); setExtra(ex); setOpen(false); if (NAV.some(n => n.v === v)) history.replaceState(null, '', '#' + v); window.scrollTo(0, 0); document.querySelector('main')?.scrollTo(0, 0); };
  useEffect(() => { const h = () => { const v = location.hash.slice(1) as View; if (NAV.some(n => n.v === v)) { setView(v); setId(''); } }; addEventListener('hashchange', h); return () => removeEventListener('hashchange', h); }, []);
  if (!teacher) return <ProfileGate />;
  const page = (() => {
    switch (view) {
      case 'inicio': return <Inicio />; case 'asistente': return <Asistente />; case 'editor': return <Editor id={id} />;
      case 'anual': case 'unidad': case 'clases': return <PlanesTipo tipo={view} />;
      case 'planificaciones': return <MisPlanes />; case 'evaluacion': return <Evaluacion />; case 'ayuda': return <Ayuda />; case 'curriculo': return <Curriculo />; case 'cursos': return <Cursos />;
      case 'calendario': return <Calendario />; case 'cobertura': return <Cobertura />; case 'recursos': return <Recursos />;
      case 'plantillas': return <Plantillas />; case 'perfiles': return <Perfiles />; case 'configuracion': return <Configuracion />; case 'textos': return <Textos />;
    }
  })();
  return (
    <N.Provider value={{ view, id, extra, go }}>
      <div className={'app' + (open ? ' nav-open' : '')}>
        <aside className="side">
          <div className="brand"><img src={LOGO_LMB_UI} alt="" /><div><b>Planifica LMB</b><small>Lengua y Literatura</small></div></div>
          <nav>{NAV.map(n => <button key={n.v} className={'nav-i' + (view === n.v || (view === 'editor' && n.v === 'planificaciones') ? ' on' : '')} onClick={() => go(n.v)}><span className="ic" aria-hidden>{n.ic}</span>{n.label}</button>)}</nav>
          <div className="side-foot"><img src={LOGO_SLEP_UI} alt="SLEP Valle Diguillín" /></div>
        </aside>
        <div className="scrim" onClick={() => setOpen(false)} />
        <div className="content">
          <header className="top">
            <button className="btn ghost icon burger" onClick={() => setOpen(o => !o)} aria-label="Abrir menú">☰</button>
            <button className="btn primary" onClick={() => go('asistente')}>+ Nueva planificación</button>
            <div className="grow" />
            <span className={'sync ' + mode} title={mode === 'nube' ? 'Guardado en tu cuenta (sincroniza entre dispositivos)' : 'Guardado en este navegador'}>{mode === 'nube' ? '● Guardado en la nube' : mode === 'local' ? '● Guardado en este navegador' : '○ Conectando…'}</span>
            <button className="who" onClick={() => update(d => { d.currentTeacherId = ''; })} title="Cambiar de perfil"><span className="avatar sm">{teacher.name.split(' ').map(x => x[0]).join('').slice(0, 2)}</span><span className="who-n">{teacher.name}</span></button>
          </header>
          <main>{page}</main>
        </div>
      </div>
    </N.Provider>
  );
}
