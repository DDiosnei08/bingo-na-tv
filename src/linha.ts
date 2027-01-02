/**
 * Conversa entre o celular de quem comanda e o notebook, pelos mesmos servidores das fotos.
 * Tudo vai cifrado com a chave do QR code. Usa os dois servidores ao mesmo tempo: se um
 * cair no meio da festa, o outro continua sem ninguém perceber.
 */
import { Canal, abrirCanal } from './canal';
import { SERVIDORES, abrirSala } from './correio';

const PARTE = 24000;
const MAX_PARTES = 20;
type Lado = 'n' | 'c';

export interface Linha {
  mandar(m: object): void;
  /** O celular acordou: liga de novo na hora, sem esperar descobrir que a conexão morreu. */
  religar(): void;
  fechar(): void;
}

export function abrirLinha(
  sala: string,
  eu: Lado,
  aoReceber: (m: unknown) => void,
  aoMudar: (ligado: boolean) => void,
): Linha {
  const outro: Lado = eu === 'n' ? 'c' : 'n';
  const canais = new Map<string, Canal>();
  const prontos = new Map<string, Canal>();
  const partes = new Map<string, { p: Uint8Array[]; n: number; t: number }>();
  const vistas: string[] = [];
  let fim = false;
  const aberta = abrirSala(sala);
  aberta.catch(() => {});
  // Uma por vez, na ordem: cifrar não é instantâneo e uma mensagem passaria na frente da outra.
  let saida = Promise.resolve();
  let entrada = Promise.resolve();

  const abrir = async (bruto: Uint8Array) => {
    const { chave } = await aberta;
    const claro = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bruto.slice(0, 12) }, chave, bruto.slice(12));
    const { de, m } = JSON.parse(new TextDecoder().decode(claro)) as { de: Lado; m: unknown };
    if (de === outro && !fim) aoReceber(m);
  };
  const chegou = (t: string, dados: Uint8Array) => {
    const m = /\/([0-9a-z]{6,20})\/(\d{1,2})\/(\d{1,2})$/.exec(t);
    if (!m) return;
    const [id, i, n] = [m[1], Number(m[2]), Number(m[3])];
    if (!n || n > MAX_PARTES || i >= n || dados.length > PARTE || vistas.includes(id)) return;
    for (const [k, v] of partes) if (Date.now() - v.t > 20000) partes.delete(k);
    if (!partes.has(id) && partes.size >= 30) return;
    const g = partes.get(id) ?? { p: [], n, t: Date.now() };
    if (g.n !== n) return;
    g.p[i] = dados;
    partes.set(id, g);
    if (Object.keys(g.p).length < n) return;
    partes.delete(id);
    vistas.push(id);
    if (vistas.length > 200) vistas.shift();
    const tudo = new Uint8Array(g.p.reduce((s, x) => s + x.length, 0));
    let k = 0;
    for (const x of g.p) {
      tudo.set(x, k);
      k += x.length;
    }
    // Mensagem que não abre é de outra pessoa no servidor público: ignora.
    entrada = entrada.then(() => abrir(tudo)).catch(() => {});
  };
  const ligar = (url: string, topico: string) => {
    if (fim) return;
    let meu: Canal | undefined;
    const c = abrirCanal(
      url,
      `${topico}/${outro}/#`,
      chegou,
      (canal) => {
        prontos.set(url, canal);
        aoMudar(true);
      },
      () => {
        if (meu && canais.get(url) !== meu) return;
        prontos.delete(url);
        aoMudar(prontos.size > 0);
        if (!fim) setTimeout(() => canais.get(url) === meu && ligar(url, topico), 3000);
      },
    );
    meu = c;
    canais.set(url, c);
  };
  void aberta.then(({ topico }) => SERVIDORES.forEach((u) => ligar(u, topico)));

  return {
    mandar(m) {
      saida = saida
        .then(async () => {
          const { chave, topico } = await aberta;
          const iv = crypto.getRandomValues(new Uint8Array(12));
          const claro = new TextEncoder().encode(JSON.stringify({ de: eu, m }));
          const cifrado = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, chave, claro));
          const tudo = new Uint8Array(12 + cifrado.length);
          tudo.set(iv);
          tudo.set(cifrado, 12);
          const n = Math.ceil(tudo.length / PARTE);
          if (n > MAX_PARTES) return;
          const id = Array.from(crypto.getRandomValues(new Uint8Array(6)), (x) => x.toString(16).padStart(2, '0')).join('');
          for (const c of prontos.values())
            for (let i = 0; i < n; i++) c.publicar(`${topico}/${eu}/${id}/${i}/${n}`, tudo.slice(i * PARTE, (i + 1) * PARTE));
        })
        .catch(() => {});
    },
    religar() {
      void aberta.then(({ topico }) =>
        SERVIDORES.forEach((u) => {
          const velho = canais.get(u);
          canais.delete(u);
          prontos.delete(u);
          velho?.fechar();
          ligar(u, topico);
        }),
      );
    },
    fechar() {
      fim = true;
      canais.forEach((c) => c.fechar());
    },
  };
}
