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
  escolherTema,
  girarRoleta,
  guardarMusica,
  irPara,
  lerPergunta,
  maisDica,
  anunciarCampeao,
  novaMusica,
  novaRodada,
  pontuar,
  premiar,
  proximaPergunta,
  recomecarSorteio,
  repetir,
  revelarMusica,
  revelarQuiz,
  sairDaPergunta,
  semSortear,
  sortearBola,
  sortearNome,
  validarBingo,
} from './acoes';
import { Certeza, avisar, useTimerRemaining } from './comum';
import { cartela, venceu } from './regras';
import { MUSICAS, perguntas, temas } from './conteudo';
import { initialState } from './state/types';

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
      {['bingo', 'sorteio'].includes(state.screen) && !state.bingo.checking && (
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
    case 'placar':
      return (
        <button className="btn" onClick={() => anunciarCampeao(update)}>
          🏆 Anunciar o campeão
        </button>
      );
    case 'cartelas':
      return (
        <>
          <button className="btn chip" onClick={() => falarNaTv(update, 'entrar')}>
            📣 Chamar o pessoal
          </button>
          <button
            className="btn"
            onClick={() => {
              irPara(update, 'bingo');
              falarNaTv(update, 'comeco');
            }}
          >
            ▶️ Começar o bingo
          </button>
        </>
      );
  }
}

/** Dá os pontos da jogada para um time. Uma vez por `rodada`, com desfazer. */
function Pontuar({ state, update, valor, rodada }: P & { valor: number; rodada: string }) {
  const [dado, setDado] = useState<{ rodada: string; id: string; nome: string; valor: number }>();
  if (!state.teams.length)
    return (
      <button
        className="btn chip"
        onClick={() => update((s) => ({ ...s, teams: initialState.teams }))}
      >
        Criar times Azul e Vermelho
      </button>
    );
  if (dado?.rodada === rodada)
    return (
      <button
        className="btn chip"
        onClick={() => {
          pontuar(update, dado.id, -dado.valor);
          setDado(undefined);
        }}
      >
        ↩️ Tirar os {dado.valor} de {dado.nome}
      </button>
    );
  return (
    <>
      {state.teams.map((t) => (
        <button
          key={t.id}
          className="btn time"
          style={{ background: t.color }}
          onClick={() => {
            premiar(update, t.id, valor);
            setDado({ rodada, id: t.id, nome: t.name, valor });
          }}
        >
          +{valor} {t.name}
        </button>
      ))}
    </>
  );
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
    if (!(n >= 10000 && n <= 99999)) return avisar('Digite os 5 números da cartela.');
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
            maxLength={5}
            value={num}
            placeholder="Cartela"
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
      <Pontuar state={state} update={update} valor={10} rodada={String(state.timer.endsAt)} />
    </>
  );
}

function AcoesMusica({ state, update, naTela }: P & { naTela?: boolean }) {
  const [title, setTitle] = useState('');
  const [porFora, setPorFora] = useState(false);
  const { guess } = state;
  const musica = MUSICAS.find((m) => m.id === guess.card);
  const nova = (
    <button className={'btn' + (guess.title && !guess.revealed ? ' chip' : '')} onClick={() => novaMusica(update)}>
      🎶 {guess.title ? 'Próxima música' : 'Começar com dicas'}
    </button>
  );
  if (porFora)
    return (
      <form
        className="row wrap"
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim()) return;
          guardarMusica(update, title);
          setTitle('');
          setPorFora(false);
          avisar('Nome guardado. Toque a música!');
        }}
      >
        <input
          className={naTela ? 'escondido' : ''}
          autoComplete="off"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={naTela ? 'Nome (fica escondido)' : 'Nome da música — artista'}
        />
        <button className="btn">Guardar nome</button>
        <button type="button" className="btn chip" onClick={() => setPorFora(false)}>
          Voltar
        </button>
      </form>
    );
  return (
    <>
      {guess.title && !guess.revealed && (
        <>
          {musica && guess.clues < musica.dicas.length && (
            <button className="btn" onClick={() => maisDica(update)}>
              💡 Mais uma dica
            </button>
          )}
          <button className="btn verde" onClick={() => revelarMusica(update)}>
            🎵 Revelar
          </button>
        </>
      )}
      {guess.title && (
        <Pontuar
          state={state}
          update={update}
          valor={musica ? (4 - guess.clues) * 10 : 10}
          rodada={guess.title + guess.used.length}
        />
      )}
      {nova}
      <button className="btn chip" onClick={() => setPorFora(true)}>
        Tocar outra por fora
      </button>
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
    <>
      <button
        className="btn"
        disabled={presa}
        onClick={() => {
          prender();
          girarRoleta(update);
        }}
      >
        🎡 Girar a roleta
      </button>
      {state.wheel.spinId && !presa && (
        <Pontuar state={state} update={update} valor={10} rodada={state.wheel.spinId} />
      )}
    </>
  );
}

function AcoesQuiz({ state, update }: P) {
  const { revealed, current, theme, custom, used } = state.quiz;
  const total = perguntas(custom).filter((p) => !theme || p.tema === theme).length;
  return (
    <>
      <select
        aria-label="Tema das perguntas"
        value={theme}
        onChange={(e) => escolherTema(update, e.target.value)}
      >
        <option value="">Todos os temas</option>
        {temas(custom).map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
      {current && !revealed && (
        <>
          <button className="btn verde" onClick={() => revelarQuiz(update)}>
            👀 Mostrar resposta
          </button>
          <button className="btn chip" onClick={() => lerPergunta(update)}>
            🔁 Ler de novo
          </button>
        </>
      )}
      {current && (
        <Pontuar state={state} update={update} valor={10} rodada={current + used.length} />
      )}
      <button
        className={'btn' + (current && !revealed ? ' chip' : '')}
        onClick={() => proximaPergunta(update)}
      >
        {current ? 'Próxima pergunta' : `▶️ Começar (${total} perguntas)`}
      </button>
      {current && (
        <button className="btn chip" onClick={() => sairDaPergunta(update)}>
          Encerrar
        </button>
      )}
    </>
  );
}
