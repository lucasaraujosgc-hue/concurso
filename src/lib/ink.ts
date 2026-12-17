// Tinta da caneta sobre o material.
// A página é dividida em faixas (tiles); só as próximas da tela têm canvas, então uma aula
// longa não estoura a memória do tablet e a rolagem continua nativa. O marca-texto fica
// atrás do texto; a caneta, na frente. Cada traço é preso ao parágrafo em que começou.

export interface SavedStroke {
  /** id */
  i: string;
  /** 0 caneta, 1 marca-texto */
  t: 0 | 1;
  c: number;
  w: number;
  /** bloco de texto a que está preso */
  b: string;
  /** largura da página quando foi escrito */
  lw: number;
  /** pontos: x, y (int16, décimos de px) e pressão (uint8) em base64 */
  p: string;
}
export interface InkDoc {
  s: SavedStroke[];
  d: string[];
  /** tipografia da página quando os traços foram feitos; sem este campo, é a das versões 1 e 2 */
  f?: number;
  n?: number;
  at?: number;
}
export interface Tool {
  k: 'pen' | 'mark' | 'erase';
  pc: number;
  mc: number;
  w: number;
}

interface Stroke extends SavedStroke {
  /** x, y relativos à página/bloco, e pressão 0–1 */
  pts: Float32Array;
  /** posição atual na página */
  oy: number;
  k: number;
  box: [number, number, number, number];
}
interface Tile {
  over?: HTMLCanvasElement;
  under?: HTMLCanvasElement;
}

const TILE = 440;
const SCALE = 10;

export const PEN_W = [1.3, 2.1, 3.4];
export const MARK_W = 17;
export const INKS: Record<string, { pen: string[]; mark: string[] }> = {
  claro: { pen: ['#1d4ea8', '#1c2a26', '#c2332a', '#0b7a52'], mark: ['#ffe14d', '#9be7b0', '#ffb3c7', '#a9d4ff'] },
  sepia: { pen: ['#1d4ea8', '#2b2418', '#b52f26', '#0b6b48'], mark: ['#ffd84a', '#9fdcae', '#f7a9bb', '#9fc9ee'] },
  escuro: { pen: ['#8fb7ff', '#f1f5f2', '#ff8d80', '#6fdcae'], mark: ['#7d6a10', '#1f6a41', '#8a3350', '#235a8c'] },
};

export function encode(pts: ArrayLike<number>): string {
  const n = pts.length / 3;
  const v = new DataView(new ArrayBuffer(n * 5));
  const q = (x: number) => Math.max(-32768, Math.min(32767, Math.round(x * SCALE)));
  for (let i = 0; i < n; i++) {
    v.setInt16(i * 5, q(pts[i * 3]));
    v.setInt16(i * 5 + 2, q(pts[i * 3 + 1]));
    v.setUint8(i * 5 + 4, Math.round(Math.max(0, Math.min(1, pts[i * 3 + 2])) * 255));
  }
  let s = '';
  const u = new Uint8Array(v.buffer);
  for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]);
  return btoa(s);
}
export function decode(b64: string): Float32Array {
  const s = atob(b64);
  const v = new DataView(new ArrayBuffer(s.length));
  for (let i = 0; i < s.length; i++) v.setUint8(i, s.charCodeAt(i));
  const n = Math.floor(s.length / 5);
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    out[i * 3] = v.getInt16(i * 5) / SCALE;
    out[i * 3 + 1] = v.getInt16(i * 5 + 2) / SCALE;
    out[i * 3 + 2] = v.getUint8(i * 5 + 4) / 255;
  }
  return out;
}

/** Ramer–Douglas–Peucker: tira pontos que não mudam o desenho. */
export function simplify(p: number[], eps: number): number[] {
  const n = p.length / 3;
  if (n < 3) return p;
  const keep = new Uint8Array(n);
  keep[0] = keep[n - 1] = 1;
  const st: [number, number][] = [[0, n - 1]];
  while (st.length) {
    const [a, b] = st.pop()!;
    const ax = p[a * 3];
    const ay = p[a * 3 + 1];
    const dx = p[b * 3] - ax;
    const dy = p[b * 3 + 1] - ay;
    const len = Math.hypot(dx, dy) || 1e-6;
    let best = eps;
    let at = -1;
    for (let i = a + 1; i < b; i++) {
      const d = len < 1e-3 ? Math.hypot(p[i * 3] - ax, p[i * 3 + 1] - ay) : Math.abs(dy * (p[i * 3] - ax) - dx * (p[i * 3 + 1] - ay)) / len;
      if (d > best) {
        best = d;
        at = i;
      }
    }
    if (at > 0) {
      keep[at] = 1;
      st.push([a, at], [at, b]);
    }
  }
  const out: number[] = [];
  for (let i = 0; i < n; i++) if (keep[i]) out.push(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]);
  return out;
}

const penWidth = (w: number, p: number) => w * (0.55 + 0.9 * p);

export class InkBoard {
  private strokes = new Map<string, Stroke>();
  private gone = new Set<string>();
  private tiles = new Map<number, Tile>();
  private undoList: { add: Stroke[]; rem: Stroke[] }[] = [];
  private redoList: { add: Stroke[]; rem: Stroke[] }[] = [];
  private anchors: { id: string; y: number }[] = [];
  private live: { id: number; tool: Tool; pts: number[]; erased: Stroke[]; rect: DOMRect } | null = null;
  private raf = 0;
  private dead = false;
  scale = 1;
  lw = 640;
  /** escrever também com dedo ou mouse */
  anyPointer = false;

  constructor(
    private page: HTMLElement,
    private under: HTMLElement,
    private over: HTMLElement,
    private opt: { scroller: HTMLElement | null; tool: () => Tool; penWrites: () => boolean; theme: () => string; onChange: () => void; onPen?: () => void },
  ) {
    page.addEventListener('pointerdown', this.down);
    page.addEventListener('pointermove', this.move);
    page.addEventListener('pointerup', this.up);
    page.addEventListener('pointercancel', this.up);
    page.addEventListener('touchstart', this.block, { passive: false });
    page.addEventListener('touchmove', this.block, { passive: false });
    page.addEventListener('contextmenu', this.menu);
    (opt.scroller ?? window).addEventListener('scroll', this.queue, { passive: true });
    window.addEventListener('resize', this.queue);
  }
  destroy() {
    this.dead = true;
    const p = this.page;
    p.removeEventListener('pointerdown', this.down);
    p.removeEventListener('pointermove', this.move);
    p.removeEventListener('pointerup', this.up);
    p.removeEventListener('pointercancel', this.up);
    p.removeEventListener('touchstart', this.block);
    p.removeEventListener('touchmove', this.block);
    p.removeEventListener('contextmenu', this.menu);
    (this.opt.scroller ?? window).removeEventListener('scroll', this.queue);
    window.removeEventListener('resize', this.queue);
    for (const n of [...this.tiles.keys()]) this.drop(n);
  }

  // ---------- dados ----------
  load(doc?: InkDoc) {
    this.strokes.clear();
    this.gone = new Set(doc?.d ?? []);
    for (const s of doc?.s ?? []) {
      try {
        this.strokes.set(s.i, { ...s, pts: decode(s.p), oy: 0, k: 1, box: [0, 0, 0, 0] });
      } catch {
        /* traço corrompido: ignora */
      }
    }
    this.undoList = [];
    this.redoList = [];
    this.layout();
  }
  save(): InkDoc {
    return {
      s: [...this.strokes.values()].map(({ i, t, c, w, b, lw, p }) => ({ i, t, c, w, b, lw, p })),
      d: [...this.gone].slice(-3000),
    };
  }
  get size() {
    return this.strokes.size;
  }
  get canUndo() {
    return this.undoList.length > 0;
  }
  get canRedo() {
    return this.redoList.length > 0;
  }

  private apply(op: { add: Stroke[]; rem: Stroke[] }) {
    for (const s of op.rem) {
      this.strokes.delete(s.i);
      this.gone.add(s.i);
    }
    for (const s of op.add) {
      this.strokes.set(s.i, s);
      this.gone.delete(s.i);
      this.place(s);
    }
    this.repaint([...op.add, ...op.rem]);
    this.opt.onChange();
  }
  private push(op: { add: Stroke[]; rem: Stroke[] }) {
    this.undoList.push(op);
    if (this.undoList.length > 100) this.undoList.shift();
    this.redoList = [];
  }
  undo() {
    const op = this.undoList.pop();
    if (!op) return;
    this.redoList.push(op);
    // volta com id novo: o antigo pode já estar marcado como apagado em outro aparelho
    const back = op.rem.map((s) => ({ ...s, i: newId() }));
    op.rem = back;
    this.apply({ add: back, rem: op.add });
  }
  redo() {
    const op = this.redoList.pop();
    if (!op) return;
    this.undoList.push(op);
    const again = op.add.map((s) => ({ ...s, i: newId() }));
    op.add = again;
    this.apply({ add: again, rem: op.rem });
  }
  clear() {
    if (!this.strokes.size) return;
    const op = { add: [], rem: [...this.strokes.values()] };
    this.push(op);
    this.apply(op);
  }

  // ---------- posição ----------
  /** Mede os parágrafos de novo (mudou largura, fonte ou texto) e redesenha. */
  layout() {
    if (this.dead) return;
    const top = this.page.getBoundingClientRect().top;
    this.anchors = [...this.page.querySelectorAll<HTMLElement>('[data-b]')].map((el) => ({ id: el.dataset.b!, y: (el.getBoundingClientRect().top - top) / this.scale }));
    for (const s of this.strokes.values()) this.place(s);
    for (const n of [...this.tiles.keys()]) this.drop(n);
    this.refresh();
  }
  private anchorAt(y: number) {
    let a = this.anchors[0] ?? { id: '', y: 0 };
    for (const x of this.anchors) {
      if (x.y > y) break;
      a = x;
    }
    return a;
  }
  private place(s: Stroke) {
    s.oy = this.anchors.find((a) => a.id === s.b)?.y ?? 0;
    s.k = this.lw / s.lw;
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (let i = 0; i < s.pts.length; i += 3) {
      const x = s.pts[i] * s.k;
      const y = s.pts[i + 1] * s.k + s.oy;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
    const m = s.w * s.k + 2;
    s.box = [x0 - m, y0 - m, x1 + m, y1 + m];
  }

  // ---------- desenho ----------
  private queue = () => {
    if (!this.raf)
      this.raf = requestAnimationFrame(() => {
        this.raf = 0;
        this.refresh();
      });
  };
  private view(): [number, number] {
    const r = this.page.getBoundingClientRect();
    const sc = this.opt.scroller?.getBoundingClientRect();
    const t = sc ? sc.top : 0;
    const b = sc ? sc.bottom : window.innerHeight;
    return [(t - r.top) / this.scale, (b - r.top) / this.scale];
  }
  private refresh() {
    if (this.dead) return;
    const [a, b] = this.view();
    const h = b - a;
    const lo = Math.max(0, Math.floor((a - h * 0.8) / TILE));
    const hi = Math.floor((b + h * 0.8) / TILE);
    for (const n of [...this.tiles.keys()]) if (n < lo - 2 || n > hi + 2) this.drop(n);
    for (let n = lo; n <= hi; n++) if (!this.tiles.has(n) && this.inTile(n).length) this.paint(n);
  }
  private inTile(n: number) {
    const a = n * TILE;
    const b = a + TILE;
    const out: Stroke[] = [];
    for (const s of this.strokes.values()) if (s.box[3] >= a && s.box[1] <= b) out.push(s);
    return out;
  }
  private drop(n: number) {
    const t = this.tiles.get(n);
    for (const c of [t?.over, t?.under])
      if (c) {
        c.width = c.height = 0;
        c.remove();
      }
    this.tiles.delete(n);
  }
  private ctx(n: number, kind: 'over' | 'under') {
    const t = this.tiles.get(n) ?? {};
    this.tiles.set(n, t);
    let c = t[kind];
    const r = this.scale * (window.devicePixelRatio || 1);
    if (!c) {
      c = document.createElement('canvas');
      c.width = Math.ceil(this.lw * r);
      c.height = Math.ceil(TILE * r);
      c.style.cssText = `position:absolute;left:0;top:${n * TILE}px;width:${this.lw}px;height:${TILE}px;pointer-events:none`;
      this[kind].append(c);
      t[kind] = c;
    }
    const g = c.getContext('2d')!;
    g.setTransform(r, 0, 0, r, 0, -n * TILE * r);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    return g;
  }
  private paint(n: number) {
    const t = this.tiles.get(n) ?? {};
    this.tiles.set(n, t);
    for (const c of [t.over, t.under])
      if (c) {
        const g = c.getContext('2d')!;
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, c.width, c.height);
      }
    for (const s of this.inTile(n)) this.draw(this.ctx(n, s.t ? 'under' : 'over'), s);
  }
  private repaint(ss: Stroke[]) {
    const set = new Set<number>();
    for (const s of ss) for (let n = Math.max(0, Math.floor(s.box[1] / TILE)); n <= Math.floor(s.box[3] / TILE); n++) if (this.tiles.has(n)) set.add(n);
    set.forEach((n) => this.paint(n));
    this.refresh();
  }
  private color(t: 0 | 1, c: number) {
    const p = INKS[this.opt.theme()] ?? INKS.claro;
    return (t ? p.mark : p.pen)[c] ?? p.pen[0];
  }
  private draw(g: CanvasRenderingContext2D, s: Stroke) {
    const { pts, k, oy } = s;
    const n = pts.length / 3;
    const X = (i: number) => pts[i * 3] * k;
    const Y = (i: number) => pts[i * 3 + 1] * k + oy;
    g.strokeStyle = g.fillStyle = this.color(s.t, s.c);
    if (n === 1) {
      g.beginPath();
      g.arc(X(0), Y(0), (penWidth(s.w, pts[2]) * k) / 2 + 0.3, 0, 7);
      g.fill();
      return;
    }
    let cur = -1;
    const open = (i: number, w: number) => {
      if (w === cur) return;
      if (cur >= 0) g.stroke();
      cur = w;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(X(i), Y(i));
    };
    for (let i = 0; i < n - 1; i++) {
      open(i, s.t ? s.w * k : Math.round(penWidth(s.w, (pts[i * 3 + 2] + pts[i * 3 + 5]) / 2) * k * 5) / 5);
      // Catmull–Rom: a curva passa por todos os pontos
      const a = Math.max(0, i - 1);
      const d = Math.min(n - 1, i + 2);
      g.bezierCurveTo(X(i) + (X(i + 1) - X(a)) / 6, Y(i) + (Y(i + 1) - Y(a)) / 6, X(i + 1) - (X(d) - X(i)) / 6, Y(i + 1) - (Y(d) - Y(i)) / 6, X(i + 1), Y(i + 1));
    }
    g.stroke();
  }

  // ---------- caneta ----------
  private wants(e: PointerEvent) {
    if (e.pointerType === 'pen') return this.opt.penWrites() || this.anyPointer;
    return this.anyPointer && e.isPrimary && (e.pointerType !== 'mouse' || e.button === 0);
  }
  private down = (e: PointerEvent) => {
    if (this.live || !this.wants(e) || (e.target as HTMLElement).closest('button, a, input, textarea, summary')) return;
    if (e.pointerType === 'pen') this.opt.onPen?.();
    const t = this.opt.tool();
    // botão lateral da S Pen ou ponta borracha
    const tool: Tool = e.pointerType === 'pen' && (e.buttons & 34 || e.button === 5) ? { ...t, k: 'erase' } : { ...t };
    this.live = { id: e.pointerId, tool, pts: [], erased: [], rect: this.page.getBoundingClientRect() };
    try {
      this.page.setPointerCapture(e.pointerId);
    } catch {
      /* sem captura, segue pelo próprio elemento */
    }
    e.preventDefault();
    this.add(e);
  };
  /** O toque da caneta não pode virar rolagem; o do dedo continua rolando a página. */
  private block = (e: TouchEvent) => {
    if (this.live && e.cancelable) e.preventDefault();
  };
  private menu = (e: Event) => {
    if (this.live || (e as PointerEvent).pointerType === 'pen') e.preventDefault();
  };
  private move = (e: PointerEvent) => {
    if (!this.live || e.pointerId !== this.live.id) return;
    const evs = e.getCoalescedEvents?.();
    if (evs?.length) for (const x of evs) this.add(x);
    else this.add(e);
  };
  private add(e: PointerEvent) {
    const l = this.live!;
    const x = (e.clientX - l.rect.left) / this.scale;
    const y = (e.clientY - l.rect.top) / this.scale;
    const p = e.pointerType === 'pen' && e.pressure > 0 ? e.pressure : 0.5;
    if (l.tool.k === 'erase') return this.erase(x, y);
    const n = l.pts.length;
    if (n && Math.hypot(x - l.pts[n - 3], y - l.pts[n - 2]) < 0.7) return;
    l.pts.push(x, y, p);
    // desenho ao vivo: só o pedacinho novo
    const mark = l.tool.k === 'mark';
    const w = mark ? MARK_W : penWidth(PEN_W[l.tool.w], p);
    const px = n ? l.pts[n - 3] : x;
    const py = n ? l.pts[n - 2] : y;
    for (let t = Math.max(0, Math.floor((Math.min(y, py) - w) / TILE)); t <= Math.floor((Math.max(y, py) + w) / TILE); t++) {
      if (!this.tiles.has(t)) this.paint(t);
      const g = this.ctx(t, mark ? 'under' : 'over');
      g.strokeStyle = this.color(mark ? 1 : 0, mark ? l.tool.mc : l.tool.pc);
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(px, py);
      g.lineTo(x + (n ? 0 : 0.01), y);
      g.stroke();
    }
  }
  private erase(x: number, y: number) {
    const r = 9;
    const hit: Stroke[] = [];
    for (const s of this.strokes.values()) {
      if (x < s.box[0] - r || x > s.box[2] + r || y < s.box[1] - r || y > s.box[3] + r) continue;
      const lim = r + (s.w * s.k) / 2;
      const n = s.pts.length / 3;
      for (let i = 0; i < n; i++) {
        const ax = s.pts[i * 3] * s.k;
        const ay = s.pts[i * 3 + 1] * s.k + s.oy;
        const j = Math.min(n - 1, i + 1);
        const bx = s.pts[j * 3] * s.k;
        const by = s.pts[j * 3 + 1] * s.k + s.oy;
        const L = (bx - ax) ** 2 + (by - ay) ** 2;
        const u = L ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / L)) : 0;
        if (Math.hypot(x - ax - u * (bx - ax), y - ay - u * (by - ay)) <= lim) {
          hit.push(s);
          break;
        }
      }
    }
    if (!hit.length) return;
    for (const s of hit) {
      this.strokes.delete(s.i);
      this.gone.add(s.i);
    }
    this.live!.erased.push(...hit);
    this.repaint(hit);
  }
  private up = (e: PointerEvent) => {
    const l = this.live;
    if (!l || e.pointerId !== l.id) return;
    this.live = null;
    if (l.tool.k === 'erase') {
      if (l.erased.length) {
        this.push({ add: [], rem: l.erased });
        this.opt.onChange();
      }
      return;
    }
    if (!l.pts.length) return;
    const mark = l.tool.k === 'mark';
    let p = simplify(l.pts, mark ? 1 : 0.28);
    if (mark) {
      // marca-texto quase reto vira uma faixa reta
      const xs = p.filter((_, i) => i % 3 === 0);
      const ys = p.filter((_, i) => i % 3 === 1);
      const w = Math.max(...xs) - Math.min(...xs);
      if (w > 24 && Math.max(...ys) - Math.min(...ys) < Math.max(7, w * 0.06)) {
        const y = ys.reduce((a, b) => a + b, 0) / ys.length;
        p = [Math.min(...xs), y, 0.5, Math.max(...xs), y, 0.5];
      }
    }
    const a = this.anchorAt(p[1]);
    const rel = p.map((v, i) => (i % 3 === 1 ? v - a.y : v));
    const enc = encode(rel);
    const s: Stroke = {
      i: newId(),
      t: mark ? 1 : 0,
      c: mark ? l.tool.mc : l.tool.pc,
      w: mark ? MARK_W : PEN_W[l.tool.w],
      b: a.id,
      lw: this.lw,
      p: enc,
      pts: decode(enc),
      oy: a.y,
      k: 1,
      box: [0, 0, 0, 0],
    };
    const op = { add: [s], rem: [] };
    this.push(op);
    this.apply(op);
  };
}

const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
