/** Tudo o que muda o jogo. O controle e o modo "tudo nesta tela" usam as mesmas ações. */
import { GameState, Screen, Signal, boardRows, letterFor } from './state/types';
import { lerQuiz, linhas, sorte } from './regras';

export type Update = (updater: (prev: GameState) => GameState) => void;

export const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const sinal = (say: string[], ball?: number): Signal => ({ id: novoId(), say, ball });
const falaBola = (s: GameState, n: number) => [letterFor(n, s.bingo.maxNumber), String(n)];

export const falarNaTv = (update: Update, chave: string) =>
  update((s) => ({ ...s, signal: sinal([chave]) }));

export const irPara = (update: Update, screen: Screen) =>
  update((s) =>
    s.screen === screen
      ? s
      : {
          ...s,
          screen,
          signal: sinal(screen === 'musica' && !s.guess.revealed ? ['musica'] : []),
          bingo: { ...s.bingo, checking: null, checkingCard: null },
        },
  );

/* ---------- bingo ---------- */
export const marcar = (update: Update, n: number) =>
  update((s) =>
    s.bingo.drawn.includes(n)
      ? s
      : {
          ...s,
          bingo: { ...s.bingo, drawn: [...s.bingo.drawn, n] },
          signal: sinal(falaBola(s, n), n),
        },
  );

export const desmarcar = (update: Update, n: number) =>
  update((s) => ({
    ...s,
    bingo: { ...s.bingo, drawn: s.bingo.drawn.filter((d) => d !== n) },
    signal: sinal([]),
  }));

export const repetir = (update: Update) =>
  update((s) => {
    const n = s.bingo.drawn[s.bingo.drawn.length - 1];
    return n ? { ...s, signal: sinal(falaBola(s, n), n) } : s;
  });

export const sortearBola = (update: Update) =>
  update((s) => {
    const resta = boardRows(s.bingo.maxNumber)
      .flatMap((r) => r.numbers)
      .filter((n) => !s.bingo.drawn.includes(n));
    if (!resta.length) return s;
    const n = resta[sorte(resta.length)];
    return {
      ...s,
      bingo: { ...s.bingo, drawn: [...s.bingo.drawn, n] },
      signal: sinal(falaBola(s, n), n),
    };
  });

export const novaRodada = (update: Update) =>
  update((s) => ({
    ...s,
    bingo: { ...s.bingo, drawn: [], round: s.bingo.round + 1, checking: null, checkingCard: null },
    winner: null,
    signal: sinal(['rodada']),
  }));

export const conferir = (update: Update, abrir: boolean) =>
  update((s) => ({
    ...s,
    bingo: { ...s.bingo, checking: abrir ? [] : null },
    signal: sinal(abrir ? ['conferir'] : []),
  }));

export const lerDaCartela = (update: Update, n: number) =>
  update((s) => {
    const c = s.bingo.checking ?? [];
    return {
      ...s,
      bingo: { ...s.bingo, checking: c.includes(n) ? c.filter((x) => x !== n) : [...c, n] },
    };
  });

/** Devolve os números da cartela que ainda não saíram; vazio = bingo confirmado. */
export function validarBingo(state: GameState, update: Update): number[] {
  const { checking, drawn, prize } = state.bingo;
  const faltam = (checking ?? []).filter((n) => !drawn.includes(n));
  if (faltam.length) falarNaTv(update, 'falta');
  else
    update((s) => ({
      ...s,
      bingo: { ...s.bingo, checking: null },
      winner: {
        name: 'BINGO!',
        subtitle: prize ? `🎁 Ganhou: ${prize}` : 'Cartela conferida',
        screen: 'bingo',
      },
      signal: sinal(['bingo']),
    }));
  return faltam;
}

export const abrirCartela = (update: Update, num: number | null, ganhou = false) =>
  update((s) => ({
    ...s,
    bingo: { ...s.bingo, checkingCard: num },
    signal: sinal(num ? [ganhou ? 'bingo' : 'falta'] : []),
  }));

/* ---------- ganhador ---------- */
export const anunciar = (update: Update, name: string, subtitle: string) =>
  update((s) => ({
    ...s,
    winner: { name: name.trim(), subtitle, screen: s.screen },
    signal: sinal(['ganhador']),
  }));
export const fecharGanhador = (update: Update) =>
  update((s) => ({ ...s, winner: null, signal: sinal([]) }));

/* ---------- equipes ---------- */
export const pontuar = (update: Update, id: string, delta: number) =>
  update((s) => ({
    ...s,
    teams: s.teams.map((t) => (t.id === id ? { ...t, points: t.points + delta } : t)),
  }));

/* ---------- cronômetro ---------- */
export const definirTempo = (update: Update, sec: number) =>
  update((s) => ({
    ...s,
    timer: { durationSec: sec, remainingSec: sec, endsAt: null, running: false },
  }));

export const comecarOuPausar = (update: Update) =>
  update((s) => {
    const { timer } = s;
    const resta = timer.running && timer.endsAt ? (timer.endsAt - Date.now()) / 1000 : 0;
    if (resta > 0)
      return { ...s, timer: { ...timer, running: false, endsAt: null, remainingSec: resta } };
    // Parado, ou já acabou: começa (do zero, se tinha acabado).
    const left = !timer.running && timer.remainingSec > 0 ? timer.remainingSec : timer.durationSec;
    return {
      ...s,
      timer: { ...timer, running: true, remainingSec: left, endsAt: Date.now() + left * 1000 },
      signal: sinal(['valendo']),
    };
  });

export const ajustarTempo = (update: Update, delta: number) =>
  update((s) => {
    if (s.timer.running && s.timer.endsAt)
      return { ...s, timer: { ...s.timer, endsAt: s.timer.endsAt + delta * 1000 } };
    const left = Math.max(0, s.timer.remainingSec + delta);
    return {
      ...s,
      timer: { ...s.timer, remainingSec: left, durationSec: Math.max(s.timer.durationSec, left) },
    };
  });

/* ---------- música ---------- */
export const guardarMusica = (update: Update, title: string) =>
  update((s) => ({
    ...s,
    guess: { title: title.trim(), revealed: false },
    signal: sinal(title.trim() ? [] : ['musica']),
  }));
export const revelarMusica = (update: Update) =>
  update((s) => ({
    ...s,
    guess: { ...s.guess, revealed: true },
    signal: sinal(['revelada']),
  }));

/* ---------- sorteio ---------- */
export function participantes(s: GameState): string[] {
  const n = [...new Set(linhas(s.raffle.names))];
  if (n.length) return n;
  const max = Math.min(999, Math.max(2, s.raffle.max || 70));
  return Array.from({ length: max }, (_, i) => String(i + 1));
}
export const semSortear = (s: GameState) =>
  participantes(s).filter((n) => !s.raffle.drawn.includes(n));

export const sortearNome = (update: Update) =>
  update((s) => {
    const l = semSortear(s);
    if (!l.length) return s;
    const nome = l[sorte(l.length)];
    return { ...s, raffle: { ...s.raffle, drawn: [...s.raffle.drawn, nome], spinId: novoId() } };
  });
export const recomecarSorteio = (update: Update) =>
  update((s) => ({ ...s, raffle: { ...s.raffle, drawn: [], spinId: '' } }));

/* ---------- roleta ---------- */
export const girarRoleta = (update: Update) =>
  update((s) => {
    const n = linhas(s.wheel.items).length;
    if (!n) return s;
    const index = sorte(n);
    const alvo = 360 - ((index + 0.5) * 360) / n;
    const angle = s.wheel.angle + 1800 + ((alvo - (s.wheel.angle % 360) + 360) % 360);
    return { ...s, wheel: { ...s.wheel, index, angle, spinId: novoId() } };
  });

/* ---------- quiz ---------- */
export const revelarQuiz = (update: Update) =>
  update((s) => ({ ...s, quiz: { ...s.quiz, revealed: true }, signal: sinal(['certa']) }));
export const proximaPergunta = (update: Update) =>
  update((s) => ({
    ...s,
    quiz: {
      ...s.quiz,
      revealed: false,
      index: (s.quiz.index + 1) % Math.max(1, lerQuiz(s.quiz.text).length),
    },
    signal: sinal([]),
  }));
