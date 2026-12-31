/** Tudo o que muda o jogo. O controle e o modo "tudo nesta tela" usam as mesmas ações. */
import { Espera, GameState, Screen, Signal, boardRows, initialState, letterFor } from './state/types';
import { linhas, sorte } from './regras';
import { novaSala } from './correio';
import {
  MUSICAS,
  chave,
  fala,
  fatias,
} from './conteudo';

export type Update = (updater: (prev: GameState) => GameState) => void;

export const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const sinal = (say: string[], ball?: number, party?: boolean): Signal => ({
  id: novoId(),
  say,
  ball,
  party,
});
/** Jogar traz o jogo de volta à TV: tira ganhador, cartela conferida e tela de espera. O suspense só sai no "Revelar". */
export const naTv =
  (update: Update): Update =>
  (f) =>
    update((s) => {
      const n = f(s);
      if (n === s) return s;
      return {
        ...n,
        winner: null,
        espera: n.espera === 'suspense' ? n.espera : null,
        bingo: n.bingo.checkingCard ? { ...n.bingo, checkingCard: null } : n.bingo,
      };
    });
const falaBola = (s: GameState, n: number) => [letterFor(n, s.bingo.maxNumber), String(n)];

export const falarNaTv = (update: Update, chave: string) =>
  update((s) => ({ ...s, signal: sinal([chave]) }));

export const irPara = (update: Update, screen: Screen) =>
  update((s) =>
    s.screen === screen
      ? { ...s, espera: null, winner: null, bingo: { ...s.bingo, checkingCard: null } }
      : {
          ...s,
          espera: null,
          winner: null,
          screen,
          // Bomba e Stop não ficam correndo escondidos.
          bomba: s.screen === 'bomba' ? { ...s.bomba, endsAt: null, theme: '' } : s.bomba,
          stop: s.screen === 'stop' ? { ...s.stop, endsAt: null, letter: '', id: '' } : s.stop,
          signal: sinal(
            screen === 'cartelas' ? ['entrar'] : [],
          ),
          bingo: { ...s.bingo, checking: null, checkingCard: null },
        },
  );

export const efeito = (update: Update, name: string) =>
  update((s) => ({ ...s, fx: { id: novoId(), name } }));

/** Cobre a TV com uma tela de espera; `null` volta ao jogo, e o suspense termina em festa. */
export const cobrir = (update: Update, espera: Espera | null) =>
  update((s) => ({
    ...s,
    espera,
    // A tela de espera aparece mesmo com um ganhador ou uma cartela abertos.
    winner: espera ? null : s.winner,
    bingo: espera ? { ...s.bingo, checkingCard: null } : s.bingo,
    // O QR code precisa servir para alguma coisa: sem cartelas no celular, liga as fotos.
    fotos:
      espera === 'qr' && !s.settings.digitalCards && !s.fotos.aberto
        ? { ...s.fotos, aberto: true, sala: s.fotos.sala || novaSala() }
        : s.fotos,
    fx: s.espera === 'suspense' && !espera ? { id: novoId(), name: 'vitoria' } : s.fx,
  }));

/* ---------- bingo ---------- */
export const marcar = (update: Update, n: number) =>
  naTv(update)((s) =>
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
  naTv(update)((s) => {
    const n = s.bingo.drawn[s.bingo.drawn.length - 1];
    return n ? { ...s, signal: sinal(falaBola(s, n), n) } : s;
  });

export const sortearBola = (update: Update) =>
  naTv(update)((s) => {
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
  naTv(update)((s) => ({
    ...s,
    bingo: { ...s.bingo, drawn: [], round: s.bingo.round + 1, checking: null, checkingCard: null },
    winner: null,
    signal: sinal(['rodada']),
  }));

export const conferir = (update: Update, abrir: boolean) =>
  naTv(update)((s) => ({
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
      signal: sinal(['bingo'], undefined, true),
    }));
  return faltam;
}

export const abrirCartela = (update: Update, num: number | null, ganhou = false) =>
  update((s) => ({
    ...s,
    bingo: { ...s.bingo, checkingCard: num },
    signal: sinal(num ? [ganhou ? 'bingo' : 'falta'] : [], undefined, ganhou),
  }));

/* ---------- ganhador ---------- */
export const anunciar = (update: Update, name: string, subtitle: string) =>
  update((s) => ({
    ...s,
    winner: { name: name.trim(), subtitle, screen: s.screen },
    signal: sinal(['ganhador'], undefined, true),
  }));
export const fecharGanhador = (update: Update) =>
  update((s) => ({ ...s, winner: null, signal: sinal([]) }));

/* ---------- equipes ---------- */
export const pontuar = (update: Update, id: string, delta: number) =>
  update((s) => ({
    ...s,
    teams: s.teams.map((t) => (t.id === id ? { ...t, points: t.points + delta } : t)),
  }));

/** Ponto ganho em um jogo: soma no placar geral e anuncia. */
export const premiar = (update: Update, id: string, pontos: number) =>
  update((s) => {
    const time = s.teams.find((t) => t.id === id);
    if (!time) return s;
    return {
      ...s,
      teams: s.teams.map((t) => (t.id === id ? { ...t, points: t.points + pontos } : t)),
      ...(pontos < 0
        ? { fx: { id: novoId(), name: 'triste' } }
        : { signal: sinal([fala(chave('t', time.name), `Ponto para o time ${time.name}!`)], undefined, true) }),
    };
  });

export const anunciarCampeao = (update: Update) =>
  update((s) => {
    const max = Math.max(...s.teams.map((t) => t.points));
    const topo = s.teams.filter((t) => t.points === max);
    if (!topo.length) return s;
    if (topo.length > 1) return { ...s, signal: sinal(['empate']) };
    const { name } = topo[0];
    return {
      ...s,
      winner: { name, subtitle: `🏆 Campeão da gincana com ${max} pontos!`, screen: s.screen },
      signal: sinal([fala(chave('c', name), `O campeão da gincana é o time ${name}! Parabéns!`)], undefined, true),
    };
  });

/* ---------- cronômetro ---------- */
export const definirTempo = (update: Update, sec: number) =>
  update((s) => ({
    ...s,
    timer: { durationSec: sec, remainingSec: sec, endsAt: null, running: false },
  }));

export const comecarOuPausar = (update: Update) =>
  naTv(update)((s) => {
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

/** Começa um tempo na hora, para a prenda da vez. */
export const cronometrar = (update: Update, sec: number) => {
  definirTempo(update, sec);
  comecarOuPausar(update);
};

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
/** Uma música pronta, com a primeira dica. */
export const novaMusica = (update: Update) =>
  naTv(update)((s) => {
    const [m, used] = semRepetir(MUSICAS, s.guess.used, (x) => x.id);
    return {
      ...s,
      guess: { title: `${m.titulo} — ${m.artista}`, revealed: false, card: m.id, clues: 1, used },
      signal: sinal(['dica', falaDica(m.dicas[0])]),
    };
  });
const falaDica = (d: string) => fala(chave('d', d), d);
export const maisDica = (update: Update) =>
  update((s) => {
    const m = MUSICAS.find((x) => x.id === s.guess.card);
    if (!m || s.guess.clues >= m.dicas.length) return s;
    return {
      ...s,
      guess: { ...s.guess, clues: s.guess.clues + 1 },
      signal: sinal([falaDica(m.dicas[s.guess.clues])]),
    };
  });
/** O anfitrião toca a música por fora e guarda o nome. */
export const guardarMusica = (update: Update, title: string) =>
  naTv(update)((s) => ({
    ...s,
    guess: { ...s.guess, title: title.trim(), revealed: false, card: '', clues: 0 },
    signal: sinal(['musica']),
  }));
export const revelarMusica = (update: Update) =>
  update((s) => ({
    ...s,
    guess: { ...s.guess, revealed: true },
    signal: sinal([s.guess.card ? fala(s.guess.card, `Era ${s.guess.title}`) : 'revelada'], undefined, true),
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
  naTv(update)((s) => {
    const l = semSortear(s);
    if (!l.length) return s;
    const nome = l[sorte(l.length)];
    return { ...s, raffle: { ...s.raffle, drawn: [...s.raffle.drawn, nome], spinId: novoId() } };
  });
export const recomecarSorteio = (update: Update) =>
  update((s) => ({ ...s, raffle: { ...s.raffle, drawn: [], spinId: '' } }));

/* ---------- roleta ---------- */
export const girarRoleta = (update: Update) =>
  naTv(update)((s) => {
    const f = fatias(s.wheel.custom);
    const slot = sorte(f.length);
    const daFatia = s.wheel.used.filter((u) => f[slot].prendas.includes(u));
    const [task, usadas] = semRepetir(f[slot].prendas, daFatia, (x) => x);
    const alvo = 360 - ((slot + 0.5) * 360) / f.length;
    const angle = s.wheel.angle + 1800 + ((alvo - (s.wheel.angle % 360) + 360) % 360);
    const used = [...s.wheel.used.filter((u) => !f[slot].prendas.includes(u)), ...usadas];
    return { ...s, wheel: { ...s.wheel, slot, task, angle, used, spinId: novoId() } };
  });

/** Sorteia um que ainda não saiu; quando todos já saíram, recomeça. */
export function semRepetir<T>(lista: T[], usados: string[], id: (x: T) => string): [T, string[]] {
  const ultimo = usados[usados.length - 1];
  let livres = lista.filter((x) => !usados.includes(id(x)));
  const recomeca = !livres.length;
  if (recomeca) livres = lista.length > 1 ? lista.filter((x) => id(x) !== ultimo) : lista;
  const x = livres[sorte(livres.length)];
  return [x, recomeca ? [id(x)] : [...usados, id(x)]];
}

/** Antes da festa: apaga os testes e guarda times, listas, fotos, sons e ajustes. */
export const comecarDoZero = (update: Update) =>
  update((s) => ({
    ...initialState,
    bingo: { ...initialState.bingo, maxNumber: s.bingo.maxNumber, cardsInPlay: s.bingo.cardsInPlay, prize: s.bingo.prize },
    teams: s.teams.map((t) => ({ ...t, points: 0 })),
    raffle: { ...initialState.raffle, names: s.raffle.names, max: s.raffle.max },
    wheel: { ...initialState.wheel, custom: s.wheel.custom },
    quiz: { ...initialState.quiz, custom: s.quiz.custom },
    preco: { ...initialState.preco, custom: s.preco.custom },
    caixas: { ...initialState.caixas, custom: s.caixas.custom },
    imagem: { ...initialState.imagem, photos: s.imagem.photos },
    settings: s.settings,
    fotos: s.fotos,
    sons: s.sons,
  }));

/* ---------- pedras e cartelas físicas, ou tudo pelo sistema ---------- */
export const usarSistema = (update: Update, sim: boolean) =>
  update((s) => ({
    ...s,
    settings: { ...s.settings, systemDraw: sim, digitalCards: sim },
    bingo: { ...s.bingo, maxNumber: sim && !s.bingo.drawn.length ? 75 : s.bingo.maxNumber },
  }));
