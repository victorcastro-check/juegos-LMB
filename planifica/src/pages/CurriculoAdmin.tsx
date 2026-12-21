import React, { useState } from 'react';
import { useStore } from '../lib/store';
import { PROGRAMS, SOURCES, baseOas, baseSource, type OA, type ProgramKey } from '../data/curriculum';
import { Area, Badge, Bar, Card, Field, Modal, Select, Text, fmtDate } from '../ui/kit';
import { extractAll, openPdf } from '../lib/pdf';
import { comparar, parsearOAs } from '../lib/curriculoParser';

const KEYS: { key: ProgramKey; label: string }[] = [
  { key: '7b', label: 'Lengua y Literatura 7° básico' }, { key: '8b', label: 'Lengua y Literatura 8° básico' }, { key: '1m', label: 'Lengua y Literatura 1° medio' },
  { key: '2m', label: 'Lengua y Literatura 2° medio' }, { key: '3m', label: 'Lengua y Literatura 3° medio' }, { key: '4m', label: 'Lengua y Literatura 4° medio' },
  { key: 'lee', label: 'Lectura y Escritura Especializadas' }, { key: 'tl', label: 'Taller de Literatura' },
];

/** Actualización de la base curricular: cargar programa oficial → extraer OA → validar → aplicar. */
export function CurriculoAdmin() {
  const { state, update, teacher, toast, ask } = useStore();
  const [k, setK] = useState<ProgramKey>('1m');
  const [prog, setProg] = useState<number | null>(null);
  const [draft, setDraft] = useState<{ oas: OA[]; avisos: string[]; fileName: string; doc: string; version: string } | null>(null);
  const ov = state.settings.curriculo?.[k];
  const cargar = async (f: File) => {
    setProg(0);
    try {
      const pdf = await openPdf(await f.arrayBuffer());
      const ex = await extractAll(pdf, (i, n) => setProg(i / n * 100));
      const r = parsearOAs(ex.pages);
      setDraft({ oas: r.oas, avisos: r.avisos, fileName: f.name, doc: baseSource(k).doc, version: `MINEDUC, versión cargada el ${new Date().toLocaleDateString('es-CL')}` });
      if (!r.oas.length) toast('No se reconocieron OA en el PDF.');
    } catch (e: any) { toast('No se pudo leer el PDF: ' + (e?.message || e)); }
    setProg(null);
  };
  const editar = () => setDraft({ oas: JSON.parse(JSON.stringify(PROGRAMS[k].oas)), avisos: [], fileName: ov?.fileName || '', doc: SOURCES[k].doc, version: SOURCES[k].version });
  const cmp = draft ? comparar(PROGRAMS[k].oas, draft.oas) : null;
  const unidadesAfectadas = cmp ? PROGRAMS[k].units.filter(u => u.oas.some(n => cmp.eliminados.includes(n))) : [];
  const aplicar = async () => {
    if (!draft || !cmp) return;
    const msg = `Se aplicará la nueva versión de ${KEYS.find(x => x.key === k)!.label}:\n${cmp.iguales.length} OA sin cambios, ${cmp.cambiados.length} modificados, ${cmp.nuevos.length} nuevos y ${cmp.eliminados.length} eliminados.${unidadesAfectadas.length ? `\nUnidades del programa que mencionan OA eliminados: ${unidadesAfectadas.map(u => u.n).join(', ')}.` : ''}\nLas planificaciones ya guardadas no cambian, pero mostrarán el texto nuevo de cada OA.`;
    if (!(await ask(msg, 'Aplicar versión validada'))) return;
    update(d => { d.settings.curriculo = { ...(d.settings.curriculo || {}), [k]: { oas: draft.oas, doc: draft.doc, version: draft.version, appliedAt: Date.now(), by: teacher!.name, fileName: draft.fileName } }; });
    setDraft(null); toast('Base curricular actualizada.');
  };
  return (
    <Card title="Base curricular">
      <p className="small">La app incluye los OA de los programas oficiales cargados el 21/12/2026. Cuando el MINEDUC publique una nueva versión, carga aquí el PDF del programa: la app extrae los OA, muestra los cambios y solo los aplica después de que los valides.</p>
      <div className="row wrap">
        <Select value={k} onChange={v => { setK(v); setDraft(null); }} options={KEYS.map(x => ({ value: x.key, label: x.label }))} />
        {ov ? <Badge tone="yellow">Versión actualizada · {fmtDate(ov.appliedAt)} · {ov.by}</Badge> : <Badge tone="green">Base oficial incluida</Badge>}
      </div>
      <p className="muted small">{SOURCES[k].doc} · {SOURCES[k].version} · {PROGRAMS[k].oas.length} OA</p>
      <div className="row wrap">
        <label className="btn sm primary">Cargar programa oficial (PDF)<input type="file" accept="application/pdf" hidden onChange={e => e.target.files?.[0] && cargar(e.target.files[0])} /></label>
        <button className="btn sm" onClick={editar}>Corregir OA manualmente</button>
        {ov && <button className="btn ghost sm" onClick={async () => { if (await ask('¿Volver a la base oficial incluida en la app para este programa?', 'Restaurar')) update(d => { delete d.settings.curriculo[k]; }); }}>Restaurar base incluida</button>}
      </div>
      {prog !== null && <Bar value={prog} label="Leyendo PDF" />}
      {draft && <Modal title={`Validar OA · ${KEYS.find(x => x.key === k)!.label}`} onClose={() => setDraft(null)} wide>
        <div className="stack">
          {draft.avisos.length > 0 && <ul className="warn small">{draft.avisos.map((a, i) => <li key={i}>{a}</li>)}</ul>}
          {cmp && <div className="row wrap"><Badge tone="green">{cmp.iguales.length} sin cambios</Badge><Badge tone="yellow">{cmp.cambiados.length} modificados</Badge><Badge tone="blue">{cmp.nuevos.length} nuevos</Badge><Badge tone="red">{cmp.eliminados.length} eliminados</Badge>{draft.fileName && <span className="muted small">Archivo: {draft.fileName}</span>}</div>}
          <div className="form-grid">
            <Field label="Documento fuente" wide><Text value={draft.doc} onChange={v => setDraft({ ...draft, doc: v })} /></Field>
            <Field label="Versión curricular" wide><Text value={draft.version} onChange={v => setDraft({ ...draft, version: v })} /></Field>
          </div>
          {draft.oas.map((o, i) => {
            const st = cmp?.cambiados.includes(o.n) ? 'yellow' : cmp?.nuevos.includes(o.n) ? 'blue' : 'green';
            const old = PROGRAMS[k].oas.find(x => x.n === o.n);
            return (
              <div key={o.n} className={'oa-val ' + st}>
                <div className="row wrap"><b>OA {o.n}</b><Text value={o.eje} onChange={v => { const n = [...draft.oas]; n[i] = { ...o, eje: v }; setDraft({ ...draft, oas: n }); }} placeholder="Eje" />
                  <Badge tone={st as any}>{st === 'green' ? 'Sin cambios' : st === 'blue' ? 'Nuevo' : 'Modificado'}</Badge>
                  <button className="btn ghost xs danger" onClick={() => setDraft({ ...draft, oas: draft.oas.filter((_, j) => j !== i).map((x, j) => ({ ...x, n: j + 1 })) })}>Quitar</button></div>
                <Area value={o.text} onChange={v => { const n = [...draft.oas]; n[i] = { ...o, text: v }; setDraft({ ...draft, oas: n }); }} rows={2} />
                <Area value={o.items.join('\n')} onChange={v => { const n = [...draft.oas]; n[i] = { ...o, items: v.split('\n').filter(x => x.trim()) }; setDraft({ ...draft, oas: n }); }} rows={Math.min(6, o.items.length + 1)} placeholder="Viñetas del OA (una por línea)" />
                {st === 'yellow' && old && <details><summary className="small">Ver texto anterior</summary><p className="small muted">{old.text} {old.items.join(' · ')}</p></details>}
              </div>);
          })}
          {cmp && cmp.eliminados.length > 0 && <p className="warn small">OA que ya no aparecen: {cmp.eliminados.map(n => 'OA ' + n).join(', ')}.</p>}
          <div className="row end"><button className="btn" onClick={() => setDraft({ ...draft, oas: [...draft.oas, { n: draft.oas.length + 1, eje: '', text: '', items: [] }] })}>+ OA</button>
            <button className="btn primary" disabled={!draft.oas.length || draft.oas.some(o => !o.text.trim())} onClick={aplicar}>Aplicar versión validada</button></div>
        </div>
      </Modal>}
    </Card>
  );
}
