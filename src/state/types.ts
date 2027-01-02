import { EXTRAS } from '../extras';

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
  | 'preco'
  | 'bomba'
  | 'caixas'
  | 'imagem'
  | 'stop'
  | 'cartelas';

export interface BingoState {
  /** Total de bolas: sempre 75, como as cartelas. */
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
  /** Música pronta, com dicas; vazio = o anfitrião toca a música e guarda o nome. */
  card: string;
  /** Quantas dicas já estão na tela. */
  clues: number;
  used: string[];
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
  /** Prendas da casa, somadas às prontas. Uma por linha; `# 🎤 Nome` abre uma fatia. */
  custom: string;
  slot: number | null;
  task: string;
  /** Ângulo acumulado, em graus. */
  angle: number;
  spinId: string;
  used: string[];
}

/** Show do Milhão: um time por vez, 10 perguntas cada vez mais difíceis. */
export interface QuizState {
  /** Perguntas da casa: `? pergunta`, `- alternativa`, `* alternativa certa`. */
  custom: string;
  team: string;
  /** Pergunta de 1 a 10; 0 = abertura. */
  level: number;
  current: string;
  phase: 'pergunta' | 'certa' | 'errou' | 'parou' | 'milhao';
  /** Resposta escolhida, à espera de confirmação. */
  choice: number | null;
  /** Alternativas tiradas pelas cartas. */
  out: number[];
  skips: number;
  uni: boolean;
  cards: boolean;
  /** Fim da ajuda dos universitários (epoch ms). */
  helpEnds: number | null;
  /** Pontos que o time levou no fim. */
  won: number;
  used: string[];
}

export interface PriceState {
  /** Produtos da casa: `nome | preço`. */
  custom: string;
  current: string;
  /** Palpite de cada time, pelo id. */
  guesses: Record<string, number>;
  revealed: boolean;
  used: string[];
}

export interface BombState {
  theme: string;
  /** Hora da explosão. A TV nunca mostra. */
  endsAt: number | null;
  id: string;
  used: string[];
}

export interface BoxesState {
  /** Conteúdos da casa, um por linha; vazio = os prontos. */
  custom: string;
  items: string[];
  open: number[];
  /** Muda a cada caixa aberta, para o suspense. */
  id: string;
}

export interface StopState {
  letter: string;
  /** Hora de largar a caneta (epoch ms); já conta o sorteio da letra. */
  endsAt: number | null;
  total: number;
  id: string;
  used: string[];
}

export type Espera = 'podio' | 'contagem' | 'fotos' | 'suspense' | 'qr' | 'resumo';

export interface Photo {
  id: string;
  nome: string;
  voz?: string;
  /** Quem mandou pelo QR code. */
  de?: string;
  semTv?: boolean;
  semJogo?: boolean;
}
export interface FotosState {
  /** Chave que vai no QR code. */
  sala: string;
  aberto: boolean;
  pendentes: { id: string; de: string }[];
}

export interface ImageState {
  /** Só id e nome: a foto fica em `fotos.ts`, neste navegador. */
  photos: Photo[];
  current: string;
  step: number;
  used: string[];
}

export interface Settings {
  voice: boolean;
  /** Cobrir a tela inteira com a pedra que saiu. */
  cheia: boolean;
  /** Quanto tempo a pedra fica em destaque. */
  bigSec: number;
  /** Sem pedras físicas: o app sorteia. */
  systemDraw: boolean;
  /** Reserva para quando as cartelas físicas acabarem. */
  digitalCards: boolean;
  cardRule: 'linha' | 'cheia';
  /** Link público usado no QR das cartelas. */
  link: string;
  /** Dia e hora da contagem regressiva; vazio = próxima meia-noite. */
  countdown: string;
  /** Roda de fotos: segundos de cada uma. */
  fotoSeg: number;
  fotoMistura: boolean;
  /** Mostrar o nome da foto embaixo dela. */
  fotoNome: boolean;
  /** Minutos sem ninguém mexer para as fotos passarem sozinhas; 0 = nunca. */
  fotoParado: number;
}

/** Uma vitória da festa, para o resumo do fim. */
export interface Premio {
  id: string;
  quando: number;
  jogo: Screen;
  /** Rodada do bingo. */
  rodada?: number;
  /** Vazio = bingo confirmado sem dizer quem foi. */
  nome: string;
  /** Id do time: se ele mudar de nome, o resumo acompanha. */
  time?: string;
  detalhe: string;
  pontos?: number;
}

/** Comandar pelo celular. */
export interface ControleState {
  /** Chave que vai no QR code de quem comanda. */
  sala: string;
  aberto: boolean;
}

/**
 * Aviso de "aconteceu agora" para a tela que exibe: o que falar e qual pedra
 * mostrar gigante. A TV só reage quando o `id` muda, nunca ao abrir a página.
 */
export interface Signal {
  id: string;
  /** Chaves das falas gravadas; `chave|texto` lê o texto se não houver gravação. */
  say: string[];
  ball?: number;
  /** Toca a fanfarra. */
  party?: boolean;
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
  preco: PriceState;
  bomba: BombState;
  caixas: BoxesState;
  imagem: ImageState;
  stop: StopState;
  /** Tela que cobre a TV entre os jogos. */
  espera: Espera | null;
  settings: Settings;
  fotos: FotosState;
  controle: ControleState;
  historico: Premio[];
  /** Sons da pessoa: só id e nome; o áudio fica em `sons.ts`. */
  sons: { id: string; nome: string }[];
  signal: Signal | null;
  /** Efeito sonoro pedido no controle. Não corta a fala. */
  fx: { id: string; name: string } | null;
}

/** Só os nomes: o preço é de quem comprou. */
const PRODUTOS = ['Panetone', 'Caixa de bombom', 'Refrigerante de 2 litros', 'Quilo da picanha', 'Saco de carvão', 'Arroz de 5 quilos', 'Dúzia de ovos', 'Garrafa de champanhe']
  .map((p) => p + ' | ')
  .join('\n');

export const initialState: GameState = {
  screen: 'bingo',
  bingo: { maxNumber: 75, drawn: [], cardsInPlay: 0, prize: '', round: 1, checking: null, checkingCard: null },
  teams: [
    { id: 'azul', name: 'Azul', color: '#2f7bff', points: 0 },
    { id: 'vermelho', name: 'Vermelho', color: '#ff4757', points: 0 },
  ],
  timer: { durationSec: 60, endsAt: null, remainingSec: 60, running: false },
  guess: { title: '', revealed: false, card: '', clues: 0, used: [] },
  winner: null,
  raffle: { names: EXTRAS.nomes, max: 70, drawn: [], spinId: '' },
  wheel: { custom: '', slot: null, task: '', angle: 0, spinId: '', used: [] },
  quiz: {
    custom: '',
    team: '',
    level: 0,
    current: '',
    phase: 'pergunta',
    choice: null,
    out: [],
    skips: 3,
    uni: true,
    cards: true,
    helpEnds: null,
    won: 0,
    used: [],
  },
  preco: { custom: PRODUTOS, current: '', guesses: {}, revealed: false, used: [] },
  bomba: { theme: '', endsAt: null, id: '', used: [] },
  caixas: { custom: '', items: [], open: [], id: '' },
  imagem: { photos: [], current: '', step: 0, used: [] },
  stop: { letter: '', endsAt: null, total: 30, id: '', used: [] },
  espera: null,
  settings: {
    voice: true,
    cheia: false,
    bigSec: 5,
    systemDraw: false,
    digitalCards: false,
    cardRule: 'linha',
    link: '',
    countdown: '',
    fotoSeg: 6,
    fotoMistura: false,
    fotoNome: false,
    fotoParado: 0,
  },
  fotos: { sala: '', aberto: false, pendentes: [] },
  controle: { sala: '', aberto: false },
  historico: [],
  sons: [],
  signal: null,
  fx: null,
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
