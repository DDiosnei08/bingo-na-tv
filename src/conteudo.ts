/** Perguntas, músicas e prendas prontas, e a chave da voz gravada de cada texto. */
import quizTxt from './conteudo/quiz.txt?raw';
import musicasTxt from './conteudo/musicas.txt?raw';
import prendasTxt from './conteudo/prendas.txt?raw';
import valoresTxt from './conteudo/valores.txt?raw';
import bombaTxt from './conteudo/bomba.txt?raw';
import caixasTxt from './conteudo/caixas.txt?raw';
import imagensTxt from './conteudo/imagens.txt?raw';
import { EXTRAS } from './extras';
import { linhas } from './regras';

/** Mesma conta de ferramentas/falas.py: mudou o texto, muda a chave. */
export function chave(prefixo: string, texto: string): string {
  let h = 0x811c9dc5;
  for (const b of new TextEncoder().encode(texto)) h = Math.imul(h ^ b, 0x01000193) >>> 0;
  return prefixo + h.toString(36);
}
/** Fala com gravação; se ela não existir, o aparelho lê o texto. */
export const fala = (k: string, texto: string) => `${k}|${texto}`;

export interface Pergunta {
  id: string;
  tema: string;
  /** 1 fácil, 2 média, 3 difícil; 0 = da casa, entra em qualquer uma. */
  nivel: number;
  texto: string;
  opcoes: string[];
  certa: number;
}

export function lerQuiz(texto: string, temaInicial: string): Pergunta[] {
  const q: Pergunta[] = [];
  let tema = temaInicial;
  for (const l of linhas(texto)) {
    const t = l.slice(1).trim();
    const p = q[q.length - 1];
    if (l[0] === '#') tema = t;
    else if (l[0] === '?') {
      const [, n, texto] = /^([1-3](?= ))?\s*(.*)$/.exec(l.slice(1))!;
      q.push({ id: '', tema, nivel: Number(n ?? 0), texto, opcoes: [], certa: -1 });
    }
    else if (p && (l[0] === '-' || l[0] === '*')) {
      if (l[0] === '*') p.certa = p.opcoes.length;
      p.opcoes.push(t);
    }
  }
  return q
    .filter((p) => p.opcoes.length > 1 && p.opcoes.length < 5 && p.certa >= 0)
    .map((p) => ({ ...p, id: chave('', [p.texto, ...p.opcoes].join('|')) }));
}
const QUIZ = lerQuiz(quizTxt, '');
export const perguntas = (extras: string) => [...lerQuiz(extras, '⭐ Da casa'), ...QUIZ];
export const falaPergunta = (p: Pergunta) =>
  fala(`q${p.id}`, `${p.texto} ${p.opcoes.map((o, i) => `${'ABCD'[i]}: ${o}.`).join(' ')}`);
export const falaResposta = (p: Pergunta) => fala(`r${p.id}`, `Resposta certa: ${p.opcoes[p.certa]}`);

export interface Musica {
  id: string;
  titulo: string;
  artista: string;
  dicas: string[];
}
export const MUSICAS: Musica[] = [];
for (const l of linhas(musicasTxt)) {
  if (l[0] === '=') {
    const [titulo, artista] = l.slice(1).split('|').map((s) => s.trim());
    MUSICAS.push({ id: chave('m', titulo), titulo, artista, dicas: [] });
  } else MUSICAS[MUSICAS.length - 1].dicas.push(l);
}

export interface Fatia {
  emoji: string;
  nome: string;
  prendas: string[];
}
function lerPrendas(texto: string, inicial?: string): Fatia[] {
  const f: Fatia[] = [];
  const abrir = (t: string) => {
    const [emoji, ...nome] = t.split(' ');
    f.push({ emoji, nome: nome.join(' '), prendas: [] });
  };
  for (const l of linhas(texto)) {
    if (l[0] === '#') abrir(l.slice(1).trim());
    else {
      if (!f.length && inicial) abrir(inicial);
      f[f.length - 1]?.prendas.push(l);
    }
  }
  return f.filter((x) => x.prendas.length);
}
const PRENDAS = lerPrendas(prendasTxt);
export const fatias = (extras: string) => [...PRENDAS, ...lerPrendas(extras, '⭐ Da casa')];
export const falaPrenda = (p: string) => fala(chave('p', p), p);

/* ---------- Preço Certo, Bomba, Caixas e Imagem Oculta ---------- */
export interface Valor {
  id: string;
  emoji: string;
  texto: string;
  valor: number;
  unidade: string;
  /** jpg em data URL. */
  foto?: string;
}
const novoValor = (emoji: string, texto: string, valor: number, unidade: string): Valor => ({
  id: chave('', texto),
  emoji,
  texto,
  valor,
  unidade,
});
const VALORES = linhas(valoresTxt).map((l) => {
  const [e, t, v, u] = l.split('|').map((x) => x.trim());
  return novoValor(e, t, Number(v), u);
});
/** Aceita 12,90 / R$ 12,90 / 1.045,00 / 1045. */
export function lerNumero(t: string): number {
  const n = t.replace(/[^\d.,]/g, '');
  if (!/\d/.test(n)) return NaN;
  if (n.includes(',')) return Number(n.replace(/\./g, '').replace(',', '.'));
  return Number(/^\d{1,3}(\.\d{3})+$/.test(n) ? n.replace(/\./g, '') : n);
}
const produto = (nome: string, preco: number) => novoValor('🛒', `Quanto custa: ${nome}?`, preco, 'R$');
/** Os da pasta do jogo, com foto. */
export const PRODUTOS: Valor[] = EXTRAS.produtos.map((p) => ({
  ...produto(p.nome, p.preco),
  foto: 'data:image/jpeg;base64,' + p.foto,
}));
const mesmo = (a: Valor, b: Valor) => a.texto.toLowerCase() === b.texto.toLowerCase();
/**
 * Produtos da casa com preço, os com foto e os prontos. Sem preço, não entra.
 * Escrever na lista o nome de um produto com foto troca só o preço dele.
 */
export function valores(extras: string): Valor[] {
  const casa = linhas(extras)
    .map((l) => {
      const [t, v = ''] = l.split('|');
      return produto(t.trim(), lerNumero(v));
    })
    .filter((v) => v.valor >= 0);
  const comFoto = PRODUTOS.map((p) => {
    const novo = casa.find((c) => mesmo(c, p));
    return novo ? { ...p, valor: novo.valor } : p;
  });
  return [...casa.filter((c) => !PRODUTOS.some((p) => mesmo(c, p))), ...comFoto, ...VALORES];
}
/** A fala do preço muda com ele: preço trocado não toca a gravação antiga. */
export const chaveValor = (v: Valor) => chave('w', v.foto ? `${v.texto}|${v.valor}` : v.texto);
export const BOMBAS = linhas(bombaTxt);
const CAIXAS = linhas(caixasTxt);
export const conteudoCaixas = (extras: string) => (linhas(extras).length >= 5 ? linhas(extras) : [...linhas(extras), ...CAIXAS]);
export const IMAGENS = linhas(imagensTxt).map((l) => {
  const [emoji, ...n] = l.split(' ');
  return { id: chave('', l), emoji, nome: n.join(' '), voz: chave('i', l) };
});
