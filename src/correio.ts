/**
 * Fotos do celular do convidado até o notebook, sem servidor nosso.
 * A chave vai só no QR code (depois do #): a foto sai cifrada do celular e o
 * servidor público de mensagens não consegue abrir. Nada fica guardado nele.
 */
import { Canal, abrirCanal } from './canal';

export const SERVIDORES = ['wss://broker.hivemq.com:8884/mqtt', 'wss://broker.emqx.io:8084/mqtt'];
const PARTE = 32000;
const MAX = 900_000;

const b64 = (b: Uint8Array) =>
  btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const deB64 = (s: string) =>
  Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

export const novaSala = () => b64(crypto.getRandomValues(new Uint8Array(16)));
export const salaValida = (s: string) => /^[\w-]{22}$/.test(s);

export async function abrirSala(sala: string) {
  const bruta = deB64(sala);
  const chave = await crypto.subtle.importKey('raw', bruta, 'AES-GCM', false, ['encrypt', 'decrypt']);
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new Uint8Array([...bruta, 1])));
  const topico = 'bntv/' + Array.from(h.slice(0, 12), (x) => x.toString(16).padStart(2, '0')).join('');
  return { chave, topico };
}

export type Situacao = 'ligando' | 'pronto' | 'fora';

/** No notebook: recebe e confirma. `guardar` devolve false se não quiser a foto. */
export function receberFotos(
  sala: string,
  guardar: (id: string, de: string, jpeg: ArrayBuffer) => Promise<boolean>,
  aoMudar: (s: Situacao) => void,
) {
  let fim = false;
  const canais = new Map<string, Canal>();
  const prontos = new Set<string>();
  const feitas = new Map<string, Promise<boolean>>();
  const partes = new Map<string, { t: number; p: Uint8Array[]; n: number }>();
  const avisar = () => !fim && aoMudar(prontos.size ? 'pronto' : 'ligando');

  void abrirSala(sala).then(({ chave, topico }) => {
    const abrir = async (dados: Uint8Array): Promise<{ de: string; jpeg: ArrayBuffer }> => {
      const claro = new Uint8Array(
        await crypto.subtle.decrypt(
          { name: 'AES-GCM', iv: dados.slice(0, 12) },
          chave,
          dados.slice(12),
        ),
      );
      const n = claro[0];
      return { de: new TextDecoder().decode(claro.slice(1, 1 + n)).slice(0, 24), jpeg: claro.slice(1 + n).buffer };
    };
    const chegou = (c: Canal) => (t: string, dados: Uint8Array) => {
      const m = /\/e\/([a-z0-9]{8,24})\/(\d{1,2})\/(\d{1,2})$/.exec(t);
      if (!m) return;
      const [id, i, n] = [m[1], Number(m[2]), Number(m[3])];
      if (!n || i >= n || n * PARTE > MAX + PARTE || dados.length > PARTE) return;
      const confirmar = () =>
        void feitas.get(id)?.then(
          (ok) => c.publicar(`${topico}/r/${id}`, new Uint8Array([ok ? 1 : 0])),
          () => feitas.delete(id),
        );
      if (feitas.has(id)) return i === n - 1 ? confirmar() : undefined;
      for (const [k, v] of partes) if (Date.now() - v.t > 120000) partes.delete(k);
      if (!partes.has(id) && partes.size >= 40) return;
      const g = partes.get(id) ?? { t: Date.now(), p: [], n };
      if (g.n !== n) return;
      g.p[i] = dados;
      g.t = Date.now();
      partes.set(id, g);
      if (Object.keys(g.p).length < n) return;
      partes.delete(id);
      const tudo = new Uint8Array(g.p.reduce((s, x) => s + x.length, 0));
      let k = 0;
      for (const x of g.p) {
        tudo.set(x, k);
        k += x.length;
      }
      feitas.set(id, abrir(tudo).then((f) => guardar(id, f.de, f.jpeg)));
      confirmar();
    };
    const ligar = (url: string) => {
      if (fim) return;
      let c: Canal;
      const recebe = (t: string, d: Uint8Array) => chegou(c)(t, d);
      c = abrirCanal(
        url,
        topico + '/e/#',
        recebe,
        () => {
          prontos.add(url);
          avisar();
        },
        () => {
          prontos.delete(url);
          avisar();
          if (!fim) setTimeout(() => ligar(url), 4000);
        },
      );
      canais.set(url, c);
    };
    SERVIDORES.forEach(ligar);
  }, () => aoMudar('fora'));

  return () => {
    fim = true;
    canais.forEach((c) => c.fechar());
  };
}

/** No celular: manda e espera o notebook confirmar. `true` = guardada, `false` = fila cheia. */
export async function mandarFoto(sala: string, de: string, jpeg: ArrayBuffer): Promise<boolean> {
  const { chave, topico } = await abrirSala(sala);
  const nome = new TextEncoder().encode(de.slice(0, 24)).slice(0, 96);
  const claro = new Uint8Array(1 + nome.length + jpeg.byteLength);
  claro[0] = nome.length;
  claro.set(nome, 1);
  claro.set(new Uint8Array(jpeg), 1 + nome.length);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cifrado = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, chave, claro));
  const tudo = new Uint8Array(12 + cifrado.length);
  tudo.set(iv);
  tudo.set(cifrado, 12);
  if (tudo.length > MAX) throw new Error('grande demais');
  const id = Array.from(crypto.getRandomValues(new Uint8Array(8)), (x) => x.toString(16).padStart(2, '0')).join('');
  const n = Math.ceil(tudo.length / PARTE);

  const tentar = (url: string) =>
    new Promise<boolean>((ok, erro) => {
      const c = abrirCanal(
        url,
        `${topico}/r/${id}`,
        (_, d) => {
          clearTimeout(limite);
          ok(d[0] === 1);
          c.fechar();
        },
        // Aos poucos: em rajada, o servidor descarta pedaços.
        (canal) => {
          for (let i = 0; i < n; i++)
            setTimeout(
              () => canal.publicar(`${topico}/e/${id}/${i}/${n}`, tudo.slice(i * PARTE, (i + 1) * PARTE)),
              i * 120,
            );
        },
        () => erro(new Error('sem confirmação')),
      );
      const limite = window.setTimeout(() => c.fechar(), 18000 + n * 120);
    });
  for (let v = 0; ; v++)
    try {
      return await tentar(SERVIDORES[v % SERVIDORES.length]);
    } catch (e) {
      if (v >= 3) throw e;
    }
}
