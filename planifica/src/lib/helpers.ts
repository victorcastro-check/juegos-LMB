import { PROGRAMS, levelLabel, programFor, subjectLabel, type SubjectKey } from '../data/curriculum';
import type { AppState, Assignment, ClassesPlan, Course, Plan, UnitPlan } from './types';
import { sessions, today } from './calendar';

export const courseLabel = (c?: Course) => c ? `${levelLabel(c.level)} ${c.letter}` : '—';
export const courseById = (s: AppState, id: string) => s.courses.find(c => c.id === id);
export const asgLabel = (s: AppState, a: Assignment) => `${courseLabel(courseById(s, a.courseId))} · ${subjectLabel(a.subject)}`;
export const asgKey = (courseId: string, subject: SubjectKey) => `${courseId}|${subject}`;
export const typeLabel = (t: Plan['type']) => ({ anual: 'Anual', unidad: 'Unidad', clases: 'Clase a clase', instrumento: 'Instrumento', proyecto: 'Proyecto' }[t]);

export function subjectsFor(s: AppState, level: Course['level']): SubjectKey[] {
  const out: SubjectKey[] = ['LL'];
  if (s.settings.diffMap.LEE.includes(level)) out.push('LEE');
  if (s.settings.diffMap.TL.includes(level)) out.push('TL');
  return out;
}

export interface CoverageRow { n: number; eje: string; text: string; planificado: boolean; trabajado: boolean; evaluado: boolean; logro?: number }
export function coverage(s: AppState, teacherId: string, courseId: string, subject: SubjectKey) {
  const course = courseById(s, courseId); if (!course) return null;
  const p = programFor(subject, course.level); const prog = PROGRAMS[p];
  const plans = s.plans.filter(x => x.teacherId === teacherId && x.courseId === courseId && x.subject === subject);
  const units = plans.filter(x => x.type === 'unidad') as UnitPlan[];
  const cls = plans.filter(x => x.type === 'clases') as ClassesPlan[];
  const planned = new Set([...units.flatMap(u => u.oas), ...plans.filter(x => x.type === 'proyecto').flatMap(x => (x as any).oas as number[])]);
  const all = cls.flatMap(c => c.classes);
  const worked = new Set(all.filter(c => c.done).map(c => c.oa));
  const evald = new Set<number>();
  all.filter(c => c.done && c.sumativa).forEach(c => { const u = units.find(x => cls.find(y => y.classes.includes(c))?.unitPlanId === x.id); (u ? u.oas : [c.oa]).forEach(n => evald.add(n)); });
  const logro = s.logro[asgKey(courseId, subject)] || {};
  const rows: CoverageRow[] = prog.oas.map(o => ({ n: o.n, eje: o.eje, text: o.text, planificado: planned.has(o.n), trabajado: worked.has(o.n), evaluado: evald.has(o.n), logro: logro[o.n] }));
  const minPlanned = all.reduce((x, c) => x + c.minutes, 0); const minDone = all.filter(c => c.done).reduce((x, c) => x + c.minutes, 0);
  const teacher = s.teachers.find(t => t.id === teacherId); const a = teacher?.assignments.find(x => x.courseId === courseId && x.subject === subject);
  const avail = sessions(s.calendar, a).reduce((x, y) => x + y.minutes, 0);
  const unitHours = units.reduce((x, u) => x + (u.hours || 0), 0) * 45;
  return {
    program: p, rows, units, cls,
    pct: { planificado: pc(rows.filter(r => r.planificado).length, rows.length), trabajado: pc(rows.filter(r => r.trabajado).length, rows.length), evaluado: pc(rows.filter(r => r.evaluado).length, rows.length) },
    horas: { planificadas: Math.round(minPlanned / 45), realizadas: Math.round(minDone / 45), disponibles: Math.round(avail / 45), unidades: Math.round(unitHours / 45) },
    unidades: units.map(u => { const c = cls.find(x => x.unitPlanId === u.id); const tot = c?.classes.length || 0; const d = c?.classes.filter(k => k.done).length || 0; return { u, tot, d, pct: pc(d, tot) }; }),
  };
}
const pc = (a: number, b: number) => b ? Math.round(a / b * 100) : 0;

export function proximasClases(s: AppState, teacherId: string, n = 6) {
  const t = today(); const out: { date: string; course: string; subject: string; title: string; planId?: string; classN?: number }[] = [];
  s.plans.filter(p => p.teacherId === teacherId && p.type === 'clases').forEach(p => {
    (p as ClassesPlan).classes.filter(c => !c.done && c.date && c.date >= t).forEach(c => out.push({ date: c.date, course: courseLabel(courseById(s, p.courseId)), subject: subjectLabel(p.subject), title: c.objetivo, planId: p.id, classN: c.n }));
  });
  if (out.length < n) {
    const teacher = s.teachers.find(x => x.id === teacherId);
    teacher?.assignments.forEach(a => sessions(s.calendar, a, t).slice(0, 4).forEach(ss => {
      if (!out.some(o => o.date === ss.date && o.course === courseLabel(courseById(s, a.courseId)))) out.push({ date: ss.date, course: courseLabel(courseById(s, a.courseId)), subject: subjectLabel(a.subject), title: 'Sin planificación clase a clase' });
    }));
  }
  return out.sort((a, b) => a.date.localeCompare(b.date)).slice(0, n);
}
