// Integración con inteligencia artificial.
// Dentro del artefacto usa la capacidad `sample` (Claude responde con la cuenta de quien usa la app; no hay claves en el código).
// En la app independiente, reemplazar `callModel` por una llamada a un servidor propio que guarde la clave de API (nunca en el cliente).
import { PROGRAMS, CONTEXTO, ENFASIS, areaLabel, levelLabel, subjectLabel } from '../data/curriculum';
import type { GenCtx } from './generator';
import { fichaResumen } from './generator';
import type { ClassPlan, UnitPlan } from './types';
import { useCap } from './storage';

export async function aiAvailable() { return !!(await useCap('sample')); }

async function callModel(prompt: string, json = false): Promise<any> {
  const s = await useCap('sample');
  if (!s) throw new Error('La IA no está disponible en esta vista. Se mantiene el modo de plantillas y reglas.');
  if (json) return await s.json(prompt, { modelTier: 'default' });
  const r = await s(prompt, { modelTier: 'default' }); return r.text;
}

function contexto(c: GenCtx, u: UnitPlan) {
  const prog = PROGRAMS[c.program];
  const oas = u.oas.map(n => { const o = prog.oas.find(x => x.n === n)!; return `OA ${n} (oficial): ${o.text}${o.items.length ? ' ' + o.items.map(i => '- ' + i).join(' ') : ''}`; }).join('\n');
  return `Eres especialista en didáctica de Lengua y Literatura y en el currículum nacional chileno. Escribes en español de Chile, con actividades realistas, variadas y aplicables en aula, coherentes entre objetivos, actividades y evaluación.
Establecimiento: Liceo Manuel Bulnes (SLEP Valle Diguillín, Región de Ñuble).
Asignatura: ${subjectLabel(c.subject)}. Curso: ${levelLabel(c.course.level)} ${c.course.letter}. Área: ${areaLabel(c.course.area)}.
Contextualización de especialidad (sin alterar los OA): ${CONTEXTO[c.course.area].textos.join(', ')}; situaciones: ${CONTEXTO[c.course.area].situaciones.join(', ')}.
${c.subject !== 'LL' ? 'Énfasis de la asignatura: ' + ENFASIS[c.subject].join(', ') + '.' : ''}
Caracterización del curso: ${fichaResumen(c.course.ficha) || 'sin datos registrados'}.
Unidad: ${u.unitTitle}. Horas: ${u.hours}. Clases de ${c.minutes} minutos.
OA seleccionados (texto oficial, NO modificar ni inventar otros):
${oas}
Metodologías elegidas: ${(u.metodologias || []).join(', ') || 'a criterio pedagógico'}.
Punto de partida: ${u.partida}${u.partidaDetalle ? ' — ' + u.partidaDetalle : ''}.
Instrucciones del docente: ${u.instrucciones || 'ninguna'}.
Reglas: no inventes OA, números de página, títulos de libros que el docente no haya indicado ni datos atribuidos al MINEDUC. Si sugieres lecturas, indícalas como sugerencia a verificar. Considera alternativas sin internet cuando el acceso a tecnología sea limitado.`;
}

/** Regenera una sección de texto de la planificación por unidad. */
export async function aiSeccion(c: GenCtx, u: UnitPlan, campo: string, etiqueta: string, actual: string) {
  const prompt = `${contexto(c, u)}

Reescribe SOLO la sección «${etiqueta}» de esta planificación por unidad, mejorándola y evitando lo genérico. Texto actual:
"""${actual}"""
Responde únicamente con el nuevo texto de la sección, sin títulos ni comentarios. Usa viñetas «• » si corresponde.`;
  return String(await callModel(prompt)).trim();
}

/** Propone una nueva secuencia de actividades para la unidad. */
export async function aiActividades(c: GenCtx, u: UnitPlan): Promise<{ text: string; eval: string; material: string; lugar: string }[]> {
  const prompt = `${contexto(c, u)}

Diseña la secuencia completa de actividades de enseñanza-aprendizaje de la unidad (entre 6 y 10), desde el diagnóstico hasta la evaluación sumativa y la retroalimentación. Cada actividad debe mencionar el OA que trabaja como «(OA n)».
Responde SOLO con un arreglo JSON: [{"text": "...", "eval": "estrategia de evaluación", "material": "material pedagógico", "lugar": "lugar"}]`;
  const r = await callModel(prompt, true);
  if (!Array.isArray(r)) throw new Error('Respuesta inesperada de la IA');
  return r.filter((x: any) => x && x.text).map((x: any) => ({ text: String(x.text), eval: String(x.eval || ''), material: String(x.material || ''), lugar: String(x.lugar || 'Sala de clases') }));
}

/** Mejora una clase específica (inicio, desarrollo, cierre, objetivo, ticket). */
export async function aiClase(c: GenCtx, u: UnitPlan, k: ClassPlan): Promise<Partial<ClassPlan>> {
  const prompt = `${contexto(c, u)}

Mejora la clase N° ${k.n} (${k.minutes} minutos), vinculada al OA ${k.oa}. Datos actuales:
Objetivo: ${k.objetivo}
Inicio: ${k.inicio}
Desarrollo: ${k.desarrollo}
Cierre: ${k.cierre}
El objetivo debe ser claro, observable, alcanzable y coherente con el OA. Responde SOLO con JSON:
{"objetivo": "...", "inicio": "...", "desarrollo": "...", "cierre": "...", "evalFormativa": "...", "ticket": "...", "mInicio": n, "mDesarrollo": n, "mCierre": n}`;
  const r = await callModel(prompt, true);
  const out: Partial<ClassPlan> = {};
  (['objetivo', 'inicio', 'desarrollo', 'cierre', 'evalFormativa', 'ticket'] as const).forEach(f => { if (typeof r?.[f] === 'string') (out as any)[f] = r[f]; });
  (['mInicio', 'mDesarrollo', 'mCierre'] as const).forEach(f => { if (typeof r?.[f] === 'number') (out as any)[f] = r[f]; });
  return out;
}

// ---------- Textos escolares ----------
/** OCR de una página escaneada usando la visión de Claude (dentro del artefacto). */
export async function aiOcr(img: Blob): Promise<string> {
  const s = await useCap('sample'); if (!s) throw new Error('El reconocimiento de texto requiere abrir la app dentro de Claude.');
  const lim = await s.limits?.().catch(() => null); if (lim && !lim.images) throw new Error('Esta vista no permite enviar imágenes a la IA.');
  const r = await s('Transcribe exactamente todo el texto visible de esta página de un libro escolar, en orden de lectura, sin agregar comentarios, resúmenes ni texto que no aparezca. Conserva los títulos en líneas separadas. Si hay un número de página impreso, escríbelo en la última línea.', { images: [img], modelTier: 'default' });
  return String(r.text || '').trim();
}

export interface RefIA { pagina: number; lectura?: string; actividad?: string; estrategia?: string; evaluacion?: string }
/** Relaciona los OA con las páginas recuperadas del libro (RAG): la IA solo ve esas páginas y solo puede citar sus números. */
export async function aiRelacionar(c: GenCtx, u: UnitPlan, libro: string, paginas: { pdf: number; impresa: number; texto: string }[]): Promise<RefIA[]> {
  const prompt = `${contexto(c, u)}

Libro: «${libro}». Estas son las ÚNICAS páginas disponibles (número impreso, número del PDF y texto extraído):
${paginas.map(p => `--- Página impresa ${p.impresa} (PDF ${p.pdf}) ---\n${p.texto.slice(0, 1800)}`).join('\n')}

Relaciona los OA seleccionados con estas páginas. Para cada página útil indica la lectura (título exacto tal como aparece en el texto), la actividad del libro recomendada, una estrategia de comprensión y, si corresponde, la evaluación vinculada. No inventes títulos, actividades ni páginas: usa solo lo que aparece arriba.
Responde SOLO con JSON: [{"pagina": <número del PDF>, "lectura": "...", "actividad": "...", "estrategia": "...", "evaluacion": "..."}]`;
  const r = await callModel(prompt, true);
  return Array.isArray(r) ? r.filter((x: any) => x && Number.isFinite(Number(x.pagina))).map((x: any) => ({ pagina: Number(x.pagina), lectura: x.lectura ? String(x.lectura) : '', actividad: x.actividad ? String(x.actividad) : '', estrategia: x.estrategia ? String(x.estrategia) : '', evaluacion: x.evaluacion ? String(x.evaluacion) : '' })) : [];
}
/** Adapta actividades del libro según la caracterización del curso y las opciones elegidas. */
export async function aiAdaptar(c: GenCtx, u: UnitPlan, libro: string, paginas: { pdf: number; impresa: number; texto: string }[], opciones: string[]) {
  const prompt = `${contexto(c, u)}

Libro: «${libro}». Páginas seleccionadas:
${paginas.map(p => `--- Página impresa ${p.impresa} (PDF ${p.pdf}) ---\n${p.texto.slice(0, 1800)}`).join('\n')}

Adapta las actividades de estas páginas según: ${opciones.join('; ')}. Mantén la coherencia con los OA. Cada actividad debe indicar la página impresa de origen como «(texto escolar, p. N)». No inventes contenidos que no estén en las páginas.
Responde SOLO con un arreglo JSON: [{"text": "...", "eval": "...", "material": "...", "lugar": "Sala de clases"}]`;
  const r = await callModel(prompt, true);
  return Array.isArray(r) ? r.filter((x: any) => x?.text).map((x: any) => ({ text: String(x.text), eval: String(x.eval || ''), material: String(x.material || ''), lugar: String(x.lugar || 'Sala de clases') })) : [];
}
