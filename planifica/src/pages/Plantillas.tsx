import React, { useState } from 'react';
import { bytesToB64, detectarRotulos } from '../export/template';
import type { TplKind } from '../lib/types';
import { useStore } from '../lib/store';
import { Badge, Card, Field, Modal, Select, Text, fmtDate } from '../ui/kit';
import { DocView } from '../ui/Preview';
import { docFor } from '../export/model';
import { LOGO_LMB_DOC, LOGO_SLEP_DOC } from '../data/logos';
import type { Settings, UnitPlan } from '../lib/types';

async function resizeImage(file: File, max = 400): Promise<string> {
  const url = URL.createObjectURL(file);
  const img = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
  const k = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement('canvas');
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
  URL.revokeObjectURL(url); return c.toDataURL('image/jpeg', 0.9);
}

const KINDS: TplKind[] = ['unidad', 'anual', 'clase', 'instrumento', 'proyecto'];
const TITLES: Record<TplKind, string> = { unidad: 'Planificación por unidad', anual: 'Planificación anual', clase: 'Clase a clase', instrumento: 'Instrumentos de evaluación', proyecto: 'Proyectos' };
const LABELS: Record<TplKind, string[]> = {
  unidad: ['DEPARTAMENTO', 'ASIGNATURA', 'CURSO / NIVEL', 'DOCENTE(S)', 'N° UNIDAD', 'NOMBRE UNIDAD', 'MES(ES)', 'OA', 'INDICADORES DE EVALUACIÓN', 'ACTIVIDADES DE ENSEÑANZA-APRENDIZAJE', 'ESTRATEGIAS DE EVALUACIÓN', 'MATERIAL PEDAGÓGICO / DIDÁCTICO', 'LUGAR'],
  anual: ['ESTABLECIMIENTO', 'DEPARTAMENTO', 'ASIGNATURA', 'CURSO / NIVEL', 'ÁREA / ESPECIALIDAD', 'DOCENTE', 'HORAS SEMANALES', 'SEMANAS EFECTIVAS', 'UNIDAD', 'MESES / FECHAS', 'HORAS', 'OA', 'CONTENIDOS', 'EVALUACIÓN'],
  clase: ['ASIGNATURA', 'CURSO / NIVEL', 'DOCENTE', 'UNIDAD', 'OA vinculado', 'Objetivo de la clase', 'Contenidos', 'Habilidades', 'Indicadores de logro', 'Recursos', 'MOMENTO', 'MIN.', 'ACTIVIDADES', 'Evaluación formativa', 'Retroalimentación', 'Ticket de salida', 'Adecuaciones y diversificación', 'Evidencia de aprendizaje'],
  instrumento: ['ASIGNATURA', 'CURSO / NIVEL', 'DOCENTE', 'UNIDAD', 'PRODUCTO O DESEMPEÑO', 'OA EVALUADOS', 'NOMBRE DEL ESTUDIANTE', 'FECHA', 'PUNTAJE OBTENIDO', 'NOTA', 'CRITERIO', 'INDICADOR'],
  proyecto: ['ASIGNATURA', 'CURSO / NIVEL', 'DOCENTE', 'PREGUNTA GUÍA', 'PRODUCTO FINAL', 'AUDIENCIA', 'FASE', 'FECHAS', 'ACTIVIDADES', 'ENTREGABLE', 'EVALUACIÓN'],
};

export function Plantillas() {
  const { state, update, teacher, toast } = useStore(); const s = state.settings;
  const admin = !!teacher?.admin;
  const setS = (fn: (x: Settings) => void) => update(d => fn(d.settings));
  const sample = state.plans.find(p => p.type === 'unidad') as UnitPlan | undefined;
  const [show, setShow] = useState(false); const [map, setMap] = useState<TplKind | null>(null);
  const upload = async (k: TplKind, f: File) => {
    if (f.size > 700 * 1024) { toast('La plantilla supera 700 KB. Reduce el tamaño de las imágenes del encabezado e inténtalo de nuevo.'); return; }
    try {
      const bytes = new Uint8Array(await f.arrayBuffer()); const { labels, orientation, hasHeader } = detectarRotulos(bytes);
      setS(x => { x.templates[k] = { ...x.templates[k], uploadedName: f.name, uploadedAt: Date.now(), detected: labels, orientation, provisional: false, name: f.name.replace(/\.docx$/i, '') }; x.templateFiles[k] = bytesToB64(bytes); });
      toast(`Plantilla cargada: ${labels.length} apartados detectados${hasHeader ? ', con encabezado' : ''}. Los Word de este tipo usarán su membrete, márgenes y orientación.`);
    } catch { toast('No se pudo leer el archivo. Debe ser un documento Word (.docx).'); }
  };
  const logo = async (k: 'logoLMB' | 'logoSLEP', f: File) => { try { const u = await resizeImage(f); setS(x => { x[k] = u; }); toast('Logo actualizado.'); } catch { toast('No se pudo leer la imagen.'); } };
  return (
    <div className="stack">
      <div className="page-title"><h1>Plantillas institucionales</h1><p className="muted">Formato de los documentos que se descargan en Word y PDF.{!admin && ' Solo el administrador puede modificarlas.'}</p></div>
      <div className="grid3">{KINDS.map(k => { const t = s.templates[k]; const file = !!s.templateFiles[k] || (k === 'unidad' && !t.provisional); return (
        <Card key={k} title={TITLES[k]} actions={<Badge tone={t.provisional ? 'yellow' : 'green'}>{t.provisional ? 'Provisional' : 'Institucional'}</Badge>}>
          <p className="small"><b>{t.name}</b>{t.uploadedName && <><br /><span className="muted">Archivo: {t.uploadedName}{t.uploadedAt ? ' · ' + fmtDate(t.uploadedAt) : ''}</span></>}</p>
          {t.detected?.length ? <details><summary className="small">Apartados detectados ({t.detected.length})</summary><ul className="small">{t.detected.map(x => <li key={x}>{x}</li>)}</ul></details> : <p className="muted small">Sin plantilla Word cargada: se usa un formato provisional con encabezado y logos del liceo.</p>}
          <Field label="Orientación"><Select value={t.orientation} onChange={v => setS(x => { x.templates[k].orientation = v; })} options={[{ value: 'landscape', label: 'Carta horizontal' }, { value: 'portrait', label: 'Carta vertical' }]} /></Field>
          <p className="small">{file ? 'Word: se usa la plantilla cargada (membrete, logos, márgenes y pie).' : 'Word: formato provisional con encabezado de la app.'}</p>
          {admin && <div className="row wrap"><label className="btn sm">{file ? 'Reemplazar plantilla Word' : 'Cargar plantilla Word'}<input type="file" accept=".docx" hidden onChange={e => e.target.files?.[0] && upload(k, e.target.files[0])} /></label>
            {s.templateFiles[k] && <button className="btn ghost sm" onClick={() => setS(x => { delete x.templateFiles[k]; x.templates[k] = { ...x.templates[k], provisional: k !== 'unidad', uploadedName: k === 'unidad' ? 'PLANIFICACIÓN_DE_UNIDAD.docx' : '', detected: k === 'unidad' ? x.templates[k].detected : [] }; })}>Quitar</button>}</div>}
          {admin && <button className="btn ghost sm" onClick={() => setMap(k)}>Asociar campos</button>}
        </Card>); })}</div>
      <Card title="Encabezado y logos">
        <div className="form-grid">
          <Field label="Línea 1 del encabezado"><Text value={s.headerTitle} onChange={v => admin && setS(x => { x.headerTitle = v; })} /></Field>
          <Field label="Línea 2 del encabezado"><Text value={s.headerSubtitle} onChange={v => admin && setS(x => { x.headerSubtitle = v; })} /></Field>
          <Field label="Departamento"><Text value={s.department} onChange={v => admin && setS(x => { x.department = v; })} /></Field>
        </div>
        <div className="logos-edit">
          {([['logoSLEP', 'Logo SLEP Valle Diguillín (izquierda)', LOGO_SLEP_DOC], ['logoLMB', 'Logo Liceo Manuel Bulnes (derecha)', LOGO_LMB_DOC]] as const).map(([k, l, def]) => (
            <div key={k} className="logo-box"><img src={s[k]} alt={l} /><span className="small">{l}</span>
              {admin && <div className="row"><label className="btn xs">Reemplazar<input type="file" accept="image/png,image/jpeg" hidden onChange={e => e.target.files?.[0] && logo(k, e.target.files[0])} /></label>{s[k] !== def && <button className="btn ghost xs" onClick={() => setS(x => { x[k] = def; })}>Restaurar</button>}</div>}</div>))}
        </div>
        <label className="check"><input type="checkbox" checked={s.includeAnexo} onChange={e => setS(x => { x.includeAnexo = e.target.checked; })} /> Agregar a la planificación por unidad una tabla de «componentes complementarios» (propósito, contenidos, adecuaciones, evaluación diagnóstica, formativa y sumativa, etc.) después del formato institucional</label>
      </Card>
      <Card title="Asociación de campos" actions={sample && <button className="btn sm" onClick={() => setShow(v => !v)}>{show ? 'Ocultar' : 'Ver'} ejemplo con una unidad tuya</button>}>
        <table className="tbl"><thead><tr><th>Apartado de la plantilla</th><th>Dato de la aplicación</th></tr></thead><tbody>
          {[['DEPARTAMENTO', 'Configuración › Departamento'], ['ASIGNATURA', 'Asignatura seleccionada (Formación General o Diferenciada)'], ['CURSO / NIVEL', 'Curso, letra y especialidad'], ['DOCENTE(S)', 'Perfil docente activo'], ['N° UNIDAD / NOMBRE UNIDAD', 'Unidad planificada'], ['MES(ES)', 'Fechas de inicio y término'], ['OA', 'OA oficiales con su descripción'], ['INDICADORES DE EVALUACIÓN', 'Indicadores sugeridos por el programa o propuestos'], ['ACTIVIDADES DE ENSEÑANZA-APRENDIZAJE', 'Secuencia de actividades'], ['ESTRATEGIAS DE EVALUACIÓN', 'Evaluación de cada actividad'], ['MATERIAL PEDAGÓGICO / DIDÁCTICO', 'Material de cada actividad'], ['LUGAR', 'Lugar de cada actividad']].map(([a, b]) => <tr key={a}><td><b>{a}</b></td><td>{b}</td></tr>)}
        </tbody></table>
        <p className="muted small">Esta es la asociación del formato oficial de planificación por unidad. Para cambiar los nombres de los apartados según otra plantilla, usa «Asociar campos» en cada tipo de documento.</p>
        {show && sample && <div className="preview-wrap"><DocView m={docFor(state, sample)} /></div>}
      </Card>
      {map && <Modal title={'Asociar campos · ' + TITLES[map]} onClose={() => setMap(null)}>
        <p className="small">Escribe o elige el nombre del apartado de la plantilla que corresponde a cada dato de la aplicación. Vacío: se usa el nombre de la aplicación.</p>
        <datalist id="det-labels">{(s.templates[map].detected || []).map(l => <option key={l} value={l} />)}</datalist>
        <table className="tbl"><thead><tr><th>Dato de la aplicación</th><th>Apartado en la plantilla</th></tr></thead><tbody>
          {LABELS[map].map(l => <tr key={l}><td><b>{l}</b></td><td><input list="det-labels" value={s.labelMap[map]?.[l] || ''} placeholder={l} onChange={e => setS(x => { const m = x.labelMap[map] || {}; if (e.target.value) m[l] = e.target.value; else delete m[l]; x.labelMap[map] = m; })} /></td></tr>)}
        </tbody></table>
      </Modal>}
    </div>
  );
}
