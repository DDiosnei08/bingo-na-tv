/**
 * Arquivos colados nas pastas FOTOS, PRODUTOS e SONS CHÁCARA do pendrive. A página não
 * consegue abrir uma pasta sozinha: o ABRIR-BINGO.bat escreve a lista em `lista-fotos.js`
 * ao abrir o jogo. Tudo é usado direto da pasta, sem cópia.
 */
import { Photo } from './state/types';
import { lerNumero } from './regras';

/** Caminhos a partir da pasta do jogo. Os que terminam em / são a própria pasta. */
const lista = (globalThis as { BINGO_CHACARA?: string[] }).BINGO_CHACARA;
export const LISTA_LIDA = !!lista;
const PRE = 'pasta:';
export type Tipo = 'FOTOS' | 'PRODUTOS' | 'SONS';

const endereco = (c: string) =>
  new URL(c.split('/').map(encodeURIComponent).join('/'), location.href.split(/[?#]/)[0]).href;
export const daPasta = (id: string) => id.startsWith(PRE);
export const enderecoDaPasta = (id: string) => endereco(id.slice(PRE.length));

interface Arquivo {
  caminho: string;
  tipo: Tipo;
  /** Nome sem o final (.jpg, .mp3). */
  nome: string;
  final: string;
  /** Pasta dentro da pasta; vira grupo na mesa de som. */
  dentro: string;
}
function ler(caminho: string): Arquivo | undefined {
  const m = /^(?:\.\.\/)?(?:EXTRAS\/)?((FOTOS|PRODUTOS|SONS)[^/]*)\/(?:(.*)\/)?([^/]+)$/i.exec(caminho);
  if (!m) return;
  const [, nome, final = ''] = /^(.*?)(?:\.([^.]*))?$/.exec(m[4])!;
  return { caminho, tipo: m[2].toUpperCase() as Tipo, nome, final: final.toLowerCase(), dentro: m[3] ?? '' };
}

// Jogo na raiz do pendrive: a mesma pasta aparece por dois caminhos.
const unicos = [...new Map((lista ?? []).map((c) => [endereco(c), c] as const).reverse()).values()].reverse();
const arquivos = unicos
  .filter((c) => !c.endsWith('/'))
  .map(ler)
  .filter((a) => !!a)
  .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR', { numeric: true }));
const de = (tipo: Tipo, final: RegExp) => arquivos.filter((a) => a.tipo === tipo && final.test(a.final));

/** Onde estão as pastas, como o Windows mostra. */
export const pastasDe = (tipo: Tipo) =>
  unicos
    .filter((c) => c.endsWith('/') && new RegExp(`(^|/)${tipo}[^/]*/$`, 'i').test(c))
    .map((c) => decodeURIComponent(new URL(endereco(c)).pathname).slice(1, -1).replace(/\//g, '\\'));

const FOTO = /^(jpe?g|jfif|png|webp|gif|bmp|avif)$/;
const SOM = /^(mp3|wav|ogg|oga|opus|m4a|aac|flac|webm)$/;

export const DA_PASTA: Photo[] = de('FOTOS', FOTO).map((a) => ({ id: PRE + a.caminho, nome: a.nome, semJogo: true }));

/**
 * "Panetone - 24,90.jpg" é o Panetone de R$ 24,90. Número solto no nome não é preço
 * ("IMG-20261224", "Coca 2"): precisa de um traço com espaço, de R$ ou de centavos.
 */
export function lerProduto(arquivo: string): { nome: string; preco: number } {
  const t = arquivo
    .replace(/\s*(\(\d+\)|[-–—]\s*c[oó]pia(\s*\(\d+\))?)\s*$/i, '')
    .trim();
  const m =
    /^(.+?)\s*(?:\s[-–—]|[-–—]\s|[-–—_]?\s*R\$)\s*(\d[\d.,]*)(?:\s*reais)?$/i.exec(t) ??
    /^(.+?)[\s_–—-]+(\d[\d.]*,\d{1,2})(?:\s*reais)?$/i.exec(t);
  return m ? { nome: m[1].trim(), preco: lerNumero(m[2]) } : { nome: t, preco: NaN };
}
/** Sem preço no nome, `preco` é NaN: só entra no jogo se a lista de preços disser quanto custa. */
export const PRODUTOS_DA_PASTA = de('PRODUTOS', FOTO).map((a) => ({
  ...lerProduto(a.nome),
  foto: endereco(a.caminho),
}));

export const SONS_DA_PASTA: { id: string; nome: string; grupo: string }[] = de('SONS', SOM).map((a) => ({
  id: PRE + a.caminho,
  nome: a.nome,
  grupo: a.dentro || 'Meus sons',
}));

/** Colados na pasta, mas que o navegador não abre. */
export const naoAbrem = (tipo: Tipo) =>
  arquivos
    .filter((a) => a.tipo === tipo)
    .flatMap((a) => {
      const nome = `${a.nome}.${a.final}`;
      if (tipo === 'SONS')
        return /^(wma|amr|mid|midi|mp4|mov|avi|mkv|3gp)$/.test(a.final) ? [`${nome}: não é som que o jogo toca. Salve como MP3.`] : [];
      if (/^hei[cf]$/.test(a.final)) return [`${nome}: é HEIC. Salve como JPG.`];
      return /^(dng|tiff?|mp4|mov|3gp|avi|mkv)$/.test(a.final) ? [`${nome}: não é foto JPG ou PNG.`] : [];
    });

/** Entram as novas e saem as que foram apagadas da pasta; nomes e marcas ficam. */
export function juntarPasta(photos: Photo[]): Photo[] {
  if (!LISTA_LIDA) return photos;
  const ids = new Set(DA_PASTA.map((f) => f.id));
  const ficam = photos.filter((f) => !daPasta(f.id) || ids.has(f.id));
  const tem = new Set(ficam.map((f) => f.id));
  const novas = DA_PASTA.filter((f) => !tem.has(f.id));
  return novas.length || ficam.length < photos.length ? [...ficam, ...novas] : photos;
}
