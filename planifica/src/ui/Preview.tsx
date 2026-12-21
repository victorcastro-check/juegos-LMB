import React, { useState } from 'react';
import type { DocModel } from '../export/model';
import { buildDocx } from '../export/docx';
import { buildPdf } from '../export/pdf';
import { saveFile } from '../lib/storage';
import { useStore } from '../lib/store';
import { Modal } from './kit';

export function DocView({ m }: { m: DocModel }) {
  return (
    <div className={'page ' + m.orientation}>
      <div className="page-h">
        <img src={m.header.logoLeft} alt="Logo SLEP Valle Diguillín" className="lg-l" />
        <div><b>{m.header.title}</b><br /><b className="sub">{m.header.subtitle}</b>{m.provisional && <><br /><i className="prov">Formato provisional editable</i></>}</div>
        <img src={m.header.logoRight} alt="Logo Liceo Manuel Bulnes" className="lg-r" />
      </div>
      {m.blocks.map((b, i) => {
        if (b.k === 'heading') return <h4 key={i} className="doc-h">{b.text}</h4>;
        if (b.k === 'note') return <p key={i} className="doc-note">{b.text}</p>;
        if (b.k === 'pagebreak') return <hr key={i} className="doc-pb" />;
        if (b.k === 'text') return <table key={i} className="doc-t"><tbody>{b.label && <tr><th>{b.label}</th></tr>}<tr><td>{b.text}</td></tr></tbody></table>;
        if (b.k === 'kv') return <table key={i} className="doc-t"><tbody>{b.rows.map(([l, v], j) => <tr key={j}><th style={{ width: (b.labelWidth ?? 20) + '%' }}>{l}</th><td>{v}</td></tr>)}</tbody></table>;
        return <table key={i} className="doc-t"><thead><tr>{b.headers.map((h, j) => <th key={j} style={{ width: b.widths[j] + '%' }}>{h}</th>)}</tr></thead><tbody>{b.rows.map((r, j) => <tr key={j}>{r.map((v, k) => <td key={k}>{v}</td>)}</tr>)}</tbody></table>;
      })}
    </div>
  );
}

export function useExport() {
  const { toast } = useStore();
  const [busy, setBusy] = useState('');
  const run = async (m: DocModel, kind: 'docx' | 'pdf') => {
    setBusy(kind);
    try {
      const blob = kind === 'docx' ? await buildDocx(m) : await buildPdf(m);
      const r = await saveFile(`${m.filename}.${kind}`, blob);
      toast(r === 'saved' ? `Archivo ${kind === 'docx' ? 'Word' : 'PDF'} listo: ${m.filename}.${kind}` : r === 'declined' ? 'Descarga cancelada.' : 'No fue posible descargar en esta vista. Abre la app en el navegador.');
    } catch (e: any) { toast('Error al generar el documento: ' + (e?.message || e)); }
    setBusy('');
  };
  return { busy, run };
}

export function PreviewModal({ m, onClose }: { m: DocModel; onClose: () => void }) {
  const { busy, run } = useExport();
  return (
    <Modal title={'Vista previa · ' + m.title} onClose={onClose} wide>
      <div className="row sticky-actions">
        <button className="btn primary" disabled={!!busy} onClick={() => run(m, 'docx')}>{busy === 'docx' ? 'Generando Word…' : 'Descargar Word (.docx)'}</button>
        <button className="btn" disabled={!!busy} onClick={() => run(m, 'pdf')}>{busy === 'pdf' ? 'Generando PDF…' : 'Descargar PDF'}</button>
        <span className="muted small">Carta {m.orientation === 'landscape' ? 'horizontal' : 'vertical'} · Calibri 11 en Word · encabezado con logos en cada página</span>
      </div>
      <div className="preview-wrap"><DocView m={m} /></div>
    </Modal>
  );
}
