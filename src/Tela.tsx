/**
 * O que aparece na TV. Com `update`, vira o modo "tudo nesta tela":
 * a mesma tela, com o quadro tocável e os botões, para espelhar o celular
 * ou usar um notebook com a imagem duplicada.
 */
import { useEffect, useRef, useState } from 'react';
import { GameState, boardRows, colorFor, letterFor } from './state/types';
import {
  Update,
  abrirCartela,
  fecharGanhador,
  irPara,
  participantes,
  pontuar,
  semSortear,
} from './acoes';
import {
  Bunting,
  Confetti,
  abasDe,
  casa,
  formatTime,
  useAnimando,
  useTimerRemaining,
  useTocarNumero,
} from './comum';
import { calar, falar, fanfarra, ligarSom, somLigado, tom } from './som';
import { cartela, lerQuiz, linhas, sorte, venceu } from './regras';
import { qr } from './qr.js';
import { Barra } from './Barra';
import { Ajustes } from './Ajustes';
import { CartelaVista } from './Cartela';

/** Fala, toca e mostra a pedra gigante a cada novidade. */
function useNovidades(state: GameState) {
  const { signal, settings } = state;
  const visto = useRef(signal?.id);
  const [gigante, setGigante] = useState<number | null>(null);
  const cfg = useRef(settings);
  cfg.current = settings;

  useEffect(() => {
    if (!signal || visto.current === signal.id) return;
    visto.current = signal.id;
    const { ball, say } = signal;
    calar();
    setGigante(ball && cfg.current.big ? ball : null);
    if (ball) {
      tom(660);
      tom(880, 0.12);
    }
    if (say[0] === 'bingo' || say[0] === 'ganhador' || say[0] === 'certa' || say[0] === 'revelada')
      fanfarra();
    if (say[0] === 'falta') tom(220, 0, 0.4);
    const espera = setTimeout(() => cfg.current.voice && void falar(say), ball ? 300 : 0);
    const some = setTimeout(
      () => setGigante(null),
      Math.min(15, Math.max(1, cfg.current.bigSec || 5)) * 1000,
    );
    return () => {
      clearTimeout(espera);
      clearTimeout(some);
    };
  }, [signal]);

  const { running, endsAt } = state.timer;
  useEffect(() => {
    if (!running || !endsAt || endsAt <= Date.now()) return;
    const t = setTimeout(() => {
      for (let i = 0; i < 6; i++) tom(i % 2 ? 700 : 950, i * 0.25, 0.22);
      if (cfg.current.voice) void falar(['tempo']);
    }, endsAt - Date.now());
    return () => clearTimeout(t);
  }, [running, endsAt]);

  return [gigante, () => setGigante(null)] as const;
}

export function Tela({
  state,
  update,
  aoSair,
}: {
  state: GameState;
  update?: Update;
  aoSair: () => void;
}) {
  const [gigante, fecharGigante] = useNovidades(state);
  const [ajustes, setAjustes] = useState(false);
  const [som, setSom] = useState(somLigado());
  const { maxNumber, checkingCard } = state.bingo;

  useEffect(() => {
    ligarSom();
    const id = setInterval(() => setSom(somLigado()), 500);
    return () => clearInterval(id);
  }, []);

  return (
    <div className={'tv' + (update ? ' unica' : '')}>
      {update ? (
        <nav className="abas">
          {abasDe(state).map((t) => (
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
      ) : (
        <Bunting />
      )}

      {update && ajustes ? (
        <div className="painel">
          <Ajustes state={state} update={update} aoSair={aoSair} completo />
        </div>
      ) : (
        <>
          {state.screen === 'bingo' && <TvBingo state={state} update={update} />}
          {state.screen === 'placar' && <TvPlacar state={state} update={update} />}
          {state.screen === 'tempo' && <TvTempo state={state} />}
          {state.screen === 'musica' && <TvMusica state={state} />}
          {state.screen === 'sorteio' && <TvSorteio state={state} />}
          {state.screen === 'roleta' && <TvRoleta state={state} />}
          {state.screen === 'quiz' && <TvQuiz state={state} />}
          {state.screen === 'cartelas' && <TvCartelas state={state} />}
          {update && <Barra state={state} update={update} />}
        </>
      )}

      {!update && (
        <div className="cantos">
          {!som && (
            <button className="sound-btn" onClick={ligarSom}>
              🔊 Ativar som
            </button>
          )}
          <button className="sound-btn discreto" onClick={aoSair} aria-label="Trocar o modo desta tela">
            ⚙
          </button>
        </div>
      )}

      {checkingCard && (
        <div className="winner-overlay deitado">
          <CartelaVista num={checkingCard} marcados={state.bingo.drawn} />
          <div className="lado">
            <div className="winner-name">
              {venceuCartela(state, checkingCard) ? 'BINGO!' : 'Ainda não'}
            </div>
            <div className="winner-sub">Cartela {checkingCard}</div>
            {update && (
              <button className="btn big" onClick={() => abrirCartela(update, null)}>
                Fechar
              </button>
            )}
          </div>
        </div>
      )}

      {state.winner && (
        <div className="winner-overlay">
          <Confetti />
          <Bunting />
          <div className="winner-emoji">🎉🏆🎉</div>
          <div className={'winner-name' + (state.winner.name.length > 14 ? ' longo' : '')}>
            {state.winner.name}
          </div>
          {state.winner.subtitle && <div className="winner-sub">{state.winner.subtitle}</div>}
          <div className="winner-parabens">Parabéns!</div>
          {update && (
            <button className="btn big" onClick={() => fecharGanhador(update)}>
              Continuar
            </button>
          )}
        </div>
      )}

      {gigante !== null && (
        <div
          className={'gigante' + (gigante > 99 ? ' tres' : '')}
          style={{ borderColor: colorFor(gigante, maxNumber) }}
          onClick={fecharGigante}
        >
          {letterFor(gigante, maxNumber) && (
            <i style={{ background: colorFor(gigante, maxNumber) }}>
              {letterFor(gigante, maxNumber)}
            </i>
          )}
          <b key={state.signal?.id}>{gigante}</b>
        </div>
      )}
    </div>
  );
}

const venceuCartela = (s: GameState, num: number) =>
  venceu(cartela(num), s.bingo.drawn, s.settings.cardRule);

function TvBingo({ state, update }: { state: GameState; update?: Update }) {
  const { maxNumber, drawn, cardsInPlay, prize, round, checking } = state.bingo;
  const { armado, tocar } = useTocarNumero(state, update ?? (() => {}));
  const current = drawn[drawn.length - 1];
  const letter = current ? letterFor(current, maxNumber) : '';
  const rows = boardRows(maxNumber);
  const lidosOk = checking?.filter((n) => drawn.includes(n)).length ?? 0;

  return (
    <div className="tv-bingo">
      <div className="tv-bingo-left">
        {checking ? (
          <div className="saiu-agora conferindo">CONFERINDO</div>
        ) : (
          current && <div className="saiu-agora">SAIU AGORA</div>
        )}
        {current ? (
          <div className="ball" style={{ borderColor: colorFor(current, maxNumber), color: '#10233f' }}>
            {letter && (
              <span className="ball-letter" style={{ color: colorFor(current, maxNumber) }}>
                {letter}
              </span>
            )}
            <span className={'ball-number' + (current > 99 ? ' tres' : '')}>{current}</span>
          </div>
        ) : (
          <div className="ball ball-empty">
            <span className="ball-waiting">Aguardando a primeira pedra…</span>
          </div>
        )}
        <div className="infos">
          <div className="tv-count">
            {checking
              ? checking.length
                ? `${lidosOk} de ${checking.length} já saíram`
                : 'Números da cartela…'
              : `Rodada ${round} · ${drawn.length} de ${maxNumber}`}
            {!checking && cardsInPlay > 0 && ` · ${cardsInPlay} cartelas`}
          </div>
          {prize && <div className="tv-prize">🎁 {prize}</div>}
          {drawn.length > 1 && (
            <div className="ultimas" aria-label="Pedras anteriores">
              {drawn
                .slice(-6, -1)
                .reverse()
                .map((n) => (
                  <span key={n} style={{ borderColor: colorFor(n, maxNumber) }}>
                    {n}
                  </span>
                ))}
            </div>
          )}
        </div>
      </div>

      <div className={'board' + (rows[0].letter ? '' : ' sem-letra')}>
        {rows.map((r) => (
          <div className="board-row" key={r.numbers[0]}>
            {r.letter && (
              <span className="board-letter" style={{ color: colorFor(r.numbers[0], maxNumber) }}>
                {r.letter}
              </span>
            )}
            {Array.from({ length: rows[0].numbers.length }, (_, i) => r.numbers[i]).map((n, i) => {
              if (!n) return <span key={`v${i}`} className="board-cell vazia" />;
              const { classe, estilo } = casa(state, n, armado);
              return update ? (
                <button
                  key={n}
                  className={'board-cell' + classe}
                  style={estilo}
                  aria-pressed={drawn.includes(n)}
                  onClick={() => tocar(n)}
                >
                  {n}
                </button>
              ) : (
                <span key={n} className={'board-cell' + classe} style={estilo}>
                  {n}
                </span>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

function TvPlacar({ state, update }: { state: GameState; update?: Update }) {
  const sorted = [...state.teams].sort((a, b) => b.points - a.points);
  return (
    <div className="tv-center">
      <h1 className="tv-title">🏆 Placar das equipes</h1>
      {sorted.length === 0 ? (
        <p className="tv-hint">Cadastre as equipes {update ? 'em Ajustes' : 'no celular'}…</p>
      ) : (
        <ol className={'tv-ranking' + (sorted.length > 4 ? ' muitos' : '')}>
          {sorted.map((t, i) => (
            <li key={t.id} style={{ borderColor: t.color }}>
              <span className="rank-pos">{i === 0 && t.points > 0 ? '👑' : `${i + 1}º`}</span>
              <span className="rank-dot" style={{ background: t.color }} />
              <span className="rank-name">{t.name}</span>
              <span className="rank-points">{t.points}</span>
              {update &&
                [-1, 1, 5, 10].map((d) => (
                  <button key={d} className="btn chip" onClick={() => pontuar(update, t.id, d)}>
                    {d > 0 ? `+${d}` : d}
                  </button>
                ))}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function TvTempo({ state }: { state: GameState }) {
  const remaining = useTimerRemaining(state);
  const total = state.timer.durationSec || 1;
  const valendo = state.timer.running && remaining > 0;
  return (
    <div className="tv-center">
      <div className={'tv-timer' + (valendo && remaining <= 10 ? ' urgent' : '')}>
        {formatTime(remaining)}
      </div>
      <div className="timer-bar">
        <div
          className="timer-fill"
          style={{ width: `${Math.min(100, (remaining / total) * 100)}%` }}
        />
      </div>
      <div className="tv-hint">
        {valendo ? 'VALENDO!' : remaining <= 0 ? '⏰ Acabou o tempo!' : 'Preparar…'}
      </div>
    </div>
  );
}

function TvMusica({ state }: { state: GameState }) {
  const { guess } = state;
  return (
    <div className="tv-center">
      {guess.revealed && guess.title ? (
        <>
          <Confetti />
          <div className="tv-hint">Era essa! 🎵</div>
          <div className="tv-song">{guess.title}</div>
        </>
      ) : (
        <>
          <div className="equalizer" aria-hidden>
            {Array.from({ length: 9 }, (_, i) => (
              <span key={i} style={{ animationDelay: `${i * 0.13}s` }} />
            ))}
          </div>
          <h1 className="tv-title">Que música é essa? 🎶</h1>
          <p className="tv-hint">Escuta aí e grita o nome!</p>
        </>
      )}
    </div>
  );
}

function TvSorteio({ state }: { state: GameState }) {
  const { raffle, settings } = state;
  const atual = raffle.drawn[raffle.drawn.length - 1];
  const [rolando, setRolando] = useState('');
  const girando = useAnimando(raffle.spinId, 3000, () => {
    fanfarra();
    const numero = /^([1-9]\d?|100)$/.test(atual);
    if (settings.voice) void falar([numero ? atual : 'ganhou']);
  });
  const lista = useRef<string[]>([]);
  lista.current = participantes(state);
  const voz = useRef(settings.voice);
  voz.current = settings.voice;

  useEffect(() => {
    if (!girando) return;
    if (voz.current) void falar(['sorteando']);
    const passo = () => {
      setRolando(lista.current[sorte(lista.current.length)]);
      tom(900, 0, 0.03);
    };
    passo();
    const id = setInterval(passo, 90);
    return () => clearInterval(id);
  }, [girando, raffle.spinId]);

  const nome = girando ? rolando : atual;
  const anteriores = raffle.drawn.slice(0, girando || atual ? -1 : undefined);
  return (
    <div className="tv-center">
      <p className="tv-hint">
        🎁 {semSortear(state).length} {linhas(raffle.names).length ? 'nomes' : 'números'} no sorteio
      </p>
      <div className={'tv-song' + (girando ? ' rolando' : '')}>{nome ?? 'Quem será?'}</div>
      {!!anteriores.length && (
        <p className="tv-hint pequeno">Já saíram: {anteriores.slice(-12).reverse().join(', ')}</p>
      )}
    </div>
  );
}

const FATIAS = ['#2f7bff', '#ffd93d', '#ff6b6b', '#3bceac', '#c08af0', '#ffb224'];

function TvRoleta({ state }: { state: GameState }) {
  const { wheel, settings } = state;
  const itens = linhas(wheel.items);
  const n = itens.length;
  const girando = useAnimando(wheel.spinId, 4200, () => {
    fanfarra();
    if (settings.voice) void falar(['prenda']);
  });
  const voz = useRef(settings.voice);
  voz.current = settings.voice;
  useEffect(() => {
    if (!girando) return;
    if (voz.current) void falar(['girando']);
    for (let k = 0; k < 16; k++) tom(900, k * k * 0.015, 0.03);
  }, [girando]);

  const a = (2 * Math.PI) / (n || 1);
  const xy = (t: number) => `${(97 * Math.sin(t)).toFixed(2)} ${(-97 * Math.cos(t)).toFixed(2)}`;
  const item = wheel.index === null ? undefined : itens[wheel.index];
  return (
    <div className="tv-center">
      <div className="roda">
        <svg viewBox="-100 -100 200 200" style={{ transform: `rotate(${wheel.angle}deg)` }} aria-hidden>
          <circle r="100" fill="#fff" />
          {n < 2 ? (
            <circle r="97" fill={FATIAS[0]} />
          ) : (
            itens.map((_, i) => (
              <g key={i}>
                <path
                  d={`M0 0L${xy(i * a)}A97 97 0 ${a > Math.PI ? 1 : 0} 1 ${xy((i + 1) * a)}Z`}
                  fill={i === n - 1 && n % 6 === 1 ? '#ff6b9d' : FATIAS[i % 6]}
                />
                <text
                  transform={`rotate(${((i + 0.5) * 360) / n}) translate(0 -74)`}
                  textAnchor="middle"
                  fontSize={n > 20 ? 8 : 15}
                  fontWeight="800"
                  fill="#10233f"
                >
                  {i + 1}
                </text>
              </g>
            ))
          )}
          <circle r="13" fill="#fff" />
        </svg>
      </div>
      <h1 className="tv-prenda">
        {girando ? 'Girando…' : item ? `${wheel.index! + 1}. ${item}` : 'Gire e pague a prenda'}
      </h1>
    </div>
  );
}

function TvQuiz({ state }: { state: GameState }) {
  const perguntas = lerQuiz(state.quiz.text);
  const i = state.quiz.index % (perguntas.length || 1);
  const p = perguntas[i];
  if (!p) return <div className="tv-center tv-hint">Escreva as perguntas em Ajustes…</div>;
  return (
    <div className="tv-center">
      <p className="tv-hint pequeno">
        Pergunta {i + 1} de {perguntas.length}
      </p>
      <h1 className="tv-pergunta">{p.texto}</h1>
      <div className={'opcoes' + (state.quiz.revealed ? ' reveladas' : '')}>
        {p.opcoes.map((o, k) => (
          <div key={k} className={state.quiz.revealed && k === p.certa ? 'certa' : ''}>
            {'ABCD'[k]}. {o}
          </div>
        ))}
      </div>
    </div>
  );
}

function TvCartelas({ state }: { state: GameState }) {
  const link = state.settings.link.trim();
  const m = link ? qr(link.split('#')[0] + '#cartela') : null;
  return (
    <div className="tv-center">
      <h1 className="tv-pergunta">Aponte a câmera e pegue sua cartela</h1>
      {m && (
        <svg
          className="qr"
          viewBox={`-4 -4 ${m.length + 8} ${m.length + 8}`}
          shapeRendering="crispEdges"
          role="img"
          aria-label="QR code da cartela"
        >
          <rect x="-4" y="-4" width="100%" height="100%" fill="#fff" />
          <path d={m.flatMap((r, y) => r.map((b, x) => (b ? `M${x} ${y}h1v1h-1z` : ''))).join('')} />
        </svg>
      )}
      <p className="tv-hint pequeno">{link || 'Cole o link público em Ajustes.'}</p>
    </div>
  );
}
