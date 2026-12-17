import { useState } from 'react';
import { LEIS, LESSONS, subjectOf } from '../content';
import { MiniArte } from '../components/art';
import { Cab, Icon } from '../components/ui';
import { get, hasInk, list, useVersion } from '../lib/store';
import { norm } from '../lib/examparse';

export default function Anotacoes() {
  useVersion();
  const [q, setQ] = useState('');
  const n = norm(q);
  const rows = LESSONS.map((l) => ({ l, t: (get(`note:${l.id}`)?.t ?? '') as string, ink: hasInk(`ink:${l.id}`), cad: hasInk(`ink:folha.${l.id}`) })).filter(
    (r) => (r.t.trim() || r.ink || r.cad) && (!n || norm(r.l.t + ' ' + r.t).includes(n)),
  );
  const leis = LEIS.flatMap((l) => l.pages.filter((p) => hasInk(`ink:lei:${l.id}:${p[0]}`)).map((p) => ({ l, p }))).filter((r) => !n || norm(`${r.l.nome} ${r.p[1]}`).includes(n));
  return (
    <main className="main">
      <Cab t="Anotações">Tudo o que você escreveu: notas digitadas, marcações à caneta sobre as aulas e as leis e folhas do caderno.</Cab>
      <input type="search" placeholder="Buscar nas notas digitadas" aria-label="Buscar nas notas" value={q} onChange={(e) => setQ(e.target.value)} style={{ marginBottom: 16 }} />
      {leis.length > 0 && (
        <section className="bloco" style={{ marginBottom: 20 }}>
          <h2>Nas leis</h2>
          <div className="form">
            {leis.map(({ l, p }) => (
              <a className="ln" key={l.id + p[0]} href={`#/lei/${l.id}/${p[0]}`}>
                <MiniArte s={l.s} ink={subjectOf(l.s).ink} />
                <span className="grow">
                  <b>
                    {l.curto}: {p[1]}
                  </b>
                  <span className="dim sm">Marcações no texto da lei</span>
                </span>
                <Icon n="caneta" />
              </a>
            ))}
          </div>
        </section>
      )}
      {leis.length > 0 && rows.length > 0 && <h2 style={{ marginBottom: 10 }}>Nas aulas</h2>}
      {rows.length ? (
        <div className="form">
          {rows.map((r) => (
            <a className="ln" key={r.l.id} href={`#/aula/${r.l.id}`}>
              <MiniArte s={r.l.s} ink={subjectOf(r.l.s).ink} />
              <span className="grow">
                <b>{r.l.t}</b>
                <span className="dim sm">{r.t.trim() ? r.t.trim().slice(0, 160) : [r.ink && 'Marcações na aula', r.cad && 'Folhas do caderno'].filter(Boolean).join(' e ')}</span>
              </span>
              {(r.ink || r.cad) && <Icon n="caneta" />}
            </a>
          ))}
        </div>
      ) : leis.length ? null : (
        <p className="vazio">{q ? 'Nenhuma nota com esse texto.' : 'Abra uma aula e escreva com a caneta em cima do texto, ou toque no caderno para digitar.'}</p>
      )}
      <p className="sm dim" style={{ marginTop: 12 }}>
        {list('note:').length ? 'As notas entram na cópia de segurança, em Ajustes.' : ''}
      </p>
    </main>
  );
}
