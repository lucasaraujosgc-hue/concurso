import { useState } from 'react';
import { BANCO } from '../content';
import { Cab, Icon } from '../components/ui';
import { login, logout, syncNow, useNet } from '../lib/api';
import { hm } from '../lib/dates';
import { examList, forecast, model, saveSettings, settings } from '../lib/engine';
import { toast } from '../lib/router';
import { dirtyCount, exportAll, importAll, useVersion } from '../lib/store';

const WD = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export default function Ajustes() {
  useVersion();
  const net = useNet();
  const s = settings();
  const f = forecast(model());
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const toggle = (id: string) => {
    const on = s.exams.includes(id);
    if (on && s.exams.length === 1) return toast('Deixe pelo menos um concurso em foco.');
    saveSettings({ exams: on ? s.exams.filter((x) => x !== id) : [...s.exams, id] });
  };
  return (
    <main className="main">
      <Cab t="Ajustes" />
      <div className="dois">
        <section className="caixa stack">
          <h2>Concursos em foco</h2>
          <p className="sm dim">A trilha, o treino e a prioridade seguem os pesos destes editais. O principal vale metade.</p>
          {examList(model()).map((e) => (
            <div className="row" key={e.id}>
              <label className="check grow">
                <input type="checkbox" checked={s.exams.includes(e.id)} onChange={() => toggle(e.id)} />
                {e.nome}
              </label>
              {s.exams[0] === e.id ? (
                <b className="sm">Principal</b>
              ) : (
                <button className="btn mini g" onClick={() => saveSettings({ exams: [e.id, ...s.exams.filter((x) => x !== e.id)] })}>
                  Tornar principal
                </button>
              )}
            </div>
          ))}
          <label className="campo">
            <span>Data provável da prova</span>
            <input type="date" value={s.date} onChange={(e) => e.target.value && saveSettings({ date: e.target.value })} />
          </label>
        </section>

        <section className="caixa stack">
          <h2>Minutos de estudo por dia</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6 }}>
            {WD.map((d, i) => (
              <label key={d} className="campo" style={{ textAlign: 'center' }}>
                <span className="sm">{d}</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={900}
                  step={15}
                  value={s.week[i]}
                  style={{ padding: '8px 2px', textAlign: 'center' }}
                  onChange={(e) => saveSettings({ week: s.week.map((x, j) => (j === i ? Math.max(0, Math.min(900, Number(e.target.value) || 0)) : x)) })}
                />
              </label>
            ))}
          </div>
          <p className="sm">
            {hm(f.perDay * 7)} por semana. Faltam {hm(f.rest)} para concluir a trilha, com questões e revisões.{' '}
            {f.slack === null || f.daysLeft < 0
              ? ''
              : f.slack >= 21
                ? 'Dá tempo de terminar e revisar.'
                : `${f.reach < 0.98 ? `Neste ritmo, você chega à prova com cerca de ${Math.round(f.reach * 100)}% do edital principal estudado, começando pelo que mais pesa. ` : ''}Para terminar três semanas antes, seriam ${hm(f.need)} por semana.`}
          </p>
        </section>

        <section className="caixa stack">
          <h2>Leitura e caneta</h2>
          <div className="chips" role="group" aria-label="Tema">
            {(['claro', 'sepia', 'escuro'] as const).map((t) => (
              <button key={t} className="chip" aria-pressed={s.theme === t} onClick={() => saveSettings({ theme: t })}>
                {{ claro: 'Claro', sepia: 'Sépia', escuro: 'Escuro' }[t]}
              </button>
            ))}
          </div>
          <div className="chips" role="group" aria-label="Tamanho do texto das aulas">
            {[
              [760, 'Letra menor'],
              [640, 'Letra normal'],
              [540, 'Letra maior'],
              [480, 'Bem maior'],
            ].map(([w, t]) => (
              <button key={w} className="chip" aria-pressed={s.size === w} onClick={() => saveSettings({ size: w as number })}>
                {t}
              </button>
            ))}
          </div>
          <p className="sm dim">Escolha o tamanho antes de começar a escrever nas aulas. Aulas já escritas mantêm o tamanho original, para a tinta não sair do lugar.</p>
          <label className="check">
            <input type="checkbox" checked={s.penWrites} onChange={(e) => saveSettings({ penWrites: e.target.checked })} />
            <span>
              A S Pen escreve assim que toca na página
              <span className="dim sm" style={{ display: 'block' }}>
                O dedo continua rolando. Desligue para a caneta também rolar e selecionar texto.
              </span>
            </span>
          </label>
        </section>

        <section className="caixa stack">
          <h2>Sincronização</h2>
          {!net.checked ? (
            <p className="dim">Procurando o servidor…</p>
          ) : !net.status ? (
            <p>Sem conexão com o servidor agora. Tudo continua salvo neste aparelho e sobe quando a conexão voltar.</p>
          ) : net.status.setup ? (
            <p className="aviso r">Defina a variável APP_PASSWORD no Easypanel e reimplante o serviço. Até lá, o progresso fica só neste aparelho.</p>
          ) : net.status.authed ? (
            <>
              <p>
                {net.error ? `A última tentativa falhou: ${net.error}` : net.last ? `Sincronizado às ${new Date(net.last).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}.` : 'Conectado.'}
                {dirtyCount() ? ` ${dirtyCount()} mudanças para enviar.` : ''}
              </p>
              <div className="row wrap">
                <button className="btn" disabled={net.syncing} onClick={() => void syncNow().then((ok) => toast(ok ? 'Tudo sincronizado.' : 'Não consegui sincronizar agora.'))}>
                  {net.syncing ? 'Sincronizando…' : 'Sincronizar agora'}
                </button>
                {net.status.authRequired && (
                  <button className="btn g" onClick={logout}>
                    Sair deste aparelho
                  </button>
                )}
              </div>
            </>
          ) : (
            <form
              className="stack"
              onSubmit={(e) => {
                e.preventDefault();
                setErr('');
                login(pw)
                  .then(() => (setPw(''), toast('Conectado. Seu progresso está sincronizado.')))
                  .catch((x) => setErr(x.message));
              }}
            >
              <label className="campo">
                <span>Senha do servidor</span>
                <input type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} />
              </label>
              {err && (
                <p className="aviso r" role="alert">
                  {err}
                </p>
              )}
              <button className="btn p" disabled={!pw}>
                Entrar
              </button>
            </form>
          )}
        </section>

        <section className="caixa stack">
          <h2>Cópia de segurança</h2>
          <p className="sm dim">Um arquivo com progresso, respostas, notas, tinta e provas importadas.</p>
          <div className="row wrap">
            <button
              className="btn"
              onClick={async () => {
                const url = URL.createObjectURL(new Blob([JSON.stringify(await exportAll())], { type: 'application/json' }));
                const a = document.createElement('a');
                a.href = url;
                a.download = `trilha-fiscal-${new Date().toISOString().slice(0, 10)}.json`;
                a.click();
                setTimeout(() => URL.revokeObjectURL(url), 5000);
              }}
            >
              Baixar cópia
            </button>
            <label className="btn">
              Restaurar cópia
              <input
                type="file"
                accept="application/json,.json"
                hidden
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (!file) return;
                  try {
                    toast(`${await importAll(JSON.parse(await file.text()))} registros restaurados.`);
                  } catch (x: any) {
                    toast(x instanceof SyntaxError ? 'Arquivo inválido.' : x.message);
                  }
                }}
              />
            </label>
          </div>
        </section>

        <section className="caixa stack">
          <h2>Sobre o material</h2>
          <p className="sm">
            As aulas e as questões sem indicação de origem foram escritas com IA (Claude) a partir da legislação e da jurisprudência citadas em cada aula, com atualização até dezembro de 2026. Confira a lei seca antes da prova e desconfie de
            qualquer número que não bata com o texto oficial.
          </p>
          {BANCO.length > 0 && (
            <p className="sm">
              As {BANCO.length} questões reais do Exame da OAB (FGV) vêm do projeto aberto{' '}
              <a href="https://github.com/legal-nlp/oab-exams" target="_blank" rel="noreferrer">
                legal-nlp/oab-exams
              </a>
              , licença MIT.
            </p>
          )}
          <p className="sm dim row">
            <Icon n="edital" /> Versão {net.status?.version ?? 'local'}
          </p>
        </section>
      </div>
    </main>
  );
}
