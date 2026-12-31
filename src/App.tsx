import { useEffect, useMemo, useRef, useState } from 'react';
import { GameState, LETTER_COLORS, Screen, Team, letterFor } from './state/types';
import { useGameState } from './state/store';

type Update = (updater: (prev: GameState) => GameState) => void;

/* ------------------------------------------------------------------ */
/* Papel da tela: larga = TV, estreita = celular.                      */
/* Dá pra forçar com ?tv=1 ou ?controle=1 na URL.                      */
/* ------------------------------------------------------------------ */
function useRole(): 'tv' | 'controle' {
  const [role, setRole] = useState<'tv' | 'controle'>(() => {
    const q = new URLSearchParams(location.search);
    if (q.has('tv')) return 'tv';
    if (q.has('controle')) return 'controle';
    return window.innerWidth >= 900 ? 'tv' : 'controle';
  });
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    if (q.has('tv') || q.has('controle')) return;
    const onResize = () => setRole(window.innerWidth >= 900 ? 'tv' : 'controle');
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return role;
}

export default function App() {
  const [state, update] = useGameState();
  const role = useRole();
  return role === 'tv' ? (
    <TvScreen state={state} />
  ) : (
    <AdminScreen state={state} update={update} />
  );
}

/* ------------------------------------------------------------------ */
/* Enfeites de festa                                                   */
/* ------------------------------------------------------------------ */
function Bunting() {
  const colors = ['#ff4757', '#f5a623', '#12b886', '#2f7bff', '#9b59d0', '#ff6b9d'];
  return (
    <div className="bunting" aria-hidden>
      {Array.from({ length: 36 }, (_, i) => (
        <span key={i} style={{ borderTopColor: colors[i % colors.length] }} />
      ))}
    </div>
  );
}

function Confetti() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 80 }, (_, i) => ({
        left: (i * 37) % 100,
        delay: (i % 20) * 0.12,
        color: ['#ff4757', '#f5a623', '#12b886', '#2f7bff', '#ffd93d'][i % 5],
        rotate: (i * 53) % 360,
      })),
    [],
  );
  return (
    <div className="confetti" aria-hidden>
      {pieces.map((p, i) => (
        <span
          key={i}
          style={{
            left: `${p.left}%`,
            background: p.color,
            animationDelay: `${p.delay}s`,
            transform: `rotate(${p.rotate}deg)`,
          }}
        />
      ))}
    </div>
  );
}

/** Fanfarra curta via WebAudio (só toca se o som foi ativado na TV). */
function playFanfare() {
  try {
    const ctx = new AudioContext();
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      osc.type = 'triangle';
      gain.gain.setValueAtTime(0.25, ctx.currentTime + i * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.16 + 0.5);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.16);
      osc.stop(ctx.currentTime + i * 0.16 + 0.55);
    });
  } catch {
    /* sem áudio: segue a festa */
  }
}

/* ------------------------------------------------------------------ */
/* TELA DA TV                                                          */
/* ------------------------------------------------------------------ */
function TvScreen({ state }: { state: GameState }) {
  const [soundOn, setSoundOn] = useState(false);
  const winnerName = state.winner?.name;
  const lastWinner = useRef<string | null>(null);

  useEffect(() => {
    if (winnerName && winnerName !== lastWinner.current && soundOn) playFanfare();
    lastWinner.current = winnerName ?? null;
  }, [winnerName, soundOn]);

  return (
    <div className="tv">
      <Bunting />
      {state.screen === 'bingo' && <TvBingo state={state} />}
      {state.screen === 'placar' && <TvPlacar state={state} />}
      {state.screen === 'tempo' && <TvTempo state={state} />}
      {state.screen === 'musica' && <TvMusica state={state} />}

      {!soundOn && (
        <button className="sound-btn" onClick={() => setSoundOn(true)}>
          🔊 Ativar som
        </button>
      )}

      {state.winner && (
        <div className="winner-overlay">
          <Confetti />
          <Bunting />
          <div className="winner-emoji">🎉🏆🎉</div>
          <div className="winner-name">{state.winner.name}</div>
          {state.winner.subtitle && <div className="winner-sub">{state.winner.subtitle}</div>}
          <div className="winner-parabens">Parabéns!</div>
        </div>
      )}
    </div>
  );
}

function TvBingo({ state }: { state: GameState }) {
  const { maxNumber, drawn, cardsInPlay, prize } = state.bingo;
  const current = drawn[drawn.length - 1];
  const letter = current ? letterFor(current, maxNumber) : null;
  const band = Math.ceil(maxNumber / 5);

  return (
    <div className="tv-bingo">
      <div className="tv-bingo-left">
        {current ? (
          <>
            <div className="saiu-agora">SAIU AGORA</div>
            <div
              className="ball"
              style={{ borderColor: LETTER_COLORS[letter!], color: '#10233f' }}
            >
              <span className="ball-letter" style={{ color: LETTER_COLORS[letter!] }}>
                {letter}
              </span>
              <span className="ball-number">{current}</span>
            </div>
          </>
        ) : (
          <div className="ball ball-empty">
            <span className="ball-waiting">Aguardando a primeira pedra…</span>
          </div>
        )}
        <div className="tv-count">
          {drawn.length} sorteados · faltam {maxNumber - drawn.length}
          {cardsInPlay > 0 && <> · {cardsInPlay} cartelas em jogo</>}
        </div>
        {prize && <div className="tv-prize">🎁 Prêmio: {prize}</div>}
      </div>

      <div className="tv-bingo-right">
        <div className="board">
          {['B', 'I', 'N', 'G', 'O'].map((l, row) => (
            <div className="board-row" key={l}>
              <span className="board-letter" style={{ color: LETTER_COLORS[l] }}>
                {l}
              </span>
              {Array.from({ length: band }, (_, i) => row * band + i + 1)
                .filter((n) => n <= maxNumber)
                .map((n) => {
                  const isDrawn = drawn.includes(n);
                  const isCurrent = n === current;
                  return (
                    <span
                      key={n}
                      className={
                        'board-cell' + (isDrawn ? ' drawn' : '') + (isCurrent ? ' current' : '')
                      }
                      style={isDrawn ? { background: LETTER_COLORS[l] } : undefined}
                    >
                      {n}
                    </span>
                  );
                })}
            </div>
          ))}
        </div>
        <div className="tv-order">
          <strong>Na ordem que saiu:</strong>{' '}
          {drawn.length ? drawn.join(' › ') : '—'}
        </div>
      </div>
    </div>
  );
}

function TvPlacar({ state }: { state: GameState }) {
  const sorted = [...state.teams].sort((a, b) => b.points - a.points);
  return (
    <div className="tv-center">
      <h1 className="tv-title">🏆 Placar das equipes</h1>
      {sorted.length === 0 ? (
        <p className="tv-hint">Cadastre as equipes no celular…</p>
      ) : (
        <ol className="tv-ranking">
          {sorted.map((t, i) => (
            <li key={t.id} style={{ borderColor: t.color }}>
              <span className="rank-pos">{i === 0 ? '👑' : `${i + 1}º`}</span>
              <span className="rank-dot" style={{ background: t.color }} />
              <span className="rank-name">{t.name}</span>
              <span className="rank-points">{t.points}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function useTimerRemaining(state: GameState): number {
  const { timer } = state;
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!timer.running) return;
    const id = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(id);
  }, [timer.running, timer.endsAt]);
  if (timer.running && timer.endsAt) {
    return Math.max(0, (timer.endsAt - now) / 1000);
  }
  return timer.remainingSec;
}

function formatTime(sec: number): string {
  const s = Math.ceil(sec);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function TvTempo({ state }: { state: GameState }) {
  const remaining = useTimerRemaining(state);
  const total = state.timer.durationSec || 1;
  const done = remaining <= 0 && !state.timer.running && state.timer.remainingSec <= 0;
  return (
    <div className="tv-center">
      <div className={'tv-timer' + (remaining <= 10 && state.timer.running ? ' urgent' : '')}>
        {formatTime(remaining)}
      </div>
      <div className="timer-bar">
        <div
          className="timer-fill"
          style={{ width: `${Math.min(100, (remaining / total) * 100)}%` }}
        />
      </div>
      <div className="tv-hint">
        {state.timer.running ? 'VALENDO!' : done ? '⏰ Acabou o tempo!' : 'Preparar…'}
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

/* ------------------------------------------------------------------ */
/* CONTROLE (celular)                                                  */
/* ------------------------------------------------------------------ */
const TABS: { id: Screen; label: string }[] = [
  { id: 'bingo', label: '🎱 Bingo' },
  { id: 'placar', label: '🏆 Placar' },
  { id: 'tempo', label: '⏱️ Tempo' },
  { id: 'musica', label: '🎵 Música' },
];

function AdminScreen({ state, update }: { state: GameState; update: Update }) {
  return (
    <div className="admin">
      <Bunting />
      <header className="admin-header">
        <h1>Bingo na TV</h1>
        <span>controle do celular</span>
      </header>

      <main className="admin-main">
        {state.screen === 'bingo' && <AdminBingo state={state} update={update} />}
        {state.screen === 'placar' && <AdminPlacar state={state} update={update} />}
        {state.screen === 'tempo' && <AdminTempo state={state} update={update} />}
        {state.screen === 'musica' && <AdminMusica state={state} update={update} />}
      </main>

      <nav className="admin-tabs">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={state.screen === t.id ? 'active' : ''}
            onClick={() => update((s) => ({ ...s, screen: t.id }))}
          >
            {t.label}
          </button>
        ))}
      </nav>
    </div>
  );
}

/** Painel opcional de ganhador, presente em todos os modos. */
function WinnerPanel({
  state,
  update,
  title,
  subtitle,
}: {
  state: GameState;
  update: Update;
  title: string;
  subtitle: string;
}) {
  const [name, setName] = useState('');
  const announce = (winnerName: string) => {
    if (!winnerName.trim()) return;
    update((s) => ({
      ...s,
      winner: { name: winnerName.trim(), subtitle, screen: s.screen },
    }));
    setName('');
  };
  return (
    <section className="card winner-panel">
      <h2>{title}</h2>
      {state.winner ? (
        <>
          <p>
            Na TV agora: <strong>{state.winner.name}</strong>
          </p>
          <button className="btn big" onClick={() => update((s) => ({ ...s, winner: null }))}>
            Fechar na TV
          </button>
        </>
      ) : (
        <>
          <div className="row">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nome do ganhador (opcional)"
            />
            <button className="btn" onClick={() => announce(name)}>
              Anunciar na TV
            </button>
          </div>
          {state.teams.length > 0 && (
            <div className="row wrap">
              {state.teams.map((t) => (
                <button
                  key={t.id}
                  className="btn chip"
                  style={{ borderColor: t.color }}
                  onClick={() => announce(t.name)}
                >
                  🏆 {t.name} venceu
                </button>
              ))}
            </div>
          )}
          <p className="hint">
            Anunciar é opcional: dá pra encerrar e começar outra rodada sem preencher nome nenhum.
          </p>
        </>
      )}
    </section>
  );
}

function AdminBingo({ state, update }: { state: GameState; update: Update }) {
  const { maxNumber, drawn, cardsInPlay, prize } = state.bingo;
  const current = drawn[drawn.length - 1];

  const tapNumber = (n: number) =>
    update((s) => ({
      ...s,
      bingo: {
        ...s.bingo,
        drawn: s.bingo.drawn.includes(n)
          ? s.bingo.drawn.filter((d) => d !== n) // tocar de novo desmarca
          : [...s.bingo.drawn, n],
      },
    }));

  const setMax = (max: number) => {
    const clamped = Math.max(15, Math.min(100, Math.round(max) || 75));
    update((s) => ({
      ...s,
      bingo: {
        ...s.bingo,
        maxNumber: clamped,
        // Preserva os sorteados que ainda cabem no novo total.
        drawn: s.bingo.drawn.filter((d) => d <= clamped),
      },
    }));
  };

  const newGame = () => {
    if (!confirm('Começar um jogo novo? Os números sorteados serão apagados.')) return;
    update((s) => ({ ...s, bingo: { ...s.bingo, drawn: [] }, winner: null }));
  };

  return (
    <>
      <section className="card">
        <h2>
          {current
            ? `Saiu o ${letterFor(current, maxNumber)} ${current} · ${drawn.length} de ${maxNumber} sorteados`
            : 'Toque no número que saiu na pedra'}
        </h2>
        <div className="number-grid">
          {Array.from({ length: maxNumber }, (_, i) => i + 1).map((n) => {
            const isDrawn = drawn.includes(n);
            const l = letterFor(n, maxNumber);
            return (
              <button
                key={n}
                className={'num' + (isDrawn ? ' drawn' : '') + (n === current ? ' current' : '')}
                style={isDrawn ? { background: LETTER_COLORS[l] } : undefined}
                onClick={() => tapNumber(n)}
              >
                <small>{l}</small>
                {n}
              </button>
            );
          })}
        </div>
        <div className="row">
          <button
            className="btn"
            disabled={drawn.length === 0}
            onClick={() =>
              update((s) => ({ ...s, bingo: { ...s.bingo, drawn: s.bingo.drawn.slice(0, -1) } }))
            }
          >
            ↩️ Desfazer último
          </button>
          <button className="btn danger" onClick={newGame}>
            🔄 Jogo novo
          </button>
        </div>
        {drawn.length > 0 && (
          <p className="hint">
            Na ordem que saiu:{' '}
            {drawn.map((n, i) => `${i + 1}º ${letterFor(n, maxNumber)} ${n}`).join(' · ')}
          </p>
        )}
      </section>

      <section className="card">
        <h2>Rodada</h2>
        <label>
          Total de bolas (15–100)
          <div className="row">
            <input
              type="number"
              min={15}
              max={100}
              value={maxNumber}
              onChange={(e) => setMax(Number(e.target.value))}
            />
            {[60, 75, 90].map((v) => (
              <button key={v} className="btn chip" onClick={() => setMax(v)}>
                {v} bolas
              </button>
            ))}
          </div>
        </label>
        <label>
          Cartelas em jogo
          <div className="row">
            <button
              className="btn chip"
              onClick={() =>
                update((s) => ({
                  ...s,
                  bingo: { ...s.bingo, cardsInPlay: Math.max(0, s.bingo.cardsInPlay - 1) },
                }))
              }
            >
              −1
            </button>
            <input
              type="number"
              min={0}
              value={cardsInPlay}
              onChange={(e) =>
                update((s) => ({
                  ...s,
                  bingo: { ...s.bingo, cardsInPlay: Math.max(0, Number(e.target.value) || 0) },
                }))
              }
            />
            <button
              className="btn chip"
              onClick={() =>
                update((s) => ({
                  ...s,
                  bingo: { ...s.bingo, cardsInPlay: s.bingo.cardsInPlay + 10 },
                }))
              }
            >
              +10
            </button>
          </div>
        </label>
        <label>
          Prêmio da rodada
          <input
            value={prize}
            placeholder="Ex.: cesta de chocolates"
            onChange={(e) =>
              update((s) => ({ ...s, bingo: { ...s.bingo, prize: e.target.value } }))
            }
          />
        </label>
      </section>

      <WinnerPanel
        state={state}
        update={update}
        title="Alguém fez bingo?"
        subtitle={prize ? `🎁 Ganhou: ${prize}` : '🎉 BINGO! 🎉'}
      />
    </>
  );
}

const TEAM_COLORS = ['#ff4757', '#2f7bff', '#12b886', '#f5a623', '#9b59d0', '#ff6b9d'];

function AdminPlacar({ state, update }: { state: GameState; update: Update }) {
  const [name, setName] = useState('');
  const sorted = [...state.teams].sort((a, b) => b.points - a.points);

  const addTeam = () => {
    if (!name.trim()) return;
    const team: Team = {
      id: crypto.randomUUID(),
      name: name.trim(),
      color: TEAM_COLORS[state.teams.length % TEAM_COLORS.length],
      points: 0,
    };
    update((s) => ({ ...s, teams: [...s.teams, team] }));
    setName('');
  };

  const adjust = (id: string, delta: number) =>
    update((s) => ({
      ...s,
      teams: s.teams.map((t) => (t.id === id ? { ...t, points: t.points + delta } : t)),
    }));

  return (
    <>
      <section className="card">
        <h2>Equipes</h2>
        <div className="row">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nome da equipe"
            onKeyDown={(e) => e.key === 'Enter' && addTeam()}
          />
          <button className="btn" onClick={addTeam}>
            Adicionar
          </button>
        </div>
        {sorted.map((t, i) => (
          <div className="team-row" key={t.id} style={{ borderColor: t.color }}>
            <span className="rank-dot" style={{ background: t.color }} />
            <span className="team-name">
              {i === 0 && t.points > 0 ? '👑 ' : `${i + 1}º `}
              {t.name}
            </span>
            <strong>{t.points}</strong>
            <div className="row wrap">
              {[-5, -1, 1, 5, 10].map((d) => (
                <button key={d} className="btn chip" onClick={() => adjust(t.id, d)}>
                  {d > 0 ? `+${d}` : d}
                </button>
              ))}
              <button
                className="btn chip danger"
                onClick={() =>
                  confirm(`Remover a equipe ${t.name}?`) &&
                  update((s) => ({ ...s, teams: s.teams.filter((x) => x.id !== t.id) }))
                }
              >
                ✕
              </button>
            </div>
          </div>
        ))}
        {state.teams.length > 0 && (
          <button
            className="btn"
            onClick={() =>
              confirm('Zerar os pontos de todas as equipes? (as equipes ficam)') &&
              update((s) => ({ ...s, teams: s.teams.map((t) => ({ ...t, points: 0 })) }))
            }
          >
            Zerar pontos (mantém as equipes)
          </button>
        )}
      </section>
      <WinnerPanel state={state} update={update} title="Quem venceu a gincana?" subtitle="🏆 Campeã da gincana!" />
    </>
  );
}

function AdminTempo({ state, update }: { state: GameState; update: Update }) {
  const remaining = useTimerRemaining(state);
  const { timer } = state;
  const presets = [30, 60, 120, 180, 300, 600];

  const setDuration = (sec: number) =>
    update((s) => ({
      ...s,
      timer: { durationSec: sec, remainingSec: sec, endsAt: null, running: false },
    }));

  const startPause = () => {
    if (timer.running) {
      const left = Math.max(0, ((timer.endsAt ?? Date.now()) - Date.now()) / 1000);
      update((s) => ({ ...s, timer: { ...s.timer, running: false, endsAt: null, remainingSec: left } }));
    } else {
      const left = timer.remainingSec > 0 ? timer.remainingSec : timer.durationSec;
      update((s) => ({
        ...s,
        timer: { ...s.timer, running: true, remainingSec: left, endsAt: Date.now() + left * 1000 },
      }));
    }
  };

  const adjust = (deltaSec: number) =>
    update((s) => {
      if (s.timer.running && s.timer.endsAt) {
        // Recalcula a hora de término; a TV segue contando localmente.
        return { ...s, timer: { ...s.timer, endsAt: s.timer.endsAt + deltaSec * 1000 } };
      }
      const left = Math.max(0, s.timer.remainingSec + deltaSec);
      return { ...s, timer: { ...s.timer, remainingSec: left, durationSec: Math.max(s.timer.durationSec, left) } };
    });

  return (
    <>
      <section className="card center">
        <h2>Cronômetro</h2>
        <div className="admin-timer">{formatTime(remaining)}</div>
        <div className="row wrap center-row">
          {presets.map((sec) => (
            <button key={sec} className="btn chip" onClick={() => setDuration(sec)}>
              {sec < 60 ? `${sec}s` : `${sec / 60} min`}
            </button>
          ))}
        </div>
        <div className="row center-row">
          <button className="btn big" onClick={startPause}>
            {timer.running ? '⏸️ Pausar' : '▶️ Começar / continuar'}
          </button>
          <button className="btn" onClick={() => setDuration(timer.durationSec)}>
            Zerar
          </button>
        </div>
        <div className="row wrap center-row">
          {[-60, -10, 10, 60].map((d) => (
            <button key={d} className="btn chip" onClick={() => adjust(d)}>
              {d > 0 ? `+${d >= 60 ? '1 min' : `${d}s`}` : `−${d <= -60 ? '1 min' : `${-d}s`}`}
            </button>
          ))}
        </div>
        <p className="hint">
          A TV recebe a hora exata de terminar e conta sozinha — o tempo total não atrasa com a
          internet.
        </p>
      </section>
      <WinnerPanel state={state} update={update} title="Quem venceu a prova?" subtitle="⏱️ Venceu a prova!" />
    </>
  );
}

function AdminMusica({ state, update }: { state: GameState; update: Update }) {
  const [title, setTitle] = useState('');
  const { guess } = state;

  return (
    <>
      <section className="card">
        <h2>Adivinha a música</h2>
        <p className="hint">
          Toque a música no YouTube (fora do app) e guarde o nome aqui. Na TV aparece só “Que
          música é essa?” — o nome nunca aparece antes de revelar.
        </p>
        <div className="row">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Nome da música — artista"
          />
          <button
            className="btn"
            onClick={() => {
              if (!title.trim()) return;
              update((s) => ({ ...s, guess: { title: title.trim(), revealed: false } }));
              setTitle('');
            }}
          >
            Guardar nome
          </button>
        </div>
        {guess.title && !guess.revealed && (
          <>
            <p>
              Guardado (só você vê): <strong>{guess.title}</strong>
            </p>
            <button
              className="btn big"
              onClick={() => update((s) => ({ ...s, guess: { ...s.guess, revealed: true } }))}
            >
              🎵 Revelar na TV
            </button>
          </>
        )}
        {guess.revealed && (
          <div className="row">
            <button
              className="btn"
              onClick={() => update((s) => ({ ...s, guess: { title: '', revealed: false } }))}
            >
              Próxima música
            </button>
          </div>
        )}
      </section>
      <WinnerPanel
        state={state}
        update={update}
        title="Quem acertou a música?"
        subtitle={guess.title ? `🎵 ${guess.title}` : '🎵 Acertou!'}
      />
    </>
  );
}
