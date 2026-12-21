import type { AreaKey, CurriculoOverride, LevelKey, ProgramKey, SubjectKey } from '../data/curriculum';

export type ID = string;

export interface ScheduleSlot { day: number; minutes: number } // day: 1 = lunes … 5 = viernes
export interface Assignment { id: ID; courseId: ID; subject: SubjectKey; hoursWeek: number; schedule: ScheduleSlot[] }

export interface Teacher {
  id: ID; name: string; email: string; admin: boolean;
  assignments: Assignment[];
  horario: string; // notas libres sobre horario
  preferencias: string[]; // metodologías preferidas
  notas: string;
}

export type Nivel = '' | 'bajo' | 'medio-bajo' | 'medio' | 'medio-alto' | 'alto';
export interface Ficha {
  estudiantes: number | '';
  comprension: Nivel; fluidez: Nivel; escritura: Nivel; oral: Nivel; vocabulario: Nivel; motivacion: Nivel;
  intereses: string; fortalezas: string; dificultades: string; nee: string; pie: string; convivencia: string;
  asistencia: string; habitos: Nivel; autonomia: Nivel;
  tecnologia: '' | 'sin acceso' | 'acceso limitado' | 'acceso adecuado';
  contexto: '' | 'urbano' | 'rural' | 'mixto';
  diagnostico: string; simce: string; recursos: string; observaciones: string;
}
export interface Course { id: ID; level: LevelKey; letter: string; area: AreaKey; ficha: Ficha }

export interface CalendarDay { date: string; name: string }
export interface SchoolCalendar {
  year: number; start: string; end: string; sem1End: string; sem2Start: string; winterStart: string; winterEnd: string;
  holidays: CalendarDay[]; suspensions: CalendarDay[]; events: (CalendarDay & { kind: string })[];
  verified: boolean; source: string;
}

export type PlanType = 'anual' | 'unidad' | 'clases' | 'instrumento' | 'proyecto';
export type TplKind = 'anual' | 'unidad' | 'clase' | 'instrumento' | 'proyecto';
export type Origin = 'reglas' | 'ia' | 'manual';

export interface PlanBase {
  id: ID; type: PlanType; teacherId: ID; courseId: ID; subject: SubjectKey; program: ProgramKey;
  title: string; createdAt: number; updatedAt: number; status: 'borrador' | 'final'; origin: Origin;
  shared: boolean; history: { at: number; label: string; data: string }[];
  instrucciones: string; partida: string; partidaDetalle: string; metodologias: string[];
}

export interface AnnualUnit { id: ID; n: number; title: string; months: string; start: string; end: string; hours: number; oas: number[]; contenidos: string; evaluacion: string }
export interface AnnualPlan extends PlanBase {
  type: 'anual'; year: number; hoursWeek: number; weeks: number; caracterizacion: string;
  units: AnnualUnit[]; habilidades: string; actividades: string; evaluaciones: string; recursos: string;
  diversificacion: string; planLector: string; periodos: string;
}

export interface Activity { id: ID; text: string; eval: string; material: string; lugar: string }
export type ModalidadTexto = 'basada' | 'combinada' | 'independiente' | 'paginas';
export interface TextRef {
  docId: ID; titulo: string; unidadTexto: string; paginas: number[]; // páginas del PDF
  lecturas: string; actividades: string; complementarias: string; estrategias: string; evaluaciones: string;
}
export interface UnitPlan extends PlanBase {
  modalidadTexto?: ModalidadTexto; textos?: TextRef[];
  type: 'unidad'; annualId: ID | ''; unitN: number; unitTitle: string; start: string; end: string; months: string; hours: number;
  proposito: string; oas: number[]; indicadores: Record<string, string[]>; indicadoresOrigen: Record<string, 'oficial' | 'propuesta'>;
  actitudes: string[]; previos: string; conceptuales: string; procedimentales: string; actitudinales: string; habilidades: string;
  actividades: Activity[]; recursos: string; estrategias: string; adecuaciones: string;
  evalDiagnostica: string; evalFormativa: string; evalSumativa: string; instrumentos: string; retroalimentacion: string; evidencias: string;
}

export interface ClassPlan {
  id: ID; n: number; date: string; minutes: number; oa: number; objetivo: string; contenidos: string; habilidades: string; indicadores: string;
  recursos: string; inicio: string; desarrollo: string; cierre: string; mInicio: number; mDesarrollo: number; mCierre: number;
  evalFormativa: string; retro: string; ticket: string; adecuaciones: string; evidencia: string;
  sumativa: boolean; done: boolean; obs: string;
}
export interface ClassesPlan extends PlanBase { type: 'clases'; unitPlanId: ID; minutes: number; classes: ClassPlan[] }

export type InstrumentKind = 'rubrica' | 'cotejo' | 'apreciacion' | 'autoevaluacion' | 'coevaluacion';
export interface Criterion { id: ID; oa: number; criterio: string; indicador: string; niveles: string[]; puntaje: number }
export interface InstrumentPlan extends PlanBase {
  type: 'instrumento'; unitPlanId: ID | ''; kind: InstrumentKind; producto: string; instruccionesEst: string;
  niveles: string[]; puntajes: number[]; criterios: Criterion[]; exigencia: number; notaMin: number; notaMax: number; notaAprob: number; conTabla: boolean;
}
export interface ProjectPhase { id: ID; nombre: string; inicio: string; fin: string; actividades: string; entregable: string; evaluacion: string }
export interface ProjectPlan extends PlanBase {
  type: 'proyecto'; alcance: 'semestral' | 'anual'; semestre: 1 | 2; nombre: string; preguntaGuia: string; producto: string; audiencia: string;
  justificacion: string; oas: number[]; interdisciplinario: string; fases: ProjectPhase[]; roles: string; recursos: string;
  evaluacion: string; difusion: string; adecuaciones: string;
}
export type Plan = AnnualPlan | UnitPlan | ClassesPlan | InstrumentPlan | ProjectPlan;

export interface Marca { title: string; page: number }
export interface TextoDoc {
  id: ID; ownerId: ID; title: string; kind: string; subject: string; levels: LevelKey[]; edicion: string; area: AreaKey | '';
  autor: string; unidadTematica: string; grupo: string; // documentos con el mismo grupo son versiones de un mismo texto
  fileName: string; sizeBytes: number; numPages: number; assetId: string; uploadedAt: number;
  indexedAt: number; status: 'sin-indexar' | 'indexando' | 'indexado' | 'error'; scanned: number[]; ocrDone: number[];
  offset: number; offsetAuto: boolean; // página impresa = página PDF − offset
  toc: Marca[]; unidades: Marca[]; lecturas: Marca[]; actividades: number[]; evaluaciones: number[]; conceptos: number[]; imagenes: number[];
  bookmarks: number[]; notes: { page: number; text: string; at: number }[];
}

export interface Resource {
  id: ID; ownerId: ID; shared: boolean; kind: string; title: string; url: string; description: string;
  levels: LevelKey[]; oas: string; contenido: string; habilidad: string; area: AreaKey | '';
}

export interface Settings {
  school: string; slep: string; region: string; department: string; headerTitle: string; headerSubtitle: string;
  letters: string[]; diffMap: { LEE: LevelKey[]; TL: LevelKey[] };
  curriculo: Partial<Record<ProgramKey, CurriculoOverride>>;
  logoLMB: string; logoSLEP: string; includeAnexo: boolean; classMinutes: number;
  templates: Record<TplKind, TemplateInfo>;
  templateFiles: Partial<Record<TplKind, string>>; // plantillas Word cargadas (base64)
  labelMap: Partial<Record<TplKind, Record<string, string>>>; // rótulo de la app → rótulo de la plantilla
}
export interface TemplateInfo { name: string; provisional: boolean; uploadedName: string; uploadedAt: number; orientation: 'landscape' | 'portrait'; detected?: string[] }

export interface AppState {
  version: 1;
  settings: Settings; teachers: Teacher[]; courses: Course[]; calendar: SchoolCalendar;
  plans: Plan[]; resources: Resource[]; textos: TextoDoc[];
  logro: Record<string, Record<string, number>>; // clave asignación → OA → % logro registrado
  currentTeacherId: ID;
}
