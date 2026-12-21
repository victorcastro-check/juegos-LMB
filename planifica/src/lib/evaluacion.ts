// Instrumentos de evaluación y proyectos semestrales/anuales (propuestas generadas por reglas, editables).
import { CONTEXTO, ENFASIS, PROGRAMS, oaText, subjectLabel } from '../data/curriculum';
import type { Criterion, InstrumentKind, InstrumentPlan, ProjectPhase, ProjectPlan, UnitPlan } from './types';
import { base, categoria, nucleo, adecuaciones, indicadoresOficiales, indicadoresPropuestos, type GenCtx } from './generator';
import { splitRange, schoolDays } from './calendar';
import { uid } from './defaults';

export const INSTRUMENTOS: { key: InstrumentKind; label: string; desc: string }[] = [
  { key: 'rubrica', label: 'Rúbrica analítica', desc: 'Criterios con descriptores en cuatro niveles de desempeño y puntaje.' },
  { key: 'cotejo', label: 'Lista de cotejo', desc: 'Indicadores observables con registro Sí / No.' },
  { key: 'apreciacion', label: 'Escala de apreciación', desc: 'Indicadores con frecuencia o calidad en cuatro grados.' },
  { key: 'autoevaluacion', label: 'Pauta de autoevaluación', desc: 'Indicadores redactados en primera persona para el estudiante.' },
  { key: 'coevaluacion', label: 'Pauta de coevaluación', desc: 'Criterios para evaluar el trabajo de un compañero o del equipo.' },
];
export const instrumentoLabel = (k: InstrumentKind) => INSTRUMENTOS.find(i => i.key === k)!.label;

const NIVELES: Record<InstrumentKind, string[]> = {
  rubrica: ['Logrado', 'Mayormente logrado', 'Parcialmente logrado', 'Por lograr'],
  cotejo: ['Sí', 'No'],
  apreciacion: ['Siempre', 'Generalmente', 'A veces', 'Nunca'],
  autoevaluacion: ['Lo logré', 'Casi lo logro', 'Me falta', 'No lo logré'],
  coevaluacion: ['Siempre', 'Generalmente', 'A veces', 'Nunca'],
};
const PUNTAJES: Record<InstrumentKind, number[]> = { rubrica: [4, 3, 2, 1], cotejo: [1, 0], apreciacion: [4, 3, 2, 1], autoevaluacion: [4, 3, 2, 1], coevaluacion: [4, 3, 2, 1] };

const IRREG: Record<string, string> = { hacen: 'hago', dan: 'doy', son: 'soy', tienen: 'tengo', proponen: 'propongo', reconocen: 'reconozco', distinguen: 'distingo', eligen: 'elijo', siguen: 'sigo', conocen: 'conozco', producen: 'produzco', traducen: 'traduzco', mantienen: 'mantengo', obtienen: 'obtengo', exponen: 'expongo', ponen: 'pongo', dicen: 'digo', saben: 'sé', pueden: 'puedo', piensan: 'pienso', entienden: 'entiendo', sienten: 'siento', advierten: 'advierto', infieren: 'infiero', recuerdan: 'recuerdo', muestran: 'muestro', encuentran: 'encuentro', cuentan: 'cuento', demuestran: 'demuestro', resuelven: 'resuelvo', vuelven: 'vuelvo', prefieren: 'prefiero', consiguen: 'consigo', corrigen: 'corrijo', dirigen: 'dirijo', escogen: 'escojo', recogen: 'recojo', satisfacen: 'satisfago', componen: 'compongo', contienen: 'contengo', sostienen: 'sostengo', intervienen: 'intervengo', construyen: 'construyo', contribuyen: 'contribuyo', incluyen: 'incluyo', concluyen: 'concluyo', distribuyen: 'distribuyo', evalúan: 'evalúo', gradúan: 'gradúo', actúan: 'actúo', leen: 'leo' };
const NO_VERBO = new Set(['orden', 'imagen', 'origen', 'volumen', 'examen', 'joven', 'resumen', 'también', 'bien', 'quien', 'alguien', 'desorden', 'margen', 'crimen', 'régimen', 'certamen', 'dictamen', 'germen', 'virgen', 'canon', 'según', 'aun', 'plan', 'van']);
function primera(v: string) {
  const w = v.toLowerCase(); if (IRREG[w]) return IRREG[w];
  if (NO_VERBO.has(w) || w.length < 4) return null;
  if (/(an|en)$/.test(w)) return w.slice(0, -2) + 'o';
  return null;
}
/** «Identifican el conflicto y explican…» → «Identifico el conflicto y explico…» */
export function aPrimeraPersona(ind: string) {
  let s = ind.trim().replace(/^Se\s+/i, 'Me ');
  const words = s.split(' ');
  for (let i = 0; i < words.length; i++) {
    const prev = words[i - 1]?.toLowerCase();
    if (i === 0 || (prev === 'y' || prev === 'e' || prev === 'o' || /,$/.test(words[i - 1] || '') && i < 3)) {
      const clean = words[i].replace(/[.,;:]$/, ''); const tail = words[i].slice(clean.length);
      const p = primera(clean);
      if (p) words[i] = (i === 0 ? p[0].toUpperCase() + p.slice(1) : p) + tail;
      else if (i === 0 && words[0] === 'Me') continue;
    }
  }
  return words.join(' ').replace(/\bsus propios\b/g, 'mis propios').replace(/\bsus propias\b/g, 'mis propias').replace(/\bsu propio\b/g, 'mi propio').replace(/\bsu propia\b/g, 'mi propia').replace(/\bsus compañeros\b/g, 'mis compañeros');
}
const lc = (s: string) => s ? s[0].toLowerCase() + s.slice(1) : s;
const sinPunto = (s: string) => s.replace(/[.\s]+$/, '');

function descriptores(ind: string, kind: InstrumentKind): string[] {
  const t = sinPunto(ind);
  if (kind === 'rubrica') return [
    'Lo logra de manera completa, precisa y fundamentada con evidencia.',
    'Lo logra de manera adecuada, con imprecisiones menores que no afectan el sentido.',
    'Lo logra parcialmente: omite aspectos relevantes o presenta errores que afectan la calidad.',
    'Aún no lo logra o presenta errores importantes; requiere apoyo.',
  ];
  return NIVELES[kind].map(() => '');
}

export function generarInstrumento(c: GenCtx, u: UnitPlan | null, kind: InstrumentKind, oas: number[], producto: string): InstrumentPlan {
  const p = c.program; const unit = u ? PROGRAMS[p].units.find(x => x.n === u.unitN) || null : null;
  const criterios: Criterion[] = [];
  const max = kind === 'cotejo' ? 3 : oas.length <= 3 ? 2 : 1;
  oas.forEach(n => {
    const inds = (u?.indicadores[n]?.filter(Boolean).length ? u.indicadores[n] : (indicadoresOficiales(p, n, unit).length ? indicadoresOficiales(p, n, unit) : indicadoresPropuestos(p, n))).filter(Boolean).slice(0, max);
    inds.forEach(ind => {
      const txt = kind === 'autoevaluacion' ? aPrimeraPersona(ind) : kind === 'coevaluacion' ? `Mi compañero(a) o equipo: ${lc(ind)}` : ind;
      criterios.push({ id: uid(), oa: n, criterio: txt, indicador: ind, niveles: descriptores(ind, kind), puntaje: 1 });
    });
  });
  criterios.splice(kind === 'cotejo' ? 14 : 8);
  if (kind === 'rubrica' || kind === 'coevaluacion') {
    const cats = oas.map(n => categoria(p, n));
    if (cats.includes('escritura')) criterios.push({ id: uid(), oa: oas[0], criterio: 'Ortografía, puntuación y presentación', indicador: 'Escriben respetando las normas ortográficas y de puntuación, con una presentación cuidada.', niveles: descriptores('Respeta las normas ortográficas y de puntuación, con una presentación cuidada', 'rubrica'), puntaje: 1 });
    if (cats.includes('oral')) criterios.push({ id: uid(), oa: oas[0], criterio: 'Lenguaje paraverbal y no verbal', indicador: 'Usan volumen, ritmo, gestos y contacto visual adecuados a la situación.', niveles: descriptores('Usa volumen, ritmo, gestos y contacto visual adecuados a la situación comunicativa', 'rubrica'), puntaje: 1 });
    if (kind === 'coevaluacion') criterios.push({ id: uid(), oa: oas[0], criterio: 'Trabajo colaborativo', indicador: 'Cumple su rol, respeta acuerdos y aporta ideas al equipo.', niveles: [], puntaje: 1 });
  }
  const titulo = `${instrumentoLabel(kind)}${producto ? ': ' + producto : u ? ' · ' + u.unitTitle : ''}`;
  return {
    ...base(c, 'instrumento', titulo), type: 'instrumento', unitPlanId: u?.id || '', kind, producto,
    instruccionesEst: kind === 'autoevaluacion' ? 'Lee cada afirmación y marca con una X el nivel que mejor describe tu trabajo. Sé honesto(a): esta pauta te ayuda a mejorar.'
      : kind === 'coevaluacion' ? 'Evalúa con respeto el trabajo de tu compañero(a) o equipo. Marca con una X y agrega un comentario que le ayude a mejorar.'
        : kind === 'cotejo' ? 'Marque Sí cuando el indicador se observe en el desempeño o producto del estudiante.'
          : `Se evaluará ${producto ? lc(producto) : 'el desempeño del estudiante'} según los criterios y niveles descritos. Los estudiantes conocen la rúbrica antes de la evaluación.`,
    niveles: NIVELES[kind].slice(), puntajes: PUNTAJES[kind].slice(), criterios,
    exigencia: 60, notaMin: 1, notaMax: 7, notaAprob: 4, conTabla: kind === 'rubrica' || kind === 'cotejo' || kind === 'apreciacion',
  };
}

/** Escala chilena con porcentaje de exigencia. */
export function nota(p: number, max: number, ex = 60, min = 1, mx = 7, ap = 4) {
  if (max <= 0) return min; const e = ex / 100 * max;
  const n = p < e ? min + (ap - min) * p / e : ap + (mx - ap) * (p - e) / (max - e);
  return Math.round(Math.max(min, Math.min(mx, n)) * 10) / 10;
}
export function puntajeMax(i: InstrumentPlan) { return i.criterios.reduce((x, c) => x + (c.puntaje || 1) * Math.max(...i.puntajes), 0); }

// ---------- Proyectos ----------
const PRODUCTOS: Record<string, string[]> = {
  LL: ['Revista literaria y de opinión del curso', 'Podcast de reseñas y debates', 'Feria de lectura con booktrailers', 'Antología comentada de textos del curso'],
  LEE: ['Revista de divulgación científica escolar', 'Jornada de comunicación del conocimiento con pósteres académicos', 'Informe de investigación colaborativo publicado en la biblioteca'],
  TL: ['Fanzine literario del curso', 'Cortometraje basado en una adaptación literaria', 'Podcast literario', 'Antología de creación con portafolio individual'],
  gastronomia: ['Recetario cultural de Ñuble con crónicas gastronómicas'],
  construccion: ['Manual ilustrado de procedimientos y seguridad en obra'],
  administracion: ['Feria laboral simulada: CV, cartas de presentación y entrevistas'],
};
export function productosSugeridos(c: GenCtx) {
  const a = c.course.area; const tp = a === 'gastronomia' || a === 'construccion' || a === 'administracion' ? PRODUCTOS[a] : [];
  return [...tp, ...PRODUCTOS[c.subject]];
}

export function generarProyecto(c: GenCtx, o: { alcance: 'semestral' | 'anual'; semestre: 1 | 2; nombre: string; producto: string; oas: number[]; interdisciplinario: string }): ProjectPlan {
  const cal = c.state.calendar; const cx = CONTEXTO[c.course.area];
  const from = o.alcance === 'anual' || o.semestre === 1 ? cal.start : cal.sem2Start; const to = o.alcance === 'anual' || o.semestre === 2 ? cal.end : cal.sem1End;
  const sub = { ...cal, start: from, end: to };
  const fasesBase = [
    ['Lanzamiento y pregunta guía', 'Presentación del desafío y del producto final; activación de conocimientos previos; formación de equipos y asignación de roles; acuerdos de trabajo y calendario.', 'Contrato de equipo y plan de trabajo', 'Diagnóstica: registro de ideas previas'],
    ['Lectura e investigación', `Lectura y análisis de ${cx.textos.slice(0, 3).join(', ')}; búsqueda y evaluación de fuentes; registro en bitácora; mini lecciones de enseñanza explícita según los OA.`, 'Bitácora de lecturas y fuentes', 'Formativa: revisión de bitácora con retroalimentación'],
    ['Diseño y producción', `Planificación del producto «${o.producto}»; escritura de borradores o guiones; producción por equipos con roles definidos.`, 'Primer borrador o prototipo', 'Formativa: retroalimentación entre pares con pauta'],
    ['Revisión y mejora', 'Revisión con la rúbrica; reescritura y edición; ensayo de la presentación.', 'Versión final del producto', 'Coevaluación y autoevaluación'],
    ['Presentación pública', `Presentación del producto ante ${c.course.area === 'general' ? 'la comunidad escolar' : 'la comunidad y, cuando sea posible, actores del mundo productivo'}.`, 'Producto publicado o presentado', 'Sumativa: rúbrica del producto y de la presentación'],
    ['Reflexión y cierre', 'Metacognición sobre el proceso, logros y aprendizajes; plan de mejora individual.', 'Reflexión escrita individual', 'Autoevaluación del proceso'],
  ];
  const pesos = [1, 3, 3, 2, 1, 0.6];
  const r = splitRange(sub, c.assignment, pesos);
  const fases: ProjectPhase[] = fasesBase.map((f, i) => ({ id: uid(), nombre: f[0], inicio: r[i].start, fin: r[i].end, actividades: f[1], entregable: f[2], evaluacion: f[3] }));
  const oaNuc = o.oas.map(n => nucleo(oaText(c.program, n)).toLowerCase());
  return {
    ...base(c, 'proyecto', `Proyecto ${o.alcance}: ${o.nombre || o.producto}`), type: 'proyecto', alcance: o.alcance, semestre: o.semestre,
    nombre: o.nombre || o.producto, producto: o.producto,
    preguntaGuia: c.partidaDetalle ? `¿Cómo podemos ${lc(o.producto)} que aborde «${c.partidaDetalle}» y llegue a nuestra comunidad?` : `¿Cómo podemos crear ${lc(o.producto)} que comunique a nuestra comunidad lo que pensamos y aprendemos?`,
    audiencia: c.course.area === 'general' || c.course.area === 'HC' ? 'Comunidad escolar del Liceo Manuel Bulnes y familias' : 'Comunidad escolar y actores del sector productivo de la especialidad',
    justificacion: `El proyecto integra ${oaNuc.slice(0, 3).join('; ')}${oaNuc.length > 3 ? ' y otros OA del programa' : ''}, en una experiencia auténtica para ${subjectLabel(c.subject)}${c.subject !== 'LL' ? ' (' + ENFASIS[c.subject].slice(0, 3).join(', ') + ')' : ''}.`,
    oas: o.oas, interdisciplinario: o.interdisciplinario, fases,
    roles: 'Coordinador(a): organiza tiempos y tareas. Editor(a): revisa calidad y coherencia de los textos. Investigador(a): busca y valida fuentes. Diseñador(a)/comunicador(a): formato, imagen y presentación. Los roles rotan entre fases.',
    recursos: `Biblioteca CRA, textos del plan lector, ${cx.textos.slice(0, 2).join(' y ')}, bitácora de proyecto, rúbrica del producto${c.course.ficha.tecnologia === 'sin acceso' || c.course.ficha.tecnologia === 'acceso limitado' ? '; materiales impresos como alternativa a recursos digitales' : '; dispositivos para edición y difusión'}.`,
    evaluacion: 'Diagnóstica al inicio; formativa en cada fase (bitácora, borradores, retroalimentación entre pares); sumativa del producto final y de la presentación con rúbrica conocida desde el inicio; autoevaluación y coevaluación del trabajo en equipo.',
    difusion: 'Presentación pública, exhibición en el CRA o pasillos, publicación en los canales del liceo con autorización de las familias.',
    adecuaciones: adecuaciones(c.course.ficha).map(x => '• ' + x).join('\n'),
  };
}
export { schoolDays };
