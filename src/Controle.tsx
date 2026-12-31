/** Controle: comanda a tela da TV sem aparecer nela. */
import { useState } from 'react';
import { GameState, boardRows, letterFor } from './state/types';
import { Update, anunciar, fecharGanhador, irPara } from './acoes';
import { imagemAtual, perguntaAtual, valorAtual, escrever } from './jogos';
import { MesaDeSom, TelasDeEspera } from './JogosBarra';
import { Bunting, Times, abasDe, avisar, casa, formatTime, useTimerRemaining, useTocarNumero } from './comum';
import { Acoes, legendaDoGanhador } from './Barra';
import { Ajustes, Equipes, Rodada } from './Ajustes';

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
      <div className="fixo">
        <MesaDeSom update={update} teclas />
        <TelasDeEspera state={state} update={update} />
      </div>
      <main className="admin-main">
        {ajustes ? (
          <Ajustes state={state} update={update} aoSair={aoSair} />
        ) : (
          <>
            {!['bingo', 'placar', 'cartelas'].includes(state.screen) && <Times state={state} update={update} />}
            <Painel state={state} update={update} />
            {state.screen === 'bingo' && <Rodada state={state} update={update} />}
            {['bingo', 'sorteio', 'placar'].includes(state.screen) && <Ganhador state={state} update={update} />}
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

interface Telas {
  screens: { availLeft: number; availTop: number; availWidth: number; availHeight: number }[];
  currentScreen: unknown;
}

/** Abre a janela da TV, já na segunda tela quando o navegador deixa. */
async function abrirTv() {
  const url = location.href.split(/[?#]/)[0] + '?tv=1';
  const w = window as Window & { getScreenDetails?: () => Promise<Telas> };
  const estendida = (window.screen as Screen & { isExtended?: boolean }).isExtended;
  let lugar = 'width=1280,height=720';
  if (estendida)
    try {
      const d = await w.getScreenDetails?.();
      const tv = d?.screens.find((s) => s !== d.currentScreen);
      if (tv)
        lugar = `left=${tv.availLeft},top=${tv.availTop},width=${tv.availWidth},height=${tv.availHeight}`;
    } catch {
      /* sem permissão: a pessoa arrasta a janela */
    }
  if (!window.open(url, 'bingo-tv', 'popup,' + lugar))
    avisar('O navegador bloqueou a janela. Toque de novo em "Abrir tela da TV".');
  else if (estendida === false)
    avisar('Só achei uma tela. Ligue o cabo HDMI, aperte Windows + P e escolha "Estender".');
}

function Painel({ state, update }: P) {
  switch (state.screen) {
    case 'bingo':
      return <PainelBingo state={state} update={update} />;
    case 'placar':
      return (
        <>
          <Equipes state={state} update={update} />
          <Acoes state={state} update={update} />
        </>
      );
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
  const { raffle, wheel, guess, screen } = state;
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
  if (screen === 'roleta') return <p>{wheel.task || 'Um time gira por vez.'}</p>;
  if (screen === 'quiz') {
    const p = perguntaAtual(state);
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
      <p>Escolha o time que joga. A voz lê cada pergunta.</p>
    );
  }
  if (screen === 'preco') {
    const v = valorAtual(state);
    return v ? (
      <p>
        {v.texto}
        <br />
        Resposta (só você vê): <strong>{escrever(v.valor, v.unidade)}</strong>
      </p>
    ) : (
      <p>Quem chegar mais perto ganha 10 pontos. Ponha seus produtos e preços em Ajustes.</p>
    );
  }
  if (screen === 'bomba')
    return <p>{state.bomba.theme ? `Tema: ${state.bomba.theme}` : 'Explode entre 15 e 45 segundos. Nem você sabe quando.'}</p>;
  if (screen === 'stop') return <p>Sorteia a letra, conta o tempo e buzina no fim.</p>;
  if (screen === 'caixas') return <p>O conteúdo aparece só aqui. Clique na caixa que a pessoa escolher.</p>;
  if (screen === 'imagem') {
    const f = imagemAtual(state);
    return f ? (
      <p>
        Resposta (só você vê): <strong>{f.nome}</strong>
      </p>
    ) : (
      <p>Comece com as figuras prontas ou ponha fotos da família em Ajustes.</p>
    );
  }
  if (screen === 'musica')
    return guess.title ? (
      <p>
        Resposta (só você vê): <strong>{guess.title}</strong>{' '}
        <a
          href={'https://www.youtube.com/results?search_query=' + encodeURIComponent(guess.title)}
          target="_blank"
          rel="noreferrer"
        >
          Procurar no YouTube
        </a>
      </p>
    ) : (
      <p>Com dicas, a voz lê até três. Por fora, você toca a música e guarda o nome.</p>
    );
  return <p>O QR code está na TV. Quando todos entrarem, comece o bingo.</p>;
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
