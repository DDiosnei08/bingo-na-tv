/**
 * Conteúdo que fica só na pasta do jogo, em `extras.js`, e nunca no Git: sons de
 * TV, produtos com foto e preço, as falas deles e a lista de nomes.
 * Sem o arquivo, o jogo funciona igual, só com o conteúdo pronto.
 */
interface Extras {
  /** `dados`: mp3 em base64. */
  sons: { id: string; nome: string; grupo: string; dados: string }[];
  /** `foto`: jpg em base64. */
  produtos: { nome: string; preco: number; foto: string }[];
  /** Chave da fala -> mp3 em base64. */
  falas: Record<string, string>;
  nomes: string;
}
const lido = (globalThis as { BINGO_EXTRAS?: Partial<Extras> }).BINGO_EXTRAS;
export const EXTRAS: Extras = { sons: [], produtos: [], falas: {}, nomes: '', ...lido };
