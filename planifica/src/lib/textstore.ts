// Almacenamiento de los PDF y de su índice de páginas.
// PDF: IndexedDB de este navegador y, si pesa ≤ 32 MB y la cuenta lo permite, también como archivo del artefacto (sincroniza entre dispositivos).
// Índice de texto por página: IndexedDB y nube (bloques de 40 páginas).
import { useCap } from './storage';
import type { CloudStore } from './storage';

const DB = 'planifica-lmb-textos';
function idb(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    try { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => { r.result.createObjectStore('pdf'); r.result.createObjectStore('pages'); }; r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); }
  });
}
async function put(store: string, key: string, v: any) { try { const d = await idb(); await new Promise((res, rej) => { const t = d.transaction(store, 'readwrite'); t.objectStore(store).put(v, key); t.oncomplete = () => res(null); t.onerror = () => rej(t.error); }); } catch { /* sin IndexedDB */ } }
async function get<T>(store: string, key: string): Promise<T | null> { try { const d = await idb(); return await new Promise(res => { const r = d.transaction(store).objectStore(store).get(key); r.onsuccess = () => res((r.result as T) ?? null); r.onerror = () => res(null); }); } catch { return null; } }
async function del(store: string, key: string) { try { const d = await idb(); d.transaction(store, 'readwrite').objectStore(store).delete(key); } catch { /* nada */ } }

const pageCache = new Map<string, string[]>();
export async function savePdf(id: string, blob: Blob) { await put('pdf', id, blob); }
export async function loadPdf(id: string, assetId?: string): Promise<Blob | null> {
  const local = await get<Blob>('pdf', id); if (local) return local;
  if (assetId) { try { const r = await fetch('/_blob/' + assetId); if (r.ok) { const b = await r.blob(); await put('pdf', id, b); return b; } } catch { /* sin acceso */ } }
  return null;
}
export async function uploadAsset(blob: Blob): Promise<string> {
  if (blob.size > 32 * 1024 * 1024) return '';
  const assets = await useCap('assets'); if (!assets) return '';
  try { const r = await assets.upload(blob, { type: 'application/pdf' }); return r.id as string; } catch { return ''; }
}
export async function deleteAsset(id: string) { const assets = await useCap('assets'); if (assets && id) { try { await assets.delete(id); } catch { /* ya no existe */ } } }

export async function savePages(id: string, pages: string[], cloud: CloudStore | null) {
  pageCache.set(id, pages); await put('pages', id, pages);
  if (cloud) { try { await cloud.putPages(id, pages); } catch { /* se reintenta al reindexar */ } }
}
export async function loadPages(id: string, numPages: number, cloud: CloudStore | null): Promise<string[] | null> {
  if (pageCache.has(id)) return pageCache.get(id)!;
  let p = await get<string[]>('pages', id);
  if (!p && cloud) { try { p = await cloud.getPages(id, numPages); if (p) await put('pages', id, p); } catch { p = null; } }
  if (p) pageCache.set(id, p); return p;
}
export async function removeTexto(id: string, numPages: number, assetId: string, cloud: CloudStore | null) {
  pageCache.delete(id); await del('pdf', id); await del('pages', id);
  if (cloud) { try { await cloud.delPages(id, numPages); } catch { /* nada */ } }
  if (assetId) await deleteAsset(assetId);
}
