import type { AppState, Ficha, Settings, SchoolCalendar, Teacher } from './types';
import { LOGO_LMB_DOC, LOGO_SLEP_DOC } from '../data/logos';

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export const emptyFicha = (): Ficha => ({
  estudiantes: '', comprension: '', fluidez: '', escritura: '', oral: '', vocabulario: '', motivacion: '',
  intereses: '', fortalezas: '', dificultades: '', nee: '', pie: '', convivencia: '', asistencia: '', habitos: '', autonomia: '',
  tecnologia: '', contexto: '', diagnostico: '', simce: '', recursos: '', observaciones: '',
});

export const defaultSettings = (): Settings => ({
  school: 'Liceo Manuel Bulnes', slep: 'Servicio Local de Educación Pública Valle Diguillín', region: 'Región de Ñuble',
  department: 'Lengua y Literatura', headerTitle: 'LICEO MANUEL BULNES', headerSubtitle: 'UNIDAD TÉCNICO-PEDAGÓGICA',
  letters: ['A', 'B', 'C', 'D'], diffMap: { LEE: ['3m'], TL: ['4m'] }, curriculo: {},
  logoLMB: LOGO_LMB_DOC, logoSLEP: LOGO_SLEP_DOC, includeAnexo: true, classMinutes: 90,
  templates: {
    unidad: { name: 'Planificación por unidad (formato LMB)', provisional: false, uploadedName: 'PLANIFICACIÓN_DE_UNIDAD.docx', uploadedAt: Date.now(), orientation: 'landscape', detected: ['DEPARTAMENTO', 'ASIGNATURA', 'CURSO / NIVEL', 'DOCENTE(S)', 'N° UNIDAD', 'NOMBRE UNIDAD', 'MES(ES)', 'OA', 'INDICADORES DE EVALUACIÓN', 'ACTIVIDADES DE ENSEÑANZA-APRENDIZAJE', 'ESTRATEGIAS DE EVALUACIÓN', 'MATERIAL PEDAGÓGICO / DIDÁCTICO', 'LUGAR'] },
    anual: { name: 'Planificación anual (formato provisional)', provisional: true, uploadedName: '', uploadedAt: 0, orientation: 'landscape' },
    clase: { name: 'Planificación clase a clase (formato provisional)', provisional: true, uploadedName: '', uploadedAt: 0, orientation: 'portrait' },
    instrumento: { name: 'Instrumento de evaluación (formato provisional)', provisional: true, uploadedName: '', uploadedAt: 0, orientation: 'portrait' },
    proyecto: { name: 'Proyecto (formato provisional)', provisional: true, uploadedName: '', uploadedAt: 0, orientation: 'landscape' },
  },
  templateFiles: {}, labelMap: {},
});

// Calendario 2027, Región de Ñuble. Fechas de ingreso y receso de invierno según el Calendario Escolar 2027 del Mineduc
// difundido en noviembre de 2026. Feriados y término de año: referenciales, deben verificarse con la resolución de la SEREMI.
export const defaultCalendar = (): SchoolCalendar => ({
  year: 2027, start: '2027-03-03', end: '2027-12-03', sem1End: '2027-07-02', sem2Start: '2027-07-21',
  winterStart: '2027-07-05', winterEnd: '2027-07-16',
  holidays: [
    { date: '2027-03-26', name: 'Viernes Santo' }, { date: '2027-05-21', name: 'Día de las Glorias Navales' },
    { date: '2027-06-21', name: 'Día Nacional de los Pueblos Indígenas' }, { date: '2027-06-28', name: 'San Pedro y San Pablo' },
    { date: '2027-10-11', name: 'Encuentro de Dos Mundos' }, { date: '2027-11-01', name: 'Día de Todos los Santos' },
    { date: '2027-12-08', name: 'Inmaculada Concepción' },
  ],
  suspensions: [{ date: '2027-07-19', name: 'Jornada de planificación docente' }, { date: '2027-07-20', name: 'Jornada de planificación docente' }],
  events: [],
  verified: false,
  source: 'Calendario Escolar 2027 Mineduc (Ñuble): ingreso de estudiantes 3 de marzo; vacaciones de invierno 5 al 16 de julio; jornadas docentes 19 y 20 de julio; retorno 21 de julio. Término del año, fin de semestre y feriados: provisionales, verificar con la resolución de la SEREMI de Educación de Ñuble.',
});

const teacher = (name: string, admin = false): Teacher => ({ id: uid(), name, email: '', admin, assignments: [], horario: '', preferencias: [], notas: '' });

export const initialState = (): AppState => {
  const teachers = [teacher('Miriam Burgos'), teacher('Víctor Castro', true), teacher('Carmen Navarrete'), teacher('Luz Reyes')];
  return {
    version: 1, settings: defaultSettings(), teachers, courses: [], calendar: defaultCalendar(), plans: [], resources: [], textos: [], logro: {},
    currentTeacherId: '',
  };
};
