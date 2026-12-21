// Capa de datos curriculares. Toda la información de OA, unidades, indicadores y actitudes
// proviene de los documentos oficiales del MINEDUC cargados por el administrador (ver SOURCES).
import raw from './curriculum.json';

export type LevelKey = '7b' | '8b' | '1m' | '2m' | '3m' | '4m';
export type ProgramKey = LevelKey | 'lee' | 'tl';
export type SubjectKey = 'LL' | 'LEE' | 'TL';

export interface OA { n: number; eje: string; text: string; items: string[] }
export interface Unit { n: number; title: string; hours: number | null; oas: number[]; indicadores: Record<string, string[]>; proposito?: string }
export interface Program { label: string; oas: OA[]; units: Unit[]; actitudes: { id: string; text: string }[] }

export const PROGRAMS = raw as unknown as Record<ProgramKey, Program>;

export const LEVELS: { key: LevelKey; label: string; marco: string }[] = [
  { key: '7b', label: '7° básico', marco: 'Bases Curriculares 7° básico a 2° medio (2015)' },
  { key: '8b', label: '8° básico', marco: 'Bases Curriculares 7° básico a 2° medio (2015)' },
  { key: '1m', label: '1° medio', marco: 'Bases Curriculares 7° básico a 2° medio (2015)' },
  { key: '2m', label: '2° medio', marco: 'Bases Curriculares 7° básico a 2° medio (2015)' },
  { key: '3m', label: '3° medio', marco: 'Bases Curriculares 3° y 4° medio (2019)' },
  { key: '4m', label: '4° medio', marco: 'Bases Curriculares 3° y 4° medio (2019)' },
];
export const levelLabel = (k: string) => LEVELS.find(l => l.key === k)?.label ?? k;

export const SUBJECTS: { key: SubjectKey; label: string; short: string; formacion: string }[] = [
  { key: 'LL', label: 'Lengua y Literatura', short: 'Lengua y Literatura', formacion: 'Formación General' },
  { key: 'LEE', label: 'Lectura y Escritura Especializadas', short: 'Lectura y Escritura Especializadas', formacion: 'Formación Diferenciada Humanístico-Científica' },
  { key: 'TL', label: 'Taller de Literatura', short: 'Taller de Literatura', formacion: 'Formación Diferenciada Humanístico-Científica' },
];
export const subjectLabel = (k: SubjectKey) => SUBJECTS.find(s => s.key === k)!.label;

export const SOURCES: Record<ProgramKey, { doc: string; version: string; url: string }> = {
  '7b': { doc: 'Programa de Estudio Lengua y Literatura 7° básico', version: 'MINEDUC, Unidad de Currículum y Evaluación (Bases Curriculares 2015)', url: 'https://www.curriculumnacional.cl/' },
  '8b': { doc: 'Programa de Estudio Lengua y Literatura 8° básico', version: 'MINEDUC, Unidad de Currículum y Evaluación (Bases Curriculares 2015)', url: 'https://www.curriculumnacional.cl/' },
  '1m': { doc: 'Programa de Estudio Lengua y Literatura 1° medio', version: 'MINEDUC, Unidad de Currículum y Evaluación (Bases Curriculares 2015)', url: 'https://www.curriculumnacional.cl/' },
  '2m': { doc: 'Programa de Estudio Lengua y Literatura 2° medio', version: 'MINEDUC, Unidad de Currículum y Evaluación (Bases Curriculares 2015)', url: 'https://www.curriculumnacional.cl/' },
  '3m': { doc: 'Programa de Estudio Lengua y Literatura 3° medio, Formación General', version: 'MINEDUC, febrero 2021 (Bases Curriculares 3° y 4° medio)', url: 'https://www.curriculumnacional.cl/' },
  '4m': { doc: 'Programa de Estudio Lengua y Literatura 4° medio, Formación General', version: 'MINEDUC, febrero 2021 (Bases Curriculares 3° y 4° medio)', url: 'https://www.curriculumnacional.cl/' },
  lee: { doc: 'Programa de Estudio Lectura y Escritura Especializadas (3° y 4° medio, FD HC)', version: 'MINEDUC, febrero 2020 (aprobado CNED Acuerdo N°023-2020)', url: 'https://www.curriculumnacional.cl/' },
  tl: { doc: 'Programa de Estudio Taller de Literatura (3° y 4° medio, FD HC)', version: 'MINEDUC, febrero 2021', url: 'https://www.curriculumnacional.cl/' },
};

// ---------- Actualización de la base por el administrador ----------
const BASE = JSON.parse(JSON.stringify(raw)) as Record<ProgramKey, Program>;
const BASE_SRC = JSON.parse(JSON.stringify(SOURCES)) as typeof SOURCES;
export interface CurriculoOverride { oas: OA[]; doc: string; version: string; appliedAt: number; by: string; fileName: string }
/** Aplica las versiones validadas por el administrador sobre la base oficial incluida en la app. */
export function applyOverrides(o: Partial<Record<ProgramKey, CurriculoOverride>>) {
  (Object.keys(PROGRAMS) as ProgramKey[]).forEach(k => {
    const ov = o?.[k];
    PROGRAMS[k].oas = ov?.oas?.length ? ov.oas : BASE[k].oas;
    SOURCES[k] = ov?.oas?.length ? { ...BASE_SRC[k], doc: ov.doc || BASE_SRC[k].doc, version: ov.version } : BASE_SRC[k];
  });
}
export const baseOas = (k: ProgramKey) => BASE[k].oas;
export const baseSource = (k: ProgramKey) => BASE_SRC[k];

export type AreaKey = 'general' | 'HC' | 'gastronomia' | 'construccion' | 'administracion';
export const AREAS: { key: AreaKey; label: string; levels: LevelKey[] }[] = [
  { key: 'general', label: 'Formación general común', levels: ['7b', '8b', '1m', '2m'] },
  { key: 'HC', label: 'Científico-humanista', levels: ['3m', '4m'] },
  { key: 'gastronomia', label: 'TP · Gastronomía, mención Cocina', levels: ['3m', '4m'] },
  { key: 'construccion', label: 'TP · Construcción, mención Terminaciones de la Construcción', levels: ['3m', '4m'] },
  { key: 'administracion', label: 'TP · Administración, mención Recursos Humanos', levels: ['3m', '4m'] },
];
export const areaLabel = (k: AreaKey) => AREAS.find(a => a.key === k)?.label ?? k;

/** Contextualización por especialidad (propuesta pedagógica; los OA oficiales no cambian). */
export const CONTEXTO: Record<AreaKey, { textos: string[]; situaciones: string[] }> = {
  general: { textos: ['cuentos y novelas del plan lector', 'noticias y reportajes', 'columnas de opinión', 'poemas y canciones', 'textos multimodales de redes sociales'], situaciones: ['la vida escolar', 'la comunidad de Bulnes y Ñuble', 'los intereses del curso'] },
  HC: { textos: ['ensayos y columnas de opinión', 'obras literarias canónicas y contemporáneas', 'artículos académicos y de divulgación', 'textos de comprensión lectora tipo PAES', 'debates y discursos públicos'], situaciones: ['la interpretación literaria', 'la argumentación académica', 'la investigación escolar', 'la preparación para la PAES y la educación superior'] },
  gastronomia: { textos: ['recetas y textos instructivos', 'crónicas gastronómicas', 'artículos sobre alimentación y cultura', 'cartas y menús', 'fichas técnicas de preparación'], situaciones: ['la comunicación con clientes', 'la presentación de proyectos gastronómicos', 'el trabajo en cocina profesional'] },
  construccion: { textos: ['manuales técnicos', 'instrucciones de obra', 'informes de trabajo', 'presupuestos y cotizaciones', 'normas y procedimientos de seguridad'], situaciones: ['la interpretación de instrucciones en obra', 'la comunicación de procedimientos y normas de seguridad', 'la elaboración de informes de avance'] },
  administracion: { textos: ['correos electrónicos formales', 'contratos de trabajo', 'currículum vitae', 'informes administrativos', 'reglamentos internos'], situaciones: ['las entrevistas laborales', 'la comunicación organizacional', 'la resolución de conflictos laborales'] },
};

/** Énfasis por asignatura diferenciada (orientaciones del establecimiento). */
export const ENFASIS: Record<SubjectKey, string[]> = {
  LL: ['educación literaria', 'lectura crítica', 'escritura', 'comunicación oral', 'investigación'],
  LEE: ['comprensión de textos académicos, científicos y especializados', 'producción de textos especializados', 'investigación documental', 'búsqueda y evaluación de fuentes', 'escritura académica', 'informes de investigación', 'ensayos académicos', 'artículos de divulgación científica', 'vocabulario disciplinar', 'citación y referencias bibliográficas', 'escritura colaborativa', 'revisión y reescritura', 'comunicación del conocimiento', 'uso responsable de inteligencia artificial en la investigación', 'proyectos interdisciplinarios', 'preparación para la educación superior'],
  TL: ['interpretación literaria', 'escritura creativa', 'cuentos y microcuentos', 'poesía', 'dramaturgia', 'ensayo literario', 'literatura chilena, latinoamericana y universal', 'literatura contemporánea', 'experimentación con el lenguaje', 'diálogo entre literatura, cine, música y artes visuales', 'adaptaciones al formato audiovisual', 'cortometrajes', 'fanzines y revistas literarias', 'podcast literario', 'clubes de lectura', 'trayectorias lectoras personales', 'portafolios de creación', 'retroalimentación entre pares', 'proyectos literarios individuales y colectivos'],
};

export const METODOLOGIAS = [
  'Aprendizaje basado en proyectos', 'Aprendizaje basado en problemas', 'Gamificación', 'Videojuegos educativos', 'Juegos de mesa',
  'Lectura guiada', 'Lectura compartida', 'Trabajo colaborativo', 'Debates', 'Dramatizaciones', 'Podcast y radio escolar',
  'Producción audiovisual', 'Talleres de escritura', 'Escape rooms educativos', 'Análisis cinematográfico', 'Enseñanza explícita',
  'Preparación para la PAES', 'Actividades interdisciplinarias',
] as const;

export const PUNTOS_DE_PARTIDA = [
  'Una selección de OA', 'Un texto literario', 'Un libro del plan lector', 'Una película', 'Un cortometraje', 'Un texto informativo',
  'Una noticia', 'Una problemática social', 'Un proyecto interdisciplinario', 'Una actividad técnico-profesional', 'Material proporcionado por el docente',
];

/** Programa curricular que corresponde a una asignatura y nivel. */
export function programFor(subject: SubjectKey, level: LevelKey): ProgramKey {
  if (subject === 'LEE') return 'lee';
  if (subject === 'TL') return 'tl';
  return level;
}

export function oaLabel(p: ProgramKey, n: number) {
  return `OA ${n}`;
}
export function oaFull(p: ProgramKey, n: number) {
  const o = PROGRAMS[p].oas.find(x => x.n === n);
  if (!o) return `OA ${n}`;
  return o.items.length ? `${o.text} ${o.items.map(i => '• ' + i).join(' ')}` : o.text;
}
export function oaText(p: ProgramKey, n: number) { return PROGRAMS[p].oas.find(x => x.n === n)?.text ?? ''; }
