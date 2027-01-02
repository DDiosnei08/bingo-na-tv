/** Fotos da festa. Ficam só neste navegador, no IndexedDB: nunca vão para o Git. */
import { useEffect, useState } from 'react';
import { usar } from './sons';
import { daPasta, enderecoDaPasta } from './pasta';

const ANTIGA = 'bingo-na-tv:foto:';
const urls = new Map<string, Promise<string>>();

/** Endereço para usar em `img`, ou '' se a foto não estiver neste navegador. */
export function lerFoto(id: string): Promise<string> {
  if (daPasta(id)) return Promise.resolve(enderecoDaPasta(id));
  const pronta = urls.get(id);
  if (pronta) return pronta;
  const p = usar<ArrayBuffer | undefined>('readonly', (s) => s.get('foto:' + id))
    .catch(() => undefined)
    .then((b) => (b ? URL.createObjectURL(new Blob([b], { type: 'image/jpeg' })) : antiga(id)));
  urls.set(id, p);
  void p.then((u) => !u && urls.delete(id));
  return p;
}
function antiga(id: string) {
  try {
    return localStorage.getItem(ANTIGA + id) ?? '';
  } catch {
    return '';
  }
}

export function useFoto(id: string | undefined) {
  const [f, setF] = useState({ id: '', src: '' });
  useEffect(() => {
    let vale = true;
    if (id) void lerFoto(id).then((src) => vale && setF({ id, src }));
    return () => {
      vale = false;
    };
  }, [id]);
  return f.id === id ? f.src : '';
}

export function apagarFoto(id: string) {
  urls.delete(id);
  localStorage.removeItem(ANTIGA + id);
  return usar('readwrite', (s) => s.delete('foto:' + id));
}

/** Por que a foto não entrou, em palavras de quem está na festa. */
export const MOTIVOS = {
  ler: 'não deu para ler o arquivo. Tente de novo; se não der, copie a foto para outra pasta.',
  vazia: 'o arquivo está vazio. A cópia falhou: copie de novo.',
  estragada: 'a foto veio cortada ou estragada. Copie de novo ou escolha outra.',
  heic: 'é HEIC, mesmo que o nome termine em .jpg, e este navegador não abre. Salve como JPG.',
  formato: 'não é uma foto JPG ou PNG.',
  cheio: 'a foto está boa, mas não há espaço para guardar. Libere espaço no pendrive ou computador do jogo.',
  guardar: 'a foto está boa, mas o navegador não conseguiu guardar. Veja se o pendrive está travado para gravação ou cheio.',
};
export type Motivo = keyof typeof MOTIVOS;
export class ErroFoto extends Error {
  constructor(public motivo: Motivo) {
    super(MOTIVOS[motivo]);
  }
}
export const motivoDe = (e: unknown) => MOTIVOS[e instanceof ErroFoto ? e.motivo : 'formato'];

/** Olha o começo do arquivo, porque o nome pode enganar. */
function porQueNaoAbre(b: Uint8Array): Motivo {
  const texto = (i: number, n: number) => String.fromCharCode(...b.subarray(i, i + n));
  if (texto(4, 4) === 'ftyp' && /hei|hev|mif1|msf1/.test(texto(8, 24))) return 'heic';
  const conhecida = (b[0] === 0xff && b[1] === 0xd8) || texto(1, 3) === 'PNG' || texto(8, 4) === 'WEBP';
  // Cópia interrompida costuma deixar o arquivo do tamanho certo, mas só com zeros.
  return conhecida || b.subarray(0, 64).every((x) => !x) ? 'estragada' : 'formato';
}

/** Diminui e refaz a foto em JPEG, o que também tira o local e os dados da câmera. */
export async function reduzir(arquivo: Blob, lado = 1280): Promise<ArrayBuffer> {
  const bytes = await arquivo.arrayBuffer().catch(() => {
    throw new ErroFoto('ler');
  });
  if (!bytes.byteLength) throw new ErroFoto('vazia');
  const img = await createImageBitmap(new Blob([bytes])).catch(() => {
    throw new ErroFoto(porQueNaoAbre(new Uint8Array(bytes)));
  });
  const k = Math.min(1, lado / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(img.width * k));
  c.height = Math.max(1, Math.round(img.height * k));
  const x = c.getContext('2d')!;
  x.fillStyle = '#fff';
  x.fillRect(0, 0, c.width, c.height);
  x.drawImage(img, 0, 0, c.width, c.height);
  img.close();
  const b = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/jpeg', 0.78));
  if (!b) throw new Error('não deu para converter');
  return b.size > 600_000 && lado > 500 ? reduzir(arquivo, lado * 0.75) : b.arrayBuffer();
}

/** Falha com `ErroFoto`, que diz se o problema é o arquivo ou o lugar de guardar. */
export async function guardarFoto(id: string, arquivo: Blob) {
  const jpeg = await reduzir(arquivo);
  await usar('readwrite', (s) => s.put(jpeg, 'foto:' + id)).catch((e: unknown) => {
    throw new ErroFoto((e as DOMException | null)?.name === 'QuotaExceededError' ? 'cheio' : 'guardar');
  });
}
