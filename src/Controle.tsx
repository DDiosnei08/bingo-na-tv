/** Controle: comanda a tela da TV sem aparecer nela. */
import { useState } from 'react';
import { GameState, Screen, boardRows, letterFor } from './state/types';
import { Update, anunciar, fecharGanhador, irPara, pontuar } from './acoes';
import { imagemAtual, perguntaAtual, valorAtual, escrever } from './jogos';
import { MesaDeSom, TelasDeEspera } from './JogosBarra';
import { CampoNumero, abasDe, avisar, casa, formatTime, useTimerRemaining, useTocarNumero } from './comum';
import { Acoes, legendaDoGanhador } from './Barra';
import { PainelFotos, useReceberFotos } from './PainelFotos';
import { useTvAberta } from './presenca';
import { PontosNoCartao } from './Pontuar';
import { PontosDoJogo } from './PontosDoJogo';
import { Ajustes, Conteudo, Equipes, Rodada } from './Ajustes';
import { PainelHistorico } from './Historico';
import { PainelCelular } from './PainelCelular';
import { useAtenderCelular } from './celular';
import { useParado } from './parado';

type P = { state: GameState; update: Update };

const GRUPOS: { nome: string; telas: Screen[] }[] = [
  { nome: 'Bingo e sorteio', telas: ['bingo', 'cartelas', 'sorteio'] },
  {
    nome: 'Valendo pontos',
    telas: ['quiz', 'musica', 'preco', 'imagem', 'roleta', 'caixas', 'bomba', 'stop', 'tempo'],
  },
  { nome: 'Fim da gincana', telas: ['placar'] },
];

export function Controle({ state, update, aoSair }: P & { aoSair: () => void }) {
  const [aberto, setAberto] = useState<'' | 'ajustes' | 'fotos' | 'historico' | 'celular'>('');
  const situacao = useReceberFotos({ state, update });
  useParado(state, update);
  const novas = state.fotos.pendentes.length;
  const abas = abasDe(state);
  const { screen } = state;
  const tv = useTvAberta();
  const celular = useAtenderCelular(state, update, tv);
  return (
    <div className="admin">
      <header className="topo">
        <Pontos state={state} update={update} aoCriar={() => {
            setAberto('');
            irPara(update, 'placar');
          }} />
        <button
          className={'btn chip' + (aberto === 'fotos' ? ' ligado' : '') + (novas ? ' novidade' : '')}
          onClick={() => setAberto(aberto === 'fotos' ? '' : 'fotos')}
        >
          📷 Fotos{novas > 0 && ` (${novas})`}
        </button>
        <button
          className={'btn chip' + (aberto === 'celular' ? ' ligado' : '')}
          onClick={() => setAberto(aberto === 'celular' ? '' : 'celular')}
        >
          📱 Celular{celular.celulares > 0 && ` (${celular.celulares})`}
        </button>
        <button
          className={'btn chip' + (aberto === 'historico' ? ' ligado' : '')}
          onClick={() => setAberto(aberto === 'historico' ? '' : 'historico')}
        >
          🏅 Ganhadores
        </button>
        <button
          className={'btn chip' + (aberto === 'ajustes' ? ' ligado' : '')}
          onClick={() => setAberto(aberto === 'ajustes' ? '' : 'ajustes')}
        >
          ⚙️ Ajustes
        </button>
        <button className="btn" onClick={abrirTv}>
          📺 Abrir tela da TV
        </button>
      </header>
      <aside className="lado">
        <nav className="admin-tabs">
          {GRUPOS.map((g) => (
            <div key={g.nome}>
              <h3>{g.nome}</h3>
              {abas
                .filter((t) => g.telas.includes(t.id))
                .sort((a, b) => g.telas.indexOf(a.id) - g.telas.indexOf(b.id))
                .map((t) => (
                  <button
                    key={t.id}
                    className={!aberto && screen === t.id ? 'active' : ''}
                    onClick={() => {
                      setAberto('');
                      irPara(update, t.id);
                    }}
                  >
                    {t.label}
                  </button>
                ))}
            </div>
          ))}
        </nav>
        <h3>Cobrir a TV</h3>
        <TelasDeEspera state={state} update={update} />
      </aside>
      <main className="admin-main">
        {tv === 'fechada' && (
          <p className="faixa">📺 A tela da TV está fechada ou minimizada. O jogo e os sons saem nela.</p>
        )}
        {tv === 'muda' && <p className="faixa">🔇 A TV está sem som. Clique uma vez na janela da TV.</p>}
        {aberto === 'fotos' ? (
          <div className="ajustes">
            <PainelFotos state={state} update={update} situacao={situacao} />
          </div>
        ) : aberto === 'celular' ? (
          <div className="ajustes">
            <PainelCelular state={state} update={update} {...celular} />
          </div>
        ) : aberto === 'historico' ? (
          <div className="ajustes">
            <PainelHistorico state={state} update={update} />
          </div>
        ) : aberto ? (
          <div className="ajustes">
            <Ajustes state={state} update={update} aoSair={aoSair} />
          </div>
        ) : (
          <div className="jogo">
            <div className="principal-jogo">
              <PontosNoCartao.Provider value>
                <Painel state={state} update={update} />
              </PontosNoCartao.Provider>
              <PontosDoJogo state={state} update={update} />
            </div>
            <Extras state={state} update={update} />
          </div>
        )}
      </main>
      <MesaDeSom state={state} update={update} teclas />
    </div>
  );
}

/** O que complementa o jogo da vez: rodada, listas e ganhador. */
function Extras({ state, update }: P) {
  const { screen } = state;
  const lista = ['sorteio', 'roleta', 'quiz', 'preco', 'caixas', 'imagem'].includes(screen);
  const ganhador = ['bingo', 'sorteio', 'placar'].includes(screen);
  if (screen !== 'bingo' && !lista && !ganhador) return null;
  return (
    <div className="extras">
      {screen === 'bingo' && <Rodada state={state} update={update} />}
      {ganhador && <Ganhador state={state} update={update} />}
      {lista && (
        <section className="card">
          <h2>Conteúdo deste jogo</h2>
          <Conteudo tela={screen} state={state} update={update} />
        </section>
      )}
    </div>
  );
}

/** Placar de quem controla: − e + de 5 em 5, ou digite o total. */
export function Pontos({ state, update, aoCriar }: P & { aoCriar?: () => void }) {
  return (
    <div className="pontos" role="group" aria-label="Pontos dos times">
      {state.teams.map((t) => (
        <div key={t.id} style={{ background: t.color }}>
          <span>{t.name}</span>
          <button aria-label={`Tirar 5 de ${t.name}`} onClick={() => pontuar(update, t.id, -5)}>
            −
          </button>
          <CampoNumero
            rotulo={`Pontos de ${t.name}`}
            valor={t.points}
            min={-999}
            max={9999}
            aoMudar={(n) => pontuar(update, t.id, n - t.points)}
          />
          <button aria-label={`Dar 5 para ${t.name}`} onClick={() => pontuar(update, t.id, 5)}>
            +
          </button>
        </div>
      ))}
      {aoCriar && (
        <button className="btn chip" onClick={aoCriar}>
          {state.teams.length ? '✏️ Times' : 'Criar times'}
        </button>
      )}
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
  const estendida = (window.screen as unknown as { isExtended?: boolean }).isExtended;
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

export function Painel({ state, update }: P) {
  switch (state.screen) {
    case 'bingo':
      return <PainelBingo state={state} update={update} />;
    case 'placar':
      return (
        <>
          {!update.remoto && <Equipes state={state} update={update} />}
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
      <div className="row">
        {v.foto && <img className="mini-produto" src={v.foto} alt="" />}
        <p>
          {v.texto}
          <br />
          Resposta (só você vê): <strong>{escrever(v.valor, v.unidade)}</strong>
        </p>
      </div>
    ) : (
      <p>Quem chegar mais perto ganha 10 pontos. Ponha seus produtos e preços em "Conteúdo deste jogo".</p>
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
      <p>Comece com as figuras prontas ou ponha fotos da família em "Conteúdo deste jogo".</p>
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
export function Ganhador({ state, update }: P) {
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
