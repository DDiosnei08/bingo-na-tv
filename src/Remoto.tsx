/** O controle no celular: os mesmos botões do painel, pedindo tudo ao notebook. */
import { useState } from 'react';
import { MesaDeSom, TelasDeEspera } from './JogosBarra';
import { Avisos, abasDe } from './comum';
import { Ganhador, Painel, Pontos } from './Controle';
import { PontosNoCartao } from './Pontuar';
import { PontosDoJogo } from './PontosDoJogo';
import { Conexao, useNotebook } from './celular';
import { salaValida } from './correio';
import { irPara } from './acoes';

const TEXTO: Record<Conexao, string> = {
  ligando: '🟡 Ligando na internet…',
  procurando: '🟡 Procurando o notebook… Deixe o painel do jogo aberto nele.',
  sumiu: '🔴 Sem contato com o notebook. Confira a internet dos dois. Enquanto isso, comande por ele.',
  pronto: '',
};

export function Remoto() {
  const [sala] = useState(() => location.hash.slice(1));
  return (
    <>
      {salaValida(sala) ? (
        <Comando sala={sala} />
      ) : (
        <main className="convidado">
          <h1>Comandar o bingo 📱</h1>
          <p>Abra esta página pelo QR code que aparece no notebook, em "📱 Celular".</p>
        </main>
      )}
      <Avisos />
    </>
  );
}

function Comando({ sala }: { sala: string }) {
  const { state, update, tv, conexao, esperando } = useNotebook(sala);
  const [sons, setSons] = useState(false);
  if (!state)
    return (
      <main className="convidado">
        <h1>Comandar o bingo 📱</h1>
        <p role="status">{TEXTO[conexao]}</p>
      </main>
    );
  return (
    <div className={'admin remoto' + (sons ? ' com-sons' : '')}>
      <header className="topo">
        <span className={'sinal ' + (conexao === 'pronto' ? (esperando ? 'indo' : 'ok') : 'fora')} aria-hidden />
        <Pontos state={state} update={update} />
      </header>
      <aside className="lado">
        <nav className="admin-tabs">
          {abasDe(state).map((t) => (
            <button key={t.id} className={state.screen === t.id ? 'active' : ''} onClick={() => irPara(update, t.id)}>
              {t.label}
            </button>
          ))}
        </nav>
      </aside>
      <main className="admin-main">
        {conexao !== 'pronto' && (
          <p className="faixa" role="alert">
            {TEXTO[conexao]}
          </p>
        )}
        {conexao === 'pronto' && tv === 'fechada' && <p className="faixa">📺 A tela da TV está fechada no notebook.</p>}
        {conexao === 'pronto' && tv === 'muda' && <p className="faixa">🔇 A TV está sem som. Clique nela no notebook.</p>}
        <div className="jogo">
          <PontosNoCartao.Provider value>
            <Painel state={state} update={update} />
          </PontosNoCartao.Provider>
          <PontosDoJogo state={state} update={update} />
          {['bingo', 'sorteio', 'placar'].includes(state.screen) && <Ganhador state={state} update={update} />}
          <section className="card">
            <h2>Cobrir a TV</h2>
            <TelasDeEspera state={state} update={update} />
          </section>
        </div>
      </main>
      {sons && <MesaDeSom state={state} update={update} />}
      <button className="btn abrir-sons" aria-expanded={sons} onClick={() => setSons(!sons)}>
        {sons ? 'Fechar sons' : '🔊 Sons'}
      </button>
    </div>
  );
}
