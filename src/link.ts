import { GameState } from './state/types';
import { salaValida } from './correio';

/** Endereço da cartela que vai no QR code. */

/** Página pública da cartela, usada quando ninguém escreveu outro link em Ajustes. */
export const LINK_PADRAO: string = 'https://ddiosnei08.github.io/bingo-na-tv/';

export function linkCartela(digitado: string): string {
  let l = digitado.trim().split('#')[0];
  if (!l && LINK_PADRAO) return LINK_PADRAO;
  if (!l && /^https:/.test(location.href) && window.top === window)
    l = location.href.split(/[?#]/)[0];
  if (!l || l.includes('cartela')) return l;
  return `${l}#cartela`;
}

/** O link do QR code. A chave das fotos vai depois do #, que o navegador não manda para o site. */
export function linkConvite({ settings, fotos }: GameState): string {
  const l = linkCartela(settings.link);
  if (!l || !fotos.aberto || !fotos.sala) return l;
  return l + (l.includes('#') ? '&' : '#') + 'f=' + fotos.sala + (settings.digitalCards ? '&c=1' : '');
}
/** Página do celular de quem comanda. A chave vai depois do #, que o site nunca recebe. */
export const linkControle = (sala: string) => `${LINK_PADRAO}controle/#${sala}`;
/** O que o convidado recebeu no link. */
export function lerConvite(): { sala: string; cartela: boolean } {
  const q = new URLSearchParams(location.hash.slice(1));
  const f = q.get('f') ?? '';
  const sala = salaValida(f) ? f : '';
  return { sala, cartela: !sala || q.has('c') };
}
