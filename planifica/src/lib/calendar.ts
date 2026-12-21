import type { Assignment, SchoolCalendar } from './types';

export const DAYS = ['', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];
export const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

export const parseD = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
export const fmtISO = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const today = () => fmtISO(new Date());
export const fmtLong = (s: string) => { if (!s) return ''; const d = parseD(s); return `${DAYS[d.getDay()] || (d.getDay() === 6 ? 'Sábado' : 'Domingo')} ${d.getDate()} de ${MONTHS[d.getMonth()]}`; };
export const fmtShort = (s: string) => { if (!s) return ''; const d = parseD(s); return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`; };

export function isSchoolDay(cal: SchoolCalendar, iso: string) {
  const d = parseD(iso); const wd = d.getDay();
  if (wd === 0 || wd === 6) return false;
  if (iso < cal.start || iso > cal.end) return false;
  if (cal.winterStart && iso >= cal.winterStart && iso <= cal.winterEnd) return false;
  if (cal.holidays.some(h => h.date === iso)) return false;
  if (cal.suspensions.some(h => h.date === iso)) return false;
  return true;
}

export interface Session { date: string; minutes: number }
/** Sesiones de clase disponibles de una asignación entre dos fechas, según su horario semanal. */
export function sessions(cal: SchoolCalendar, a: Assignment | undefined, from = cal.start, to = cal.end): Session[] {
  if (!a || !a.schedule.length) return [];
  const out: Session[] = []; const d = parseD(from < cal.start ? cal.start : from); const end = to > cal.end ? cal.end : to;
  for (let i = 0; i < 400; i++) {
    const iso = fmtISO(d); if (iso > end) break;
    if (isSchoolDay(cal, iso)) a.schedule.filter(s => s.day === d.getDay()).forEach(s => out.push({ date: iso, minutes: s.minutes }));
    d.setDate(d.getDate() + 1);
  }
  return out;
}

export function effectiveWeeks(cal: SchoolCalendar) {
  let days = 0; const d = parseD(cal.start);
  for (let i = 0; i < 400; i++) { const iso = fmtISO(d); if (iso > cal.end) break; if (isSchoolDay(cal, iso)) days++; d.setDate(d.getDate() + 1); }
  return Math.round(days / 5);
}

/** Meses lectivos entre dos fechas, como texto. */
export function monthsBetween(a: string, b: string) {
  if (!a || !b) return '';
  const s = parseD(a), e = parseD(b); const out: string[] = []; const d = new Date(s.getFullYear(), s.getMonth(), 1);
  while (d <= e && out.length < 12) { out.push(MONTHS[d.getMonth()]); d.setMonth(d.getMonth() + 1); }
  return out.map((m, i) => i === 0 ? m[0].toUpperCase() + m.slice(1) : m).join(' - ');
}

/** Distribuye un tramo de fechas en n segmentos proporcionales a pesos (horas). */
export function splitRange(cal: SchoolCalendar, a: Assignment | undefined, weights: number[]) {
  const ses = sessions(cal, a);
  const days = ses.length ? ses.map(s => s.date) : schoolDays(cal);
  const total = weights.reduce((x, y) => x + y, 0) || 1; let acc = 0;
  return weights.map(w => {
    const i0 = Math.min(days.length - 1, Math.round(acc / total * days.length)); acc += w;
    const i1 = Math.max(i0, Math.min(days.length - 1, Math.round(acc / total * days.length) - 1));
    return { start: days[i0] || cal.start, end: days[i1] || cal.end };
  });
}
export function schoolDays(cal: SchoolCalendar) {
  const out: string[] = []; const d = parseD(cal.start);
  for (let i = 0; i < 400; i++) { const iso = fmtISO(d); if (iso > cal.end) break; if (isSchoolDay(cal, iso)) out.push(iso); d.setDate(d.getDate() + 1); }
  return out;
}
