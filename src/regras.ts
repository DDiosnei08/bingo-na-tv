/** Regras puras do jogo: sorteio, listas, quiz e cartela do celular. */

export const linhas = (t: string) => t.split('\n').map((s) => s.trim()).filter(Boolean);

/** Número inteiro de 0 a n-1, sem viés. */
export function sorte(n: number): number {
  const lim = Math.floor(2 ** 32 / n) * n;
  const a = new Uint32Array(1);
  do crypto.getRandomValues(a);
  while (a[0] >= lim);
  return a[0] % n;
}

export interface Pergunta {
  texto: string;
  opcoes: string[];
  certa: number;
}

export function lerQuiz(texto: string): Pergunta[] {
  const q: Pergunta[] = [];
  for (const l of linhas(texto)) {
    const t = l.slice(1).trim();
    const p = q[q.length - 1];
    if (l[0] === '?') q.push({ texto: t, opcoes: [], certa: -1 });
    else if (p && (l[0] === '-' || l[0] === '*')) {
      if (l[0] === '*') p.certa = p.opcoes.length;
      p.opcoes.push(t);
    }
  }
  return q.filter((p) => p.opcoes.length > 1 && p.opcoes.length < 5 && p.certa >= 0);
}

/** A mesma cartela sai do mesmo número em qualquer aparelho. 0 = casa livre. */
export function cartela(num: number): number[][] {
  let s = (num * 2654435761) >>> 0;
  const r = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 2 ** 32; };
  const cols = [0, 1, 2, 3, 4].map(c => { const f = Array.from({ length: 15 }, (_, i) => c * 15 + i + 1); for (let i = 14; i; i--) { const j = Math.floor(r() * (i + 1)); [f[i], f[j]] = [f[j], f[i]]; } return f.slice(0, 5).sort((a, b) => a - b); });
  const g = [0, 1, 2, 3, 4].map(l => cols.map(c => c[l])); g[2][2] = 0; return g;
}
export function venceu(g: number[][], nums: number[], tipo: 'linha' | 'cheia'): boolean {
  const s = new Set(nums), ok = (n: number) => !n || s.has(n), k = [0, 1, 2, 3, 4];
  if (tipo === 'cheia') return g.flat().every(ok);
  return k.some(i => k.every(j => ok(g[i][j])) || k.every(j => ok(g[j][i]))) || k.every(i => ok(g[i][i])) || k.every(i => ok(g[i][4 - i]));
}
