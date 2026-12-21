// Generador pedagógico basado en plantillas y reglas (sin IA).
// Combina: OA e indicadores oficiales + caracterización del curso + contexto de especialidad + metodologías + instrucciones del docente.
// Todo lo que produce es PROPUESTA editable; lo oficial se toma literal de la base curricular.
import { CONTEXTO, ENFASIS, PROGRAMS, oaText, programFor, subjectLabel, type ProgramKey, type SubjectKey, type Unit } from '../data/curriculum';
import type { Activity, AnnualPlan, AnnualUnit, AppState, Assignment, ClassPlan, ClassesPlan, Course, Ficha, PlanBase, Teacher, UnitPlan } from './types';
import { monthsBetween, sessions, splitRange } from './calendar';
import { uid } from './defaults';

export interface GenCtx {
  state: AppState; teacher: Teacher; course: Course; assignment?: Assignment; subject: SubjectKey; program: ProgramKey;
  metodologias: string[]; partida: string; partidaDetalle: string; instrucciones: string; minutes: number;
}

type Cat = 'lectura' | 'escritura' | 'oral' | 'investigacion';
const pick = <T,>(arr: T[], i: number) => arr[((i % arr.length) + arr.length) % arr.length];
const low = (n: string) => n === 'bajo' || n === 'medio-bajo';
const high = (n: string) => n === 'alto' || n === 'medio-alto';
const lc = (s: string) => s ? s[0].toLowerCase() + s.slice(1) : s;
const cap = (s: string) => s ? s[0].toUpperCase() + s.slice(1) : s;

export function categoria(p: ProgramKey, n: number): Cat {
  const o = PROGRAMS[p].oas.find(x => x.n === n); const t = (o?.text || '').toLowerCase(); const e = (o?.eje || '').toLowerCase();
  if (/investig/.test(e) || /^investigar|^realizar investigaciones|^buscar, evaluar|fuentes/.test(t)) return 'investigacion';
  if (/oral/.test(e) || /^dialogar|^expresarse frente|^exponer|^dialogar|^participar|^contribuir|^comprender, comparar y evaluar textos orales|^comprender y evaluar|^evaluar el punto de vista|^resumir/.test(t)) return 'oral';
  if (/escritura|producci/.test(e) || /^escribir|^producir|^planificar|^usar|^aplicar los conceptos|^utilizar diversas estrategias para construir|^revisar|^expresarse en forma creativa|^usar en sus textos|^escribir correctamente/.test(t)) return 'escritura';
  return 'lectura';
}

export function verbo3(oa: string) {
  const w = oa.trim().split(/[\s,]+/)[0].toLowerCase();
  const special: Record<string, string> = { evaluar: 'Evalúan', contribuir: 'Contribuyen', construir: 'Construyen', 'expresarse': 'Se expresan', reflexionar: 'Reflexionan', leer: 'Leen' };
  if (special[w]) return special[w];
  if (w.endsWith('arse')) return 'Se ' + w.slice(0, -4) + 'an';
  if (w.endsWith('ar')) return cap(w.slice(0, -2) + 'an');
  if (w.endsWith('er') || w.endsWith('ir')) return cap(w.slice(0, -2) + 'en');
  return cap(w);
}
/** Núcleo breve de un OA: verbo + objeto, sin listas. */
export function nucleo(oa: string) {
  let s = oa.split(/,\s*(considerando|caracterizad|por ejemplo|para |de acuerdo|que |en los cuales|escogiendo)|:\s*|\s—/)[0];
  s = s.replace(/\s*\(.*$/, '').trim();
  if (s.length > 120) s = s.slice(0, 117).replace(/\s\S*$/, '') + '…';
  return s;
}

/** Indicadores oficiales del programa para un OA (de la unidad o de cualquier unidad del programa). */
export function indicadoresOficiales(p: ProgramKey, n: number, unit?: Unit | null): string[] {
  const k = String(n);
  if (unit?.indicadores[k]?.length) return unit.indicadores[k];
  const all: string[] = [];
  PROGRAMS[p].units.forEach(u => (u.indicadores[k] || []).forEach(x => { if (!all.includes(x)) all.push(x); }));
  return all.slice(0, 8);
}
export function indicadoresPropuestos(p: ProgramKey, n: number): string[] {
  const o = PROGRAMS[p].oas.find(x => x.n === n); if (!o) return [];
  const v = verbo3(o.text);
  const base = nucleo(o.text).split(' ').slice(1).join(' ');
  const out = [`${v} ${base}.`];
  o.items.slice(0, 5).forEach(it => out.push(`${v} ${base.split(' ').slice(0, 4).join(' ')} considerando ${lc(it.replace(/\.$/, ''))}.`));
  return out;
}

// ---------- Caracterización → adecuaciones ----------
export function fichaResumen(f: Ficha) {
  const parts: string[] = [];
  if (f.estudiantes) parts.push(`${f.estudiantes} estudiantes`);
  const n = (l: string, v: string) => v && parts.push(`${l}: ${v}`);
  n('comprensión lectora', f.comprension); n('fluidez', f.fluidez); n('escritura', f.escritura); n('expresión oral', f.oral); n('vocabulario', f.vocabulario); n('motivación lectora', f.motivacion);
  n('hábitos de estudio', f.habitos); n('autonomía', f.autonomia); n('acceso a tecnología', f.tecnologia); n('contexto', f.contexto);
  if (f.pie) parts.push(`PIE: ${f.pie}`); if (f.nee) parts.push(`NEE: ${f.nee}`);
  if (f.intereses) parts.push(`intereses: ${f.intereses}`); if (f.fortalezas) parts.push(`fortalezas: ${f.fortalezas}`); if (f.dificultades) parts.push(`dificultades: ${f.dificultades}`);
  if (f.convivencia) parts.push(`convivencia: ${f.convivencia}`); if (f.asistencia) parts.push(`asistencia: ${f.asistencia}`);
  if (f.diagnostico) parts.push(`diagnóstico: ${f.diagnostico}`); if (f.simce) parts.push(`SIMCE/DIA: ${f.simce}`); if (f.recursos) parts.push(`recursos: ${f.recursos}`);
  if (f.observaciones) parts.push(`observaciones: ${f.observaciones}`);
  return parts.join('; ');
}
export function adecuaciones(f: Ficha): string[] {
  const a: string[] = [];
  if (low(f.comprension)) a.push('Lectura guiada por párrafos con preguntas de verificación y glosario previo; textos breves antes de los extensos.');
  if (high(f.comprension)) a.push('Desafíos de profundización: lecturas complementarias de mayor complejidad y preguntas inferenciales y críticas.');
  if (low(f.fluidez)) a.push('Lectura en voz alta modelada por el docente y lectura en eco o en pares antes de la lectura individual.');
  if (low(f.escritura)) a.push('Organizadores gráficos, modelos de texto y conectores de apoyo; escritura por etapas con retroalimentación entre borradores.');
  if (low(f.oral)) a.push('Ensayo de intervenciones orales en grupos pequeños antes de exponer al curso; pautas con frases de inicio.');
  if (low(f.vocabulario)) a.push('Muro de palabras de la unidad y trabajo explícito con vocabulario en contexto (familias de palabras, sinónimos).');
  if (low(f.motivacion)) a.push('Inicio con desafíos breves y elección de textos o productos según intereses del curso.');
  if (low(f.autonomia) || low(f.habitos)) a.push('Instrucciones segmentadas, tiempos visibles y lista de cotejo para autorregular el trabajo.');
  if (f.pie || f.nee) a.push('Coordinación con el equipo PIE: adecuaciones de acceso (tiempo adicional, formato ampliado, apoyo visual, lectura mediada) según cada PACI.');
  if (f.tecnologia === 'sin acceso' || f.tecnologia === 'acceso limitado') a.push('Alternativas sin conexión: material impreso, papelógrafos, tarjetas y producción oral o escrita a mano en lugar de recursos digitales.');
  if (f.contexto === 'rural') a.push('Ejemplos y temas vinculados al entorno rural y a la comunidad local.');
  if (!a.length) a.push('Diversificación en tres niveles de apoyo (guiado, semiguiado, autónomo) y elección de producto final.');
  return a;
}
const sinTec = (f: Ficha) => f.tecnologia === 'sin acceso' || f.tecnologia === 'acceso limitado';

function contexto(c: GenCtx) {
  const cx = CONTEXTO[c.course.area] || CONTEXTO.general;
  return cx;
}
function texto(c: GenCtx, cat: Cat, i: number, tema: string) {
  if (c.partidaDetalle && c.partida !== 'Una selección de OA') return `${lc(c.partida.replace(/^Una? /, 'la '))} «${c.partidaDetalle}»`;
  const cx = contexto(c);
  if (cat === 'lectura') return `${pick(cx.textos, i)} relacionados con «${tema}», seleccionados por el docente`;
  return `${pick(cx.textos, i)} vinculados a ${pick(cx.situaciones, i)}`;
}

// ---------- Banco de actividades por metodología ----------
type Act = (o: { oa: number; nuc: string; cat: Cat; tema: string; c: GenCtx; i: number }) => Activity;
const A = (text: string, ev: string, mat: string, lugar = 'Sala de clases'): Activity => ({ id: uid(), text, eval: ev, material: mat, lugar });

const BANCO: Record<string, Act> = {
  'Aprendizaje basado en proyectos': ({ oa, nuc, tema, c, cat }) => A(`Proyecto «${tema}»: en equipos, los estudiantes definen una pregunta guía y un producto (${cat === 'oral' ? 'presentación o podcast' : cat === 'escritura' ? 'antología, revista o blog del curso' : 'exposición comentada de lecturas'}) para ${pick(contexto(c).situaciones, oa)}. Planifican tareas en una carta Gantt simple y registran avances en una bitácora (OA ${oa}: ${lc(nuc)}).`, 'Bitácora de proyecto y rúbrica de producto final; coevaluación del trabajo en equipo.', 'Bitácora, pauta de proyecto, materiales para el producto.', 'Sala de clases / CRA'),
  'Aprendizaje basado en problemas': ({ oa, nuc, tema, c, i }) => A(`Se presenta un problema auténtico ligado a ${pick(contexto(c).situaciones, i)} y a «${tema}». En grupos, identifican qué saben, qué necesitan saber y qué textos consultar; proponen una solución argumentada por escrito u oralmente (OA ${oa}: ${lc(nuc)}).`, 'Pauta de resolución del problema; retroalimentación oral grupal.', 'Caso o problema impreso, textos de apoyo.'),
  'Gamificación': ({ oa, nuc, tema }) => A(`Misión por niveles sobre «${tema}»: cada equipo supera desafíos de ${lc(nuc)} (OA ${oa}) para obtener insignias; el avance se registra en un tablero del curso.`, 'Registro de desafíos superados y preguntas de verificación por nivel.', 'Tarjetas de misión, tablero de puntajes.'),
  'Videojuegos educativos': ({ oa, nuc, c }) => A(`Uso de un videojuego educativo o narrativo breve como texto de análisis: los estudiantes juegan o observan una partida y aplican ${lc(nuc)} (OA ${oa}) a sus decisiones, personajes y narrativa.${sinTec(c.course.ficha) ? ' Alternativa sin tecnología: juego de decisiones en tarjetas impresas.' : ''}`, 'Ficha de análisis del juego; pregunta de reflexión escrita.', 'Proyector o dispositivos; alternativa: tarjetas impresas.', 'Sala de clases / laboratorio'),
  'Juegos de mesa': ({ oa, nuc, tema }) => A(`Juego de mesa didáctico (tablero o cartas) con preguntas y retos sobre «${tema}» que exigen ${lc(nuc)} (OA ${oa}). Los equipos justifican sus respuestas con evidencia del texto.`, 'Registro de respuestas justificadas; observación con lista de cotejo.', 'Tablero, dados, tarjetas de preguntas.'),
  'Lectura guiada': ({ oa, nuc, cat, tema, c, i }) => A(`Lectura guiada de ${texto(c, 'lectura', i, tema)}: antes de leer (propósito y predicciones), durante (pausas con preguntas explícitas, inferenciales y críticas) y después (síntesis colectiva), enfocada en ${lc(nuc)} (OA ${oa}).`, 'Preguntas orales de verificación durante la lectura; ficha de comprensión.', 'Texto impreso o proyectado, guía de preguntas.'),
  'Lectura compartida': ({ oa, nuc, tema, c, i }) => A(`Lectura compartida en voz alta de ${texto(c, 'lectura', i, tema)}, modelando estrategias de comprensión; los estudiantes anotan en el margen dudas, conexiones e inferencias para luego ${lc(nuc)} (OA ${oa}).`, 'Anotaciones en el texto; plenario con preguntas dirigidas.', 'Copias del texto, destacadores.'),
  'Trabajo colaborativo': ({ oa, nuc, tema }) => A(`Trabajo en grupos con roles (coordinador, secretario, vocero, verificador): resuelven una guía sobre «${tema}» que exige ${lc(nuc)} (OA ${oa}) y exponen sus conclusiones en un afiche.`, 'Rúbrica de trabajo colaborativo y autoevaluación de roles.', 'Guía de trabajo, papelógrafo, plumones.'),
  'Debates': ({ oa, tema, c, i }) => A(`Debate formal sobre una controversia vinculada a «${tema}» y a ${pick(contexto(c).situaciones, i)}: preparan argumentos y contraargumentos con evidencia, aplican turnos de habla y normas de respeto (OA ${oa}).`, 'Rúbrica de debate (argumentación, uso de evidencia, respeto de turnos).', 'Ficha de preparación de argumentos, temporizador.'),
  'Dramatizaciones': ({ oa, nuc, tema }) => A(`Dramatización breve de una escena relacionada con «${tema}»: adaptan el texto a guion, ensayan y representan; luego explican cómo la escena permite ${lc(nuc)} (OA ${oa}).`, 'Pauta de representación y reflexión escrita posterior.', 'Guion, elementos simples de vestuario.', 'Sala de clases / patio techado'),
  'Podcast y radio escolar': ({ oa, tema, c }) => A(`Episodio de podcast o cápsula de radio escolar sobre «${tema}»: escriben guion, asignan voces y graban (o leen en vivo) un programa de 3 a 5 minutos (OA ${oa}).${sinTec(c.course.ficha) ? ' Sin dispositivos: radioteatro en vivo frente al curso.' : ''}`, 'Rúbrica de guion y de locución (claridad, volumen, ritmo).', 'Guion, celular o grabadora; alternativa: lectura en vivo.', 'Sala de clases / radio escolar'),
  'Producción audiovisual': ({ oa, tema, c }) => A(`Producción audiovisual breve (booktrailer, cápsula o reportaje) sobre «${tema}»: elaboran guion gráfico (storyboard), registran y editan (OA ${oa}).${sinTec(c.course.ficha) ? ' Alternativa: storyboard ilustrado presentado en vivo.' : ''}`, 'Rúbrica de storyboard y de producto audiovisual.', 'Storyboard, dispositivos de grabación.'),
  'Talleres de escritura': ({ oa, nuc, tema, c, i }) => A(`Taller de escritura: a partir de un modelo de ${pick(contexto(c).textos, i)}, planifican, escriben un borrador, reciben retroalimentación de pares con pauta y reescriben (OA ${oa}: ${lc(nuc)}). Tema: «${tema}».`, 'Pauta de revisión entre pares y rúbrica de la versión final.', 'Modelo de texto, pauta de planificación y revisión.'),
  'Escape rooms educativos': ({ oa, nuc, tema }) => A(`Escape room sobre «${tema}»: los equipos resuelven candados con pistas que exigen ${lc(nuc)} (OA ${oa}) para «escapar» antes de que termine el tiempo.`, 'Registro de candados resueltos; cierre con explicación de cada pista.', 'Sobres con pistas, candados de papel o digitales.'),
  'Análisis cinematográfico': ({ oa, tema, c }) => A(`Análisis de una película o cortometraje relacionado con «${tema}»: observan fragmentos seleccionados, comparan recursos cinematográficos y literarios, y relacionan la obra con las lecturas de la unidad (OA ${oa}).${sinTec(c.course.ficha) ? ' Si no hay proyección: análisis de guion o fotogramas impresos.' : ''}`, 'Ficha de análisis cinematográfico.', 'Proyector, fragmentos seleccionados.'),
  'Enseñanza explícita': ({ oa, nuc }) => A(`Enseñanza explícita: el docente modela en voz alta cómo ${lc(nuc)} (OA ${oa}) con un ejemplo; práctica guiada con el curso y práctica independiente con retroalimentación inmediata («yo hago, hacemos juntos, tú haces»).`, 'Práctica guiada con verificación; ejercicio independiente revisado en clase.', 'Ejemplo modelado, guía de práctica.'),
  'Preparación para la PAES': ({ oa, tema }) => A(`Ejercitación tipo PAES de Competencia Lectora con textos sobre «${tema}»: los estudiantes localizan, interpretan y evalúan, justificando cada alternativa elegida y descartada (OA ${oa}).`, 'Ensayo breve con análisis de errores.', 'Set de preguntas de selección múltiple con textos.'),
  'Actividades interdisciplinarias': ({ oa, tema, c }) => A(`Actividad interdisciplinaria: en conjunto con otra asignatura${c.course.area !== 'general' && c.course.area !== 'HC' ? ' de la especialidad' : ''}, los estudiantes leen y producen textos sobre «${tema}» que integran ambos saberes (OA ${oa}).`, 'Rúbrica compartida entre asignaturas.', 'Material de ambas asignaturas.'),
};
// Actividades por eje (cuando no hay metodología seleccionada o para variar la secuencia)
const POR_EJE: Record<Cat, Act[]> = {
  lectura: [BANCO['Lectura guiada'], BANCO['Lectura compartida'], BANCO['Trabajo colaborativo']],
  escritura: [BANCO['Talleres de escritura'], BANCO['Enseñanza explícita'], BANCO['Trabajo colaborativo']],
  oral: [BANCO['Debates'], BANCO['Podcast y radio escolar'], BANCO['Dramatizaciones']],
  investigacion: [({ oa, tema, c }) => A(`Investigación guiada sobre «${tema}»: formulan preguntas, buscan fuentes confiables (impresas y digitales), evalúan su validez, registran citas y comunican hallazgos en un formato acordado (OA ${oa}). Se discute el uso responsable de herramientas de inteligencia artificial.${sinTec(c.course.ficha) ? ' Sin internet: fuentes de la biblioteca CRA.' : ''}`, 'Ficha de fuentes y rúbrica de informe o exposición.', 'Biblioteca CRA, fuentes digitales, ficha de registro.', 'CRA / laboratorio'), BANCO['Trabajo colaborativo'], BANCO['Aprendizaje basado en problemas']],
};

function diagnostico(cat: Cat, tema: string) {
  return {
    lectura: `Activación y diagnóstico: lluvia de ideas sobre «${tema}», lectura de un fragmento breve y tres preguntas (explícita, inferencial, valorativa) para identificar conocimientos previos.`,
    escritura: `Diagnóstico de escritura: escritura libre de un párrafo sobre «${tema}» para observar organización de ideas, vocabulario y ortografía.`,
    oral: `Diagnóstico oral: conversación guiada sobre «${tema}» con turnos de habla; el docente registra participación y uso de argumentos.`,
    investigacion: `Diagnóstico: los estudiantes indican cómo buscan información y evalúan una fuente dada con criterios iniciales de confiabilidad.`,
  }[cat];
}
function productoFinal(tema: string, cats: Cat[], mets: string[], c: GenCtx) {
  const tp = c.course.area;
  if (mets.includes('Aprendizaje basado en proyectos')) return `Presentación del producto del proyecto «${tema}» ante el curso o la comunidad, con coevaluación.`;
  if (mets.includes('Podcast y radio escolar')) return `Publicación o emisión del episodio de podcast/radio del curso sobre «${tema}».`;
  if (c.subject === 'TL') return `Muestra literaria: lectura pública de los textos creados, integrados a un fanzine o portafolio de creación del curso.`;
  if (c.subject === 'LEE') return `Comunicación del conocimiento: entrega de un texto especializado (informe, artículo de divulgación o ensayo académico) con referencias, y presentación breve ante la comunidad de pares.`;
  if (tp === 'gastronomia') return `Producción final contextualizada: carta comentada, receta o crónica gastronómica presentada como si fuera a clientes.`;
  if (tp === 'construccion') return `Producción final contextualizada: instructivo o informe de procedimiento con normas de seguridad, presentado al curso.`;
  if (tp === 'administracion') return `Producción final contextualizada: simulación de entrevista laboral o informe administrativo con correo formal de envío.`;
  if (cats.includes('escritura')) return `Escritura de un texto final sobre «${tema}» siguiendo el proceso de planificación, borrador, revisión y edición.`;
  if (cats.includes('oral')) return `Exposición oral o mesa redonda sobre «${tema}» con apoyo visual.`;
  return `Evaluación de comprensión y análisis de textos sobre «${tema}» con preguntas de desarrollo.`;
}

// ---------- Planificación por unidad ----------
export function base(c: GenCtx, type: PlanBase['type'], title: string): PlanBase {
  return { id: uid(), type, teacherId: c.teacher.id, courseId: c.course.id, subject: c.subject, program: c.program, title, createdAt: Date.now(), updatedAt: Date.now(), status: 'borrador', origin: 'reglas', shared: false, history: [], instrucciones: c.instrucciones, partida: c.partida, partidaDetalle: c.partidaDetalle, metodologias: c.metodologias };
}

export function generarUnidad(c: GenCtx, opts: { unit: Unit | null; title: string; n: number; oas: number[]; hours: number; start: string; end: string; annualId?: string }): UnitPlan {
  const p = c.program; const prog = PROGRAMS[p]; const tema = opts.title;
  const f = c.course.ficha; const mets = c.metodologias.length ? c.metodologias : (c.teacher.preferencias.length ? c.teacher.preferencias : []);
  const indicadores: Record<string, string[]> = {}; const origen: Record<string, 'oficial' | 'propuesta'> = {};
  opts.oas.forEach(n => { const of = indicadoresOficiales(p, n, opts.unit); if (of.length) { indicadores[n] = of.slice(0, 6); origen[n] = 'oficial'; } else { indicadores[n] = indicadoresPropuestos(p, n); origen[n] = 'propuesta'; } });
  const cats = opts.oas.map(n => categoria(p, n));
  const acts: Activity[] = [];
  acts.push(A(diagnostico(cats[0] || 'lectura', tema), 'Evaluación diagnóstica: registro de conocimientos previos (sin calificación).', 'Fragmento breve, preguntas de activación.'));
  const vistos = new Set<Cat>();
  opts.oas.forEach((n, i) => {
    const nuc = nucleo(oaText(p, n)); const cat = cats[i];
    const m1 = mets.length ? BANCO[pick(mets, i)] : pick(POR_EJE[cat], i);
    const m2 = pick(POR_EJE[cat], i + 1);
    if (!vistos.has(cat) && m1 !== BANCO['Enseñanza explícita']) { acts.push(BANCO['Enseñanza explícita']({ oa: n, nuc, cat, tema, c, i })); vistos.add(cat); }
    acts.push(m1({ oa: n, nuc, cat, tema, c, i }));
    if (m2 !== m1 && opts.hours >= 30 && i % 2 === 0) acts.push(m2({ oa: n, nuc, cat, tema, c, i: i + 1 }));
  });
  acts.push(A(productoFinal(tema, cats, mets, c), 'Evaluación sumativa con rúbrica analítica conocida previamente por los estudiantes.', 'Rúbrica, materiales del producto.'));
  acts.push(A('Retroalimentación y metacognición: análisis de resultados de la evaluación, revisión de errores frecuentes y actividad remedial o de profundización según logro.', 'Autoevaluación y plan de mejora individual.', 'Resultados de la evaluación, pauta de autoevaluación.'));
  if (c.instrucciones) acts.splice(acts.length - 2, 0, A(`Actividad solicitada por el docente: ${c.instrucciones}`, 'Según lo definido por el docente.', 'Por definir.'));

  const items = opts.oas.flatMap(n => (prog.oas.find(o => o.n === n)?.items || []).slice(0, 3));
  const tp = CONTEXTO[c.course.area];
  const enf = c.subject !== 'LL' ? ENFASIS[c.subject].slice(0, 6) : [];
  const ad = adecuaciones(f);
  const actitudes = prog.actitudes.slice(0, 2).map(a => a.id.length === 1 && /[A-H]/.test(a.id) ? `${a.id}. ${a.text}` : a.text);
  return {
    ...base(c, 'unidad', `Unidad ${opts.n}: ${opts.title}`), type: 'unidad', annualId: opts.annualId || '', unitN: opts.n, unitTitle: opts.title,
    start: opts.start, end: opts.end, months: monthsBetween(opts.start, opts.end), hours: opts.hours,
    proposito: opts.unit?.proposito ? opts.unit.proposito : `Que los estudiantes ${opts.oas.map(n => lc(nucleo(oaText(p, n)))).join('; ')}, a partir de ${texto(c, 'lectura', 0, tema)}.`,
    oas: opts.oas, indicadores, indicadoresOrigen: origen, actitudes,
    previos: cats.includes('lectura') ? 'Estrategias de comprensión lectora trabajadas en niveles anteriores; nociones de género y tipo de texto; vocabulario de análisis literario básico.' : 'Etapas del proceso de escritura; uso de conectores; normas básicas de la comunicación oral formal.',
    conceptuales: (items.length ? items.map(i => '• ' + i.replace(/\.$/, '')).join('\n') : opts.oas.map(n => '• ' + nucleo(oaText(p, n))).join('\n')) + (enf.length ? '\n• ' + enf.slice(0, 3).join('\n• ') : ''),
    procedimentales: opts.oas.map(n => `• ${cap(lc(nucleo(oaText(p, n))))}.`).join('\n') + (c.course.area !== 'general' && c.course.area !== 'HC' ? `\n• Lectura y producción de ${tp.textos.slice(0, 3).join(', ')}.` : ''),
    actitudinales: actitudes.map(a => '• ' + a).join('\n'),
    habilidades: Array.from(new Set(cats.map(k => ({ lectura: 'Comprender, analizar e interpretar textos', escritura: 'Planificar, escribir, revisar y editar textos', oral: 'Dialogar, argumentar y exponer oralmente', investigacion: 'Investigar, evaluar fuentes y comunicar hallazgos' }[k])))).join('; ') + '; pensamiento crítico; trabajo colaborativo.',
    actividades: acts, recursos: Array.from(new Set(acts.map(a => a.material))).join(' '),
    estrategias: (mets.length ? mets : ['Enseñanza explícita', 'Trabajo colaborativo']).join(', ') + '.',
    adecuaciones: ad.map(x => '• ' + x).join('\n'),
    evalDiagnostica: diagnostico(cats[0] || 'lectura', tema),
    evalFormativa: 'Preguntas de verificación durante la clase, tickets de salida, revisión de borradores y retroalimentación entre pares con pautas.',
    evalSumativa: productoFinal(tema, cats, mets, c),
    instrumentos: cats.includes('escritura') ? 'Rúbrica analítica, pauta de revisión de borradores, lista de cotejo.' : cats.includes('oral') ? 'Rúbrica de expresión oral, pauta de observación, lista de cotejo.' : 'Prueba de comprensión con preguntas de desarrollo, rúbrica de análisis, escala de apreciación.',
    retroalimentacion: 'Retroalimentación descriptiva oral y escrita durante el proceso (qué está logrado, qué mejorar y cómo), revisión colectiva de errores frecuentes y reescritura.',
    evidencias: 'Fichas y guías desarrolladas, borradores y versiones finales, registros de tickets de salida, producto final evaluado.',
  };
}

// ---------- Planificación anual ----------
export function generarAnual(c: GenCtx, year: number): AnnualPlan {
  const p = c.program; const prog = PROGRAMS[p]; const cal = c.state.calendar; const a = c.assignment;
  const ses = sessions(cal, a); const totalMin = ses.reduce((x, s) => x + s.minutes, 0);
  const availHours = totalMin ? Math.round(totalMin / 45) : (a?.hoursWeek || 6) * 36;
  const weights = prog.units.map(u => u.hours || 1); const sumW = weights.reduce((x, y) => x + y, 0);
  const ranges = splitRange(cal, a, weights);
  const units: AnnualUnit[] = prog.units.map((u, i) => ({
    id: uid(), n: u.n, title: u.title, start: ranges[i].start, end: ranges[i].end, months: monthsBetween(ranges[i].start, ranges[i].end),
    hours: Math.max(4, Math.round(availHours * weights[i] / sumW)), oas: u.oas,
    contenidos: u.oas.map(n => nucleo(oaText(p, n))).join('; ') + '.',
    evaluacion: productoFinal(u.title, u.oas.map(n => categoria(p, n)), c.metodologias, c),
  }));
  const f = c.course.ficha;
  return {
    ...base(c, 'anual', `Planificación anual ${year} · ${subjectLabel(c.subject)}`), type: 'anual', year,
    hoursWeek: a?.hoursWeek || 0, weeks: Math.round(ses.length && a?.schedule.length ? ses.length / a.schedule.length : 36),
    caracterizacion: fichaResumen(f) || 'Completar en la ficha del curso.',
    units,
    habilidades: c.subject === 'LL' ? 'Comprensión lectora, interpretación literaria, escritura de textos de diversos géneros, comunicación oral, investigación y pensamiento crítico.' : ENFASIS[c.subject].slice(0, 8).join(', ') + '.',
    actividades: `Lectura y análisis de obras y textos no literarios; talleres de escritura con proceso completo; instancias de diálogo y debate; ${c.metodologias.length ? c.metodologias.join(', ').toLowerCase() : 'trabajo colaborativo y enseñanza explícita'}${c.course.area !== 'general' && c.course.area !== 'HC' ? '; lectura y producción de ' + CONTEXTO[c.course.area].textos.slice(0, 3).join(', ') : ''}.`,
    evaluaciones: 'Diagnóstica al inicio del año y de cada unidad; formativa permanente (tickets de salida, revisión de borradores, retroalimentación entre pares); una evaluación sumativa por unidad con rúbrica conocida por los estudiantes.',
    recursos: 'Programa de Estudio MINEDUC, texto escolar del estudiante, biblioteca CRA, plan lector, proyector, guías y rúbricas del departamento.',
    diversificacion: adecuaciones(f).map(x => '• ' + x).join('\n'),
    planLector: 'Definir un título por unidad, en coherencia con los temas del programa y los intereses del curso (completar).',
    periodos: `Diagnóstico: primeras dos semanas de marzo. Retroalimentación y reforzamiento: al cierre de cada unidad, antes de vacaciones de invierno (${cal.winterStart}) y al término del año.`,
  };
}

// ---------- Clase a clase ----------
function minutos(total: number) {
  if (total === 90) return [15, 60, 15]; if (total === 45) return [8, 30, 7]; if (total === 135) return [20, 95, 20];
  const i = Math.round(total * 0.17), cc = Math.round(total * 0.17); return [i, total - i - cc, cc];
}
const TICKETS: Record<Cat, string[]> = {
  lectura: ['¿Qué idea del texto de hoy te parece más importante y por qué?', 'Escribe una inferencia que hiciste hoy y la evidencia que la sostiene.', '¿Qué estrategia te ayudó a comprender mejor y en qué parte del texto la usaste?'],
  escritura: ['Escribe una oración de tu texto que mejoraste hoy y explica el cambio.', '¿Qué criterio de la pauta te falta por lograr en tu borrador?', 'Nombra dos conectores que usaste y su función.'],
  oral: ['¿Qué argumento de un compañero te hizo reconsiderar tu postura?', 'Evalúa tu participación de hoy en una escala de 1 a 4 y justifica.', '¿Qué harías distinto en tu próxima intervención oral?'],
  investigacion: ['Menciona una fuente que usaste hoy y por qué es confiable.', '¿Qué pregunta de investigación sigue abierta?', 'Escribe una cita con su referencia en el formato acordado.'],
};

export function generarClases(c: GenCtx, u: UnitPlan): ClassesPlan {
  const p = u.program; const min = c.minutes || 90;
  const n = Math.max(1, Math.round((u.hours || 8) * 45 / min));
  const ses = sessions(c.state.calendar, c.assignment, u.start || c.state.calendar.start);
  const acts = u.actividades; const f = c.course.ficha;
  const classes: ClassPlan[] = Array.from({ length: n }, (_, i) => {
    const ai = Math.min(acts.length - 1, Math.floor(i * acts.length / n)); const act = acts[ai];
    const m = act.text.match(/OA (\d+)/); const oa = m ? Number(m[1]) : u.oas[i % Math.max(1, u.oas.length)] || u.oas[0];
    const cat = categoria(p, oa); const nuc = nucleo(oaText(p, oa));
    const first = i === 0, last = i === n - 1, isSum = ai === acts.length - 2;
    const ind = (u.indicadores[oa] || []).slice(0, 2);
    const mins = ses[i]?.minutes || min; const [mi, md, mc] = minutos(mins);
    const obj = first ? `Activar conocimientos previos sobre «${u.unitTitle}» e identificar los propósitos de la unidad.`
      : isSum ? `Demostrar lo aprendido en la unidad mediante ${lc(act.text.split(':')[0]).replace(/\.$/, '')}.`
        : last ? 'Analizar los resultados de la evaluación y planificar acciones de mejora.'
          : `${cap(lc(nuc)).replace(/\.$/, '')} ${i % 2 ? 'mediante' : 'a través de'} ${lc(act.text.split(/[:.]/)[0]).slice(0, 90)}.`;
    return {
      id: uid(), n: i + 1, date: ses[i]?.date || '', minutes: mins, oa, objetivo: obj,
      contenidos: nuc + '.', habilidades: { lectura: 'Comprender, inferir, interpretar', escritura: 'Planificar, redactar, revisar', oral: 'Dialogar, argumentar, exponer', investigacion: 'Buscar, evaluar y sintetizar información' }[cat],
      indicadores: ind.join(' / ') || 'Ver indicadores de la unidad.',
      recursos: act.material,
      inicio: `${first ? 'Presentación de la unidad y sus propósitos. ' : 'Recuperación de lo trabajado la clase anterior con una pregunta breve. '}Se comparte el objetivo de la clase y los criterios de logro.${low(f.motivacion) ? ' Desafío inicial breve (imagen, pregunta o caso) vinculado a los intereses del curso.' : ''}`,
      desarrollo: act.text,
      cierre: isSum ? 'Cierre de la evaluación: autoevaluación con la rúbrica y comentarios sobre el proceso.' : `Síntesis colectiva de lo aprendido: ¿qué aprendimos?, ¿cómo lo aprendimos?, ¿para qué nos sirve? Ticket de salida.`,
      mInicio: mi, mDesarrollo: md, mCierre: mc,
      evalFormativa: act.eval, retro: 'Retroalimentación oral durante la práctica y comentarios escritos breves sobre tickets o borradores al inicio de la clase siguiente.',
      ticket: isSum || last ? '' : pick(TICKETS[cat], i), adecuaciones: adecuaciones(f).slice(0, 2).join(' '),
      evidencia: isSum ? 'Producto o evaluación sumativa.' : 'Guía, ficha o borrador desarrollado; ticket de salida.',
      sumativa: isSum, done: false, obs: '',
    };
  });
  return { ...base(c, 'clases', `Clases · ${u.title}`), type: 'clases', unitPlanId: u.id, minutes: min, classes };
}

/** Reasigna fechas a las clases no realizadas usando las sesiones disponibles (tras suspensiones o cambios). */
export function reprogramar(state: AppState, plan: ClassesPlan, a?: Assignment, from?: string): ClassesPlan {
  const p: ClassesPlan = JSON.parse(JSON.stringify(plan));
  const firstPending = p.classes.findIndex(c => !c.done); if (firstPending < 0) return p;
  const lastDone = p.classes.slice(0, firstPending).reverse().find(c => c.date)?.date;
  const start = from || (lastDone ? nextDay(lastDone) : p.classes[firstPending].date || state.calendar.start);
  const ses = sessions(state.calendar, a, start);
  p.classes.slice(firstPending).forEach((c, i) => { c.date = ses[i]?.date || ''; });
  return p;
}
function nextDay(iso: string) { const [y, m, d] = iso.split('-').map(Number); const x = new Date(y, m - 1, d + 1); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; }

export function ctxFrom(state: AppState, teacherId: string, courseId: string, subject: SubjectKey, extra: Partial<GenCtx> = {}): GenCtx | null {
  const teacher = state.teachers.find(t => t.id === teacherId); const course = state.courses.find(c => c.id === courseId);
  if (!teacher || !course) return null;
  const assignment = teacher.assignments.find(a => a.courseId === courseId && a.subject === subject);
  return { state, teacher, course, assignment, subject, program: programFor(subject, course.level), metodologias: [], partida: 'Una selección de OA', partidaDetalle: '', instrucciones: '', minutes: state.settings.classMinutes, ...extra };
}
