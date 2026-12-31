/** Botões de cada jogo: na parte de baixo do modo "tudo nesta tela" e no controle. */
import { useEffect, useRef, useState } from 'react';
import { GameState } from './state/types';
import {
  Update,
  abrirCartela,
  ajustarTempo,
  anunciar,
  comecarOuPausar,
  conferir,
  definirTempo,
  desmarcar,
  falarNaTv,
  girarRoleta,
  guardarMusica,
  novaRodada,
  pontuar,
  proximaPergunta,
  recomecarSorteio,
  repetir,
  revelarMusica,
  revelarQuiz,
  semSortear,
  sortearBola,
  sortearNome,
  validarBingo,
} from './acoes';
import { Certeza, avisar, useTimerRemaining } from './comum';
import { cartela, lerQuiz, linhas, venceu } from './regras';

type P = { state: GameState; update: Update };

/** Trava por um tempo depois do toque, para não disparar duas vezes. */
function useTrava(ms: number) {
  const [presa, setPresa] = useState(false);
  useEffect(() => {
    if (!presa) return;
    const t = setTimeout(() => setPresa(false), ms);
    return () => clearTimeout(t);
  }, [presa, ms]);
  return [presa, () => setPresa(true)] as const;
}

export const legendaDoGanhador = (s: GameState) =>
  s.screen === 'bingo'
    ? s.bingo.prize
      ? `🎁 Ganhou: ${s.bingo.prize}`
      : '🎉 BINGO! 🎉'
    : s.screen === 'placar'
      ? '🏆 Campeã da gincana!'
      : s.screen === 'tempo'
        ? '⏱️ Venceu a prova!'
        : s.screen === 'musica'
          ? s.guess.title && s.guess.revealed
            ? `🎵 ${s.guess.title}`
            : '🎵 Acertou!'
          : '🎉 Mandou bem! 🎉';

export function Barra({ state, update }: P) {
  const [ganhador, setGanhador] = useState(false);
  const [nome, setNome] = useState('');
  useEffect(() => setGanhador(false), [state.screen]);
  const dizer = (n: string) => {
    if (!n.trim()) return;
    anunciar(update, n, legendaDoGanhador(state));
    setNome('');
    setGanhador(false);
  };
  if (ganhador)
    return (
      <form
        className="barra"
        onSubmit={(e) => {
          e.preventDefault();
          dizer(nome);
        }}
      >
        <input
          autoFocus
          value={nome}
          maxLength={40}
          onChange={(e) => setNome(e.target.value)}
          placeholder="Nome de quem ganhou"
        />
        <button className="btn">Anunciar</button>
        {state.teams.map((t) => (
          <button
            key={t.id}
            type="button"
            className="btn chip"
            style={{ borderColor: t.color }}
            onClick={() => dizer(t.name)}
          >
            🏆 {t.name}
          </button>
        ))}
        <button type="button" className="btn chip" onClick={() => setGanhador(false)}>
          Voltar
        </button>
      </form>
    );
  return (
    <div className="barra">
      <Acoes state={state} update={update} naTela />
      {state.screen !== 'cartelas' && !state.bingo.checking && (
        <button className="btn chip" onClick={() => setGanhador(true)}>
          🏆 Ganhador
        </button>
      )}
    </div>
  );
}

/** `naTela`: os botões estão à vista de todos, então nada de mostrar respostas. */
export function Acoes({ state, update, naTela }: P & { naTela?: boolean }) {
  switch (state.screen) {
    case 'bingo':
      return <AcoesBingo state={state} update={update} />;
    case 'tempo':
      return <AcoesTempo state={state} update={update} />;
    case 'musica':
      return <AcoesMusica state={state} update={update} naTela={naTela} />;
    case 'sorteio':
      return <AcoesSorteio state={state} update={update} />;
    case 'roleta':
      return <AcoesRoleta state={state} update={update} />;
    case 'quiz':
      return <AcoesQuiz state={state} update={update} />;
    default:
      return null;
  }
}

function AcoesBingo({ state, update }: P) {
  const { drawn, checking, maxNumber } = state.bingo;
  const { systemDraw, digitalCards, cardRule } = state.settings;
  const [auto, setAuto] = useState(false);
  const [num, setNum] = useState('');
  const [presa, prender] = useTrava(700);
  const acabou = drawn.length >= maxNumber;
  const mudar = useRef(update);
  mudar.current = update;

  useEffect(() => {
    if (!auto) return;
    const id = setInterval(() => sortearBola(mudar.current), 9000);
    return () => clearInterval(id);
  }, [auto]);
  useEffect(() => {
    if (checking || acabou || state.winner || !systemDraw) setAuto(false);
  }, [checking, acabou, state.winner, systemDraw]);

  if (checking)
    return (
      <>
        <button
          className="btn"
          onClick={() => {
            const faltam = validarBingo(state, update);
            if (faltam.length) avisar(`Ainda não: falta sair ${faltam.join(', ')}.`);
          }}
        >
          🎉 Valeu, BINGO!
        </button>
        <button className="btn chip" onClick={() => conferir(update, false)}>
          Voltar ao jogo
        </button>
      </>
    );

  const verCartela = () => {
    const n = Number(num);
    if (!(n >= 1000 && n <= 9999)) return avisar('Digite os 4 números da cartela.');
    abrirCartela(update, n, venceu(cartela(n), drawn, cardRule));
    setNum('');
  };
  const ultimo = drawn[drawn.length - 1];
  return (
    <>
      {systemDraw && (
        <>
          <button
            className="btn"
            disabled={acabou || presa}
            onClick={() => {
              prender();
              setAuto(false);
              sortearBola(update);
            }}
          >
            🎱 Sortear bola
          </button>
          <button
            className="btn chip"
            disabled={acabou}
            onClick={() => {
              if (!auto) sortearBola(update);
              setAuto(!auto);
            }}
          >
            {auto ? '⏸️ Pausar' : '▶️ Automático'}
          </button>
        </>
      )}
      {ultimo ? (
        <>
          <button className="btn chip" onClick={() => repetir(update)}>
            🔁 Repetir
          </button>
          <button
            className="btn chip"
            onClick={() => {
              setAuto(false);
              desmarcar(update, ultimo);
              avisar(`${ultimo} retirado.`);
            }}
          >
            ↩️ Desfazer
          </button>
        </>
      ) : (
        <button className="btn" onClick={() => falarNaTv(update, 'comeco')}>
          📣 Anunciar início
        </button>
      )}
      <button className="btn verde" onClick={() => conferir(update, true)}>
        ✅ Conferir cartela
      </button>
      {digitalCards && maxNumber === 75 && (
        <span className="row">
          <input
            className="curto"
            inputMode="numeric"
            maxLength={4}
            value={num}
            placeholder="Nº"
            aria-label="Número da cartela do celular"
            onChange={(e) => setNum(e.target.value)}
          />
          <button className="btn chip" onClick={verCartela}>
            Ver
          </button>
        </span>
      )}
      <Certeza
        className="btn chip"
        onClick={() => {
          setAuto(false);
          novaRodada(update);
        }}
      >
        🔄 Nova rodada
      </Certeza>
    </>
  );
}

function AcoesTempo({ state, update }: P) {
  const resta = useTimerRemaining(state);
  const valendo = state.timer.running && resta > 0;
  return (
    <>
      <button className="btn" onClick={() => comecarOuPausar(update)}>
        {valendo ? '⏸️ Pausar' : '▶️ Começar'}
      </button>
      <button className="btn chip" onClick={() => definirTempo(update, state.timer.durationSec)}>
        Zerar
      </button>
      {[30, 60, 120, 180, 300, 600].map((s) => (
        <button key={s} className="btn chip" onClick={() => definirTempo(update, s)}>
          {s < 60 ? `${s}s` : `${s / 60} min`}
        </button>
      ))}
      <button className="btn chip" onClick={() => ajustarTempo(update, -10)}>
        −10s
      </button>
      <button className="btn chip" onClick={() => ajustarTempo(update, 10)}>
        +10s
      </button>
    </>
  );
}

function AcoesMusica({ state, update, naTela }: P & { naTela?: boolean }) {
  const [title, setTitle] = useState('');
  const { guess } = state;
  if (guess.revealed)
    return (
      <button className="btn" onClick={() => guardarMusica(update, '')}>
        Próxima música
      </button>
    );
  return (
    <>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim()) return;
          guardarMusica(update, title);
          setTitle('');
          avisar('Nome guardado.');
        }}
      >
        <input
          className={naTela ? 'escondido' : ''}
          autoComplete="off"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={naTela ? 'Nome (fica escondido)' : 'Nome da música — artista'}
        />
        <button className="btn chip">Guardar nome</button>
      </form>
      {guess.title && (
        <>
          {!naTela && (
            <p>
              Guardado (só você vê): <strong>{guess.title}</strong>
            </p>
          )}
          <button className="btn" onClick={() => revelarMusica(update)}>
            🎵 Revelar na TV
          </button>
        </>
      )}
    </>
  );
}

function AcoesSorteio({ state, update }: P) {
  const [presa, prender] = useTrava(3200);
  return (
    <>
      <button
        className="btn"
        disabled={presa || !semSortear(state).length}
        onClick={() => {
          prender();
          sortearNome(update);
        }}
      >
        🎁 Sortear
      </button>
      <Certeza className="btn chip" onClick={() => recomecarSorteio(update)}>
        Recomeçar sorteio
      </Certeza>
    </>
  );
}

function AcoesRoleta({ state, update }: P) {
  const [presa, prender] = useTrava(4400);
  return (
    <button
      className="btn"
      disabled={presa || !linhas(state.wheel.items).length}
      onClick={() => {
        prender();
        girarRoleta(update);
      }}
    >
      🎡 Girar a roleta
    </button>
  );
}

function AcoesQuiz({ state, update }: P) {
  const [pontos, setPontos] = useState(-1);
  const { revealed, index, text } = state.quiz;
  const tem = lerQuiz(text).length > 0;
  return (
    <>
      {!revealed && (
        <button className="btn" disabled={!tem} onClick={() => revelarQuiz(update)}>
          👀 Mostrar resposta
        </button>
      )}
      {revealed &&
        pontos !== index &&
        state.teams.map((t) => (
          <button
            key={t.id}
            className="btn chip"
            style={{ borderColor: t.color }}
            onClick={() => {
              pontuar(update, t.id, 10);
              setPontos(index);
              avisar(`+10 para ${t.name}`);
            }}
          >
            +10 {t.name}
          </button>
        ))}
      <button
        className={'btn' + (revealed ? '' : ' chip')}
        disabled={!tem}
        onClick={() => {
          setPontos(-1);
          proximaPergunta(update);
        }}
      >
        Próxima pergunta
      </button>
    </>
  );
}
