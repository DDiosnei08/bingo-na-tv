/** Regras do Show do Milhão, Preço Certo, Bomba, Caixas e Imagem Oculta. */
import type { GameState } from './state/types';
import { Update, acao, anotar, naTv, novoId, semRepetir, sinal } from './acoes';
import { chave, chaveValor, fala, falaPergunta, falaResposta, perguntas, BOMBAS, IMAGENS, valores, conteudoCaixas } from './conteudo';
import { sorte } from './regras';

const muda =
  <K extends 'quiz' | 'preco' | 'bomba' | 'caixas' | 'imagem'>(k: K) =>
  (s: GameState, p: Partial<GameState[K]>): GameState => ({ ...s, [k]: { ...s[k], ...p } });

/* ---------- Show do Milhão ---------- */
/** Pontos garantidos ao acertar cada uma das 10 perguntas. */
export const PREMIOS = [5, 10, 15, 20, 30, 40, 50, 60, 80, 100];
export const perguntaAtual = (s: GameState) =>
  s.quiz.level ? perguntas(s.quiz.custom).find((p) => p.id === s.quiz.current) : undefined;
/** O que o time leva se parar agora. */
export const garantido = (s: GameState) =>
  PREMIOS[s.quiz.level - (s.quiz.phase === 'certa' ? 1 : 2)] ?? 0;
/** Sempre de 5 em 5, arredondando a favor do time. */
const metade = (n: number) => Math.ceil(n / 10) * 5;

const quiz = muda('quiz');
function comPergunta(s: GameState, level: number, antes: string[] = []): GameState {
  const nivel = level < 4 ? 1 : level < 8 ? 2 : 3;
  const lista = perguntas(s.quiz.custom).filter((p) => !p.nivel || p.nivel === nivel);
  const ids = new Set(lista.map((p) => p.id));
  const [p, usadas] = semRepetir(lista, s.quiz.used.filter((u) => ids.has(u)), (x) => x.id);
  return {
    ...quiz(s, {
      level,
      current: p.id,
      phase: 'pergunta',
      choice: null,
      out: [],
      helpEnds: null,
      used: [...s.quiz.used.filter((u) => !ids.has(u)), ...usadas],
    }),
    signal: sinal([...antes, falaPergunta(p)]),
  };
}
export const comecarQuiz = acao('comecarQuiz', (update: Update, team: string) =>
  naTv(update)((s) => comPergunta(quiz(s, { team, skips: 3, uni: true, cards: true, won: 0 }), 1, ['milhaocomeco'])));
export const lerPergunta = acao('lerPergunta', (update: Update) =>
  update((s) => {
    const p = perguntaAtual(s);
    return p ? { ...s, signal: sinal([falaPergunta(p)]) } : s;
  }));
export const escolher = acao('escolher', (update: Update, k: number) =>
  update((s) =>
    s.quiz.phase !== 'pergunta' || s.quiz.out.includes(k)
      ? s
      : { ...quiz(s, { choice: k, helpEnds: null }), signal: sinal(['certeza']) },
  ));
export const pular = acao('pular', (update: Update) =>
  update((s) =>
    s.quiz.skips && s.quiz.phase === 'pergunta'
      ? comPergunta(quiz(s, { skips: s.quiz.skips - 1 }), s.quiz.level, ['pulou'])
      : s,
  ));
export const pedirUniversitarios = acao('pedirUniversitarios', (update: Update) =>
  update((s) => ({
    ...quiz(s, { uni: false, helpEnds: Date.now() + 33000 }),
    signal: sinal(['universitarios']),
  })));
/** Tira 1, 2 ou 3 alternativas erradas. */
export const pedirCartas = acao('pedirCartas', (update: Update) =>
  update((s) => {
    const p = perguntaAtual(s);
    if (!p || p.opcoes.length < 4 || !s.quiz.cards) return s;
    const erradas = p.opcoes.map((_, i) => i).filter((i) => i !== p.certa);
    const n = 1 + sorte(3);
    while (erradas.length > n) erradas.splice(sorte(erradas.length), 1);
    return { ...quiz(s, { cards: false, out: erradas, choice: null }), signal: sinal(['cartas']) };
  }));

/** Anota a vitória de cada time da lista. */
function premiados(s: GameState, ids: string[], pontos: number, detalhe = '') {
  return s.teams
    .filter((t) => ids.includes(t.id))
    .reduce((h, t) => anotar({ ...s, historico: h }, { nome: t.name, time: t.id, pontos, detalhe }), s.historico);
}
function encerrar(s: GameState, won: number, phase: 'errou' | 'parou' | 'milhao', say: string[]): GameState {
  return {
    ...quiz(s, { phase, won, helpEnds: null }),
    teams: s.teams.map((t) => (t.id === s.quiz.team ? { ...t, points: t.points + won } : t)),
    historico: premiados(s, won ? [s.quiz.team] : [], won, phase === 'milhao' ? 'Ganhou o milhão!' : ''),
    signal: sinal(say, undefined, phase !== 'errou'),
    fx: phase === 'errou' ? { id: novoId(), name: 'triste' } : s.fx,
  };
}
export const confirmar = acao('confirmar', (update: Update) =>
  update((s) => {
    const p = perguntaAtual(s);
    if (!p || s.quiz.choice === null || s.quiz.phase !== 'pergunta') return s;
    if (s.quiz.choice !== p.certa)
      return encerrar(s, metade(garantido(s)), 'errou', ['errou', falaResposta(p)]);
    if (s.quiz.level === PREMIOS.length)
      return encerrar(s, PREMIOS[PREMIOS.length - 1], 'milhao', [falaResposta(p), 'milhao']);
    return { ...quiz(s, { phase: 'certa', helpEnds: null }), signal: sinal([falaResposta(p)], undefined, true) };
  }));
export const proxima = acao('proxima', (update: Update) =>
  update((s) => (s.quiz.phase === 'certa' ? comPergunta(s, s.quiz.level + 1) : s)));
export const parar = acao('parar', (update: Update) =>
  update((s) => (['certa', 'pergunta'].includes(s.quiz.phase) ? encerrar(s, garantido(s), 'parou', ['parou']) : s)));
export const sairDoQuiz = acao('sairDoQuiz', (update: Update) =>
  update((s) => ({ ...quiz(s, { level: 0, current: '', phase: 'pergunta' }), signal: sinal([]) })));

/* ---------- Preço Certo ---------- */
const preco = muda('preco');
export const valorAtual = (s: GameState) => valores(s.preco.custom).find((v) => v.id === s.preco.current);
/** Sorteia, ou mostra o que foi escolhido na lista. */
export const novoValor = acao('novoValor', (update: Update, id?: string) =>
  naTv(update)((s) => {
    const todos = valores(s.preco.custom);
    const escolhido = todos.find((x) => x.id === id);
    const [v, used] = escolhido
      ? [escolhido, [...new Set([...s.preco.used, escolhido.id])]] as [typeof escolhido, string[]]
      : semRepetir(todos, s.preco.used, (x) => x.id);
    return {
      ...preco(s, { current: v.id, used, guesses: {}, revealed: false }),
      signal: sinal([fala(chave('v', v.texto), v.texto), 'palpites']),
    };
  }));
export const palpitar = acao('palpitar', (update: Update, team: string, n: number | null) =>
  update((s) => {
    const guesses = { ...s.preco.guesses };
    if (n === null) delete guesses[team];
    else guesses[team] = n;
    return preco(s, { guesses });
  }));
/** Times com o palpite mais perto. Empate vale para os dois. */
export function maisPerto(s: GameState) {
  const v = valorAtual(s);
  const g = Object.entries(s.preco.guesses).filter(([id]) => s.teams.some((t) => t.id === id));
  if (!v || !g.length) return [];
  const d = Math.min(...g.map(([, n]) => Math.abs(n - v.valor)));
  return g.filter(([, n]) => Math.abs(n - v.valor) === d).map(([id]) => id);
}
export const revelarValor = acao('revelarValor', (update: Update) =>
  update((s) => {
    const v = valorAtual(s);
    if (!v || s.preco.revealed) return s;
    const ganhou = maisPerto(s);
    return {
      ...preco(s, { revealed: true }),
      teams: s.teams.map((t) => (ganhou.includes(t.id) ? { ...t, points: t.points + 10 } : t)),
      historico: premiados(s, ganhou, 10),
      signal: sinal([fala(chaveValor(v), `Resposta: ${escrever(v.valor, v.unidade)}`)]),
      fx: { id: novoId(), name: 'caixa' },
    };
  }));
export const escrever = (n: number, unidade: string) =>
  unidade === 'R$'
    ? n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: n % 1 ? 2 : 0 })
    : `${n.toLocaleString('pt-BR')} ${unidade}`.trim();

/* ---------- Bomba ---------- */
export const acenderBomba = acao('acenderBomba', (update: Update) =>
  naTv(update)((s) => {
    const [theme, used] = semRepetir(BOMBAS, s.bomba.used, (x) => x);
    // A fala dura uns 6 s; o pavio (15 a 45 s) só conta depois dela.
    const endsAt = Date.now() + 6000 + 15000 + sorte(30001);
    return {
      ...s,
      bomba: { theme, used, endsAt, id: novoId() },
      signal: sinal([fala(chave('b', theme), `O tema é: ${theme}`), 'bomba']),
    };
  }));
export const apagarBomba = acao('apagarBomba', (update: Update) =>
  update((s) => ({ ...s, bomba: { ...s.bomba, endsAt: null, theme: '' }, signal: sinal([]) })));

/* ---------- Caixas ---------- */
export const novasCaixas = acao('novasCaixas', (update: Update) =>
  naTv(update)((s) => {
    const lista = [...conteudoCaixas(s.caixas.custom)];
    const items: string[] = [];
    while (items.length < 5 && lista.length) items.push(lista.splice(sorte(lista.length), 1)[0]);
    return { ...s, caixas: { ...s.caixas, items, open: [], id: '' }, signal: sinal(['caixa']) };
  }));
export const abrirCaixa = acao('abrirCaixa', (update: Update, i: number) =>
  update((s) =>
    s.caixas.open.includes(i) || !s.caixas.items[i]
      ? s
      : {
          ...s,
          caixas: { ...s.caixas, open: [...s.caixas.open, i], id: novoId() },
          signal: sinal([]),
          fx: { id: novoId(), name: 'tambor' },
        },
  ));
export const falaCaixa = (t: string) => fala(chave('x', t), t.replace(/^\S+ /, ''));
/** "20 pontos" vale 20, "Perde 10 pontos" vale -10; o resto não muda o placar. */
export const pontosDaCaixa = (t: string) =>
  Number(/(\d+) pontos/i.exec(t)?.[1] ?? 0) * (/perde/i.test(t) ? -1 : 1);

/* ---------- Imagem Oculta ---------- */
export const PASSOS = [5, 9, 15, 25, 45, 0];
export const VALE = [60, 50, 40, 30, 20, 10];
const imagem = muda('imagem');
export const imagemAtual = (s: GameState) =>
  s.imagem.photos.find((f) => f.id === s.imagem.current) ?? IMAGENS.find((f) => f.id === s.imagem.current);
export const novaImagem = acao('novaImagem', (update: Update, soFotos: boolean) =>
  naTv(update)((s) => {
    const lista = soFotos ? s.imagem.photos.filter((f) => !f.semJogo) : IMAGENS;
    if (!lista.length) return s;
    const ids = lista.map((x) => x.id);
    const [f, usadas] = semRepetir<{ id: string }>(lista, s.imagem.used.filter((u) => ids.includes(u)), (x) => x.id);
    return {
      ...imagem(s, { current: f.id, step: 0, used: [...s.imagem.used.filter((u) => !ids.includes(u)), ...usadas] }),
      signal: sinal(['imagem']),
    };
  }));
export const maisNitida = acao('maisNitida', (update: Update) =>
  update((s) => (s.imagem.step < 4 ? imagem(s, { step: s.imagem.step + 1 }) : s)));
export const revelarImagem = acao('revelarImagem', (update: Update) =>
  update((s) => {
    const f = imagemAtual(s);
    return f
      ? { ...imagem(s, { step: 5 }), signal: sinal([fala(f.voz ?? 'foto', `Era: ${f.nome}`)], undefined, true) }
      : s;
  }));

/* ---------- Stop ---------- */
export const LETRAS = [...'ABCDEFGIJLMNOPRSTUV'];
export const GIRO = 2600;
export const sortearLetra = acao('sortearLetra', (update: Update, segundos: number) =>
  naTv(update)((s) => {
    const [letter, used] = semRepetir(LETRAS, s.stop.used, (x) => x);
    // 2 s a mais para a voz dizer a letra.
    const endsAt = Date.now() + GIRO + 2000 + segundos * 1000;
    return { ...s, stop: { letter, used, endsAt, total: segundos, id: novoId() }, signal: sinal([]) };
  }));
export const cancelarStop = acao('cancelarStop', (update: Update) =>
  update((s) => ({ ...s, stop: { ...s.stop, letter: '', endsAt: null, id: '' }, signal: sinal([]) })));
