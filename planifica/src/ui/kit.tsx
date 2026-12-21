import React, { useEffect, useRef } from 'react';

export function Field({ label, children, hint, wide }: { label: string; children: React.ReactNode; hint?: string; wide?: boolean }) {
  return <label className={'field' + (wide ? ' wide' : '')}><span className="lbl">{label}</span>{children}{hint && <span className="hint">{hint}</span>}</label>;
}
export function Text({ value, onChange, placeholder, type = 'text', id }: { value: string | number; onChange: (v: string) => void; placeholder?: string; type?: string; id?: string }) {
  return <input id={id} type={type} value={value ?? ''} placeholder={placeholder} onChange={e => onChange(e.target.value)} />;
}
export function Area({ value, onChange, rows = 3, placeholder }: { value: string; onChange: (v: string) => void; rows?: number; placeholder?: string }) {
  const r = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { const el = r.current; if (el) { el.style.height = 'auto'; el.style.height = Math.min(600, el.scrollHeight + 2) + 'px'; } }, [value]);
  return <textarea ref={r} rows={rows} value={value ?? ''} placeholder={placeholder} onChange={e => onChange(e.target.value)} />;
}
export function Select<T extends string>({ value, onChange, options, empty }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[]; empty?: string }) {
  return <select value={value} onChange={e => onChange(e.target.value as T)}>{empty !== undefined && <option value="">{empty}</option>}{options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>;
}
export function Chips({ options, value, onChange }: { options: readonly string[]; value: string[]; onChange: (v: string[]) => void }) {
  return <div className="chips">{options.map(o => { const on = value.includes(o); return <button type="button" key={o} className={'chip' + (on ? ' on' : '')} aria-pressed={on} onClick={() => onChange(on ? value.filter(x => x !== o) : [...value, o])}>{o}</button>; })}</div>;
}
export function Card({ title, children, actions, className }: { title?: React.ReactNode; children: React.ReactNode; actions?: React.ReactNode; className?: string }) {
  return <section className={'card ' + (className || '')}>{(title || actions) && <header className="card-h">{title && <h3>{title}</h3>}<div className="row">{actions}</div></header>}{children}</section>;
}
export function Badge({ children, tone = 'blue' }: { children: React.ReactNode; tone?: 'blue' | 'yellow' | 'green' | 'grey' | 'red' }) { return <span className={'badge ' + tone}>{children}</span>; }
export function Empty({ children }: { children: React.ReactNode }) { return <div className="empty">{children}</div>; }
export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [onClose]);
  return <div className="modal-bg" onClick={onClose}><div className={'modal' + (wide ? ' wide' : '')} onClick={e => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={title}>
    <header className="modal-h"><h3>{title}</h3><button className="btn ghost icon" onClick={onClose} aria-label="Cerrar">✕</button></header>
    <div className="modal-b">{children}</div></div></div>;
}
export function Bar({ value, tone = 'blue', label }: { value: number; tone?: string; label?: string }) {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  return <div className="bar" title={label}><div className={'bar-f ' + tone} style={{ width: v + '%' }} /><span>{v}%</span></div>;
}
export const fmtDate = (t: number) => t ? new Date(t).toLocaleString('es-CL', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
