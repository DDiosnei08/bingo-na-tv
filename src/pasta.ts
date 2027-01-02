/**
 * Fotos coladas na pasta FOTOS CHÁCARA do pendrive. A página não consegue abrir uma
 * pasta sozinha: o ABRIR-BINGO.bat escreve a lista em `lista-fotos.js` ao abrir o jogo.
 * As fotos são mostradas direto da pasta, sem cópia.
 */
import { Photo } from './state/types';

/** Caminhos a partir da pasta do jogo. Os que terminam em / são a própria pasta. */
const lista = (globalThis as { BINGO_CHACARA?: string[] }).BINGO_CHACARA;
export const LISTA_LIDA = !!lista;
const PRE = 'pasta:';
const nomeDe = (c: string) => c.split('/').pop() ?? '';

const endereco = (c: string) =>
  new URL(c.split('/').map(encodeURIComponent).join('/'), location.href.split(/[?#]/)[0]).href;
export const daPasta = (id: string) => id.startsWith(PRE);
export const enderecoDaPasta = (id: string) => endereco(id.slice(PRE.length));

// Jogo na raiz do pendrive: a mesma pasta aparece por dois caminhos.
const unicos = [...new Map((lista ?? []).map((c) => [endereco(c), c] as const).reverse()).values()].reverse();
const FOTO = /\.(jpe?g|jfif|png|webp|gif|bmp|avif)$/i;
const arquivos = unicos.filter((c) => !c.endsWith('/'));

/** Onde estão as pastas, como o Windows mostra. */
export const PASTAS = unicos
  .filter((c) => c.endsWith('/'))
  .map((c) => decodeURIComponent(new URL(endereco(c)).pathname).slice(1, -1).replace(/\//g, '\\'));

export const DA_PASTA: Photo[] = arquivos
  .filter((c) => FOTO.test(c))
  .sort((a, b) => nomeDe(a).localeCompare(nomeDe(b), 'pt-BR', { numeric: true }))
  .map((c) => ({ id: PRE + c, nome: nomeDe(c).replace(/\.[^.]+$/, ''), semJogo: true }));

/** Coladas na pasta, mas o navegador não abre. */
export const NAO_ABREM = arquivos
  .filter((c) => /\.(hei[cf]|dng|tiff?|mp4|mov|3gp|avi|mkv)$/i.test(c))
  .map((c) => `${nomeDe(c)}: ${/\.hei[cf]$/i.test(c) ? 'é HEIC. Salve como JPG.' : 'não é foto JPG ou PNG.'}`);

/** Entram as novas e saem as que foram apagadas da pasta; nomes e marcas ficam. */
export function juntarPasta(photos: Photo[]): Photo[] {
  if (!LISTA_LIDA) return photos;
  const ids = new Set(DA_PASTA.map((f) => f.id));
  const ficam = photos.filter((f) => !daPasta(f.id) || ids.has(f.id));
  const tem = new Set(ficam.map((f) => f.id));
  const novas = DA_PASTA.filter((f) => !tem.has(f.id));
  return novas.length || ficam.length < photos.length ? [...ficam, ...novas] : photos;
}
