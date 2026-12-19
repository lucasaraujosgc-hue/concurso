import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { InkBoard, INKS, PEN_W, type InkDoc, type Tool } from '../lib/ink';
import { settings } from '../lib/engine';
import { put, readInk } from '../lib/store';
import { Icon } from './ui';

// ---------- ferramenta em uso (compartilhada por todas as páginas abertas) ----------
let tool: Tool & { any: boolean; pen: boolean } = { k: 'pen', pc: 0, mc: 0, w: 1, any: false, pen: false };
try {
  tool = { ...tool, ...JSON.parse(localStorage.getItem('tf.tool') ?? '{}'), any: false };
} catch {
  /* padrão */
}
const toolSubs = new Set<() => void>();
function setTool(p: Partial<typeof tool>) {
  tool = { ...tool, ...p };
  localStorage.setItem('tf.tool', JSON.stringify(tool));
  toolSubs.forEach((f) => f());
}
function useTool() {
  const [, set] = useState(0);
  useEffect(() => {
    const f = () => set((x) => x + 1);
    toolSubs.add(f);
    return () => {
      toolSubs.delete(f);
    };
  }, []);
  return tool;
}

/** tipografia atual das aulas: muda junto com as medidas de `.txt` em styles.css */
const FACE = 2;
const boards = new Set<InkBoard>();
let lastBoard: InkBoard | null = null;
const target = () => (lastBoard && boards.has(lastBoard) ? lastBoard : [...boards][0]);

/** Barra da caneta: vale para a aula, o caderno e o rascunho. */
export function InkBar() {
  const t = useTool();
  const [open, setOpen] = useState<'pen' | 'mark' | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const ink = INKS[settings().theme];
  useEffect(() => {
    if (!open) return;
    const f = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(null);
    document.addEventListener('pointerdown', f, true);
    return () => document.removeEventListener('pointerdown', f, true);
  }, [open]);
  const choose = (k: 'pen' | 'mark') => {
    setOpen(t.k === k && open !== k ? k : null);
    setTool({ k });
  };
  const b = (k: Tool['k'], label: string, icon: string, color?: string) => (
    <button className="ico" aria-pressed={t.k === k} aria-label={label} title={label} onClick={() => (k === 'erase' ? (setTool({ k }), setOpen(null)) : choose(k))} style={color ? { color } : undefined}>
      <Icon n={icon} />
    </button>
  );
  return (
    <div className="tintas" ref={ref} style={{ position: 'relative' }}>
      {b('pen', 'Caneta (toque de novo para cor e espessura)', 'caneta', ink.pen[t.pc])}
      {b('mark', 'Marca-texto (toque de novo para a cor)', 'marca')}
      {b('erase', 'Borracha', 'borracha')}
      <button className="ico" aria-label="Desfazer" title="Desfazer" onClick={() => target()?.undo()}>
        <Icon n="desfaz" />
      </button>
      <button className="ico so-largo" aria-label="Refazer" title="Refazer" onClick={() => target()?.redo()}>
        <Icon n="refaz" />
      </button>
      <button className="ico" aria-pressed={t.any} aria-label="Escrever com o dedo ou o mouse" title="Escrever com o dedo ou o mouse" onClick={() => setTool({ any: !t.any })}>
        <Icon n="mao" />
      </button>
      {open && (
        <div className="pop" style={{ left: open === 'pen' ? 0 : 46 }}>
          {ink[open].map((c, i) => (
            <button key={c} className="bola" aria-pressed={(open === 'pen' ? t.pc : t.mc) === i} aria-label={`Cor ${i + 1}`} onClick={() => setTool(open === 'pen' ? { pc: i } : { mc: i })}>
              <i style={{ ['--k' as string]: c }} />
            </button>
          ))}
          {open === 'pen' &&
            PEN_W.map((w, i) => (
              <button key={w} className="bola" aria-pressed={t.w === i} aria-label={['Fina', 'Média', 'Grossa'][i]} onClick={() => setTool({ w: i })}>
                <i style={{ ['--k' as string]: 'currentColor', width: 6 + i * 6, height: 6 + i * 6 }} />
              </button>
            ))}
        </div>
      )}
    </div>
  );
}

/**
 * Página em que se pode escrever. O conteúdo é montado numa largura fixa (`lw`) e ampliado por
 * escala: as linhas do texto quebram sempre no mesmo lugar, em retrato ou paisagem, e a tinta
 * continua sobre a palavra certa. Elementos com data-b servem de âncora para os traços.
 */
export function InkPage({
  id,
  lw: wanted,
  scroller,
  children,
  maxScale = 1.2,
  onInk,
  onDoc,
  readOnly,
}: {
  /** registro onde a tinta é guardada; sem id, é rascunho descartável */
  id?: string;
  lw: number;
  scroller: RefObject<HTMLElement | null>;
  /** recebe `old` quando a página já tinha traços feitos com a tipografia antiga */
  children: ReactNode | ((old: boolean) => ReactNode);
  maxScale?: number;
  onInk?: (n: number) => void;
  /** recebe os traços a cada mudança (a folha da discursiva conta as linhas escritas) */
  onDoc?: (d: InkDoc) => void;
  /** só para ler: a caneta não escreve nem apaga */
  readOnly?: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const under = useRef<HTMLDivElement>(null);
  const over = useRef<HTMLDivElement>(null);
  const board = useRef<InkBoard | null>(null);
  const timer = useRef(0);
  const [doc, setDoc] = useState<InkDoc | null | undefined>(id ? undefined : null);
  const [width, setWidth] = useState(0);
  const [height, setHeight] = useState(0);
  const t = useTool();

  useEffect(() => {
    let on = true;
    if (id) void readInk(id).then((d) => on && setDoc(d ?? null));
    return () => {
      on = false;
    };
  }, [id]);

  // aula já escrita mantém a largura em que foi escrita; em telas estreitas o texto se reacomoda
  const own = doc?.s?.at(-1)?.lw;
  // traços de antes da versão 3 foram feitos sobre outra letra: a página continua como era
  const old = !!doc?.s?.length && doc.f !== FACE;
  const face = useRef(FACE);
  face.current = old ? (doc?.f ?? 1) : FACE;
  const narrow = width > 0 && width < 470;
  const lw = narrow ? Math.round(width) : own && own >= 470 ? own : wanted;
  const scale = width ? Math.min(maxScale, width / lw) : 1;

  useLayoutEffect(() => {
    const el = box.current!.parentElement!;
    const cs = getComputedStyle(el);
    const f = () => setWidth(el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight));
    f();
    const ro = new ResizeObserver(f);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const flush = useCallback(() => {
    if (!timer.current) return;
    clearTimeout(timer.current);
    timer.current = 0;
    if (id && board.current) put(id, { ...board.current.save(), f: face.current });
  }, [id]);

  useEffect(() => {
    if (doc === undefined || !width) return;
    const b = new InkBoard(page.current!, under.current!, over.current!, {
      scroller: scroller.current,
      tool: () => tool,
      penWrites: () => settings().penWrites,
      theme: () => settings().theme,
      onPen: () => {
        lastBoard = b;
        if (!tool.pen) setTool({ pen: true });
      },
      onChange: () => {
        lastBoard = b;
        onInk?.(b.size);
        onDoc?.(b.save());
        clearTimeout(timer.current);
        timer.current = window.setTimeout(flush, 900);
      },
    });
    b.lw = lw;
    b.scale = scale;
    b.anyPointer = tool.any;
    board.current = b;
    boards.add(b);
    b.load(doc ?? undefined);
    onInk?.(b.size);
    onDoc?.(b.save());
    const ro = new ResizeObserver(() => {
      setHeight(page.current?.offsetHeight ?? 0);
      b.layout();
    });
    ro.observe(page.current!);
    void document.fonts?.ready.then(() => b.layout());
    const remote = (e: Event) => {
      const { k, v } = (e as CustomEvent).detail;
      if (k === id && !timer.current) b.load(v);
    };
    window.addEventListener('tf-ink', remote);
    window.addEventListener('pagehide', flush);
    return () => {
      flush();
      ro.disconnect();
      window.removeEventListener('tf-ink', remote);
      window.removeEventListener('pagehide', flush);
      boards.delete(b);
      b.destroy();
      board.current = null;
    };
    // a largura muda com a rotação: a escala é aplicada no efeito abaixo
  }, [doc, width > 0, id]);

  useEffect(() => {
    const b = board.current;
    if (!b) return;
    b.lw = lw;
    b.scale = scale;
    b.anyPointer = t.any;
    b.layout();
  }, [lw, scale]);
  useEffect(() => {
    if (board.current) board.current.anyPointer = t.any;
  }, [t.any]);

  return (
    <div className="pg-caixa" ref={box} style={{ width: lw * scale, height: height ? height * scale : undefined }}>
      <div className={'pg' + (t.any && !readOnly ? ' escreve' : '') + (old ? ' v1' : '') + (doc === undefined ? ' espera' : '') + (readOnly ? ' so-ler' : '')} ref={page} style={{ width: lw, transform: scale === 1 ? undefined : `scale(${scale})` }}>
        <div className="pg-under" ref={under} />
        {typeof children === 'function' ? children(old) : children}
        <div className="pg-over" ref={over} />
      </div>
    </div>
  );
}

/** Folhas pautadas para escrever à mão. */
export function Sheets({ id, scroller, pages = 1, onAdd }: { id?: string; scroller: RefObject<HTMLElement | null>; pages?: number; onAdd?: () => void }) {
  return (
    <>
      <InkPage key={id ?? 'rascunho'} id={id} lw={560} scroller={scroller} maxScale={1.3}>
        {Array.from({ length: pages }, (_, i) => (
          <div key={i} data-b={`folha${i + 1}`} className="pauta" style={{ height: 800, borderTop: i ? '2px dashed var(--regua)' : undefined }} />
        ))}
      </InkPage>
      {onAdd && (
        <div style={{ textAlign: 'center', marginTop: 14 }}>
          <button className="btn mini" onClick={onAdd}>
            Mais uma folha
          </button>
        </div>
      )}
    </>
  );
}
