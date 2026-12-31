/** Fotos da Imagem Oculta. Ficam só neste navegador: nunca vão para o Git nem para a internet. */
const CHAVE = 'bingo-na-tv:foto:';

export const lerFoto = (id: string) => {
  try {
    return localStorage.getItem(CHAVE + id);
  } catch {
    return null;
  }
};
export const apagarFoto = (id: string) => localStorage.removeItem(CHAVE + id);

/** Reduz e guarda a foto. Falha se não couber ou se o arquivo não for uma imagem. */
export async function guardarFoto(id: string, arquivo: File) {
  const img = await createImageBitmap(arquivo);
  const k = Math.min(1, 800 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k);
  c.height = Math.round(img.height * k);
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  localStorage.setItem(CHAVE + id, c.toDataURL('image/jpeg', 0.72));
}
