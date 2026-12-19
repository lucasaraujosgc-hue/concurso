import { useState } from 'react';
import { bancaName } from '../content';
import type { Edital } from '../content/types';
import { br, diffDays, today } from '../lib/dates';
import { examDate, examState, examsByDate, examWeights, model, saveDate, saveSettings, settings, shared } from '../lib/engine';
import { toast } from '../lib/router';
import { Fundo, Vinheta } from './art';
import { Bar, Dialog, Icon, pct } from './ui';

/** Desenho e tinta de cada edital; os que vierem depois usam a cidade. */
const FACE: Record<string, [arte: string, tinta: string, da: string]> = { rfb: ['fed', 'verde', 'da'], 'sefaz-ba': ['ba', 'petroleo', 'da'] };
export const face = (id: string) => FACE[id] ?? ['mun', 'laranja', 'do'];
/** "da Receita Federal", "do Municipal" */
export const da = (e: Edital) => `${face(e.id)[2]} ${e.curto}`;
/** "na Receita Federal", "no Municipal" */
export const na = (e: Edital) => `n${face(e.id)[2].slice(1)} ${e.curto}`;

export const countdown = (date: string) => {
  const n = diffDays(today(), date);
  return n > 1 ? `faltam ${n} dias` : n === 1 ? 'é amanhã' : n === 0 ? 'é hoje' : 'data já passou';
};

/** O botão que mostra o edital priorizado e abre a escolha. */
export function Foco({ className }: { className: string }) {
  const [open, setOpen] = useState(false);
  const m = model();
  const e = m.exams[0];
  const more = m.exams.length - 1;
  const solo = examsByDate(m.s).length < 2;
  return (
    <>
      <button className={'foco ' + className} aria-haspopup="dialog" aria-label={solo ? `Prova: ${e.curto}. Ajustar a data` : `Edital priorizado: ${m.exams.map((x) => x.curto).join(' e ')}. Trocar`} onClick={() => setOpen(true)}>
        <Vinheta s={face(e.id)[0]} />
        <span className="grow">
          <b>
            {e.curto}
            {more > 0 && ` + ${more}`}
          </b>
          <small>{countdown(m.date)}</small>
        </span>
        <Icon n="troca" />
      </button>
      {open && <Escolha onClose={() => setOpen(false)} />}
    </>
  );
}

const lessonsOf = (es: Edital[]) => new Set(es.flatMap((e) => [...examWeights(e).keys()]));
const join = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} e ${xs.at(-1)}` : (xs[0] ?? ''));

/** Qual edital priorizar: um manda, outros podem somar, o resto fica de lado sem perder nada. */
export function Escolha({ onClose, first }: { onClose: () => void; first?: string }) {
  const m = model();
  const s = settings();
  const [main, setMain] = useState(first ?? s.focus[0]);
  const [plus, setPlus] = useState<string[]>(first && first !== s.focus[0] ? [] : s.focus.slice(1));
  const [date, setDate] = useState<Record<string, string>>({});
  const list = examsByDate(s);
  const chosen = list.filter((e) => e.id === main || plus.includes(e.id)).sort((a, b) => Number(b.id === main) - Number(a.id === main));
  const rest = list.filter((e) => !chosen.includes(e));
  const inside = lessonsOf(chosen);
  const out = [...lessonsOf(rest)].filter((id) => !inside.has(id)).length;
  const e = chosen[0];
  return (
    <Dialog label={list.length > 1 ? 'Qual edital priorizar' : 'Sua prova'} onClose={onClose} larga>
      <h2>{list.length > 1 ? 'Qual edital priorizar?' : 'Sua prova'}</h2>
      <p className="dim">
        {list.length > 1
          ? 'A trilha, o plano do dia, as revisões, o treino e os erros passam a seguir só ele. O progresso nas disciplinas em comum continua avançando em todos.'
          : 'A trilha, o plano do dia, as revisões, o treino e a lei seca seguem este edital. Se a data da prova mudar, ajuste aqui.'}
      </p>
      <div className="editais" role="radiogroup" aria-label="Edital principal">
        {list.map((x) => {
          const [arte, tinta] = face(x.id);
          const c = examState(x, m).all;
          const on = x.id === main;
          return (
            <button key={x.id} className={'edital-c ' + tinta} role="radio" aria-checked={on} onClick={() => (setMain(x.id), setPlus(plus.filter((p) => p !== x.id)))}>
              <span className="arte">
                <Fundo id={x.id} />
                <Vinheta s={arte} />
                {on && (
                  <svg className="visto" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M5 12.500 10 17.500 19.500 7" />
                  </svg>
                )}
              </span>
              <span className="texto">
                <b>{x.curto}</b>
                <span className="dim sm">
                  {bancaName(x.banca)}, {countdown(date[x.id] ?? examDate(x.id))}
                </span>
                <Bar v={c.cover} label={`${pct(c.cover)} do edital estudado`} />
                <span className="sm">{pct(c.cover)} já estudado</span>
              </span>
            </button>
          );
        })}
      </div>
      <div className="dois solto">
        <label className="campo">
          <span>Data da prova ({e.curto})</span>
          <input type="date" value={date[main] ?? examDate(main)} onChange={(ev) => ev.target.value && setDate({ ...date, [main]: ev.target.value })} />
        </label>
        {list.length > 1 && (
          <div className="campo" role="group" aria-label="Estudar junto">
            <span>Estudar junto, com peso menor</span>
            <div className="chips">
              {list
                .filter((x) => x.id !== main)
                .map((x) => (
                  <button key={x.id} className="chip" aria-pressed={plus.includes(x.id)} onClick={() => setPlus(plus.includes(x.id) ? plus.filter((p) => p !== x.id) : [...plus, x.id])}>
                    {x.curto}
                  </button>
                ))}
            </div>
          </div>
        )}
      </div>
      <p>
        {rest.length > 0 && (
          <>
            A trilha {chosen.length > 1 ? 'combinada' : da(e)} também cobre {join(rest.map((x) => `${pct(shared(x, chosen))} ${da(x)}`))}.{' '}
            {out > 0 && `Ficam de lado ${out} aulas que só caem ${rest.length > 1 ? 'nesses editais' : 'nesse edital'}: nada se perde, e elas voltam quando você mudar a escolha.`}
          </>
        )}
      </p>
      <div className="row wrap acoes">
        <button
          className="btn p"
          onClick={() => {
            saveSettings({ focus: chosen.map((x) => x.id) });
            for (const [id, d] of Object.entries(date)) saveDate(id, d);
            toast(list.length > 1 ? `Prioridade: ${join(chosen.map((x) => x.curto))}. Prova em ${br(date[main] ?? examDate(main))}.` : `Prova em ${br(date[main] ?? examDate(main))}.`);
            onClose();
          }}
        >
          {list.length > 1 ? `Priorizar ${join(chosen.map((x) => x.curto))}` : 'Salvar'}
        </button>
        <button className="btn g" onClick={onClose}>
          Cancelar
        </button>
      </div>
    </Dialog>
  );
}
