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
