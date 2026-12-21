import React, { useState } from 'react';
import { useStore } from '../lib/store';
import { useNav, type View } from '../App';
import { Card } from '../ui/kit';
import { PreviewModal } from '../ui/Preview';
import type { Block, DocModel } from '../export/model';

const SECCIONES: { t: string; v?: View; pasos: string[] }[] = [
  { t: 'Primeros pasos', v: 'perfiles', pasos: [
    'Elige tu perfil al entrar. El perfil del administrador (★) puede editar plantillas, la base curricular y los demás perfiles.',
    'En «Perfiles docentes» asigna tus cursos, la asignatura (Lengua y Literatura, Lectura y Escritura Especializadas o Taller de Literatura), las horas semanales y los bloques del horario. Con el horario la app calcula las clases disponibles y las fechas.',
    'En «Mis cursos» completa la ficha de cada curso de forma grupal, sin nombres de estudiantes. La ficha cambia las adecuaciones, los apoyos y las alternativas sin tecnología de lo que se genera.'] },
  { t: 'Planificar el año', v: 'asistente', pasos: [
    'Pulsa «+ Nueva planificación» y elige «Anual». La app reparte las unidades del programa en el calendario según tus horas disponibles.',
    'En la planificación anual puedes cambiar nombre, orden, fechas, horas y OA de cada unidad. «Generar todas las unidades y clases» crea en un paso las unidades que faltan y sus clases.',
    'Cada unidad usa el formato institucional del liceo: OA e indicadores, actividades, estrategias de evaluación, material y lugar.',
    'En las clases ajusta inicio, desarrollo y cierre, marca las clases realizadas y escribe observaciones. «Reprogramar fechas» corre las clases pendientes cuando hay suspensiones.'] },
  { t: 'Editar sin perder trabajo', pasos: [
    'Los cambios se guardan solos mientras escribes. «Guardar» crea además una versión en el historial, y «Guardar como final» marca la planificación como terminada.',
    '«↻ Regenerar» rehace solo una sección con plantillas y reglas; «✦ IA» la reescribe con inteligencia artificial cuando la app está abierta dentro de Claude. Siempre se pide confirmación antes de reemplazar texto.',
    'En «Más acciones» puedes duplicar, adaptar a otro curso o especialidad, ver el historial, recuperar versiones y compartir con otros docentes.'] },
  { t: 'Cursos paralelos', v: 'planificaciones', pasos: [
    'En «Mis planificaciones», filtra por curso y usa «Replicar en cursos paralelos» para copiar la planificación a otros cursos del mismo nivel. Las adecuaciones se recalculan con la ficha de cada curso y las fechas con su horario.'] },
  { t: 'Evaluación y proyectos', v: 'evaluacion', pasos: [
    'Desde una unidad, «Crear instrumento de evaluación» genera una rúbrica, lista de cotejo, escala de apreciación o pauta de auto o coevaluación con los indicadores de la unidad, más la tabla de conversión a nota con exigencia configurable.',
    'Los proyectos semestrales o anuales integran varios OA, con pregunta guía, producto, fases con fechas, roles y evaluación.'] },
  { t: 'Textos escolares', v: 'textos', pasos: [
    'Carga el PDF del texto escolar o del libro del plan lector y clasifícalo. La app lo indexa por página y detecta índice, unidades, lecturas, actividades y evaluaciones.',
    'Revisa en «Análisis» la equivalencia entre página impresa y página del PDF.',
    'En una unidad, agrega el texto, elige la modalidad y usa «Buscar páginas por OA». Abre el visor al lado del editor para seleccionar páginas y vincularlas.',
    'Las referencias que no se pueden comprobar en el texto del libro quedan marcadas «por verificar».'] },
  { t: 'Calendario y cobertura', v: 'calendario', pasos: [
    'Revisa las fechas del calendario de Ñuble y márcalo como verificado cuando coincida con la resolución vigente. Agrega feriados, suspensiones y actividades del liceo.',
    'En «Cobertura curricular» ves los OA planificados, trabajados y evaluados, y puedes registrar el porcentaje de logro para detectar los OA que requieren reforzamiento.'] },
  { t: 'Documentos Word y PDF', v: 'plantillas', pasos: [
    'Cada planificación tiene «Vista previa y descarga». El Word es editable y, para la planificación por unidad, usa la plantilla oficial del liceo con su membrete.',
    'El administrador puede cargar otras plantillas Word en «Plantillas institucionales» y asociar sus apartados a los datos de la app.'] },
  { t: 'Guardado y privacidad', v: 'configuracion', pasos: [
    'Dentro de Claude, tus datos se guardan en tu cuenta y se sincronizan entre dispositivos. Descarga un respaldo periódico desde «Configuración».',
    'Las planificaciones y recursos son privados hasta que decides compartirlos. Las fichas de curso son grupales y no deben contener datos personales de estudiantes.'] },
  { t: 'Qué es oficial y qué es propuesta', pasos: [
    'Los OA, indicadores sugeridos y actitudes se transcriben de los programas de estudio del MINEDUC y se marcan como oficiales.',
    'Actividades, evaluaciones y adecuaciones son propuestas pedagógicas (con plantillas y reglas o con IA) y siempre deben ser revisadas por el docente. Los documentos indican cómo se generaron.'] },
];

export function manualDoc(header: DocModel['header']): DocModel {
  const blocks: Block[] = [{ k: 'heading', text: 'MANUAL DE USO · PLANIFICA LMB' }, { k: 'text', text: 'Aplicación para planificar Lengua y Literatura (7° básico a 4° medio, Lectura y Escritura Especializadas y Taller de Literatura) con el currículum nacional y los formatos del Liceo Manuel Bulnes.' }];
  SECCIONES.forEach(s => blocks.push({ k: 'table', headers: [s.t.toUpperCase()], widths: [100], rows: s.pasos.map((p, i) => [`${i + 1}. ${p}`]) }));
  return { title: 'Manual de uso Planifica LMB', filename: 'Manual de uso Planifica LMB', orientation: 'portrait', provisional: false, header, blocks };
}

export function Ayuda() {
  const { state } = useStore(); const { go } = useNav(); const [m, setM] = useState<DocModel | null>(null);
  return (
    <div className="stack">
      <div className="page-title row"><div><h1>Ayuda</h1><p className="muted">Guía rápida para usar Planifica LMB en el departamento.</p></div><div className="grow" />
        <button className="btn primary" onClick={() => setM(manualDoc({ title: state.settings.headerTitle, subtitle: state.settings.headerSubtitle, logoLeft: state.settings.logoSLEP, logoRight: state.settings.logoLMB }))}>Descargar manual (Word o PDF)</button></div>
      <div className="grid2">{SECCIONES.map(s => (
        <Card key={s.t} title={s.t} actions={s.v ? <button className="btn ghost sm" onClick={() => go(s.v!)}>Ir</button> : undefined}>
          <ol className="help">{s.pasos.map((p, i) => <li key={i}>{p}</li>)}</ol>
        </Card>))}</div>
      {m && <PreviewModal m={m} onClose={() => setM(null)} />}
    </div>
  );
}
