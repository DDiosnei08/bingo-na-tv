/** Controle: comanda a tela da TV sem aparecer nela. */
import { useState } from 'react';
import { GameState, boardRows, letterFor } from './state/types';
import { Update, anunciar, fecharGanhador, irPara } from './acoes';
import { Bunting, abasDe, avisar, casa, formatTime, useTimerRemaining, useTocarNumero } from './comum';
import { Acoes, legendaDoGanhador } from './Barra';
import { Ajustes, Equipes, Rodada } from './Ajustes';
import { lerQuiz, linhas } from './regras';

type P = { state: GameState; update: Update };

export function Controle({ state, update, aoSair }: P & { aoSair: () => void }) {
  const [ajustes, setAjustes] = useState(false);
  const abas = abasDe(state);
  return (
    <div className="admin">
      <Bunting />
      <header className="admin-header">
        <h1>Bingo na TV</h1>
        <button className="btn chip" onClick={abrirTv}>
          📺 Abrir tela da TV
        </button>
      </header>
      <main className="admin-main">
        {ajustes ? (
          <Ajustes state={state} update={update} aoSair={aoSair} />
        ) : (
          <>
            <Painel state={state} update={update} />
            {state.screen === 'bingo' && <Rodada state={state} update={update} />}
            {state.screen !== 'cartelas' && <Ganhador state={state} update={update} />}
          </>
        )}
      </main>
      <nav className="admin-tabs">
        {abas.map((t) => (
          <button
            key={t.id}
            className={!ajustes && state.screen === t.id ? 'active' : ''}
            onClick={() => {
              setAjustes(false);
              irPara(update, t.id);
            }}
          >
            {t.label}
          </button>
        ))}
        <button className={ajustes ? 'active' : ''} onClick={() => setAjustes(true)}>
          ⚙️ Ajustes
        </button>
      </nav>
    </div>
  );
}

function abrirTv() {
  const url = location.href.split(/[?#]/)[0] + '?tv=1';
  if (!window.open(url, 'bingo-tv', 'popup,width=1280,height=720'))
    avisar('O navegador bloqueou a janela. Abra o mesmo link em outra aba e escolha "TV".');
}

function Painel({ state, update }: P) {
  switch (state.screen) {
    case 'bingo':
      return <PainelBingo state={state} update={update} />;
    case 'placar':
      return <Equipes state={state} update={update} />;
    case 'tempo':
      return <PainelTempo state={state} update={update} />;
    default:
      return (
        <section className="card">
          <h2>{abasDe(state).find((a) => a.id === state.screen)?.label}</h2>
          <Resumo state={state} />
          <div className="row wrap">
            <Acoes state={state} update={update} />
          </div>
        </section>
      );
  }
}

/** O que só quem controla precisa ver. */
function Resumo({ state }: { state: GameState }) {
  const { raffle, wheel, quiz, screen } = state;
  if (screen === 'sorteio')
    return (
      <p>
        {raffle.drawn.length ? (
          <>
            Saiu: <strong>{raffle.drawn[raffle.drawn.length - 1]}</strong>
          </>
        ) : (
          'Ninguém sorteado ainda.'
        )}
      </p>
    );
  if (screen === 'roleta') {
    const item = wheel.index === null ? '' : linhas(wheel.items)[wheel.index];
    return <p>{item ? `Prenda: ${wheel.index! + 1}. ${item}` : 'Gire e pague a prenda.'}</p>;
  }
  if (screen === 'quiz') {
    const q = lerQuiz(quiz.text);
    const p = q[quiz.index % (q.length || 1)];
    return p ? (
      <p>
        {p.texto}
        <br />
        Resposta (só você vê):{' '}
        <strong>
          {'ABCD'[p.certa]}. {p.opcoes[p.certa]}
        </strong>
      </p>
    ) : (
      <p>Escreva as perguntas em Ajustes.</p>
    );
  }
  if (screen === 'musica')
    return (
      <p className="hint">
        Toque a música no YouTube, fora do app, e guarde o nome aqui. Ele só aparece na TV quando
        você revelar.
      </p>
    );
  return <p>O QR code das cartelas está na TV. O link se muda em Ajustes.</p>;
}

function PainelBingo({ state, update }: P) {
  const { maxNumber, drawn, checking } = state.bingo;
  const { armado, tocar } = useTocarNumero(state, update);
  const current = drawn[drawn.length - 1];
  return (
    <section className="card">
      <h2>
        {checking
          ? 'Toque nos números da cartela'
          : current
            ? `Saiu o ${letterFor(current, maxNumber)} ${current} · ${drawn.length} de ${maxNumber}`
            : 'Toque no número que saiu na pedra'}
      </h2>
      <div className="row wrap">
        <Acoes state={state} update={update} />
      </div>
      <div className="number-grid">
        {boardRows(maxNumber)
          .flatMap((r) => r.numbers)
          .map((n) => {
            const { classe, estilo } = casa(state, n, armado);
            return (
              <button
                key={n}
                className={'num' + classe}
                style={estilo}
                aria-pressed={drawn.includes(n)}
                onClick={() => tocar(n)}
              >
                <small>{letterFor(n, maxNumber)}</small>
                {n}
              </button>
            );
          })}
      </div>
      {drawn.length > 0 && <p className="hint">Na ordem que saiu: {drawn.join(' › ')}</p>}
    </section>
  );
}

function PainelTempo({ state, update }: P) {
  return (
    <section className="card center">
      <h2>Cronômetro</h2>
      <div className="admin-timer">{formatTime(useTimerRemaining(state))}</div>
      <div className="row wrap center-row">
        <Acoes state={state} update={update} />
      </div>
    </section>
  );
}

/** Opcional, em todos os modos. */
function Ganhador({ state, update }: P) {
  const [name, setName] = useState('');
  const dizer = (n: string) => {
    if (!n.trim()) return;
    anunciar(update, n, legendaDoGanhador(state));
    setName('');
  };
  return (
    <section className="card">
      <h2>Quem ganhou? (opcional)</h2>
      {state.winner ? (
        <>
          <p>
            Na TV agora: <strong>{state.winner.name}</strong>
          </p>
          <button className="btn big" onClick={() => fecharGanhador(update)}>
            Fechar na TV
          </button>
        </>
      ) : (
        <>
          <form
            className="row"
            onSubmit={(e) => {
              e.preventDefault();
              dizer(name);
            }}
          >
            <input
              value={name}
              maxLength={40}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nome do ganhador"
            />
            <button className="btn">Anunciar na TV</button>
          </form>
          {state.teams.length > 0 && (
            <div className="row wrap">
              {state.teams.map((t) => (
                <button
                  key={t.id}
                  className="btn chip"
                  style={{ borderColor: t.color }}
                  onClick={() => dizer(t.name)}
                >
                  🏆 {t.name} venceu
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
