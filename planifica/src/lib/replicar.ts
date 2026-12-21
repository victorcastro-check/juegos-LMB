// Replica la planificación de un curso (anual, unidades, clases, instrumentos y proyectos) en cursos paralelos del mismo nivel.
// Mantiene OA, contenidos y actividades; recalcula adecuaciones según la ficha del curso de destino y las fechas según su horario.
import type { AppState, Plan, UnitPlan, ClassesPlan, AnnualPlan } from './types';
import type { SubjectKey } from '../data/curriculum';
import { adecuaciones, reprogramar } from './generator';
import { courseLabel } from './helpers';
import { uid } from './defaults';

export function replicar(s: AppState, teacherId: string, fromCourse: string, subject: SubjectKey, toCourse: string, tipos: Plan['type'][]): Plan[] {
  const src = s.plans.filter(p => p.teacherId === teacherId && p.courseId === fromCourse && p.subject === subject && tipos.includes(p.type));
  const target = s.courses.find(c => c.id === toCourse)!; const label = courseLabel(target);
  const srcLabel = courseLabel(s.courses.find(c => c.id === fromCourse));
  const ids = new Map<string, string>(); src.forEach(p => ids.set(p.id, uid()));
  const a = s.teachers.find(t => t.id === teacherId)?.assignments.find(x => x.courseId === toCourse && x.subject === subject);
  const ad = adecuaciones(target.ficha).map(x => '• ' + x).join('\n');
  return src.map(p => {
    const c: any = JSON.parse(JSON.stringify(p));
    c.id = ids.get(p.id); c.courseId = toCourse; c.history = []; c.createdAt = Date.now(); c.updatedAt = Date.now(); c.status = 'borrador'; c.shared = false;
    c.title = p.title.includes(srcLabel) ? p.title.replace(srcLabel, label) : `${p.title} · ${label}`;
    if (c.annualId) c.annualId = ids.get(c.annualId) || '';
    if (c.unitPlanId) c.unitPlanId = ids.get(c.unitPlanId) || '';
    if (p.type === 'unidad') (c as UnitPlan).adecuaciones = ad;
    if (p.type === 'anual') (c as AnnualPlan).diversificacion = ad;
    if (p.type === 'proyecto') c.adecuaciones = ad;
    if (p.type === 'clases') {
      const cp = c as ClassesPlan; cp.classes.forEach(k => { k.done = false; k.obs = ''; k.date = ''; });
      const u = src.find(x => x.id === (p as ClassesPlan).unitPlanId) as UnitPlan | undefined;
      const r = reprogramar(s, cp, a, u?.start || s.calendar.start); cp.classes = r.classes;
      const ads = adecuaciones(target.ficha).slice(0, 2).join(' '); cp.classes.forEach(k => { k.adecuaciones = ads; });
    }
    return c as Plan;
  });
}
