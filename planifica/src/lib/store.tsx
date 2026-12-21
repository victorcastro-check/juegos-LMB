import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { AppState, Plan, Resource, Teacher } from './types';
import { initialState } from './defaults';
import { CloudStore, loadLocal, saveLocal } from './storage';
import { applyOverrides } from '../data/curriculum';

type Mode = 'local' | 'nube' | 'conectando';
interface Ctx {
  state: AppState; update: (fn: (d: AppState) => void) => void; mode: Mode;
  teacher: Teacher | undefined;
  savePlan: (p: Plan, label?: string, snapshot?: boolean) => void; deletePlan: (id: string) => void;
  shared: { resources: Resource[]; plans: Plan[] }; publishShared: (kind: 'res' | 'plan', v: Resource | Plan, on: boolean) => Promise<void>;
  replaceAll: (s: AppState) => void; cloud: React.MutableRefObject<CloudStore | null>;
  toast: (msg: string) => void; ask: (q: string, ok?: string) => Promise<boolean>;
}
const C = createContext<Ctx>(null as any);
export const useStore = () => useContext(C);

function migrate(s: any): AppState {
  const base = initialState();
  return { ...base, ...s, textos: s.textos || [], settings: { ...base.settings, ...(s.settings || {}), templates: { ...base.settings.templates, ...(s.settings?.templates || {}) } }, calendar: { ...base.calendar, ...(s.calendar || {}) } };
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(() => { const l = loadLocal(); return l ? migrate(l) : initialState(); });
  const [mode, setMode] = useState<Mode>('conectando');
  const [shared, setShared] = useState<{ resources: Resource[]; plans: Plan[] }>({ resources: [], plans: [] });
  const cloud = useRef<CloudStore | null>(null);
  const ready = useRef(false);
  const [toasts, setToasts] = useState<{ id: number; msg: string }[]>([]);
  const [dialog, setDialog] = useState<{ q: string; ok: string; res: (v: boolean) => void } | null>(null);

  const toast = useCallback((msg: string) => {
    const id = Date.now() + Math.random(); setToasts(t => [...t.slice(-2), { id, msg }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3000);
  }, []);
  const ask = useCallback((q: string, ok = 'Confirmar') => new Promise<boolean>(res => setDialog({ q, ok, res })), []);

  useEffect(() => {
    let alive = true;
    const timer = setTimeout(() => { if (alive && !cloud.current) { setMode('local'); ready.current = true; } }, 10000);
    (async () => {
      const cs = await CloudStore.connect();
      if (!alive) return;
      if (!cs) { clearTimeout(timer); setMode('local'); ready.current = true; return; }
      try {
        const { state: remote, fresh } = await cs.load();
        clearTimeout(timer);
        cloud.current = cs;
        if (remote) setState(migrate(remote));
        else if (fresh) { const l = loadLocal(); if (l && (l.plans?.length || l.courses?.length)) await cs.sync(migrate(l)); }
        setMode('nube');
        cs.loadShared().then(setShared).catch(() => {});
      } catch { clearTimeout(timer); setMode('local'); }
      ready.current = true;
    })();
    return () => { alive = false; clearTimeout(timer); };
  }, []);

  // Persistencia: local inmediata y nube con breve espera
  useEffect(() => {
    saveLocal(state);
    if (!ready.current || !cloud.current) return;
    const t = setTimeout(() => cloud.current?.sync(state), 900);
    return () => clearTimeout(t);
  }, [state]);

  const update = useCallback((fn: (d: AppState) => void) => {
    setState(prev => { const d: AppState = JSON.parse(JSON.stringify(prev)); fn(d); return d; });
  }, []);

  const savePlan = useCallback((p: Plan, label = 'Guardado', snapshot = true) => {
    update(d => {
      const i = d.plans.findIndex(x => x.id === p.id);
      const next: Plan = JSON.parse(JSON.stringify(p)); next.updatedAt = Date.now();
      if (i >= 0) {
        const prev = d.plans[i]; const { history, ...prevData } = prev as any;
        const snap = JSON.stringify(prevData);
        const { history: _h, ...nextData } = next as any;
        if (snapshot && snap !== JSON.stringify({ ...nextData, updatedAt: prev.updatedAt })) {
          next.history = [{ at: prev.updatedAt, label, data: snap }, ...(prev.history || [])].slice(0, 12);
        } else next.history = prev.history || [];
        d.plans[i] = next;
      } else { next.history = next.history || []; d.plans.unshift(next); }
    });
  }, [update]);

  const deletePlan = useCallback((id: string) => update(d => { d.plans = d.plans.filter(p => p.id !== id); }), [update]);

  const publishShared = useCallback(async (kind: 'res' | 'plan', v: Resource | Plan, on: boolean) => {
    const cs = cloud.current; if (!cs) return;
    const id = kind + '_' + v.id;
    try {
      if (on) await cs.putShared(id, { ...v, history: undefined }); else await cs.delShared(id);
      setShared(await cs.loadShared());
    } catch { toast('No fue posible actualizar la biblioteca compartida.'); }
  }, [toast]);

  const replaceAll = useCallback((s: AppState) => setState(migrate(s)), []);
  applyOverrides(state.settings.curriculo || {});
  const teacher = state.teachers.find(t => t.id === state.currentTeacherId);

  return (
    <C.Provider value={{ state, update, mode, teacher, savePlan, deletePlan, shared, publishShared, replaceAll, toast, ask, cloud }}>
      {children}
      <div className="toasts" role="status">{toasts.map(t => <div key={t.id} className="toast">{t.msg}</div>)}</div>
      {dialog && (
        <div className="modal-bg" onClick={() => { dialog.res(false); setDialog(null); }}>
          <div className="modal small" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true">
            <p style={{ whiteSpace: 'pre-line' }}>{dialog.q}</p>
            <div className="row end">
              <button className="btn ghost" onClick={() => { dialog.res(false); setDialog(null); }}>Cancelar</button>
              <button className="btn primary" autoFocus onClick={() => { dialog.res(true); setDialog(null); }}>{dialog.ok}</button>
            </div>
          </div>
        </div>
      )}
    </C.Provider>
  );
}
