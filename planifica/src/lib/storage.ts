// Adaptador de almacenamiento.
// 1) Navegador (localStorage): siempre, como copia rápida y modo sin conexión.
// 2) Nube del artefacto (capacidad `db` de Claude): datos privados de cada docente que inicia sesión, sincronizados entre dispositivos.
//    En la versión independiente (PWA) este módulo es el punto de conexión con una base de datos propia (p. ej. Supabase/Firebase).
import type { AppState, Plan, Resource, TextoDoc } from './types';

const LS_KEY = 'planifica-lmb-v1';

declare global { interface Window { claude?: { use: (n: string) => Promise<any> } } }

export const hasClaude = () => typeof window !== 'undefined' && !!window.claude?.use;
export async function useCap(name: string): Promise<any | null> {
  if (!hasClaude()) return null;
  try { return await window.claude!.use(name); } catch { return null; }
}

export function loadLocal(): AppState | null {
  try { const s = localStorage.getItem(LS_KEY); return s ? JSON.parse(s) : null; } catch { return null; }
}
export function saveLocal(st: AppState) {
  try { localStorage.setItem(LS_KEY, JSON.stringify(st)); } catch { /* sin almacenamiento local */ }
}

type Docs = Record<string, any>;
function split(st: AppState): Docs {
  const { plans, resources, textos, ...core } = st;
  const docs: Docs = { core };
  (textos || []).forEach(t => { docs['tx_' + t.id] = t; });
  plans.forEach(p => { docs['plan_' + p.id] = p; });
  resources.forEach(r => { if (!r.shared) docs['res_' + r.id] = r; });
  return docs;
}

export class CloudStore {
  db: any; uid: string; last: Record<string, string> = {}; queue: Promise<void> = Promise.resolve();
  constructor(db: any, uid: string) { this.db = db; this.uid = uid; }
  col() { return this.db.collection('data/users/' + this.uid); }
  static async connect(): Promise<CloudStore | null> {
    const db = await useCap('db'); const user = await useCap('user');
    if (!db || !user) return null;
    try { const id = await user.id(); if (!id) return null; return new CloudStore(db, id); } catch { return null; }
  }
  /** Devuelve el estado guardado en la nube, o null si no hay datos (o si la respuesta viene solo de caché). */
  async load(): Promise<{ state: AppState | null; fresh: boolean }> {
    const snap = await this.col().get();
    const fresh = !snap.metadata?.fromCache;
    if (!snap.docs.length) return { state: null, fresh };
    let core: any = null; const plans: Plan[] = []; const resources: Resource[] = []; const textos: TextoDoc[] = [];
    snap.docs.forEach((d: any) => {
      const v = d.data(); const id = d.id as string;
      if (id.startsWith('pg_')) return; // índices de páginas: se leen aparte
      this.last[id] = JSON.stringify(v);
      if (id.startsWith('tx_')) textos.push(JSON.parse(JSON.stringify(v)));
      if (id === 'core') core = { ...v };
      else if (id.startsWith('plan_')) plans.push(JSON.parse(JSON.stringify(v)));
      else if (id.startsWith('res_')) resources.push(JSON.parse(JSON.stringify(v)));
    });
    if (!core) return { state: null, fresh };
    return { state: JSON.parse(JSON.stringify({ ...core, plans, resources, textos })), fresh };
  }
  /** Escribe solo los documentos que cambiaron y elimina los que ya no existen. */
  sync(st: AppState) {
    const docs = split(st);
    this.queue = this.queue.then(async () => {
      for (const [id, v] of Object.entries(docs)) {
        const s = JSON.stringify(v);
        if (this.last[id] === s) continue;
        await this.col().doc(id).set(JSON.parse(s)); this.last[id] = s;
      }
      for (const id of Object.keys(this.last)) {
        if (!(id in docs)) { await this.col().doc(id).delete(); delete this.last[id]; }
      }
    }).catch(e => { console.warn('Sincronización pendiente', e); });
    return this.queue;
  }
  // Índice de páginas de los textos escolares, en bloques de 40 páginas
  async putPages(docId: string, pages: string[]) {
    const n = Math.ceil(pages.length / 40);
    for (let i = 0; i < n; i++) await this.col().doc(`pg_${docId}_${i}`).set({ pages: pages.slice(i * 40, i * 40 + 40) });
  }
  async getPages(docId: string, numPages: number): Promise<string[] | null> {
    const n = Math.ceil(numPages / 40); const out: string[] = [];
    for (let i = 0; i < n; i++) { const s = await this.col().doc(`pg_${docId}_${i}`).get(); if (!s.exists) return null; out.push(...(s.data().pages || [])); }
    return out;
  }
  async delPages(docId: string, numPages: number) { for (let i = 0; i < Math.ceil(numPages / 40); i++) await this.col().doc(`pg_${docId}_${i}`).delete(); }
  // Biblioteca compartida entre docentes
  shared() { return this.db.collection('shared'); }
  async loadShared(): Promise<{ resources: Resource[]; plans: Plan[] }> {
    const snap = await this.shared().get();
    const resources: Resource[] = []; const plans: Plan[] = [];
    snap.docs.forEach((d: any) => { const v = JSON.parse(JSON.stringify(d.data())); if (d.id.startsWith('res_')) resources.push(v); else if (d.id.startsWith('plan_')) plans.push(v); });
    return { resources, plans };
  }
  async putShared(id: string, v: any) { await this.shared().doc(id).set(JSON.parse(JSON.stringify(v))); }
  async delShared(id: string) { await this.shared().doc(id).delete(); }
}

/** Guarda un archivo: usa la capacidad de descargas de Claude dentro del artefacto, o un enlace de descarga en la app independiente. */
export async function saveFile(filename: string, data: Blob | string): Promise<'saved' | 'declined' | 'error'> {
  const dl = await useCap('downloads');
  if (dl) {
    try { await dl.save({ filename, data }); return 'saved'; }
    catch (e: any) { return e?.code === 'declined' ? 'declined' : 'error'; }
  }
  if (hasClaude()) return 'error';
  const blob = typeof data === 'string' ? new Blob([data], { type: 'application/json' }) : data;
  const url = URL.createObjectURL(blob); const a = document.createElement('a');
  a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000); return 'saved';
}
