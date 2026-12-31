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

export type Screen =
  | 'bingo'
  | 'placar'
  | 'tempo'
  | 'musica'
  | 'sorteio'
  | 'roleta'
  | 'quiz'
  | 'cartelas';

export interface BingoState {
  /** Total de bolas da rodada (15 a 100). */
  maxNumber: number;
  /** Números já sorteados na pedra física, na ordem em que saíram. */
  drawn: number[];
  /** Quantidade de cartelas em jogo (aparece na TV). */
  cardsInPlay: number;
  /** Prêmio da rodada (aparece na TV). */
  prize: string;
  round: number;
  /** Números lidos da cartela física durante a conferência; `null` = jogo normal. */
  checking: number[] | null;
  /** Cartela do celular aberta para conferir na TV. */
  checkingCard: number | null;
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

export interface RaffleState {
  /** Um nome por linha. Vazio = sorteia números de 1 a `max`. */
  names: string;
  max: number;
  drawn: string[];
  /** Muda a cada sorteio; a TV usa para disparar a animação. */
  spinId: string;
}

export interface WheelState {
  /** Uma prenda por linha. */
  items: string;
  index: number | null;
  /** Ângulo acumulado, em graus. */
  angle: number;
  spinId: string;
}

export interface QuizState {
  /** Linhas: `? pergunta`, `- alternativa`, `* alternativa certa`. */
  text: string;
  index: number;
  revealed: boolean;
}

export interface Settings {
  voice: boolean;
  /** Mostrar a pedra em tela cheia quando sai. */
  big: boolean;
  bigSec: number;
  /** Sem pedras físicas: o app sorteia. */
  systemDraw: boolean;
  /** Reserva para quando as cartelas físicas acabarem. */
  digitalCards: boolean;
  cardRule: 'linha' | 'cheia';
  /** Link público usado no QR das cartelas. */
  link: string;
}

/**
 * Aviso de "aconteceu agora" para a tela que exibe: o que falar e qual pedra
 * mostrar gigante. A TV só reage quando o `id` muda, nunca ao abrir a página.
 */
export interface Signal {
  id: string;
  say: string[];
  ball?: number;
}

export interface GameState {
  screen: Screen;
  bingo: BingoState;
  teams: Team[];
  timer: TimerState;
  guess: GuessState;
  /** Ganhador anunciado na TV; `null` = nenhuma comemoração aberta. */
  winner: WinnerState | null;
  raffle: RaffleState;
  wheel: WheelState;
  quiz: QuizState;
  settings: Settings;
  signal: Signal | null;
}

export const initialState: GameState = {
  screen: 'bingo',
  bingo: { maxNumber: 75, drawn: [], cardsInPlay: 0, prize: '', round: 1, checking: null, checkingCard: null },
  teams: [],
  timer: { durationSec: 60, endsAt: null, remainingSec: 60, running: false },
  guess: { title: '', revealed: false },
  winner: null,
  raffle: { names: '', max: 70, drawn: [], spinId: '' },
  wheel: { index: null, angle: 0, spinId: '', items: `Imite um animal até alguém adivinhar
Cante um trecho de música de Natal
Dance 20 segundos sem música
Conte uma piada
Elogie 3 pessoas da família
Fale um trava-língua 3 vezes rápido
Faça pose de estátua por 15 segundos
Imite alguém da família
Abrace quem está à sua direita
Escolha alguém para pagar no seu lugar` },
  quiz: { index: 0, revealed: false, text: `? Quantos lados tem um hexágono?
- 5
* 6
- 7
- 8
? Qual é o maior planeta do Sistema Solar?
- Saturno
- Terra
* Júpiter
- Marte
? Quantos jogadores de cada time ficam em campo no futebol?
- 10
* 11
- 12
- 9
? Qual é a capital da Austrália?
- Sydney
- Melbourne
* Camberra
- Perth
? Verdade ou mentira: a baleia é um peixe.
- Verdade
* Mentira
? Qual fruta seca vira uva-passa?
- Ameixa
* Uva
- Figo
- Tâmara
? Quantos minutos tem um dia inteiro?
- 1.240
* 1.440
- 1.600
- 2.400
? Em que ano o Brasil ganhou a primeira Copa do Mundo?
- 1950
* 1958
- 1962
- 1970` },
  settings: {
    voice: true,
    big: true,
    bigSec: 5,
    systemDraw: false,
    digitalCards: false,
    cardRule: 'linha',
    link: '',
  },
  signal: null,
};

const LETTERS = ['B', 'I', 'N', 'G', 'O'];

/**
 * Letra B-I-N-G-O de um número, dividindo o total em 5 faixas.
 * Bingo com mais de 75 bolas (o de 90, por exemplo) não usa letras.
 */
export function letterFor(n: number, maxNumber: number): string {
  if (maxNumber > 75) return '';
  return LETTERS[Math.min(4, Math.floor((n - 1) / Math.ceil(maxNumber / 5)))];
}

export const LETTER_COLORS: Record<string, string> = {
  B: '#2f7bff',
  I: '#ff4757',
  N: '#0f9f74',
  G: '#f5a623',
  O: '#9b59d0',
};

export function colorFor(n: number, maxNumber: number): string {
  const l = letterFor(n, maxNumber);
  return LETTER_COLORS[l || LETTERS[Math.floor((n - 1) / 15) % 5]];
}

/** Linhas do quadro: 5 com letra até 75 bolas; acima disso, 15 números por linha. */
export function boardRows(maxNumber: number): { letter: string; numbers: number[] }[] {
  const size = maxNumber > 75 ? 15 : Math.ceil(maxNumber / 5);
  const rows = [];
  for (let a = 1; a <= maxNumber; a += size) {
    rows.push({
      letter: letterFor(a, maxNumber),
      numbers: Array.from({ length: Math.min(size, maxNumber - a + 1) }, (_, i) => a + i),
    });
  }
  return rows;
}
