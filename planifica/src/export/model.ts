// Modelo de documento común: la vista previa, el Word y el PDF se generan desde la misma estructura,
// de modo que lo que el docente ve es lo que descarga.
import { PROGRAMS, SOURCES, SUBJECTS, areaLabel, levelLabel, subjectLabel } from '../data/curriculum';
import type { AnnualPlan, AppState, ClassPlan, ClassesPlan, InstrumentPlan, Plan, ProjectPlan, TplKind, UnitPlan } from '../lib/types';
import { TPL_UNIDAD_B64 } from '../data/templateUnidad';
import { instrumentoLabel, nota, puntajeMax } from '../lib/evaluacion';
import { fmtShort } from '../lib/calendar';

export type Block =
  | { k: 'heading'; text: string }
  | { k: 'kv'; rows: [string, string][]; labelWidth?: number }
  | { k: 'table'; headers: string[]; rows: string[][]; widths: number[] }
  | { k: 'text'; label?: string; text: string }
  | { k: 'note'; text: string }
  | { k: 'pagebreak' };
export interface DocModel {
  kind?: TplKind; templateB64?: string;
  title: string; filename: string; orientation: 'landscape' | 'portrait'; provisional: boolean;
  header: { title: string; subtitle: string; logoLeft: string; logoRight: string };
  blocks: Block[];
}

const courseName = (s: AppState, id: string) => { const c = s.courses.find(x => x.id === id); return c ? `${levelLabel(c.level)} ${c.letter}` : ''; };
const teacherName = (s: AppState, id: string) => s.teachers.find(t => t.id === id)?.name || '';
const oaBlock = (p: Plan, n: number) => {
  const o = PROGRAMS[p.program].oas.find(x => x.n === n);
  return o ? `OA ${n}: ${o.text}${o.items.length ? '\n' + o.items.map(i => '• ' + i).join('\n') : ''}` : `OA ${n}`;
};
const rng = (ps: number[]) => { const s = [...ps].sort((a, b) => a - b); const o: string[] = []; let i = 0; while (i < s.length) { let j = i; while (j + 1 < s.length && s[j + 1] === s[j] + 1) j++; o.push(j > i ? `${s[i]}-${s[j]}` : `${s[i]}`); i = j + 1; } return o.join(', '); };
const safe = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9 _.-]+/g, ' ').replace(/\s+/g, ' ').trim();
const header = (s: AppState) => ({ title: s.settings.headerTitle, subtitle: s.settings.headerSubtitle, logoLeft: s.settings.logoSLEP, logoRight: s.settings.logoLMB });
const fuente = (p: Plan) => `Fuente curricular: ${SOURCES[p.program].doc}. ${SOURCES[p.program].version}.`;
const origenTxt = (p: Plan) => p.origin === 'ia' ? 'Propuesta pedagógica elaborada con apoyo de IA y revisada por el docente.' : p.origin === 'manual' ? 'Propuesta pedagógica elaborada por el docente.' : 'Propuesta pedagógica generada con plantillas y reglas pedagógicas (sin IA) y revisada por el docente.';

export function unitDoc(s: AppState, p: UnitPlan): DocModel {
  const area = s.courses.find(c => c.id === p.courseId)?.area;
  const blocks: Block[] = [
    { k: 'heading', text: 'PLANIFICACIÓN POR UNIDAD' },
    { k: 'kv', rows: [['DEPARTAMENTO', s.settings.department], ['ASIGNATURA', subjectLabel(p.subject)], ['CURSO / NIVEL', courseName(s, p.courseId) + (area && area !== 'general' ? ` · ${areaLabel(area)}` : '')], ['DOCENTE(S)', teacherName(s, p.teacherId)]] },
    { k: 'kv', rows: [['N° UNIDAD', String(p.unitN)], ['NOMBRE UNIDAD', p.unitTitle], ['MES(ES)', p.months || `${fmtShort(p.start)} – ${fmtShort(p.end)}`]] },
    { k: 'table', headers: ['OA', 'INDICADORES DE EVALUACIÓN'], widths: [42, 58], rows: p.oas.map(n => [oaBlock(p, n), (p.indicadores[n] || []).map(i => '• ' + i).join('\n') + (p.indicadoresOrigen[n] === 'propuesta' ? '\n(Indicadores propuestos; el programa no sugiere indicadores para este OA en esta unidad.)' : '')]) },
    { k: 'table', headers: ['ACTIVIDADES DE ENSEÑANZA-APRENDIZAJE', 'ESTRATEGIAS DE EVALUACIÓN', 'MATERIAL PEDAGÓGICO / DIDÁCTICO', 'LUGAR'], widths: [46, 22, 20, 12], rows: p.actividades.map((a, i) => [`${i + 1}. ${a.text}`, a.eval, a.material, a.lugar]) },
  ];
  if (p.textos?.length && p.modalidadTexto !== 'independiente') {
    const MOD: Record<string, string> = { basada: 'Basada principalmente en el texto escolar', combinada: 'Texto escolar con actividades complementarias', paginas: 'Páginas o capítulos seleccionados por el docente', independiente: 'Independiente del texto escolar' };
    blocks.push({ k: 'heading', text: 'TEXTO ESCOLAR' });
    p.textos.forEach(r => {
      const t = s.textos.find(x => x.id === r.docId);
      const pags = !r.paginas.length ? '' : t && t.offset ? `Páginas impresas ${rng(r.paginas.map(x => x - t.offset))} (PDF ${rng(r.paginas)})` : `Páginas ${rng(r.paginas)}`;
      blocks.push({ k: 'kv', labelWidth: 24, rows: ([['Libro', r.titulo + (t?.edicion ? ` (${t.edicion})` : '') + (t?.autor ? ` · ${t.autor}` : '')], ['Modalidad', MOD[p.modalidadTexto || 'combinada']], ['Unidad del texto', r.unidadTexto], ['Páginas', pags], ['Lecturas seleccionadas', r.lecturas], ['Actividades recomendadas', r.actividades], ['Actividades complementarias', r.complementarias], ['Estrategias de comprensión', r.estrategias], ['Evaluaciones vinculadas', r.evaluaciones]] as [string, string][]).filter(x => x[1]) });
    });
  }
  if (s.settings.includeAnexo) {
    blocks.push({ k: 'heading', text: 'COMPONENTES COMPLEMENTARIOS DE LA UNIDAD' });
    blocks.push({ k: 'kv', labelWidth: 24, rows: ([
      ['Fechas y horas', `${fmtShort(p.start)} al ${fmtShort(p.end)} · ${p.hours} horas pedagógicas`], ['Propósito de la unidad', p.proposito],
      ['Actitudes / OAT', p.actitudes.map(a => '• ' + a).join('\n')], ['Conocimientos previos', p.previos],
      ['Contenidos conceptuales', p.conceptuales], ['Contenidos procedimentales', p.procedimentales], ['Contenidos actitudinales', p.actitudinales],
      ['Habilidades', p.habilidades], ['Estrategias metodológicas', p.estrategias], ['Recursos', p.recursos], ['Adecuaciones pedagógicas', p.adecuaciones],
      ['Evaluación diagnóstica', p.evalDiagnostica], ['Evaluación formativa', p.evalFormativa], ['Evaluación sumativa', p.evalSumativa],
      ['Instrumentos de evaluación', p.instrumentos], ['Retroalimentación', p.retroalimentacion], ['Evidencias de aprendizaje', p.evidencias],
    ] as [string, string][]).filter(r => r[1]) });
  }
  blocks.push({ k: 'note', text: `${fuente(p)} Los OA y los indicadores marcados como oficiales se transcriben del programa. ${origenTxt(p)}` });
  return { title: p.title, filename: safe(`Planificacion unidad ${p.unitN} ${courseName(s, p.courseId)} ${p.unitTitle}`).slice(0, 90), orientation: s.settings.templates.unidad.orientation, provisional: s.settings.templates.unidad.provisional, header: header(s), blocks };
}

export function annualDoc(s: AppState, p: AnnualPlan): DocModel {
  const blocks: Block[] = [
    { k: 'heading', text: `PLANIFICACIÓN ANUAL ${p.year}` },
    { k: 'kv', rows: [['ESTABLECIMIENTO', `${s.settings.school} · ${s.settings.slep}`], ['DEPARTAMENTO', s.settings.department], ['ASIGNATURA', `${subjectLabel(p.subject)} (${SUBJECTS.find(x => x.key === p.subject)!.formacion})`], ['CURSO / NIVEL', courseName(s, p.courseId)], ['ÁREA / ESPECIALIDAD', areaLabel(s.courses.find(c => c.id === p.courseId)?.area || 'general')], ['DOCENTE', teacherName(s, p.teacherId)], ['HORAS SEMANALES', String(p.hoursWeek || '')], ['SEMANAS EFECTIVAS', String(p.weeks)]] },
    { k: 'text', label: 'Caracterización del grupo curso', text: p.caracterizacion },
    { k: 'table', headers: ['UNIDAD', 'MESES / FECHAS', 'HORAS', 'OA', 'CONTENIDOS', 'EVALUACIÓN'], widths: [18, 14, 7, 9, 30, 22], rows: p.units.map(u => [`${u.n}. ${u.title}`, `${u.months}\n${fmtShort(u.start)} – ${fmtShort(u.end)}`, String(u.hours), u.oas.map(n => 'OA ' + n).join(', '), u.contenidos, u.evaluacion]) },
    { k: 'heading', text: 'OBJETIVOS DE APRENDIZAJE DEL AÑO' },
    { k: 'table', headers: ['OA', 'DESCRIPCIÓN (texto oficial)'], widths: [10, 90], rows: Array.from(new Set(p.units.flatMap(u => u.oas))).sort((a, b) => a - b).map(n => ['OA ' + n, oaBlock(p, n).replace(/^OA \d+: /, '')]) },
    { k: 'kv', labelWidth: 24, rows: ([['Habilidades', p.habilidades], ['Actividades generales', p.actividades], ['Evaluaciones', p.evaluaciones], ['Recursos', p.recursos], ['Estrategias de diversificación', p.diversificacion], ['Plan lector', p.planLector], ['Diagnóstico, retroalimentación y reforzamiento', p.periodos]] as [string, string][]).filter(r => r[1]) },
    { k: 'note', text: `${fuente(p)} ${origenTxt(p)}` },
  ];
  return { title: p.title, filename: safe(`Planificacion anual ${p.year} ${courseName(s, p.courseId)} ${subjectLabel(p.subject)}`), orientation: s.settings.templates.anual.orientation, provisional: s.settings.templates.anual.provisional, header: header(s), blocks };
}

export function classBlocks(s: AppState, p: ClassesPlan, k: ClassPlan): Block[] {
  return [
    { k: 'heading', text: `CLASE N° ${k.n}${k.date ? ' · ' + fmtShort(k.date) : ''} · ${k.minutes} minutos` },
    { k: 'kv', labelWidth: 26, rows: [['OA vinculado', oaBlock(p, k.oa)], ['Objetivo de la clase', k.objetivo], ['Contenidos', k.contenidos], ['Habilidades', k.habilidades], ['Indicadores de logro', k.indicadores], ['Recursos', k.recursos]] },
    { k: 'table', headers: ['MOMENTO', 'MIN.', 'ACTIVIDADES'], widths: [16, 8, 76], rows: [['Inicio', String(k.mInicio), k.inicio], ['Desarrollo', String(k.mDesarrollo), k.desarrollo], ['Cierre', String(k.mCierre), k.cierre]] },
    { k: 'kv', labelWidth: 26, rows: ([['Evaluación formativa', k.evalFormativa + (k.sumativa ? '\n(Clase con evaluación sumativa)' : '')], ['Retroalimentación', k.retro], ['Ticket de salida', k.ticket], ['Adecuaciones y diversificación', k.adecuaciones], ['Evidencia de aprendizaje', k.evidencia], ['Observaciones posteriores', k.obs]] as [string, string][]).filter(r => r[1]) },
  ];
}
export function classesDoc(s: AppState, p: ClassesPlan, only?: number): DocModel {
  const unit = s.plans.find(x => x.id === p.unitPlanId) as UnitPlan | undefined;
  const list = only === undefined ? p.classes : p.classes.filter(c => c.n === only);
  const blocks: Block[] = [
    { k: 'heading', text: only === undefined ? 'PLANIFICACIÓN CLASE A CLASE' : `PLANIFICACIÓN DE CLASE N° ${only}` },
    { k: 'kv', rows: [['ASIGNATURA', subjectLabel(p.subject)], ['CURSO / NIVEL', courseName(s, p.courseId)], ['DOCENTE', teacherName(s, p.teacherId)], ['UNIDAD', unit ? `${unit.unitN}. ${unit.unitTitle}` : p.title]] },
  ];
  list.forEach((k, i) => { if (i > 0) blocks.push({ k: 'pagebreak' }); blocks.push(...classBlocks(s, p, k)); });
  blocks.push({ k: 'note', text: `${fuente(p)} ${origenTxt(p)}` });
  return { title: p.title, filename: safe(only === undefined ? `Clases ${courseName(s, p.courseId)} ${unit ? 'unidad ' + unit.unitN : ''}` : `Clase ${only} ${courseName(s, p.courseId)} ${unit ? 'unidad ' + unit.unitN : ''}`), orientation: s.settings.templates.clase.orientation, provisional: s.settings.templates.clase.provisional, header: header(s), blocks };
}

export function instrumentDoc(s: AppState, p: InstrumentPlan): DocModel {
  const unit = s.plans.find(x => x.id === p.unitPlanId) as UnitPlan | undefined;
  const max = puntajeMax(p);
  const blocks: Block[] = [
    { k: 'heading', text: instrumentoLabel(p.kind).toUpperCase() },
    { k: 'kv', rows: ([['ASIGNATURA', subjectLabel(p.subject)], ['CURSO / NIVEL', courseName(s, p.courseId)], ['DOCENTE', teacherName(s, p.teacherId)], ['UNIDAD', unit ? `${unit.unitN}. ${unit.unitTitle}` : ''], ['PRODUCTO O DESEMPEÑO', p.producto], ['OA EVALUADOS', Array.from(new Set(p.criterios.map(c => c.oa))).map(n => 'OA ' + n).join(', ')]] as [string, string][]).filter(r => r[1]) },
    { k: 'kv', rows: (p.kind === 'autoevaluacion' || p.kind === 'coevaluacion' ? [['NOMBRE', ''], ['FECHA', '']] : [['NOMBRE DEL ESTUDIANTE', ''], ['FECHA', ''], ['PUNTAJE OBTENIDO', `       / ${max}`], ['NOTA', '']]) as [string, string][] },
    { k: 'text', label: 'Instrucciones', text: p.instruccionesEst },
  ];
  if (p.kind === 'rubrica') {
    const w = Math.floor(72 / p.niveles.length);
    blocks.push({ k: 'table', headers: ['CRITERIO', ...p.niveles.map((n, i) => `${n} (${p.puntajes[i] * 1} pts.)`)], widths: [100 - w * p.niveles.length, ...p.niveles.map(() => w)], rows: p.criterios.map(c => [`${c.criterio}\n(OA ${c.oa})`, ...p.niveles.map((_, i) => c.niveles[i] || '')]) });
  } else {
    const w = Math.floor((p.kind === 'cotejo' ? 20 : 40) / p.niveles.length);
    blocks.push({ k: 'table', headers: ['N°', 'INDICADOR', ...p.niveles], widths: [5, 95 - w * p.niveles.length, ...p.niveles.map(() => w)], rows: p.criterios.map((c, i) => [String(i + 1), `${c.criterio}${p.kind === 'autoevaluacion' || p.kind === 'coevaluacion' ? '' : ` (OA ${c.oa})`}`, ...p.niveles.map(() => '')]) });
  }
  if (p.kind === 'autoevaluacion' || p.kind === 'coevaluacion') blocks.push({ k: 'kv', rows: [[p.kind === 'autoevaluacion' ? '¿Qué haré para mejorar?' : 'Comentario para mejorar', '\n\n']] });
  if (p.conTabla && max > 0) {
    const rows: string[][] = []; const step = max > 40 ? 2 : 1; const pts: number[] = []; for (let x = max; x >= 0; x -= step) pts.push(x);
    const half = Math.ceil(pts.length / 2);
    for (let i = 0; i < half; i++) rows.push([String(pts[i]), nota(pts[i], max, p.exigencia, p.notaMin, p.notaMax, p.notaAprob).toFixed(1), pts[i + half] !== undefined ? String(pts[i + half]) : '', pts[i + half] !== undefined ? nota(pts[i + half], max, p.exigencia, p.notaMin, p.notaMax, p.notaAprob).toFixed(1) : '']);
    blocks.push({ k: 'heading', text: `TABLA DE CONVERSIÓN (exigencia ${p.exigencia} %, nota ${p.notaAprob.toFixed(1)} con ${Math.round(max * p.exigencia / 100 * 10) / 10} puntos)` });
    blocks.push({ k: 'table', headers: ['PUNTAJE', 'NOTA', 'PUNTAJE', 'NOTA'], widths: [25, 25, 25, 25], rows });
  }
  blocks.push({ k: 'note', text: `${fuente(p)} Indicadores tomados de la planificación de la unidad. ${origenTxt(p)}` });
  return { kind: 'instrumento', title: p.title, filename: safe(`${instrumentoLabel(p.kind)} ${courseName(s, p.courseId)} ${unit ? 'unidad ' + unit.unitN : ''}`), orientation: s.settings.templates.instrumento.orientation, provisional: s.settings.templates.instrumento.provisional, header: header(s), blocks };
}

export function projectDoc(s: AppState, p: ProjectPlan): DocModel {
  const blocks: Block[] = [
    { k: 'heading', text: `PROYECTO ${p.alcance === 'anual' ? 'ANUAL' : (p.semestre === 1 ? 'PRIMER' : 'SEGUNDO') + ' SEMESTRE'} · ${p.nombre.toUpperCase()}` },
    { k: 'kv', rows: ([['ASIGNATURA', subjectLabel(p.subject)], ['CURSO / NIVEL', courseName(s, p.courseId)], ['DOCENTE', teacherName(s, p.teacherId)], ['PREGUNTA GUÍA', p.preguntaGuia], ['PRODUCTO FINAL', p.producto], ['AUDIENCIA', p.audiencia], ['ASIGNATURAS O MÓDULOS ASOCIADOS', p.interdisciplinario]] as [string, string][]).filter(r => r[1]) },
    { k: 'text', label: 'Justificación', text: p.justificacion },
    { k: 'table', headers: ['OA', 'DESCRIPCIÓN (texto oficial)'], widths: [10, 90], rows: p.oas.map(n => ['OA ' + n, oaBlock(p, n).replace(/^OA \d+: /, '')]) },
    { k: 'table', headers: ['FASE', 'FECHAS', 'ACTIVIDADES', 'ENTREGABLE', 'EVALUACIÓN'], widths: [16, 13, 39, 15, 17], rows: p.fases.map((f, i) => [`${i + 1}. ${f.nombre}`, `${fmtShort(f.inicio)} – ${fmtShort(f.fin)}`, f.actividades, f.entregable, f.evaluacion]) },
    { k: 'kv', labelWidth: 22, rows: ([['Roles del equipo', p.roles], ['Recursos', p.recursos], ['Evaluación', p.evaluacion], ['Difusión', p.difusion], ['Adecuaciones', p.adecuaciones]] as [string, string][]).filter(r => r[1]) },
    { k: 'note', text: `${fuente(p)} ${origenTxt(p)}` },
  ];
  return { kind: 'proyecto', title: p.title, filename: safe(`Proyecto ${p.nombre} ${courseName(s, p.courseId)}`).slice(0, 90), orientation: s.settings.templates.proyecto.orientation, provisional: s.settings.templates.proyecto.provisional, header: header(s), blocks };
}

const KIND: Record<Plan['type'], TplKind> = { anual: 'anual', unidad: 'unidad', clases: 'clase', instrumento: 'instrumento', proyecto: 'proyecto' };
/** Aplica la plantilla Word y la asociación de rótulos configuradas para el tipo de documento. */
export function withTemplate(s: AppState, m: DocModel, kind: TplKind): DocModel {
  const map = s.settings.labelMap[kind] || {};
  const rl = (t: string) => map[t] || t;
  const blocks = Object.keys(map).length ? m.blocks.map(b => b.k === 'kv' ? { ...b, rows: b.rows.map(([l, v]) => [rl(l), v] as [string, string]) } : b.k === 'table' ? { ...b, headers: b.headers.map(rl) } : b) : m.blocks;
  const tpl = s.settings.templateFiles[kind] || (kind === 'unidad' && !s.settings.templates.unidad.provisional ? TPL_UNIDAD_B64 : undefined);
  return { ...m, kind, blocks, templateB64: tpl };
}
export function docFor(s: AppState, p: Plan, only?: number) {
  const m = p.type === 'unidad' ? unitDoc(s, p) : p.type === 'anual' ? annualDoc(s, p) : p.type === 'clases' ? classesDoc(s, p, only) : p.type === 'instrumento' ? instrumentDoc(s, p) : projectDoc(s, p);
  return withTemplate(s, m, KIND[p.type]);
}
/** Une varios documentos (por ejemplo, la planificación completa de un curso). */
export function mergeDocs(title: string, filename: string, docs: DocModel[]): DocModel {
  const blocks: Block[] = [];
  docs.forEach((d, i) => { if (i) blocks.push({ k: 'pagebreak' }); blocks.push(...d.blocks); });
  return { ...docs[0], title, filename: safe(filename), blocks, orientation: 'landscape', provisional: docs.some(d => d.provisional), templateB64: docs.find(d => d.templateB64)?.templateB64 };
}
