import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { Icon } from './components/ui';
import { startSync } from './lib/api';
import { settings } from './lib/engine';
import { useRoute } from './lib/router';
import { useVersion } from './lib/store';
import Hoje from './views/Hoje';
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
const Ajustes = lazy(() => import('./views/Ajustes'));
const Busca = lazy(() => import('./views/Busca'));

const NAV: [string, string, string, string[], string?][] = [
  ['/', 'Hoje', 'hoje', ['']],
  ['/trilha', 'Trilha', 'trilha', ['trilha']],
  ['/questoes', 'Questões', 'questoes', ['questoes', 'importar']],
  ['/simulados', 'Simulados', 'simulado', ['simulados', 'resultado']],
  ['/revisao', 'Revisão', 'refaz', ['revisao', 'revisar'], 'so-largo'],
  ['/edital', 'Edital', 'edital', ['edital'], 'so-largo'],
  ['/desempenho', 'Desempenho', 'desempenho', ['desempenho'], 'so-largo'],
  ['/anotacoes', 'Anotações', 'notas', ['anotacoes'], 'so-largo'],
  ['/ajustes', 'Ajustes', 'ajustes', ['ajustes'], 'so-largo'],
  ['/mais', 'Mais', 'mais', ['mais', 'revisao', 'revisar', 'edital', 'desempenho', 'anotacoes', 'ajustes', 'busca'], 'so-estreito'],
];

function Mais() {
  const items: [string, string, string, string][] = [
    ['/revisao', 'refaz', 'Revisão', 'Aulas que voltam hoje e as já agendadas'],
    ['/sessao/erros', 'erros', 'Caderno de erros', 'Refazer as questões que você errou'],
    ['/edital', 'edital', 'Edital verticalizado', 'Itens de cada concurso e o que falta'],
    ['/desempenho', 'desempenho', 'Desempenho', 'Acertos, horas e nota projetada'],
    ['/anotacoes', 'notas', 'Anotações', 'Notas digitadas e escritas à mão'],
    ['/busca', 'busca', 'Buscar no material', 'Procurar um termo em todas as aulas'],
    ['/importar', 'importar', 'Importar prova', 'Trazer provas das bancas em PDF'],
    ['/ajustes', 'ajustes', 'Ajustes', 'Concursos, data, horas, tema, senha e cópia de segurança'],
  ];
  return (
    <main className="main">
      <h1 style={{ marginBottom: 16 }}>Mais</h1>
      <div className="form">
        {items.map(([h, i, t, d]) => (
          <a className="ln" key={h} href={'#' + h}>
            <span style={{ width: 26, height: 26 }}>
              <Icon n={i} />
            </span>
            <span className="grow">
              <b>{t}</b>
              <span className="dim sm">{d}</span>
            </span>
          </a>
        ))}
      </div>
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
    const c = getComputedStyle(document.documentElement).getPropertyValue('--folha').trim();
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
      page = <Hoje />;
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
      page = <Desempenho />;
      break;
    case 'anotacoes':
      page = <Anotacoes />;
      break;
    case 'importar':
      page = <Importar />;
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
          Página não encontrada. <a href="#/">Ir para Hoje</a>
        </div>
      );
  }
  return (
    <div className={'app' + (full ? '' : ' com-rail')}>
      {!full && (
        <nav className="rail" aria-label="Principal">
          {NAV.map(([h, t, i, m, c]) => (
            <a key={h} href={'#' + h} className={c} aria-current={m.includes(sec) ? 'page' : undefined}>
              <Icon n={i} />
              {t}
            </a>
          ))}
        </nav>
      )}
      <Suspense fallback={<div className="vazio">Abrindo…</div>}>{page}</Suspense>
      {msg && (
        <div className="toast" role="status">
          {msg}
        </div>
      )}
    </div>
  );
}
