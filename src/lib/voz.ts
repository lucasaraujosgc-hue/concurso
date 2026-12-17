// Leitura em voz alta, com a voz em português que o aparelho tiver. Sem voz instalada, o botão nem aparece.
import { useEffect, useRef, useState } from 'react';
import { roman, type Path } from '../content/leis';

const synth = () => (typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null);
const voice = () => {
  const vs = synth()?.getVoices() ?? [];
  return vs.find((v) => /^pt[-_]BR/i.test(v.lang) && v.localService) ?? vs.find((v) => /^pt[-_]BR/i.test(v.lang)) ?? vs.find((v) => /^pt/i.test(v.lang)) ?? null;
};
/** Endereço falado: "Artigo 150, inciso 6, alínea a." */
export function spoken(p: Path): string {
  const last = p.match(/[§.][^.§]+/g)?.at(-1);
  if (!last) return `Artigo ${p}. `;
  if (last === '§u') return 'Parágrafo único. ';
  if (last[0] === '§') return `Parágrafo ${/^§\d$/.test(last) ? last.slice(1) + 'º' : last.slice(1)}. `;
  if (last === '.pena') return 'Pena: ';
  const n = last.slice(1);
  if (/^[a-z]/.test(n)) return `Alínea ${n}. `;
  const m = /^([IVXLCDM]+)(-[A-Z]+)?$/.exec(n);
  return m ? `Inciso ${roman(m[1])}${m[2] ?? ''}. ` : `Item ${n}. `;
}

export interface Voz {
  /** existe voz em português neste aparelho */
  on: boolean;
  /** posição que está sendo lida; null quando parado */
  at: number | null;
  play: (from: number) => void;
  stop: () => void;
}
export function useVoz(lines: string[]): Voz {
  const [on, setOn] = useState(() => !!voice());
  const [at, setAt] = useState<number | null>(null);
  const run = useRef(0);
  const ls = useRef(lines);
  ls.current = lines;
  useEffect(() => {
    const s = synth();
    if (!s) return;
    const f = () => setOn(!!voice());
    f();
    s.addEventListener?.('voiceschanged', f);
    return () => {
      s.removeEventListener?.('voiceschanged', f);
      run.current++;
      s.cancel();
    };
  }, []);
  const stop = () => {
    run.current++;
    synth()?.cancel();
    setAt(null);
  };
  const play = (from: number) => {
    const s = synth();
    const v = voice();
    if (!s || !v) return;
    s.cancel();
    const mine = ++run.current;
    const say = (i: number) => {
      if (mine !== run.current) return;
      if (i >= ls.current.length) return setAt(null);
      setAt(i);
      const u = new SpeechSynthesisUtterance(ls.current[i]);
      u.voice = v;
      u.lang = v.lang;
      u.rate = 1;
      u.onend = () => say(i + 1);
      u.onerror = (e) => e.error !== 'canceled' && e.error !== 'interrupted' && stop();
      s.speak(u);
    };
    say(from);
  };
  return { on, at, play, stop };
}
