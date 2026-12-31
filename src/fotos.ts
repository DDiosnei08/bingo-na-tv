/** Fotos da festa. Ficam só neste navegador, no IndexedDB: nunca vão para o Git. */
import { useEffect, useState } from 'react';
import { usar } from './sons';

const ANTIGA = 'bingo-na-tv:foto:';
const urls = new Map<string, Promise<string>>();

/** Endereço para usar em `img`, ou '' se a foto não estiver neste navegador. */
export function lerFoto(id: string): Promise<string> {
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

/** Diminui e refaz a foto em JPEG, o que também tira o local e os dados da câmera. */
export async function reduzir(arquivo: Blob, lado = 1280): Promise<ArrayBuffer> {
  const img = await createImageBitmap(arquivo);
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

/** Falha se o arquivo não for uma imagem que o navegador saiba abrir. */
export async function guardarFoto(id: string, arquivo: Blob) {
  const jpeg = await reduzir(arquivo);
  await usar('readwrite', (s) => s.put(jpeg, 'foto:' + id));
}
