import { useEffect, useRef } from 'react';
import { count } from './engine';
import type { Act } from './plan';
import { patch, get } from './store';

/**
 * Conta o tempo de estudo só com a tela visível e com algum uso nos últimos 3 minutos,
 * e o reparte por tipo de atividade e por disciplina. `at` diz onde você está agora.
 */
export function useClock(act: Act, at: () => { lesson?: string; s?: string }) {
  const here = useRef(at);
  here.current = at;
  useEffect(() => {
    let last = Date.now();
    let mark = Date.now();
    let acc = 0;
    const by = new Map<string, number>();
    const touch = () => {
      last = Date.now();
    };
    const save = () => {
      if (acc < 5) return;
      const s = Math.round(acc);
      acc = 0;
      count({ sec: s, [act]: s }, by);
      by.clear();
      const { lesson } = here.current();
      if (lesson) patch(`les:${lesson}`, { sec: (get(`les:${lesson}`)?.sec ?? 0) + s });
    };
    const tick = () => {
      const now = Date.now();
      if (document.visibilityState === 'visible' && now - last < 180_000) {
        const d = Math.min(20, (now - mark) / 1000);
        const { s } = here.current();
        acc += d;
        if (s) by.set(s, (by.get(s) ?? 0) + d);
      }
      mark = now;
      if (acc >= 60) save();
    };
    const t = window.setInterval(tick, 10_000);
    const evs = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchmove'] as const;
    evs.forEach((e) => window.addEventListener(e, touch, { passive: true }));
    const hide = () => {
      tick();
      save();
    };
    document.addEventListener('visibilitychange', hide);
    return () => {
      hide();
      clearInterval(t);
      evs.forEach((e) => window.removeEventListener(e, touch));
      document.removeEventListener('visibilitychange', hide);
    };
  }, [act]);
}
