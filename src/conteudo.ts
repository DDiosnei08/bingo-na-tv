/** Perguntas, músicas e prendas prontas, e a chave da voz gravada de cada texto. */
import quizTxt from './conteudo/quiz.txt?raw';
import musicasTxt from './conteudo/musicas.txt?raw';
import prendasTxt from './conteudo/prendas.txt?raw';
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
    else if (l[0] === '?') q.push({ id: '', tema, texto: t, opcoes: [], certa: -1 });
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
export const temas = (extras: string) => [...new Set(perguntas(extras).map((p) => p.tema))];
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
