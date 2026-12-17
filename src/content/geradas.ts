// Exercícios de conta com números novos a cada vez. Cada modelo é uma habilidade: o histórico fica no
// código do modelo (g.AULA.NOME) e a semente dos números vai depois do til (g.AULA.NOME~k3f9), então a
// mesma sessão mostra sempre a mesma conta, e a próxima traz outra. O texto usa a marcação das aulas.
import { hash, inline, rich } from './parse';
import type { Question } from './types';

// ---------- sorteio e formatos ----------
type Rnd = {
  /** inteiro entre a e b, de s em s */
  int: (a: number, b: number, s?: number) => number;
  of: <T>(xs: T[]) => T;
};
const rnd = (seed: string): Rnd => {
  let h = parseInt(hash('trilha' + seed), 36) >>> 0;
  const next = () => {
    h = (h + 0x6d2b79f5) >>> 0;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { int: (a, b, s = 1) => a + s * Math.floor(next() * (Math.floor((b - a) / s) + 1)), of: (xs) => xs[Math.floor(next() * xs.length)] };
};
const num = (x: number, d = 0) => (Math.abs(x) < 0.5 * 10 ** -d ? 0 : x).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d }).replace('-', '−');
/** casas necessárias, até `max` */
const dec = (x: number, max = 2) => {
  for (let d = 0; d < max; d++) if (Math.abs(x * 10 ** d - Math.round(x * 10 ** d)) < 1e-7) return d;
  return max;
};
const n = (x: number, max = 2) => num(x, dec(x, max));
/** centavos só quando existem; e, se existem, sempre dois */
const rs = (x: number) => `R$\u00a0${num(x, dec(x) ? 2 : 0)}`;
const us = (x: number) => `US$\u00a0${num(x, dec(x) ? 2 : 0)}`;
const pc = (x: number, max = 2) => `${n(x * 100, max)}%`;
const round = (x: number, d = 2) => Math.round((x + Number.EPSILON) * 10 ** d) / 10 ** d;

interface Draft {
  q: string;
  /** resposta certa, deslizes comuns na conta e formato das alternativas */
  r: number;
  w: number[];
  f: (x: number) => string;
  x: string;
}
/** Cinco alternativas diferentes. Faltando deslize plausível, entra um valor próximo, com o mesmo arredondamento. */
export function five(r: number, w: number[], f: (x: number) => string): string[] {
  const out = [f(r)];
  const d = dec(r, 4);
  const near = [1.1, 0.9, 1.2, 0.8, 1.25, 0.75, 1.5, 0.6, 2, 0.5, 1.35, 0.4, 3].map((k) => round(r * k, d));
  for (const v of [...w, ...near, r + 1, r + 2, r + 3, r + 4]) {
    if (out.length === 5) break;
    if (!Number.isFinite(v) || (r > 0 && v <= 0)) continue;
    const t = f(v);
    if (!out.includes(t)) out.push(t);
  }
  return out;
}
interface Model {
  id: string;
  l: string;
  b: 'fgv' | 'ces';
  n: 1 | 2 | 3;
  f: (r: Rnd) => Draft;
}
const M: Model[] = [];
const add = (l: string, nome: string, level: 1 | 2 | 3, f: (r: Rnd) => Draft) => M.push({ id: `g.${l}.${nome}`, l, b: 'fgv', n: level, f });
const EMP = ['Alfa', 'Beta', 'Gama', 'Delta', 'Ômega', 'Sigma', 'Lua', 'Aurora', 'Horizonte', 'Cedro'];

// ---------- contabilidade ----------
add('cont-estoques', 'media', 2, (r) => {
  const q0 = r.int(100, 300, 50);
  const c0 = r.int(10, 20);
  const q1 = r.int(100, 300, 50);
  const c1 = c0 + r.int(2, 8);
  const v = r.int(100, q0 + q1 - 50, 50);
  const m = (q0 * c0 + q1 * c1) / (q0 + q1);
  const cmv = round(v * m);
  const peps = v <= q0 ? v * c0 : q0 * c0 + (v - q0) * c1;
  return {
    q: `A Cia. ${r.of(EMP)} usa a média ponderada móvel. No mês, partiu de ${q0} unidades a ${rs(c0)} cada, comprou ${q1} unidades a ${rs(c1)} cada (custo já sem tributos recuperáveis) e depois vendeu ${v} unidades. O custo das mercadorias vendidas foi de`,
    r: cmv,
    w: [peps, v * c1, round((v * (c0 + c1)) / 2), round((q0 + q1 - v) * m)],
    f: rs,
    x: `Custo médio = (${q0} × ${c0} + ${q1} × ${c1}) ÷ ${q0 + q1} = ${rs(round(m, 4))}. CMV = ${v} × ${n(m, 4)} = **${rs(cmv)}**. A média é **ponderada** pelas quantidades, não a média simples dos dois preços.`,
  };
});
add('cont-estoques', 'peps', 2, (r) => {
  const q0 = r.int(50, 200, 10);
  const c0 = r.int(20, 40);
  const q1 = r.int(100, 250, 10);
  const c1 = c0 + r.int(2, 10);
  const v = q0 + r.int(20, q1 - 20, 10);
  const p = c1 + r.int(10, 30);
  const cmv = q0 * c0 + (v - q0) * c1;
  const ueps = v <= q1 ? v * c1 : q1 * c1 + (v - q1) * c0;
  return {
    q: `Uma comercial avalia os estoques pelo PEPS. Havia ${q0} unidades a ${rs(c0)}; foram compradas ${q1} a ${rs(c1)} e vendidas ${v} por ${rs(p)} cada. Sem tributos nem outras deduções, o lucro bruto foi de`,
    r: v * p - cmv,
    w: [v * p - ueps, v * p - v * c1, v * p - v * c0, cmv],
    f: rs,
    x: `Saem primeiro as mais antigas: ${q0} × ${c0} + ${v - q0} × ${c1} = ${rs(cmv)}. Receita = ${v} × ${p} = ${rs(v * p)}. Lucro bruto = **${rs(v * p - cmv)}**. Com preços em alta, o PEPS dá CMV menor e lucro maior que a média.`,
  };
});
add('cont-estoques', 'aquisicao', 2, (r) => {
  const p = r.int(40, 120, 10) * 1000;
  const ipi = r.of([5, 10]);
  const icms = r.of([12, 18, 20]);
  const fr = r.int(1, 5) * 1000;
  const vi = (p * ipi) / 100;
  const vc = (p * icms) / 100;
  const ok = p + vi + fr - vc;
  return {
    q: `Uma empresa comercial, contribuinte do ICMS e não do IPI, comprou mercadorias para revenda por ${rs(p)}, valor que já inclui ICMS de ${icms}%. O vendedor destacou IPI de ${ipi}%, e a compradora pagou ${rs(fr)} de frete, sem crédito. Desconsiderados o PIS e a Cofins, o custo de aquisição registrado no estoque é de`,
    r: ok,
    w: [p + fr - vc, p + vi + fr, p + vi - vc, p - vc - vi + fr],
    f: rs,
    x: `Entra no custo o que **não** se recupera: preço ${rs(p)} + IPI ${rs(vi)} + frete ${rs(fr)} − ICMS recuperável ${rs(vc)} = **${rs(ok)}** (CPC 16). Se a empresa fosse industrial, o IPI também sairia do custo.`,
  };
});
add('cont-imobilizado', 'depreciacao', 2, (r) => {
  const vida = r.of([5, 8, 10]);
  const res = r.int(1, 5) * 10000;
  const base = vida * r.int(4, 15) * 1000 * 2;
  const c = base + res;
  const anos = r.int(2, vida - 2);
  const a = base / vida;
  const vc = c - a * anos;
  return {
    q: `Uma máquina foi comprada por ${rs(c)}, com valor residual de ${rs(res)} e vida útil de ${vida} anos, depreciada pelo método linear. Depois de ${anos} anos de uso, sem perda por recuperabilidade, seu valor contábil era de`,
    r: vc,
    w: [c - (c / vida) * anos, base - a * anos, c - a * (anos + 1), a * anos],
    f: rs,
    x: `Valor **depreciável** = custo − residual = ${rs(base)}; por ano, ${rs(a)}. Valor contábil = ${rs(c)} − ${anos} × ${rs(a)} = **${rs(vc)}**. O residual fica fora da depreciação, mas continua dentro do valor contábil.`,
  };
});
add('cont-imobilizado', 'impairment', 2, (r) => {
  const vc = r.int(200, 600, 20) * 1000;
  const vu = vc - r.int(20, 90, 10) * 1000;
  const vj = vu + r.of([-30, -20, 10]) * 1000;
  const ds = r.int(5, 15, 5) * 1000;
  const liq = vj - ds;
  const rec = Math.max(liq, vu);
  return {
    q: `No teste de recuperabilidade de um equipamento, apurou-se: valor contábil de ${rs(vc)}; valor justo de ${rs(vj)}; despesas de venda de ${rs(ds)}; valor em uso de ${rs(vu)}. A perda por desvalorização a reconhecer é de`,
    r: vc - rec,
    w: [vc - Math.min(liq, vu), vc - vj, vc - vu === vc - rec ? vc - vj + ds * 2 : vc - vu, Math.abs(vj - vu), vc - vu + ds],
    f: rs,
    x: `Valor recuperável é o **maior** entre o valor justo líquido (${rs(vj)} − ${rs(ds)} = ${rs(liq)}) e o valor em uso (${rs(vu)}): ${rs(rec)}. Perda = ${rs(vc)} − ${rs(rec)} = **${rs(vc - rec)}** (CPC 01).`,
  };
});
add('cont-imobilizado', 'revisao', 3, (r) => {
  const vida = 10;
  const a = r.int(6, 20) * 1000;
  const c = a * vida;
  const k = r.int(2, 5);
  const resta = r.of([4, 5, 8, 10].filter((x) => x !== vida - k));
  const vc = c - a * k;
  return {
    q: `Um veículo de carga custou ${rs(c)} e vinha sendo depreciado em ${vida} anos, pelo método linear, sem valor residual. Ao fim do ${k}º ano, a empresa reviu a estimativa e concluiu que ele ainda seria usado por mais ${resta} anos. A despesa anual de depreciação, a partir daí, é de`,
    r: round(vc / resta),
    w: [a, round(c / resta), round(c / (k + resta)), round(vc / (vida - k + resta))],
    f: rs,
    x: `Mudança de **estimativa** vale dali em diante, sem refazer o passado (CPC 23). Valor contábil = ${rs(c)} − ${k} × ${rs(a)} = ${rs(vc)}. Nova despesa = ${rs(vc)} ÷ ${resta} = **${rs(round(vc / resta))}** por ano.`,
  };
});
add('cont-instrumentos', 'avp', 2, (r) => {
  const i = r.of([10, 20]);
  const t = 2;
  const vp = r.int(5, 20) * 10000;
  const f = vp * (1 + i / 100) ** t;
  return {
    q: `Uma empresa vendeu uma máquina por ${rs(f)}, a receber de uma só vez em ${t} anos. A taxa de juros compatível com a operação é de ${i}% ao ano. Pelo ajuste a valor presente, a receita financeira reconhecida no **primeiro** ano é de`,
    r: (vp * i) / 100,
    w: [(f * i) / 100, f - vp, (f - vp) / 2, vp * (1 + i / 100) * (i / 100)],
    f: rs,
    x: `Valor presente = ${rs(f)} ÷ ${n(1 + i / 100)}² = ${rs(vp)}: é a receita de venda. Os ${rs(f - vp)} restantes são juros, apropriados pela taxa efetiva. No primeiro ano, ${i}% × ${rs(vp)} = **${rs((vp * i) / 100)}**; no segundo, mais, porque o saldo cresceu.`,
  };
});
add('cont-participacoes', 'mep', 2, (r) => {
  const p = r.of([30, 40, 60, 80]);
  const inv = r.int(200, 600, 50) * 1000;
  const lucro = r.int(100, 400, 50) * 1000;
  const div = lucro * r.of([0.2, 0.4, 0.5]);
  const ok = inv + (p / 100) * (lucro - div);
  return {
    q: `A Cia. ${r.of(EMP)} tem ${p}% do capital votante de uma investida, avaliada por equivalência patrimonial e registrada por ${rs(inv)}. No ano, a investida lucrou ${rs(lucro)} e distribuiu dividendos de ${rs(div)}. O saldo final do investimento é de`,
    r: ok,
    w: [inv + (p / 100) * lucro, inv + (p / 100) * (lucro + div), inv + (p / 100) * lucro - div, inv + lucro - div],
    f: rs,
    x: `Equivalência: ${p}% × ${rs(lucro)} = ${rs((p / 100) * lucro)} (aumenta o investimento, com receita). Dividendos: ${p}% × ${rs(div)} = ${rs((p / 100) * div)} (**reduzem** o investimento; não são receita). Saldo = **${rs(ok)}**.`,
  };
});
add('cont-participacoes', 'goodwill', 3, (r) => {
  const p = r.of([60, 70, 75, 80]);
  const pl = r.int(300, 800, 100) * 1000;
  const mv = r.int(50, 200, 50) * 1000;
  const g = r.int(40, 160, 20) * 1000;
  const pago = (p / 100) * (pl + mv) + g;
  return {
    q: `Uma companhia pagou ${rs(pago)} por ${p}% de outra, cujo patrimônio líquido contábil era de ${rs(pl)}. O valor justo dos ativos líquidos identificáveis superava o contábil em ${rs(mv)}. Desconsiderando tributos diferidos e medida a participação de não controladores pela parte proporcional, o ágio por expectativa de rentabilidade futura (*goodwill*) é de`,
    r: g,
    w: [pago - (p / 100) * pl, pago - pl - mv, (p / 100) * mv, pago - pl],
    f: rs,
    x: `Ativos líquidos a valor justo: ${rs(pl)} + ${rs(mv)} = ${rs(pl + mv)}; ${p}% disso = ${rs((p / 100) * (pl + mv))}. *Goodwill* = ${rs(pago)} − ${rs((p / 100) * (pl + mv))} = **${rs(g)}**. A mais-valia (${rs((p / 100) * mv)}) é registrada à parte (CPC 15).`,
  };
});
add('cont-provisoes', 'esperado', 2, (r) => {
  const q = r.int(2, 10) * 1000;
  const a = r.of([10, 15, 20]);
  const b = r.of([2, 4, 5]);
  const ca = r.int(40, 90, 10);
  const cb = ca * r.of([4, 5, 6]);
  const ok = (q * (a * ca + b * cb)) / 100;
  return {
    q: `Um fabricante vendeu ${n(q)} aparelhos com garantia de um ano. A experiência mostra que ${100 - a - b}% não terão defeito, ${a}% terão defeito pequeno, com reparo de ${rs(ca)} cada, e ${b}% terão defeito grave, com reparo de ${rs(cb)} cada. A provisão para garantias a reconhecer é de`,
    r: ok,
    w: [(q * a * ca) / 100, (q * b * cb) / 100, (q * (a + b) * (ca + cb)) / 200, (q * (a + b) * cb) / 100],
    f: rs,
    x: `Em grande população de itens, a melhor estimativa é o **valor esperado** (CPC 25): ${n(q)} × (${a}% × ${ca} + ${b}% × ${cb}) = **${rs(ok)}**.`,
  };
});
add('cont-pl', 'reserva-legal', 2, (r) => {
  const cap = r.int(5, 20) * 100000;
  const teto = cap * 0.2;
  const falta = r.int(5, 30, 5) * 1000;
  const saldo = teto - falta;
  const lucro = r.int(4, 15) * 100000;
  const cinco = lucro * 0.05;
  const ok = Math.min(cinco, falta);
  return {
    q: `No fim do exercício, uma sociedade anônima tinha capital social de ${rs(cap)} e reserva legal de ${rs(saldo)}, sem reservas de capital. O lucro líquido, já sem prejuízos a absorver, foi de ${rs(lucro)}. O valor a destinar à reserva legal é de`,
    r: ok,
    w: [cinco === ok ? falta : cinco, lucro * 0.1, teto, lucro * 0.2, cap * 0.05],
    f: rs,
    x: `Destinam-se 5% do lucro (${rs(cinco)}), mas o saldo não pode passar de **20% do capital** (${rs(teto)}): faltam ${rs(falta)}. Destina-se o menor dos dois, **${rs(ok)}** (Lei 6.404/1976, art. 193).`,
  };
});
add('cont-demonstracoes', 'dre', 2, (r) => {
  const rb = r.int(50, 120, 10) * 10000;
  const dev = rb * 0.05;
  const imp = rb * r.of([0.1, 0.2]);
  const cmv = rb * r.of([0.3, 0.4]);
  const da = rb * 0.1;
  const rf = r.int(1, 4) * 5000;
  const df = rf + r.int(2, 6) * 5000;
  const lb = rb - dev - imp - cmv;
  const op = lb - da;
  return {
    q: `De uma companhia extraíram-se: receita bruta de ${rs(rb)}; devoluções de ${rs(dev)}; tributos sobre vendas de ${rs(imp)}; CMV de ${rs(cmv)}; despesas com vendas e administrativas de ${rs(da)}; receitas financeiras de ${rs(rf)}; despesas financeiras de ${rs(df)}. O resultado **antes** das receitas e despesas financeiras é de`,
    r: op,
    w: [lb, op + rf - df, op + dev, rb - cmv - da],
    f: rs,
    x: `Receita líquida = ${rs(rb - dev - imp)}; lucro bruto = ${rs(lb)}; menos as despesas operacionais, **${rs(op)}**. A despesa financeira líquida (${rs(df - rf)}) vem depois, e só então se chega ao lucro antes dos tributos (CPC 26).`,
  };
});
add('cont-dfc-dva', 'indireto', 3, (r) => {
  const l = r.int(10, 40) * 5000;
  const d = r.int(2, 8) * 5000;
  const g = r.int(1, 4) * 5000;
  const cl = r.int(1, 6) * 5000;
  const es = r.int(1, 5) * 5000;
  const fo = r.int(1, 6) * 5000;
  const ok = l + d - g - cl + es + fo;
  return {
    q: `No ano, a Cia. ${r.of(EMP)} teve lucro líquido de ${rs(l)}, depreciação de ${rs(d)} e ganho de ${rs(g)} na venda de um imóvel. A conta Clientes **aumentou** ${rs(cl)}, Estoques **diminuiu** ${rs(es)} e Fornecedores **aumentou** ${rs(fo)}. Pelo método indireto, o caixa gerado pelas atividades operacionais foi de`,
    r: ok,
    w: [l + d + g - cl + es + fo, l + d - g + cl - es + fo, l + d - g - cl - es + fo, l + d - cl + es + fo, l - g - cl + es + fo],
    f: rs,
    x: `Lucro ${rs(l)} + depreciação ${rs(d)} (não saiu caixa) − ganho ${rs(g)} (vai para investimento) − aumento de Clientes ${rs(cl)} + queda de Estoques ${rs(es)} + aumento de Fornecedores ${rs(fo)} = **${rs(ok)}**. Ativo que sobe consome caixa; passivo que sobe gera.`,
  };
});
add('cont-analise', 'liquidez', 1, (r) => {
  const pc2 = r.int(2, 10) * 10000;
  const ls = r.of([0.8, 0.9, 1.1, 1.2, 1.4]);
  const lc = round(ls + r.of([0.3, 0.4, 0.6]), 1);
  const est = round((lc - ls) * pc2, 0);
  return {
    q: `Uma empresa tem passivo circulante de ${rs(pc2)}, liquidez corrente de ${num(lc, 2)} e liquidez seca de ${num(ls, 2)}. Sem despesas antecipadas, o valor dos estoques é de`,
    r: est,
    w: [round(lc * pc2, 0), round(ls * pc2, 0), round(pc2 / (lc - ls), 0), round((lc + ls) * pc2, 0)],
    f: rs,
    x: `Ativo circulante = ${num(lc, 2)} × ${rs(pc2)} = ${rs(lc * pc2)}. Sem os estoques, ${num(ls, 2)} × ${rs(pc2)} = ${rs(ls * pc2)}. A diferença, **${rs(est)}**, são os estoques.`,
  };
});
add('cont-analise', 'ciclo', 2, (r) => {
  const pme = r.int(30, 90, 5);
  const pmr = r.int(30, 75, 5);
  const pmp = r.int(25, 60, 5);
  return {
    q: `Uma comercial apurou prazo médio de estocagem de ${pme} dias, de recebimento das vendas de ${pmr} dias e de pagamento a fornecedores de ${pmp} dias. O ciclo financeiro é de`,
    r: pme + pmr - pmp,
    w: [pme + pmr, pme + pmr + pmp, pme - pmp + (pme <= pmp ? pmr * 2 : 0), Math.abs(pmr - pmp) || pmr + 5, pme + pmp],
    f: (x) => `${n(x)} dias`,
    x: `Ciclo **operacional** = ${pme} + ${pmr} = ${pme + pmr} dias. Ciclo **financeiro** = operacional − prazo dos fornecedores = ${pme + pmr} − ${pmp} = **${pme + pmr - pmp} dias**: é o período que a empresa banca com recursos próprios ou empréstimos.`,
  };
});
add('cont-analise', 'retorno', 2, (r) => {
  const m = r.of([4, 5, 8, 10]);
  const g = r.of([1.5, 2, 2.5]);
  const al = r.of([1.6, 2, 2.5]);
  return {
    q: `Uma companhia tem margem líquida de ${m}%, giro do ativo de ${num(g, 1)} e relação ativo total sobre patrimônio líquido de ${num(al, 1)}. O retorno sobre o patrimônio líquido é de`,
    r: round((m * g * al) / 100, 6),
    w: [(m * g) / 100, (m * al) / 100, (m * g) / al / 100, m / 100],
    f: (x) => pc(x),
    x: `Fórmula Du Pont: margem × giro × alavancagem = ${m}% × ${num(g, 1)} × ${num(al, 1)} = **${pc((m * g * al) / 100)}**. Sem o último fator, tem-se o retorno sobre o ativo (${pc((m * g) / 100)}).`,
  };
});

// ---------- matemática financeira, aritmética e contagem ----------
add('rlm-financeira', 'composto', 1, (r) => {
  const i = r.of([5, 10, 20]);
  const t = r.of([2, 3]);
  const c = r.int(2, 20) * 1000;
  const m = round(c * (1 + i / 100) ** t);
  return {
    q: `Um capital de ${rs(c)} foi aplicado a juros compostos de ${i}% ao mês durante ${t} meses. Os **juros** obtidos foram de`,
    r: round(m - c),
    w: [(c * i * t) / 100, m, round(c * ((1 + i / 100) ** (t - 1) - 1)), round(c * ((1 + i / 100) ** (t + 1) - 1))],
    f: rs,
    x: `Montante = ${rs(c)} × ${n(1 + i / 100)}^${t} = ${rs(m)}; juros = **${rs(round(m - c))}**. Com juros simples seriam ${rs((c * i * t) / 100)}; a partir do segundo período, o composto sempre passa na frente.`,
  };
});
add('rlm-financeira', 'sac', 2, (r) => {
  const k = r.of([10, 12, 20, 24, 40]);
  const a = r.int(2, 10) * 500;
  const i = r.of([1, 2]);
  const p = r.int(3, k - 2);
  const d = a * k;
  const saldo = d - (p - 1) * a;
  return {
    q: `Um financiamento de ${rs(d)} será pago em ${k} prestações mensais pelo Sistema de Amortização Constante (SAC), com juros de ${i}% ao mês. O valor da ${p}ª prestação é de`,
    r: a + (saldo * i) / 100,
    w: [a + ((saldo - a) * i) / 100, a + (d * i) / 100, (saldo * i) / 100, a + ((saldo + a) * i) / 100],
    f: rs,
    x: `Amortização = ${rs(d)} ÷ ${k} = ${rs(a)}. Antes da ${p}ª prestação já houve ${p - 1} amortizações: saldo de ${rs(saldo)}. Juros = ${i}% × ${rs(saldo)} = ${rs((saldo * i) / 100)}. Prestação = **${rs(a + (saldo * i) / 100)}**.`,
  };
});
add('rlm-financeira', 'desconto', 2, (r) => {
  const d = r.of([2, 3, 4, 5]);
  const t = r.of([2, 3, 4, 5]);
  const v = r.int(5, 40) * 1000;
  const desc = (v * d * t) / 100;
  return {
    q: `Uma duplicata de ${rs(v)} foi descontada ${t} meses antes do vencimento, por desconto comercial simples à taxa de ${d}% ao mês. O valor recebido pela empresa foi de`,
    r: v - desc,
    w: [round(v / (1 + (d * t) / 100)), desc, round(v * (1 - d / 100) ** t), v - (v * d) / 100],
    f: rs,
    x: `Desconto **comercial** (por fora) incide sobre o valor **nominal**: ${rs(v)} × ${d}% × ${t} = ${rs(desc)}. Recebe-se **${rs(v - desc)}**. Dividir por 1 + ${n((d * t) / 100)} seria o desconto racional (por dentro), sempre menor.`,
  };
});
add('rlm-financeira', 'efetiva', 2, (r) => {
  const [nome, k] = r.of<[string, number]>([
    ['semestralmente', 2],
    ['trimestralmente', 4],
  ]);
  const per = r.of(k === 2 ? [3, 4, 5, 6, 8, 10, 12, 15, 20] : [2, 5, 10]);
  const nom = per * k;
  const ef = (1 + per / 100) ** k - 1;
  return {
    q: `Um contrato prevê juros de ${nom}% ao ano, capitalizados ${nome}. A taxa efetiva anual é de`,
    r: round(ef, 6),
    w: [nom / 100, per / 100, round((1 + nom / 100) ** (1 / k) - 1, 4), round((1 + per / 100) ** (k + 1) - 1, 4), round((1 + per / 100) ** (k - 1) - 1, 4)],
    f: (x) => pc(x),
    x: `A taxa do período vem da nominal por **divisão simples**: ${nom}% ÷ ${k} = ${per}%. A efetiva compõe os ${k} períodos: ${n(1 + per / 100)}^${k} − 1 = **${pc(round(ef, 6))}**. Havendo mais de uma capitalização no ano, a efetiva é sempre maior que a nominal.`,
  };
});
add('rlm-aritmetica', 'sucessivos', 1, (r) => {
  const a = r.int(10, 50, 5);
  const b = r.int(10, 40, 5);
  const v = round((1 + a / 100) * (1 - b / 100) - 1, 6);
  if (Math.abs(v) < 1e-9) return M.find((x) => x.id === 'g.rlm-aritmetica.proporcional')!.f(r);
  const t = (x: number) => `${x > 0 ? 'aumento' : 'redução'} de ${pc(Math.abs(x))}`;
  return {
    q: `O preço de um produto subiu ${a}% e, depois, caiu ${b}%. Em relação ao preço inicial, houve`,
    r: v,
    w: [],
    f: t,
    x: `Multiplicam-se os fatores: ${n(1 + a / 100)} × ${n(1 - b / 100)} = ${n(1 + v, 4)}, ou seja, **${t(v)}**. Somar e subtrair porcentagens (${a}% − ${b}%) é o erro clássico: a queda incide sobre o preço já aumentado.`,
    ...{ alts: [t(v), ...[round((a - b) / 100, 4) || 0.01, -v, round(v + 0.05, 4) || 0.02, round(v - 0.05, 4) || -0.02, round((a + b) / 100, 4), round((1 + a / 100) * (1 - b / 100) * 0.1, 4)].map(t)] },
  } as Draft;
});
add('rlm-aritmetica', 'composta', 2, (r) => {
  const f1 = r.of([4, 5, 6, 8]);
  const h1 = r.of([6, 8]);
  const d1 = r.of([10, 12, 15, 20]);
  const f2 = r.of([3, 4, 6, 10, 12].filter((x) => x !== f1));
  const h2 = r.of([4, 5, 6, 8].filter((x) => x !== h1));
  const k = r.of([2, 3]);
  const ok = (d1 * k * f1 * h1) / (f2 * h2);
  if (dec(ok, 2) > 0) return M.find((x) => x.id === 'g.rlm-aritmetica.composta')!.f(r);
  return {
    q: `${f1} auditores, trabalhando ${h1} horas por dia, examinam um lote de processos em ${d1} dias. Para examinar ${k} lotes iguais, ${f2} auditores com o mesmo rendimento, trabalhando ${h2} horas por dia, levarão`,
    r: ok,
    w: [(d1 * k * f2 * h2) / (f1 * h1), (d1 * f1 * h1) / (f2 * h2), (d1 * k * f1 * h2) / (f2 * h1), (d1 * k * f2 * h1) / (f1 * h2), d1 * k].map((x) => Math.round(x)),
    f: (x) => `${n(x)} dias`,
    x: `Um lote pede ${f1} × ${h1} × ${d1} = ${n(f1 * h1 * d1)} horas de trabalho; ${k} lotes, ${n(f1 * h1 * d1 * k)}. A nova equipe faz ${f2} × ${h2} = ${f2 * h2} horas por dia: ${n(f1 * h1 * d1 * k)} ÷ ${f2 * h2} = **${n(ok)} dias**. Pensar em horas totais evita inverter as grandezas.`,
  };
});
add('rlm-aritmetica', 'proporcional', 2, (r) => {
  const [a, b, c] = r.of([
    [2, 3, 4],
    [2, 3, 6],
    [3, 4, 6],
    [2, 4, 5],
  ]);
  const mmc = [a, b, c].reduce((x, y) => (x * y) / ((p: number, q: number): number => { while (q) [p, q] = [q, p % q]; return p; })(x, y));
  const w = [mmc / a, mmc / b, mmc / c];
  const s = w[0] + w[1] + w[2];
  const u = r.int(2, 12) * 100;
  return {
    q: `Um prêmio de ${rs(s * u)} será dividido entre três servidores em partes **inversamente** proporcionais às suas faltas, que foram ${a}, ${b} e ${c}. Quem faltou ${a} vezes receberá`,
    r: w[0] * u,
    w: [w[2] * u, w[1] * u, round((s * u * a) / (a + b + c)), round((s * u) / 3), round((s * u * c) / (a + b + c))],
    f: rs,
    x: `As partes são proporcionais a 1/${a}, 1/${b} e 1/${c}. Multiplicando por ${mmc}: ${w.join(', ')}. Soma ${s}; cada unidade vale ${rs(u)}. Quem faltou menos recebe mais: ${w[0]} × ${rs(u)} = **${rs(w[0] * u)}**.`,
  };
});
add('rlm-conjuntos', 'dois', 1, (r) => {
  const ab = r.int(5, 30);
  const a = ab + r.int(10, 60);
  const b = ab + r.int(10, 60);
  const fora = r.int(5, 30);
  const t = a + b - ab + fora;
  return {
    q: `Em um grupo de ${t} contribuintes, ${a} têm imóvel rural, ${b} têm participação em empresa e ${fora} não têm nenhum dos dois. O número dos que têm imóvel rural **e** participação em empresa é`,
    r: ab,
    w: [a + b - t, a - ab, b - ab, t - a, fora + ab].filter((x) => x > 0),
    f: (x) => n(x),
    x: `Têm ao menos um: ${t} − ${fora} = ${t - fora}. Como ${a} + ${b} = ${a + b} conta duas vezes os que têm os dois, a interseção é ${a + b} − ${t - fora} = **${ab}**.`,
  };
});
const comb = (a: number, b: number): number => {
  let x = 1;
  for (let i = 0; i < b; i++) x = (x * (a - i)) / (i + 1);
  return Math.round(x);
};
add('rlm-contagem', 'comissao', 2, (r) => {
  const a = r.int(4, 8);
  const t = r.int(4, 7);
  const ka = r.of([2, 3]);
  const kt = r.of([1, 2].filter((x) => x !== ka));
  const ok = comb(a, ka) * comb(t, kt);
  return {
    q: `Uma comissão terá ${ka} auditores e ${kt} ${kt > 1 ? 'analistas' : 'analista'}, escolhidos entre ${a} auditores e ${t} analistas, sem distinção de funções. O número de comissões possíveis é`,
    r: ok,
    w: [comb(a, ka) + comb(t, kt), comb(a + t, ka + kt), ok * ka, a * t, comb(a, ka)],
    f: (x) => n(x),
    x: `Ordem não importa: combinação. C(${a}, ${ka}) = ${comb(a, ka)} e C(${t}, ${kt}) = ${comb(t, kt)}. São escolhas feitas **em conjunto** (auditores **e** analistas), então se multiplicam: **${n(ok)}**.`,
  };
});
add('rlm-contagem', 'pelo-menos', 3, (r) => {
  const h = r.int(4, 7);
  const m = r.int(3, 6);
  const k = r.of([3, 4]);
  const tot = comb(h + m, k);
  const ok = tot - comb(h, k);
  return {
    q: `De um grupo com ${h} homens e ${m} mulheres serão escolhidas ${k} pessoas para uma equipe. O número de equipes com **pelo menos uma** mulher é`,
    r: ok,
    w: [tot, m * comb(h + m - 1, k - 1), comb(h, k), m * comb(h, k - 1), tot - comb(m, k)].filter((x) => x > 0),
    f: (x) => n(x),
    x: `Total menos as equipes só de homens: C(${h + m}, ${k}) − C(${h}, ${k}) = ${tot} − ${comb(h, k)} = **${n(ok)}**. Fixar uma mulher e completar com qualquer pessoa (${n(m * comb(h + m - 1, k - 1))}) conta a mesma equipe mais de uma vez.`,
  };
});

// ---------- estatística ----------
add('est-descritiva', 'correcao', 2, (r) => {
  const k = r.of([10, 20, 25, 40, 50]);
  const m = r.int(40, 90);
  const certo = r.int(30, 99);
  const dif = k * r.of([-1, 1, 2]);
  const errado = certo + dif;
  if (errado <= 0) return M.find((x) => x.id === 'g.est-descritiva.correcao')!.f(r);
  const ok = m - dif / k;
  return {
    q: `A média de ${k} observações foi calculada em ${m}. Depois, notou-se que uma delas, cujo valor correto era ${certo}, havia sido digitada como ${errado}. A média correta é`,
    r: ok,
    w: [m + dif / k, round((m * k - errado) / (k - 1), 2), round((m * k + certo) / (k + 1), 2), m, round((m + certo) / 2, 1)],
    f: (x) => n(x),
    x: `Soma errada = ${k} × ${m} = ${n(k * m)}. Corrigindo: ${n(k * m)} − ${errado} + ${certo} = ${n(k * m - dif)}. Nova média = **${n(ok)}**. A quantidade de observações não muda.`,
  };
});
add('est-descritiva', 'linear', 2, (r) => {
  const dp = r.int(2, 9);
  const a = r.of([2, 3, 4, 5]);
  const b = r.int(5, 50, 5);
  return {
    q: `Uma variável X tem desvio-padrão ${dp}. Define-se Y = ${a}X + ${b}. A **variância** de Y é`,
    r: a * a * dp * dp,
    w: [a * dp * dp, a * dp, a * a * dp * dp + b, a * dp + b, a * a * dp],
    f: (x) => n(x),
    x: `Somar constante desloca todos os dados e **não** altera a dispersão. Multiplicar por ${a} multiplica o desvio-padrão por ${a} e a variância por ${a}² = ${a * a}. Var(Y) = ${a * a} × ${dp}² = **${n(a * a * dp * dp)}**.`,
  };
});
add('est-descritiva', 'cv', 1, (r) => {
  const cv = r.of([10, 20, 25, 40]);
  const m = r.int(2, 12) * 20;
  const dp = (m * cv) / 100;
  return {
    q: `As multas aplicadas por uma unidade têm média de ${rs(m)} mil e variância de ${n(dp * dp)} (em mil reais ao quadrado). O coeficiente de variação é de`,
    r: cv / 100,
    w: [(dp * dp) / m, dp / 100, m / (dp * dp), dp / (m + dp)].map((x) => round(x, 4)),
    f: (x) => pc(x),
    x: `Desvio-padrão = raiz de ${n(dp * dp)} = ${n(dp)}. Coeficiente de variação = desvio ÷ média = ${n(dp)} ÷ ${m} = **${cv}%**. Usa-se o **desvio-padrão**, não a variância.`,
  };
});
add('est-probabilidade', 'bayes', 3, (r) => {
  const p = r.of([10, 20, 40]);
  const s = r.of([80, 90]);
  const f = r.of([10, 20]);
  const irr = p * s;
  const reg = (100 - p) * f;
  return {
    q: `Entre as declarações de um setor, ${p}% têm irregularidade. O sistema aponta ${s}% das irregulares, mas também aponta, por engano, ${f}% das regulares. Se uma declaração foi apontada, a probabilidade de ela ser de fato irregular é de, aproximadamente,`,
    r: round(irr / (irr + reg), 4),
    w: [s / 100, irr / 10000, reg / (irr + reg), (irr + reg) / 10000, p / 100].map((x) => round(x, 4)),
    f: (x) => pc(x, 1),
    x: `Em 10.000 declarações: ${n(irr)} irregulares apontadas e ${n(reg)} regulares apontadas. Bayes: ${n(irr)} ÷ (${n(irr)} + ${n(reg)}) = **${pc(round(irr / (irr + reg), 4), 1)}**. Não confunda com ${s}%, que é a chance de ser apontada **sendo** irregular.`,
  };
});
add('est-probabilidade', 'uniao', 2, (r) => {
  const a = r.int(30, 60, 5);
  const b = r.int(20, 50, 5);
  const ab = r.int(Math.max(5, a + b - 90), 20, 5);
  return {
    q: `Em uma carga de processos, a probabilidade de haver multa é ${num(a / 100, 2)}, a de haver recurso é ${num(b / 100, 2)} e a de haver os dois é ${num(ab / 100, 2)}. A probabilidade de um processo, escolhido ao acaso, não ter **nem** multa **nem** recurso é`,
    r: round(1 - (a + b - ab) / 100, 4),
    w: [(a + b - ab) / 100, 1 - ab / 100, round((1 - a / 100) * (1 - b / 100), 4), Math.max(0.01, 1 - (a + b) / 100)].map((x) => round(x, 4)),
    f: (x) => num(x, dec(x, 4) < 2 ? 2 : dec(x, 4)),
    x: `P(multa ou recurso) = ${num(a / 100, 2)} + ${num(b / 100, 2)} − ${num(ab / 100, 2)} = ${num((a + b - ab) / 100, 2)}. O complementar é **${num(1 - (a + b - ab) / 100, 2)}**. Multiplicar os complementares só valeria se os eventos fossem independentes.`,
  };
});
add('est-distribuicoes', 'binomial', 2, (r) => {
  const p = r.of([0.1, 0.2, 0.3, 0.4, 0.5]);
  const k = r.of([2, 3, 4]);
  const q = 1 - p;
  return {
    q: `Cada auto de infração de um lote tem probabilidade ${n(p)} de conter erro, de forma independente. Escolhidos ${k} autos, a probabilidade de **pelo menos um** conter erro é`,
    r: round(1 - q ** k, 4),
    w: [k * p >= 1 ? 1 - p ** k : k * p, q ** k, p ** k, k * p * q ** (k - 1), 1 - p ** k].map((x) => round(x, 4)),
    f: (x) => num(x, Math.max(1, dec(x, 4))),
    x: `O contrário de "pelo menos um" é "nenhum": ${n(q)}^${k} = ${n(q ** k, 4)}. Resposta: 1 − ${n(q ** k, 4)} = **${n(1 - q ** k, 4)}**. Somar as probabilidades contaria mais de uma vez os casos com dois ou mais erros.`,
  };
});
const PHI: [number, number][] = [
  [0.5, 0.6915],
  [1, 0.8413],
  [1.5, 0.9332],
  [2, 0.9772],
];
add('est-distribuicoes', 'normal', 2, (r) => {
  const [z, f] = r.of(PHI);
  const dp = r.of([4, 6, 8, 10, 20]);
  const m = r.int(5, 20) * 10;
  const up = r.of([true, false]);
  const x = m + (up ? 1 : -1) * z * dp;
  const ok = round(1 - f, 4);
  return {
    q: `O tempo de análise de um processo, em minutos, segue distribuição normal com média ${m} e desvio-padrão ${dp}. Sabendo que P(Z ≤ ${n(z)}) = ${num(f, 4)}, a probabilidade de a análise durar ${up ? 'mais' : 'menos'} de ${n(x)} minutos é de`,
    r: ok,
    w: [f, round(2 * f - 1, 4), round(2 * ok, 4), round(f - 0.5, 4), round(ok / 2, 4)],
    f: (v) => pc(v),
    x: `z = (${n(x)} − ${m}) ÷ ${dp} = ${n(up ? z : -z)}. ${up ? `P(Z > ${n(z)}) = 1 − ${num(f, 4)}` : `Por simetria, P(Z < −${n(z)}) = P(Z > ${n(z)}) = 1 − ${num(f, 4)}`} = **${pc(ok)}**.`,
  };
});
add('est-inferencia', 'margem', 2, (r) => {
  const raiz = r.of([5, 8, 10, 20]);
  const dp = raiz * r.of([2, 3, 4, 5]);
  const z = 1.96;
  const e = round((z * dp) / raiz, 4);
  const m = r.int(10, 40) * 10;
  const ic = (a: number) => `[${n(round(m - a, 2))}; ${n(round(m + a, 2))}]`;
  return {
    q: `Uma amostra aleatória de ${raiz * raiz} autuações teve média de ${m} (em mil reais). O desvio-padrão populacional é ${dp}. Com z = 1,96, o intervalo de 95% de confiança para a média é`,
    r: e,
    w: [z * dp, (z * dp) / (raiz * raiz), dp / raiz, (1.645 * dp) / raiz, (z * dp) / raiz / 2].map((x) => round(x, 4)),
    f: ic,
    x: `Erro-padrão = ${dp} ÷ √${raiz * raiz} = ${n(dp / raiz)}. Margem = 1,96 × ${n(dp / raiz)} = ${n(e)}. Intervalo: **${ic(e)}**. Divide-se pela **raiz** do tamanho da amostra: para cortar a margem pela metade, a amostra tem de quadruplicar.`,
  };
});
add('est-inferencia', 'teste', 2, (r) => {
  const raiz = r.of([6, 8, 10, 12]);
  const dp = raiz * r.of([1, 2, 3]);
  const z = r.of([1.2, 1.5, 2.1, 2.5, 3]);
  const m0 = r.int(5, 30) * 10;
  const ep = dp / raiz;
  const md = round(m0 + z * ep, 2);
  return {
    q: `Para testar H0: μ = ${m0} contra H1: μ > ${m0}, colheu-se amostra de ${raiz * raiz} elementos, com média ${n(md)}. A população é normal, com desvio-padrão ${dp}. O valor da estatística do teste é`,
    r: z,
    w: [round((md - m0) / dp, 3), round(md - m0, 2) === z ? z * 2 : round(md - m0, 2), round(z * raiz, 2), round((md - m0) / (dp / (raiz * raiz)), 2), round(z / raiz, 3)],
    f: (x) => num(x, Math.max(1, dec(x, 3))),
    x: `z = (média − μ₀) ÷ (σ/√n) = (${n(md)} − ${m0}) ÷ (${dp}/${raiz}) = ${n(md - m0)} ÷ ${n(ep)} = **${num(z, 1)}**. A 5%, unilateral à direita (crítico 1,645), a decisão é **${z > 1.645 ? 'rejeitar' : 'não rejeitar'}** H0.`,
  };
});
add('est-regressao', 'reta', 2, (r) => {
  const b = r.of([0.5, 1.5, 2, 2.5, 3]);
  const mx = r.int(10, 40, 2);
  const a = r.int(4, 30, 2);
  const my = a + b * mx;
  const x0 = mx + r.int(2, 10, 2);
  return {
    q: `Na regressão linear simples de Y sobre X, por mínimos quadrados, obteve-se coeficiente angular ${n(b)}. As médias amostrais são ${mx} para X e ${n(my)} para Y. Para X = ${x0}, o valor previsto de Y é`,
    r: a + b * x0,
    w: [b * x0, my + b * x0, my + (x0 - mx), a + x0, my - b * (x0 - mx)],
    f: (x) => n(x),
    x: `A reta passa pelo ponto das médias: intercepto = ${n(my)} − ${n(b)} × ${mx} = ${a}. Previsto = ${a} + ${n(b)} × ${x0} = **${n(a + b * x0)}**.`,
  };
});
add('est-regressao', 'r2', 1, (r) => {
  const c = r.of([0.4, 0.5, 0.6, 0.7, 0.8, 0.9]);
  const nao = r.of([true, false]);
  const neg = r.of([true, false]);
  const ok = round(nao ? 1 - c * c : c * c, 4);
  return {
    q: `Em uma regressão linear simples com intercepto, o coeficiente de correlação entre as variáveis é ${neg ? '−' : ''}${n(c)}. A proporção da variação de Y ${nao ? '**não** explicada' : 'explicada'} pelo modelo é de`,
    r: ok,
    w: [1 - ok, 1 - c, c, (1 - c) / 2, ok + 0.1].map((x) => round(x, 4)),
    f: (x) => pc(x),
    x: `R² = (${neg ? '−' : ''}${n(c)})² = ${pc(c * c)}: é a parte **explicada**. ${nao ? `Não explicada: 100% − ${pc(c * c)} = **${pc(1 - c * c)}**.` : `Resposta: **${pc(c * c)}**; os outros ${pc(1 - c * c)} ficam no resíduo.`} O sinal da correlação só diz se Y sobe ou cai quando X sobe.`,
  };
});

// ---------- economia ----------
add('eco-micro', 'equilibrio', 1, (r) => {
  const p = r.int(4, 20);
  const b = r.of([2, 3, 4]);
  const d = r.of([1, 2, 3, 5].filter((x) => x !== b));
  const q = r.int(4, 20) * 5;
  const a = q + b * p;
  const c = q - d * p;
  const s = c === 0 ? `${d}P` : c > 0 ? `${c} + ${d}P` : `−${-c} + ${d}P`;
  return {
    q: `Em um mercado competitivo, a demanda é Qd = ${a} − ${b}P e a oferta é Qs = ${s}. A quantidade de equilíbrio é`,
    r: q,
    w: [p, a - b, a - b * (p + 1), q + d * 2, Math.abs(c) || q * 2],
    f: (x) => n(x),
    x: `Iguala-se demanda e oferta: ${a} − ${b}P = ${s}, logo ${b + d}P = ${a - c} e P = ${p}. Quantidade = ${a} − ${b} × ${p} = **${q}**. Cuidado com o comando: ${p} é o **preço**.`,
  };
});
add('eco-micro', 'elasticidade', 2, (r) => {
  const b = r.of([2, 4, 5]);
  const p = r.int(4, 20, 2);
  const e = r.of([0.5, 0.8, 1.5, 2, 2.5]);
  const q = (b * p) / e;
  if (dec(q, 3) > 0) return M.find((x) => x.id === 'g.eco-micro.elasticidade')!.f(r);
  return {
    q: `A demanda de um bem é Q = ${n(q + b * p)} − ${b}P. Ao preço de ${p}, o valor absoluto da elasticidade-preço da demanda é`,
    r: e,
    w: [b, 1 / e, round(q / (b * p) / b, 2), round(p / q, 2), round((b * p) / (q + b * p), 2)].map((x) => round(x, 2)),
    f: (x) => num(x, Math.max(1, dec(x, 2))),
    x: `Q = ${n(q + b * p)} − ${b} × ${p} = ${n(q)}. Elasticidade = inclinação × P/Q = ${b} × ${p}/${n(q)} = **${num(e, 1)}**: demanda ${e > 1 ? '**elástica** (subir o preço reduz a receita)' : '**inelástica** (subir o preço aumenta a receita)'}. A inclinação, sozinha, não é a elasticidade.`,
  };
});
add('eco-mercados', 'monopolio', 2, (r) => {
  const b = r.of([1, 2]);
  const q = r.int(5, 20);
  const cm = r.int(2, 10) * 2;
  const a = cm + 2 * b * q;
  return {
    q: `Um monopolista enfrenta a demanda P = ${a} − ${b === 1 ? '' : b}Q e tem custo marginal constante de ${cm}. O preço que maximiza o lucro é`,
    r: a - b * q,
    w: [cm, q, (a + cm) / 2 + b, a - 2 * b * q + b, a / 2, a - b],
    f: (x) => n(x),
    x: `Receita marginal = ${a} − ${2 * b}Q. Iguala-se ao custo marginal: ${a} − ${2 * b}Q = ${cm}, logo Q = ${q}. O preço vem da **demanda**, não da receita marginal: ${a} − ${b === 1 ? '' : `${b} × `}${q} = **${a - b * q}**. Em concorrência perfeita seria ${cm}.`,
  };
});
add('eco-macro', 'pib', 1, (r) => {
  const [c, i, g, x, im] = [r.int(50, 90) * 10, r.int(10, 30) * 10, r.int(10, 30) * 10, r.int(5, 20) * 10, r.int(5, 20) * 10];
  const tr = r.int(2, 8) * 10;
  return {
    q: `Em bilhões de reais, uma economia teve: consumo das famílias, ${c}; investimento bruto, ${i}; consumo do governo em bens e serviços, ${g}; transferências de assistência às famílias, ${tr}; exportações, ${x}; importações, ${im}. O PIB, pela ótica da despesa, foi de`,
    r: c + i + g + x - im,
    w: [c + i + g + x - im + tr, c + i + g + x + im, c + i + g, c + i + g - x + im, c + i + g + x],
    f: (v) => n(v),
    x: `PIB = C + I + G + X − M = ${c} + ${i} + ${g} + ${x} − ${im} = **${n(c + i + g + x - im)}**. **Transferências** não entram: não são compra de bem ou serviço (aparecem quando a família gasta).`,
  };
});
add('eco-islm', 'multiplicador', 2, (r) => {
  const t = r.of([0, 0.25]);
  const c = r.of(t ? [0.5, 0.8] : [0.5, 0.6, 0.75, 0.8]);
  const k = 1 / (1 - c * (1 - t));
  const dg = r.int(2, 12) * 10;
  const ok = round(k * dg, 2);
  return {
    q: `Em uma economia fechada, sem efeito sobre os juros, a propensão marginal a consumir é ${n(c)}${t ? ` e há imposto proporcional de ${t * 100}% sobre a renda` : ' e os impostos são autônomos'}. O governo aumenta seus gastos em ${dg}. A renda de equilíbrio aumenta em`,
    r: ok,
    w: [t ? round(dg / (1 - c), 2) : round((dg * c) / (1 - c), 2), dg, round(dg * c, 2), round(dg / c, 2), round(dg * (1 + c), 2)],
    f: (x) => n(x),
    x: t
      ? `Multiplicador com imposto sobre a renda: 1 ÷ [1 − ${n(c)} × (1 − ${n(t)})] = ${n(k, 2)}. Aumento da renda = ${n(k, 2)} × ${dg} = **${n(ok)}**. O imposto funciona como vazamento e reduz o multiplicador, que sem ele seria ${n(1 / (1 - c))}.`
      : `Multiplicador dos gastos = 1 ÷ (1 − ${n(c)}) = ${n(k)}. Aumento da renda = ${n(k)} × ${dg} = **${n(ok)}**. O multiplicador dos **impostos** seria menor: ${n(c)} ÷ (1 − ${n(c)}) = ${n(c / (1 - c))}.`,
  };
});
add('eco-publicas', 'divida', 3, (r) => {
  const d = r.of([50, 60, 80, 100]);
  const g = r.of([1, 2, 3]);
  const j = g + r.of([2, 3, 4]);
  return {
    q: `A dívida pública equivale a ${d}% do PIB. A taxa real de juros é de ${j}% ao ano e o PIB real cresce ${g}% ao ano. Pela aproximação usual (diferença entre as taxas), o superávit primário que mantém estável a relação dívida/PIB é de`,
    r: (d * (j - g)) / 10000,
    w: [(d * j) / 10000, (d * g) / 10000, (d * (j + g)) / 10000, (j - g) / 100],
    f: (x) => `${pc(x)} do PIB`,
    x: `Superávit necessário ≈ (juros reais − crescimento) × dívida = (${j}% − ${g}%) × ${d}% = **${pc((d * (j - g)) / 10000)} do PIB**. Quando o PIB cresce mais que os juros, a dívida cai em proporção mesmo com déficit pequeno.`,
  };
});

// ---------- comércio exterior ----------
add('cin-incoterms', 'cif', 1, (r) => {
  const fob = r.int(10, 60) * 1000;
  const fr = r.int(1, 8) * 500;
  const sg = r.int(1, 8) * 100;
  const it = r.int(2, 9) * 100;
  return {
    q: `O vendedor gastará ${us(it)} com transporte interno até o porto de embarque, valor já embutido no preço FOB de ${us(fob)}. O frete internacional é de ${us(fr)} e o seguro internacional, de ${us(sg)}. O preço CIF é de`,
    r: fob + fr + sg,
    w: [fob + fr, fob + fr + sg + it, fob + sg, fob - it + fr + sg],
    f: us,
    x: `CIF = FOB + frete + seguro internacionais = **${us(fob + fr + sg)}**. Sem o seguro seria CFR (${us(fob + fr)}). O transporte até o porto já está no FOB. No CIF o vendedor **paga** o frete, mas o risco passa ao comprador quando a carga é posta a bordo.`,
  };
});
add('cin-cambio', 'real', 2, (r) => {
  const e0 = r.of([4, 5]);
  const e1 = e0 * r.of([1.1, 1.2]);
  const px = r.of([1.1, 1.25]);
  const pb = r.of([1.1, 1.2, 1.32].filter((x) => Math.abs((e1 / e0) * px - x) > 0.01));
  const v = round(((e1 / e0) * px) / pb - 1, 4);
  const t = (x: number) => `${x >= 0 ? 'depreciou' : 'apreciou'} ${pc(Math.abs(x), 1)}`;
  return {
    q: `Em um período, a cotação do dólar passou de R$ ${num(e0, 2)} para R$ ${num(e1, 2)}. Os preços subiram ${pc(px - 1)} nos Estados Unidos e ${pc(pb - 1)} no Brasil. Em termos reais, o real, aproximadamente,`,
    r: v,
    w: [],
    f: t,
    x: `Câmbio real = câmbio nominal × preços externos ÷ preços internos: ${n(e1 / e0)} × ${n(px)} ÷ ${n(pb)} = ${n(1 + v, 3)}. O real **${t(v)}**: depreciação real ganha quem exporta; apreciação, quem importa.`,
    ...{ alts: [t(v), ...[-v || 0.05, e1 / e0 - 1, round((e1 / e0) * pb * (1 / px) - 1, 4), 1 - e1 / e0, round((e1 / e0) * px * pb - 1, 4), 0.35, -0.35].map(t)] },
  } as Draft;
});
add('adu-tributos', 'base', 2, (r) => {
  const fob = r.int(50, 200, 10) * 1000;
  const fr = r.int(4, 20) * 1000;
  const sg = r.int(1, 4) * 500;
  const cp = r.int(1, 4) * 500;
  const ii = r.of([10, 12, 14, 16, 20]);
  const va = fob + fr + sg;
  return {
    q: `Uma importação teve preço FOB de ${rs(fob)}, frete internacional de ${rs(fr)}, seguro internacional de ${rs(sg)} e movimentação no porto brasileiro, destacada do frete, de ${rs(cp)}. Com alíquota de ${ii}%, o Imposto de Importação é de`,
    r: round((va * ii) / 100),
    w: [round((fob * ii) / 100), round(((va + cp) * ii) / 100), round(((fob + fr) * ii) / 100), round(((fob + sg) * ii) / 100)],
    f: rs,
    x: `Valor aduaneiro = FOB + frete + seguro internacionais = ${rs(va)}. Gasto **no território nacional**, destacado do frete, fica fora (Decreto 11.090/2022). II = ${ii}% × ${rs(va)} = **${rs(round((va * ii) / 100))}**.`,
  };
});
add('adu-tributos', 'cbs', 3, (r) => {
  const va = r.int(10, 40) * 10000;
  const ii = r.of([10, 14, 20]);
  const tx = r.int(2, 9) * 100;
  const al = r.of([8, 9, 10]);
  const vii = (va * ii) / 100;
  const ok = round(((va + vii + tx) * al) / 100);
  return {
    q: `Em 2027, uma mercadoria sem incidência de Imposto Seletivo foi importada com valor aduaneiro de ${rs(va)}, Imposto de Importação de ${ii}% e taxa do Siscomex e AFRMM que somaram ${rs(tx)}. Supondo alíquota de ${al}% para a CBS, o valor devido dessa contribuição é de`,
    r: ok,
    w: [round((va * al) / 100), round(((va + vii) * al) / 100), round((((va + vii + tx) / (1 - al / 100)) * al) / 100), round(((va + tx) * al) / 100)],
    f: rs,
    x: `A base da CBS na importação é o valor aduaneiro **mais** II, taxa do Siscomex, AFRMM e demais encargos da LC 214/2025: ${rs(va + vii + tx)}. A CBS é cobrada **por fora** (não integra a própria base): ${al}% × ${rs(va + vii + tx)} = **${rs(ok)}**.`,
  };
});
add('adu-simplificados', 'remessa', 2, (r) => {
  const prod = r.int(55, 400, 5);
  const fr = r.int(5, 40, 5);
  const cert = r.of([true, true, false]);
  const b = prod + fr;
  const ok = cert ? b * 0.6 - 30 : b * 0.6;
  return {
    q: `Uma pessoa física comprou, em site ${cert ? '**certificado**' : '**não certificado**'} no Programa Remessa Conforme, um produto de ${us(prod)}, com frete de ${us(fr)}. Pelas regras em vigor desde 12/5/2026, o Imposto de Importação é de`,
    r: ok,
    w: [cert ? b * 0.6 : b * 0.6 - 30, cert ? prod * 0.6 - 30 : prod * 0.6, b * 0.6 - 20, b * 0.2, (b - 50) * 0.6],
    f: us,
    x: `A base inclui o frete: ${us(b)}. 60% = ${us(b * 0.6)}${cert ? `; no site certificado, acima de US$ 50, deduzem-se US$ 30: **${us(ok)}**` : `, sem dedução, porque o site não é certificado: **${us(ok)}**`}. Até US$ 50, em site certificado, a alíquota é zero.`,
  };
});
add('adu-simplificados', 'bagagem', 1, (r) => {
  const [via, cota] = r.of<[string, number]>([
    ['aérea', 1000],
    ['terrestre', 500],
  ]);
  const ex = r.int(1, 16) * 50;
  const livros = r.int(1, 6) * 50;
  return {
    q: `Um viajante voltou ao Brasil por via ${via} com presentes no valor de ${us(cota + ex)} e livros no valor de ${us(livros)}, tudo declarado. O Imposto de Importação devido é de`,
    r: ex / 2,
    w: [(ex + livros) / 2, (cota + ex) / 2, ex, Math.abs(cota + ex - (cota === 1000 ? 500 : 1000)) / 2, ex * 0.6],
    f: us,
    x: `Livros são isentos e não gastam a cota. Cota por via ${via}: ${us(cota)}. Excedente: ${us(ex)}. No regime especial (RTE), 50% **só sobre o excedente**: **${us(ex / 2)}**.`,
  };
});

// ---------- tributos federais e previdência ----------
add('fed-irpj-presumido', 'trimestre', 2, (r) => {
  const [at, p] = r.of<[string, number]>([
    ['comércio', 8],
    ['prestação de serviços em geral', 32],
  ]);
  const rec = p === 8 ? r.int(10, 24) * 50000 : r.int(5, 12) * 100000;
  const ap = r.int(2, 10) * 5000;
  const base = (rec * p) / 100 + ap;
  const ad = Math.max(0, base - 60000) * 0.1;
  const ok = base * 0.15 + ad;
  return {
    q: `Uma empresa de ${at}, no lucro presumido e com receita anual inferior a R$ 5 milhões, teve no trimestre receita bruta de ${rs(rec)} e rendimentos de aplicações financeiras de ${rs(ap)}. O IRPJ do trimestre, com o adicional e antes de deduções, é de`,
    r: round(ok),
    w: [base * 0.15, base * 0.25, round(((rec + ap) * p) / 100) * 0.15 + Math.max(0, ((rec + ap) * p) / 100 - 60000) * 0.1, (base - ap) * 0.15 + Math.max(0, base - ap - 60000) * 0.1, base * 0.15 + Math.max(0, base - 20000) * 0.1].map((x) => round(x)),
    f: rs,
    x: `Base = ${p}% × ${rs(rec)} + aplicações, que entram **integralmente** = ${rs(base)}. IRPJ = 15% = ${rs(round(base * 0.15))}${ad ? ` + adicional de 10% sobre o que passa de R$ 60 mil no trimestre (${rs(round(ad))})` : ' (sem adicional, porque a base não passa de R$ 60 mil)'} = **${rs(round(ok))}**.`,
  };
});
add('fed-irpj-real', 'lalur', 2, (r) => {
  const l = r.int(40, 120, 10) * 10000;
  const ad = r.int(2, 12) * 10000;
  const ex = r.int(1, 8) * 10000;
  const aj = l + ad - ex;
  const pf = r.int(15, 60, 5) * 10000;
  const c = Math.min(pf, aj * 0.3);
  return {
    q: `Uma companhia no lucro real teve lucro antes do IRPJ de ${rs(l)}, adições de ${rs(ad)} e exclusões de ${rs(ex)}. Há prejuízos fiscais de anos anteriores, controlados no Lalur, de ${rs(pf)}. O lucro real do período é de`,
    r: aj - c,
    w: [aj - (c === pf ? aj * 0.3 : pf), aj, l - ad + ex - Math.min(pf, (l - ad + ex) * 0.3), l - Math.min(pf, l * 0.3), aj * 0.7 - ad].map((x) => round(x)),
    f: rs,
    x: `Lucro líquido ajustado = ${rs(l)} + ${rs(ad)} − ${rs(ex)} = ${rs(aj)}. A compensação é limitada a **30% desse valor** (${rs(aj * 0.3)}); ${c === pf ? 'o prejuízo cabe inteiro' : 'o que sobra fica para os anos seguintes, sem prazo'}. Lucro real = **${rs(aj - c)}**.`,
  };
});
add('prev-custeio', 'folha', 2, (r) => {
  const f = r.int(10, 60) * 10000;
  const ci = r.int(1, 6) * 10000;
  const rat = r.of([1, 2, 3]);
  const fap = r.of([0.5, 1, 1.5, 2]);
  const ok = (f * 20) / 100 + (f * rat * fap) / 100 + (ci * 20) / 100;
  return {
    q: `Uma empresa em geral pagou no mês ${rs(f)} a empregados e ${rs(ci)} a contribuintes individuais sem vínculo. Seu grau de risco ambiental do trabalho gera RAT de ${rat}%, e o Fator Acidentário de Prevenção (FAP) é ${num(fap, 1)}. Sem contar as contribuições para terceiros, a parte **patronal** é de`,
    r: round(ok),
    w: [(f * (20 + rat) + ci * 20) / 100, ((f + ci) * (20 + rat * fap)) / 100, (f * (20 + rat * fap)) / 100, ((f + ci) * 20) / 100, (f * (20 + rat * fap) + ci * 11) / 100].map((x) => round(x)),
    f: rs,
    x: `Empregados: 20% + RAT ajustado (${rat}% × ${num(fap, 1)} = ${n(rat * fap)}%) sobre ${rs(f)} = ${rs(round((f * (20 + rat * fap)) / 100))}. Contribuintes individuais: 20% de ${rs(ci)} = ${rs((ci * 20) / 100)}; sobre eles **não** há RAT. Total: **${rs(round(ok))}** (Lei 8.212/1991, art. 22).`,
  };
});
add('ref-creditos', 'conta', 1, (r) => {
  const v = r.int(20, 80) * 10000;
  const c = r.int(5, 18) * 10000;
  const u = r.int(1, 4) * 10000;
  const al = r.of([25, 26, 28]);
  return {
    q: `No período, um contribuinte do regime regular do IBS e da CBS vendeu ${rs(v)} (sem os tributos), comprou insumos de ${rs(c)} e pagou ${rs(u)} por bens de **uso e consumo pessoal** dos sócios, tudo tributado. Supondo alíquota total de ${al}% em todas as operações, o valor a recolher é de`,
    r: ((v - c) * al) / 100,
    w: [((v - c - u) * al) / 100, (v * al) / 100, ((v - c + u) * al) / 100, (((v - c) / (1 + al / 100)) * al) / 100].map((x) => round(x)),
    f: rs,
    x: `Débito: ${al}% × ${rs(v)} = ${rs((v * al) / 100)}. Crédito amplo sobre as compras da atividade: ${al}% × ${rs(c)} = ${rs((c * al) / 100)}. Bem de **uso e consumo pessoal** não dá crédito (LC 214/2025, art. 57). A recolher: **${rs(((v - c) * al) / 100)}**.`,
  };
});

// ---------- montagem ----------
const byId = new Map(M.map((m) => [m.id, m]));
export const baseId = (id: string) => {
  const at = id.indexOf('~');
  return at < 0 ? id : id.slice(0, at);
};
/** Sorteia números novos quando a questão é um modelo; as outras voltam como estão. */
export const renew = (id: string) => (byId.has(baseId(id)) ? `${baseId(id)}~${Math.floor(Math.random() * 36 ** 5).toString(36)}` : id);

/** A questão pronta para uma semente. O código é o do modelo, para o histórico ficar junto. */
export function made(id: string): Question | undefined {
  const m = byId.get(baseId(id));
  if (!m) return;
  const d = m.f(rnd(id.slice(m.id.length + 1) || '0')) as Draft & { alts?: string[] };
  const a = d.alts ? [...new Set(d.alts)].slice(0, 5) : five(d.r, d.w, d.f);
  return { id: m.id, b: m.b, n: m.n, l: m.l, q: rich([d.q]), a: a.map((x) => inline(x)), x: rich([d.x]), o: 'autoral', v: 'autoral', g: 1 };
}
/** Um exemplar de cada modelo, para contar, filtrar e sortear. */
export const GERADAS: Question[] = M.map((m) => made(m.id)!);
