// Recuperación de información por páginas (BM25 simple): base del RAG que consulta solo las páginas pertinentes.
const STOP = new Set('a al algo algunas algunos ante antes como con contra cual cuando de del desde donde durante e el ella ellas ellos en entre era es esa esas ese eso esos esta estas este esto estos fue ha han hasta hay la las le les lo los mas más me mi mis muy ni no nos o os otra otro para pero poco por porque que qué se sea ser si sí sin sobre su sus también te tiene tu tus un una uno unos y ya considerando cuando sea pertinente través manera forma texto textos'.split(' '));
export const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export const tokens = (s: string) => norm(s).split(/[^a-zñ0-9]+/).filter(w => w.length > 2 && !STOP.has(w)).map(w => w.length > 5 ? w.replace(/(es|s)$/, '') : w);

export interface Hit { docId: string; page: number; score: number; snippet: string }
export function search(docs: { id: string; pages: string[] }[], query: string, k = 12): Hit[] {
  const q = Array.from(new Set(tokens(query))); if (!q.length) return [];
  const all: { docId: string; page: number; tf: Map<string, number>; len: number; text: string }[] = [];
  docs.forEach(d => d.pages.forEach((t, i) => { const tk = tokens(t); const tf = new Map<string, number>(); tk.forEach(w => tf.set(w, (tf.get(w) || 0) + 1)); all.push({ docId: d.id, page: i + 1, tf, len: tk.length, text: t }); }));
  const N = all.length || 1; const avg = all.reduce((x, p) => x + p.len, 0) / N || 1;
  const df = new Map<string, number>(); q.forEach(w => df.set(w, all.filter(p => p.tf.has(w)).length));
  const res = all.map(p => {
    let s = 0; q.forEach(w => { const f = p.tf.get(w) || 0; if (!f) return; const idf = Math.log(1 + (N - df.get(w)! + 0.5) / (df.get(w)! + 0.5)); s += idf * (f * 2.2) / (f + 1.2 * (0.25 + 0.75 * p.len / avg)); });
    return { docId: p.docId, page: p.page, score: s, snippet: snippet(p.text, q) };
  }).filter(r => r.score > 0).sort((a, b) => b.score - a.score);
  return res.slice(0, k);
}
export function snippet(text: string, q: string[], len = 220) {
  const n = norm(text); let at = -1;
  for (const w of q) { const i = n.indexOf(w); if (i >= 0 && (at < 0 || i < at)) at = i; }
  const s = Math.max(0, at - 70); return (s > 0 ? '…' : '') + text.slice(s, s + len).replace(/\s+/g, ' ').trim() + (s + len < text.length ? '…' : '');
}
/** ¿Aparece el texto (título, frase) en la página? Comparación sin tildes ni mayúsculas. */
export function verifica(pageText: string | undefined, frase: string) {
  if (!pageText || !frase) return false; const a = norm(pageText).replace(/\s+/g, ' '); const b = norm(frase).replace(/[«»"“”]/g, '').replace(/\s+/g, ' ').trim();
  return b.length > 3 && a.includes(b.slice(0, 60));
}
/** «12-15, 20» → [12,13,14,15,20] */
export function parseRange(s: string, max = 2000) {
  const out = new Set<number>();
  s.split(/[,;\s]+/).forEach(part => { const m = part.match(/^(\d+)(?:-(\d+))?$/); if (!m) return; const a = Number(m[1]), b = m[2] ? Number(m[2]) : a; for (let i = Math.min(a, b); i <= Math.min(Math.max(a, b), max); i++) out.add(i); });
  return Array.from(out).sort((a, b) => a - b);
}
export function formatRange(ps: number[]) {
  const s = [...ps].sort((a, b) => a - b); const out: string[] = []; let i = 0;
  while (i < s.length) { let j = i; while (j + 1 < s.length && s[j + 1] === s[j] + 1) j++; out.push(j > i ? `${s[i]}-${s[j]}` : `${s[i]}`); i = j + 1; }
  return out.join(', ');
}
