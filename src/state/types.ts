/**
 * Tipos do estado compartilhado do Bingo na TV.
 *
 * Existe UM estado só, com dois papéis de tela:
 * - TV (tela larga): só exibe.
 * - Celular (controle): edita o estado; a aba aberta no celular
 *   (`screen`) decide o que a TV mostra.
 *
 * Para plugar um backend de tempo real (Supabase, Firebase etc.),
 * implemente a interface `GameStateStore` de `store.ts` mantendo
 * estes tipos — a interface (UI) não precisa mudar.
 */

export type Screen = 'bingo' | 'placar' | 'tempo' | 'musica';

export interface BingoState {
  /** Total de bolas da rodada (15 a 100). */
  maxNumber: number;
  /** Números já sorteados na pedra física, na ordem em que saíram. */
  drawn: number[];
  /** Quantidade de cartelas em jogo (aparece na TV). */
  cardsInPlay: number;
  /** Prêmio da rodada (aparece na TV). */
  prize: string;
}

export interface Team {
  id: string;
  name: string;
  color: string;
  points: number;
}

export interface TimerState {
  /** Duração escolhida, em segundos. */
  durationSec: number;
  /**
   * Hora exata de término (epoch ms) quando rodando; `null` quando
   * pausado/zerado. A TV conta localmente a partir daqui, sem
   * depender de atualização de rede a cada segundo.
   */
  endsAt: number | null;
  /** Segundos restantes quando pausado (ou a duração, quando zerado). */
  remainingSec: number;
  running: boolean;
}

export interface GuessState {
  /**
   * Nome da música guardado pelo anfitrião no celular.
   * NUNCA deve ser exibido na TV antes de `revealed` ser true.
   */
  title: string;
  revealed: boolean;
}

export interface WinnerState {
  name: string;
  /** Contexto opcional: prêmio, pontos, nome da música etc. */
  subtitle: string;
  /** Modo em que a vitória foi anunciada. */
  screen: Screen;
}

export interface GameState {
  screen: Screen;
  bingo: BingoState;
  teams: Team[];
  timer: TimerState;
  guess: GuessState;
  /** Ganhador anunciado na TV; `null` = nenhuma comemoração aberta. */
  winner: WinnerState | null;
}

export const initialState: GameState = {
  screen: 'bingo',
  bingo: { maxNumber: 75, drawn: [], cardsInPlay: 0, prize: '' },
  teams: [],
  timer: { durationSec: 60, endsAt: null, remainingSec: 60, running: false },
  guess: { title: '', revealed: false },
  winner: null,
};

/** Letra B-I-N-G-O de um número, dividindo o total em 5 faixas. */
export function letterFor(n: number, maxNumber: number): string {
  const letters = ['B', 'I', 'N', 'G', 'O'];
  const band = Math.ceil(maxNumber / 5);
  const idx = Math.min(4, Math.floor((n - 1) / band));
  return letters[idx];
}

export const LETTER_COLORS: Record<string, string> = {
  B: '#2f7bff',
  I: '#ff4757',
  N: '#12b886',
  G: '#f5a623',
  O: '#9b59d0',
};
