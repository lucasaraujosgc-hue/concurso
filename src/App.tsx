import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { ArtDefs } from './components/art';
import { Foco } from './components/Foco';
import { Icon, Marca, useMedia } from './components/ui';
import { startSync } from './lib/api';
import { dueErrors, dueReviews, model, reported, settings } from './lib/engine';
import { useRoute } from './lib/router';
import { useVersion } from './lib/store';
import Painel from './views/Painel';
import Trilha from './views/Trilha';
import Aula from './views/Aula';
import Sessao from './views/Sessao';
import Revisar, { RevisarLista } from './views/Revisar';

const Questoes = lazy(() => import('./views/Questoes'));
const Simulados = lazy(() => import('./views/Simulados'));
const Resultado = lazy(() => import('./views/Resultado'));
const Edital = lazy(() => import('./views/Edital'));
const Desempenho = lazy(() => import('./views/Desempenho'));
const Anotacoes = lazy(() => import('./views/Anotacoes'));
const Importar = lazy(() => import('./views/Importar'));
const Banco = lazy(() => import('./views/Banco'));
const Ajustes = lazy(() => import('./views/Ajustes'));
const Busca = lazy(() => import('./views/Busca'));
const LeiSeca = lazy(() => import('./views/Lei'));
const Norma = lazy(() => import('./views/Norma'));
const Leitor = lazy(() => import('./views/Norma').then((m) => ({ default: m.Leitor })));
const Letra = lazy(() => import('./views/Letra'));
const Discursivas = lazy(() => import('./views/Discursiva'));
const DiscComecar = lazy(() => import('./views/Discursiva').then((m) => ({ default: m.Comecar })));
const DiscTentativa = lazy(() => import('./views/Discursiva').then((m) => ({ default: m.Tentativa })));

interface Item {
  h: string;
  t: string;
  i: string;
  /** rotas que acendem este item */
  m: string[];
  /** no celular, vai para a tela Mais */
  wide?: boolean;
  /** no celular, o item também acende nestas */
  small?: string[];
}
const NAV: Item[] = [
  { h: '/', t: 'Painel', i: 'hoje', m: [''] },
  { h: '/trilha', t: 'Trilha', i: 'trilha', m: ['trilha'] },
  { h: '/lei', t: 'Lei seca', i: 'lei', m: ['lei', 'letra'] },
  { h: '/revisao', t: 'Revisão', i: 'refaz', m: ['revisao', 'revisar'] },
  { h: '/questoes', t: 'Questões', i: 'questoes', m: ['questoes', 'importar', 'banco'], small: ['simulados', 'resultado'] },
  { h: '/simulados', t: 'Simulados', i: 'simulado', m: ['simulados', 'resultado'], wide: true },
  { h: '/discursiva', t: 'Discursiva', i: 'caneta', m: ['discursiva'], wide: true },
  { h: '/edital', t: 'Edital', i: 'edital', m: ['edital'], wide: true },
  { h: '/desempenho', t: 'Desempenho', i: 'desempenho', m: ['desempenho'], wide: true },
  { h: '/anotacoes', t: 'Anotações', i: 'notas', m: ['anotacoes'], wide: true },
  { h: '/ajustes', t: 'Ajustes', i: 'ajustes', m: ['ajustes'], wide: true },
];
const inBar = NAV.filter((x) => !x.wide).flatMap((x) => [...x.m, ...(x.small ?? [])]);
const inMore = ['mais', 'busca', ...NAV.filter((x) => x.wide).flatMap((x) => x.m)].filter((r) => !inBar.includes(r));

function Nav({ sec }: { sec: string }) {
  const due = dueReviews(model()).length;
  const narrow = useMedia('(max-width: 859px)');
  return (
    <nav className="rail" aria-label="Principal">
      <a href="#/" className="marca" aria-hidden="true" tabIndex={-1}>
        <Marca />
        Trilha Fiscal
      </a>
      {!narrow && <Foco className="lateral" />}
      {NAV.map((x) => (
        <a key={x.h} href={'#' + x.h} className={x.wide ? 'so-largo' : undefined} aria-current={x.m.includes(sec) || (narrow && x.small?.includes(sec)) ? 'page' : undefined}>
          <span className="nav-i">
            <Icon n={x.i} />
            {x.h === '/revisao' && due > 0 && (
              <b className="conta num" aria-label={`${due} para revisar`}>
                {due > 99 ? '99+' : due}
              </b>
            )}
          </span>
          {x.t}
        </a>
      ))}
      <a href="#/mais" className="so-estreito" aria-current={inMore.includes(sec) ? 'page' : undefined}>
        <span className="nav-i">
          <Icon n="mais" />
        </span>
        Mais
      </a>
    </nav>
  );
}

function Mais() {
  const m = model();
  const er = dueErrors(m).length;
  const bad = reported(m).length;
  const groups: [string, [string, string, string, string][]][] = [
    [
      'Praticar',
      [
        ['/simulados', 'simulado', 'Simulados', 'No formato e no tempo da prova'],
        ['/discursiva', 'caneta', 'Discursiva', 'Tributário e Aduaneira, com espelho'],
        ['/sessao/erros', 'erros', 'Caderno de erros', er ? `${er} ${er === 1 ? 'questão' : 'questões'} para hoje` : 'Nada vencido hoje'],
        ['/banco', 'banco', 'Banco de questões', bad ? `${bad} com problema para rever` : 'Origem, banca, ano e conferência'],
        ['/importar', 'importar', 'Importar prova', 'PDF da prova e do gabarito'],
      ],
    ],
    [
      'Acompanhar',
      [
        ['/edital', 'edital', 'Edital', 'O que falta estudar e dominar'],
        ['/desempenho', 'desempenho', 'Desempenho', 'Relatórios e preparação'],
      ],
    ],
    [
      'Material e conta',
      [
        ['/anotacoes', 'notas', 'Anotações', 'Digitadas e à mão'],
        ['/busca', 'busca', 'Buscar', 'Um termo em todas as aulas'],
        ['/ajustes', 'ajustes', 'Ajustes', 'Edital, horas, tema, senha e cópia'],
      ],
    ],
  ];
  return (
    <main className="main">
      <h1 style={{ marginBottom: 16 }}>Mais</h1>
      {groups.map(([g, items]) => (
        <section key={g} className="bloco" style={{ marginBottom: 20 }}>
          <h2>{g}</h2>
          <div className="mais-g">
            {items.map(([h, i, t, d]) => (
              <a key={h} href={'#' + h}>
                <Icon n={i} />
                <b>{t}</b>
                <span className="dim sm">{d}</span>
              </a>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}

export default function App() {
  useVersion();
  const { parts, params } = useRoute();
  const [msg, setMsg] = useState('');
  const theme = settings().theme;
  const sec = parts[0] ?? '';
  useEffect(startSync, []);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    const c = getComputedStyle(document.documentElement).getPropertyValue('--papel').trim();
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', c);
  }, [theme]);
  useEffect(() => {
    let t = 0;
    const f = (e: Event) => {
      setMsg((e as CustomEvent).detail);
      clearTimeout(t);
      t = window.setTimeout(() => setMsg(''), 3200);
    };
    window.addEventListener('tf-toast', f);
    return () => window.removeEventListener('tf-toast', f);
  }, []);
  useEffect(() => {
    if (sec !== 'trilha') window.scrollTo(0, 0);
  }, [parts.join('/')]);

  const id = parts[1] ?? '';
  let page: ReactNode;
  let full = false;
  switch (sec) {
    case '':
      page = <Painel />;
      break;
    case 'trilha':
      page = <Trilha />;
      break;
    case 'aula':
      page = <Aula key={id} id={id} bloco={params.get('bloco')} />;
      full = true;
      break;
    case 'sessao':
      page = <Sessao kind={id} arg={parts[2] ?? ''} params={params} />;
      full = true;
      break;
    case 'lei':
      if (parts[2]) {
        page = <Leitor id={id} a={parts[2]} p={params.get('p')} />;
        full = true;
      } else page = id ? <Norma key={id} id={id} /> : <LeiSeca />;
      break;
    case 'letra':
      page = <Letra kind={id} arg={parts[2] ?? ''} params={params} />;
      full = true;
      break;
    case 'discursiva':
      if (parts[2]) {
        page = <DiscTentativa key={parts[2]} id={parts[2]} />;
        full = true;
      } else page = id ? <DiscComecar key={id} p={id} /> : <Discursivas />;
      break;
    case 'revisao':
      page = <RevisarLista />;
      break;
    case 'revisar':
      page = <Revisar key={id} id={id} />;
      break;
    case 'questoes':
      page = <Questoes />;
      break;
    case 'simulados':
      page = <Simulados />;
      break;
    case 'resultado':
      page = <Resultado key={id} id={id} />;
      break;
    case 'edital':
      page = <Edital key={id} id={parts[1]} />;
      break;
    case 'desempenho':
      page = <Desempenho key={params.get('ver') ?? ''} ver={params.get('ver') ?? ''} />;
      break;
    case 'anotacoes':
      page = <Anotacoes />;
      break;
    case 'importar':
      page = <Importar />;
      break;
    case 'banco':
      page = <Banco key={id} id={id} />;
      break;
    case 'ajustes':
      page = <Ajustes />;
      break;
    case 'busca':
      page = <Busca />;
      break;
    case 'mais':
      page = <Mais />;
      break;
    default:
      page = (
        <div className="vazio">
          Página não encontrada. <a href="#/">Ir para o Painel</a>
        </div>
      );
  }
  return (
    <div className={'app' + (full ? '' : ' com-rail')}>
      <ArtDefs />
      {!full && <Nav sec={sec} />}
      <Suspense fallback={<div className="vazio">Abrindo…</div>}>{page}</Suspense>
      {msg && (
        <div className="toast" role="status">
          {msg}
        </div>
      )}
    </div>
  );
}
