// Desenhos dos selos: uma vinheta por disciplina e fundos gravados como os de papel-moeda.
// Tudo é SVG próprio, em uma cor só (currentColor), para servir a qualquer tinta e tema.
// Classes: f1, f2, f3 preenchem em tons da mesma tinta; s1 e s2 são traços; k é a cor do fundo do selo.
import type { ReactNode } from 'react';

const V: Record<string, ReactNode> = {
  met: (
    <>
      <circle className="f3" cx="80" cy="50" r="40" />
      <circle className="s1" cx="80" cy="50" r="40" style={{ strokeWidth: 4 }} />
      <path className="s2" d="M80 16v7M80 77v7M46 50h7M107 50h7M56 26l5 5M99 69l5 5M104 26l-5 5M61 69l-5 5" />
      <path className="f1" d="M100 24 86 55l-11-10z" />
      <path className="f2" d="M60 76 75 45l11 10z" />
      <circle className="k" cx="80.500" cy="50" r="4" />
    </>
  ),
  tri: (
    <>
      <path className="f1" d="M60 88h40a3 3 0 0 0 0-6H88a5 5 0 0 1-5-5V28h-6v49a5 5 0 0 1-5 5H60a3 3 0 0 0 0 6z" />
      <circle className="f1" cx="80" cy="20" r="6.500" />
      <path className="s1" style={{ strokeWidth: 4.500 }} d="M32 34c20-2 28-9 48-9s28 1 48 3" />
      <path className="s2" d="M32 34 17 64M32 34l15 30M128 28l-15 29M128 28l15 29" />
      <path className="f1" d="M13 64h38c0 10-8 15-19 15S13 74 13 64zM109 57h38c0 10-8 15-19 15s-19-5-19-15z" />
      <path className="f2" d="M22 58h20v5H22zM24 51.500h20v5H24zM21 45h20v5H21z" />
      <path className="f2" d="M115 56V44l13-11 13 11v12z" />
      <path className="k" d="M124.500 56V47h7v9z" />
    </>
  ),
  ref: (
    <>
      <g className="s1" style={{ strokeWidth: 3.200 }}>
        <path className="o2" d="M26 14c44 0 40 20 86 20M26 32c40 0 44 2 86 2M26 50c36 0 44-16 86-16" />
        <path className="o1" d="M26 50c36 0 44 18 86 18M26 68c40 0 44 0 86 0M26 86c44 0 40-18 86-18" />
      </g>
      <circle className="f2" cx="22" cy="14" r="7.500" />
      <circle className="f1" cx="22" cy="32" r="7.500" />
      <circle className="f2" cx="22" cy="50" r="7.500" />
      <circle className="f1" cx="22" cy="68" r="7.500" />
      <circle className="f2" cx="22" cy="86" r="7.500" />
      <circle className="f1" cx="126" cy="34" r="15" />
      <circle className="f1" cx="126" cy="68" r="15" />
      <path className="ks" d="m119.500 34 4.500 4.500 8.500-9M119.500 68l4.500 4.500 8.500-9" />
    </>
  ),
  fed: (
    <>
      <path className="f2" d="M30 38 80 13l50 25z" />
      <path className="f1" d="M28 37h104v7H28zM24 84h112v6H24zM32 77h96v7H32z" />
      <path className="f1" d="M36 46h8v30h-8zM52 46h8v30h-8zM68 46h8v30h-8zM84 46h8v30h-8zM100 46h8v30h-8zM116 46h8v30h-8z" />
      <circle className="k" cx="80" cy="28" r="5" />
      <path className="s1" d="M80 13V3" />
      <path className="f1" d="M80 3h17l-4 4.500 4 4.500H80z" />
    </>
  ),
  ba: (
    <>
      <circle className="f3" cx="112" cy="32" r="22" />
      <circle className="f2" cx="112" cy="32" r="13" />
      <path className="f1" d="M92 80 96 46h14l4 34z" />
      <path className="k" d="M95 55h16.500l.8 7H94.200zM93.400 69h19.700l.8 6H92.700z" />
      <path className="f1" d="M94 39h18v7H94zM98 31h10v8H98zM103 25l7 6H96z" />
      <path className="s1" style={{ strokeWidth: 4.500 }} d="M50 80c2-18-3-30 5-44" />
      <path className="f1" d="M55 36c-6-11-18-14-28-8 9 0 17 2 28 8zM55 36c-11-3-22 2-26 13 8-6 15-10 26-13zM55 36c4-12 15-17 26-13-9 2-16 6-26 13zM55 36c11-1 20 7 21 18-6-8-11-13-21-18zM55 36c-2-11 3-20 12-24-4 8-7 14-12 24z" />
      <path className="f2" d="M14 80c12-5 22-5 33-2s21 4 33 0 22-4 33-1 21 4 33 1v14H14z" />
      <path className="ks" style={{ strokeWidth: 2 }} d="M26 88c6-3 11-3 17 0s11 3 17 0M92 88c6-3 11-3 17 0s11 3 17 0" />
    </>
  ),
  mun: (
    <>
      <circle className="f3" cx="118" cy="26" r="13" />
      <path className="f2" d="M16 86V54l17-13 17 13v32z" />
      <path className="f1" d="M58 86V36h26v50zM55 36l16-16 16 16z" />
      <circle className="k" cx="71" cy="48" r="7" />
      <path className="s2" d="M71 44v4l3 2" />
      <path className="k" d="M66 86V70a5 5 0 0 1 10 0v16zM27 86V70h12v16zM27 57h4.500v5H27zM34.500 57H39v5h-4.500z" />
      <path className="f2" d="M94 86V44h26v42z" />
      <path className="k" d="M99 50h5v6h-5zM110 50h5v6h-5zM99 62h5v6h-5zM110 62h5v6h-5zM99 74h5v6h-5zM110 74h5v6h-5z" />
      <path className="f1" d="M126 86V62l10-9 10 9v24zM10 85h140v5H10z" />
    </>
  ),
  con: (
    <>
      <path className="s2" d="M80 34V10M64 35 54 14M96 35l10-21M49 38 34 24M111 38l15-14" />
      <path className="f3" d="M80 46C66 36 44 35 24 41v42c20-5 42-4 56 6 14-10 36-11 56-6V41c-20-6-42-5-56 5z" />
      <path className="s1" d="M80 46C66 36 44 35 24 41v42c20-5 42-4 56 6 14-10 36-11 56-6V41c-20-6-42-5-56 5zM80 46v43" />
      <path className="s2" d="M34 52c12-2 24-1 36 4M34 62c12-2 24-1 36 4M34 72c12-2 24-1 36 4M126 52c-12-2-24-1-36 4M126 62c-12-2-24-1-36 4" />
      <path className="f1" d="M104 66.500h14v21l-7-5.500-7 5.500z" />
    </>
  ),
  adm: (
    <>
      <path className="f3" d="M26 16h66v72H26z" />
      <path className="s1" d="M26 16h66v72H26z" />
      <path className="s2" d="M48 32h34M48 46h34M48 60h22M48 74h16" />
      <path className="s1" style={{ strokeWidth: 3 }} d="m33.500 31 3 3 5-6M33.500 45l3 3 5-6M33.500 59l3 3 5-6" />
      <path className="f1" d="M112 22a11 11 0 0 1 11 11c0 8-5 12-5 22h-12c0-10-5-14-5-22a11 11 0 0 1 11-11z" />
      <path className="f1" d="M94 57h36a5 5 0 0 1 5 5v11H89V62a5 5 0 0 1 5-5z" />
      <path className="f2" d="M89 76h46v6H89z" />
      <path className="s1" d="M84 89h56" />
    </>
  ),
  prev: (
    <>
      <path className="f1" d="M28 50C30 26 53 10 80 10s50 16 52 40c-4-5-13-5-17.300 0-4.400-5-13-5-17.400 0-4.300-5-13-5-17.300 0-4.300-5-13-5-17.300 0-4.400-5-13-5-17.400 0-4.300-5-13-5-17.300 0z" />
      <path className="ks" style={{ strokeWidth: 1.800 }} d="M80 11c-10 9-16 22-17 37M80 11c10 9 16 22 17 37" />
      <path className="s1" style={{ strokeWidth: 4 }} d="M80 48v31c0 11-15 11-15 1" />
      <circle className="f2" cx="46" cy="64" r="7" />
      <path className="f2" d="M33 90c0-9 5-16 13-16s13 7 13 16z" />
      <circle className="f2" cx="106" cy="62" r="7.500" />
      <path className="f2" d="M92 90c0-10 6-17 14-17s14 7 14 17z" />
      <circle className="f1" cx="128" cy="72" r="5.500" />
      <path className="f1" d="M118 90c0-7 4-11 10-11s10 4 10 11z" />
    </>
  ),
  adu: (
    <>
      <path className="f1" d="M36 26h12v60H36z" />
      <path className="ks" style={{ strokeWidth: 2 }} d="m37 34 10 8-10 8 10 8-10 8 10 8-10 8" />
      <path className="f1" d="M22 16h118v8H22zM36 8h12l6 8H30z" />
      <path className="f2" d="M20 24h18v13H20z" />
      <path className="s2" d="m48 10 62 7" />
      <path className="s1" d="M112 24v12M96 44l16-8 16 8" />
      <path className="f2" d="M90 44h44v22H90z" />
      <path className="ks" style={{ strokeWidth: 2 }} d="M97 48v14M104.500 48v14M112 48v14M119.500 48v14M127 48v14" />
      <path className="f3" d="M60 72h38v14H60z" />
      <path className="f1" d="M102 72h42v14h-42z" />
      <path className="ks" style={{ strokeWidth: 2 }} d="M109 75v8M116 75v8M123 75v8M130 75v8M137 75v8" />
      <path className="s2" d="M67 75v8M74 75v8M81 75v8M88 75v8" />
      <path className="f1" d="M14 86h134v4H14z" />
    </>
  ),
  cin: (
    <>
      <circle className="f3" cx="58" cy="38" r="31" />
      <path className="s2" d="M27 38h62M58 7v62M58 7c-15 9-15 53 0 62M58 7c15 9 15 53 0 62M32 21c16 8 36 8 52 0" />
      <path className="f2" d="M34 44h20v15H34zM78 44h20v15H78z" />
      <path className="f1" d="M56 44h20v15H56zM45 27h20v15H45z" />
      <path className="f1" d="M106 26h20v33h-20zM110 16h6v10h-6z" />
      <path className="k" d="M110 31h12v5h-12zM110 40h12v3h-12z" />
      <path className="f1" d="M16 61h128l-12 21H30z" />
      <path className="s1" d="M10 90c8-5 15-5 23 0s15 5 23 0 15-5 23 0 15 5 23 0 15-5 23 0 15 5 23 0" />
    </>
  ),
  cont: (
    <>
      <path className="f3" d="M30 12h76a5 5 0 0 1 5 5v66a5 5 0 0 1-5 5H30a5 5 0 0 1-5-5V17a5 5 0 0 1 5-5z" />
      <path className="s1" d="M30 12h76a5 5 0 0 1 5 5v66a5 5 0 0 1-5 5H30a5 5 0 0 1-5-5V17a5 5 0 0 1 5-5z" />
      <path className="s1" style={{ strokeWidth: 3.600 }} d="M36 30h64M68 30v48" />
      <path className="f1" d="M38 37h23v5H38zM38 47h17v5H38zM38 57h20v5H38z" />
      <path className="f2" d="M75 37h18v5H75zM75 47h23v5H75z" />
      <path className="f1" d="M110 80h30v8h-30zM113 70h30v8h-30zM108 60h30v8h-30z" />
      <path className="ks" style={{ strokeWidth: 1.800 }} d="M117 82v4M124 82v4M131 82v4M120 72v4M127 72v4M134 72v4M115 62v4M122 62v4M129 62v4" />
    </>
  ),
  aud: (
    <>
      <path className="f3" d="M30 10h44l18 18v60H30z" />
      <path className="s1" d="M74 10H30v78h62V28zM74 10v18h18" />
      <path className="s2" d="M41 34h24M41 46h16M41 58h14M41 70h18" />
      <circle className="k" cx="96" cy="54" r="25" />
      <circle className="s1" style={{ strokeWidth: 5.500 }} cx="96" cy="54" r="25" />
      <path className="f2" d="M83 60h6v7h-6zM93 52h6v15h-6zM103 44h6v23h-6z" />
      <path className="s1" style={{ strokeWidth: 10 }} d="m117 75 14 14" />
    </>
  ),
  rlm: (
    <>
      <circle className="f3" cx="92" cy="36" r="25" />
      <circle className="s1" cx="92" cy="36" r="25" />
      <path className="s2" d="M92 36h25M92 36V11" />
      <path className="f2" d="M18 86 49 24l31 62z" />
      <path className="s1" d="M18 86 49 24l31 62z" />
      <path className="s2" d="M49 24v62M49 78h8v8" />
      <path className="f1" d="m122 44 24 12v24l-24 12-24-12V56z" />
      <path className="ks" style={{ strokeWidth: 2.200 }} d="m99 57 23 11 23-11M122 68v22" />
    </>
  ),
  est: (
    <>
      <path className="f3" d="M34 70h10v14H34zM46 56h10v28H46zM58 38h10v46H58zM70 25h10v59H70zM82 25h10v59H82zM94 38h10v46H94zM106 56h10v28h-10z" />
      <path className="f1" d="M112 62c6 10 14 18 30 20v2h-30z" />
      <path className="s1" style={{ strokeWidth: 3.600 }} d="M16 82c36-2 40-64 64-64s28 62 64 64" />
      <path className="s2" strokeDasharray="4 5" d="M80 18v66" />
      <path className="f1" d="M12 84h136v4H12z" />
    </>
  ),
  dad: (
    <>
      <path className="s2" d="M62 34h30M62 54l34 20M92 34l34-14M92 34l36 22M96 74l32-18M62 72l34 2" />
      <path className="f2" d="M18 24v54c0 6 10 10 23 10s23-4 23-10V24z" />
      <path className="ks" style={{ strokeWidth: 2.400 }} d="M18 42c0 6 10 10 23 10s23-4 23-10M18 60c0 6 10 10 23 10s23-4 23-10" />
      <ellipse className="f1" cx="41" cy="24" rx="23" ry="10" />
      <circle className="f1" cx="92" cy="34" r="9" />
      <circle className="f1" cx="96" cy="74" r="8" />
      <circle className="f2" cx="128" cy="20" r="7.500" />
      <circle className="f1" cx="130" cy="56" r="10" />
      <circle className="k" cx="92" cy="34" r="3" />
      <circle className="k" cx="130" cy="56" r="3.500" />
    </>
  ),
  por: (
    <>
      <path className="f3" d="M18 18h16v16c0 10-5 15-14 16v-7c4-1 6-4 6-9h-8zM42 18h16v16c0 10-5 15-14 16v-7c4-1 6-4 6-9h-8z" />
      <path className="s1" d="M14 86c14-12 22 4 34-4s12-12 22-6" />
      <g transform="rotate(42 100 48)">
        <path className="f2" d="M88 2h24v14H88z" />
        <path className="f1" d="M86 18h28c1 16 6 26 8 36L100 96 78 54c2-10 7-20 8-36z" />
        <path className="ks" style={{ strokeWidth: 2.400 }} d="M100 92V58" />
        <circle className="k" cx="100" cy="53" r="5" />
      </g>
    </>
  ),
  ing: (
    <>
      <path className="f1" d="M26 12h58a9 9 0 0 1 9 9v27a9 9 0 0 1-9 9H48L34 70V57h-8a9 9 0 0 1-9-9V21a9 9 0 0 1 9-9z" />
      <path className="ks" style={{ strokeWidth: 3 }} d="M30 26h50M30 35h38M30 44h44" />
      <path className="kf" d="M84 36h48a9 9 0 0 1 9 9v25a9 9 0 0 1-9 9h-6v12l-14-12H84a9 9 0 0 1-9-9V45a9 9 0 0 1 9-9z" />
      <path className="f3" d="M84 36h48a9 9 0 0 1 9 9v25a9 9 0 0 1-9 9h-6v12l-14-12H84a9 9 0 0 1-9-9V45a9 9 0 0 1 9-9z" />
      <path className="s1" d="M84 36h48a9 9 0 0 1 9 9v25a9 9 0 0 1-9 9h-6v12l-14-12H84a9 9 0 0 1-9-9V45a9 9 0 0 1 9-9z" />
      <path className="s2" d="M88 51h40M88 60h28" />
    </>
  ),
  eco: (
    <>
      <path className="s1" d="M26 10v76h120" />
      <path className="s2" strokeDasharray="4 5" d="M26 55h58v31" />
      <path className="s1 o2" style={{ strokeWidth: 3.800 }} d="M40 78c34-4 64-26 86-60" />
      <path className="s1" style={{ strokeWidth: 3.800 }} d="M38 20c18 34 48 54 92 58" />
      <circle className="f1" cx="83" cy="55" r="7" />
      <circle className="f2" cx="126" cy="50" r="15" />
      <path className="ks" d="m120 57 12-14M121 45.500a1.800 1.800 0 1 0 .1 0zM131 54.500a1.800 1.800 0 1 0 .1 0z" />
    </>
  ),
  agp: (
    <>
      <path className="s1" d="M80 30v14M34 58V44h92v14M80 44v14" />
      <rect className="f1" x="56" y="10" width="48" height="21" rx="5" />
      <rect className="f2" x="14" y="57" width="40" height="19" rx="5" />
      <rect className="f1" x="60" y="57" width="40" height="19" rx="5" />
      <rect className="f2" x="106" y="57" width="40" height="19" rx="5" />
      <path className="ks" style={{ strokeWidth: 2.600 }} d="M66 20.500h28M22 66.500h24M68 66.500h24M114 66.500h24" />
      <path className="s2" d="M34 76v11h92V76M80 76v11" />
    </>
  ),
  igr: (
    <>
      <circle className="f3" cx="40" cy="40" r="15" />
      <path className="f3" d="M12 90c0-20 12-31 28-31s28 11 28 31z" />
      <circle className="f2" cx="120" cy="40" r="15" />
      <path className="f2" d="M92 90c0-20 12-31 28-31s28 11 28 31z" />
      <circle className="kf" cx="80" cy="32" r="20" />
      <path className="kf" d="M44 93c0-26 15-40 36-40s36 14 36 40z" />
      <circle className="f1" cx="80" cy="32" r="16.500" />
      <path className="f1" d="M48 90c0-23 13-35 32-35s32 12 32 35z" />
      <path className="ks" style={{ strokeWidth: 3.200 }} d="M71 74h18M71 81h18" />
    </>
  ),
};

/** Curva fechada suave por pontos polares: é assim que se desenham as rosetas das cédulas. */
const ring = (cx: number, cy: number, r: (t: number) => number, n = 96) => {
  let d = '';
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * Math.PI * 2;
    const q = r(t);
    d += (i ? 'L' : 'M') + (cx + q * Math.cos(t)).toFixed(1) + ' ' + (cy + q * Math.sin(t)).toFixed(1);
  }
  return d + 'Z';
};
const wave = (y: number, a: number, k: number, ph: number, w = 160, n = 64) => {
  let d = '';
  for (let i = 0; i <= n; i++) d += (i ? 'L' : 'M') + ((i / n) * w).toFixed(1) + ' ' + (y + a * Math.sin((i / n) * k * Math.PI * 2 + ph)).toFixed(1);
  return d;
};
const many = (n: number, f: (i: number) => string) => Array.from({ length: n }, (_, i) => f(i)).join('');
/** Fundos dos selos. A aula escolhe um pelo próprio código, para a mesma disciplina não ficar repetida. */
const BG: string[] = [
  many(9, (i) => ring(80, 50, (t) => 62 + 24 * Math.sin(5 * t + (i * Math.PI) / 9))),
  many(12, (i) => wave(50, 34, 2, (i * Math.PI) / 12)),
  many(36, (i) => `M80 104L${(80 + 190 * Math.cos(Math.PI + (i / 35) * Math.PI)).toFixed(1)} ${(104 + 190 * Math.sin(Math.PI + (i / 35) * Math.PI)).toFixed(1)}`),
  many(13, (i) => ring(160, 0, () => 14 + i * 14, 40)),
  many(10, (i) => ring(26, 84, (t) => 40 + i * 5 + (12 + i) * Math.sin(8 * t + i * 0.4))),
  many(15, (i) => wave(4 + i * 7, 5, 3, i * 0.5)),
];
/** Roseta grande do cartão da próxima atividade. */
const HERO = [
  many(16, (i) => ring(200, 200, (t) => 118 + 62 * Math.sin(6 * t + (i * Math.PI) / 16) * Math.cos((i / 16) * Math.PI), 180)),
  many(10, (i) => ring(200, 200, (t) => 182 + 14 * Math.sin(24 * t + (i * Math.PI) / 5), 240)),
  many(8, (i) => ring(200, 200, (t) => 46 + 20 * Math.sin(8 * t + (i * Math.PI) / 8), 120)),
];

/** Peças guardadas uma vez só no começo da página; os selos apenas apontam para elas. */
export const ArtDefs = () => (
  <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
    {Object.entries(V).map(([k, v]) => (
      <symbol key={k} id={`v-${k}`} viewBox="0 0 160 100">
        {v}
      </symbol>
    ))}
    {BG.map((d, i) => (
      <symbol key={i} id={`g-${i}`} viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice">
        <path d={d} fill="none" stroke="currentColor" strokeWidth="0.7" />
      </symbol>
    ))}
    <symbol id="g-hero" viewBox="0 0 400 400">
      {HERO.map((d, i) => (
        <path key={i} d={d} fill="none" stroke="currentColor" strokeWidth="0.9" />
      ))}
    </symbol>
  </svg>
);
export const Vinheta = ({ s }: { s: string }) => (
  <svg className="vinheta" viewBox="0 0 160 100" aria-hidden="true">
    <use href={`#v-${s in V ? s : 'met'}`} />
  </svg>
);
/** Quadradinho com o desenho da disciplina, para listas. */
export const MiniArte = ({ s, ink }: { s: string; ink: string }) => (
  <span className={'mini-arte ' + ink}>
    <Vinheta s={s} />
  </span>
);
const code = (id: string) => [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
export const Fundo = ({ id }: { id: string }) => (
  <svg className="fundo" viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <use href={`#g-${code(id) % BG.length}`} />
  </svg>
);
export const Roseta = () => (
  <svg className="roseta" viewBox="0 0 400 400" aria-hidden="true">
    <use href="#g-hero" />
  </svg>
);
