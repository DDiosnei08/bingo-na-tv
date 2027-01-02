/** Junta arquivos em um .zip sem compactar: fotos JPG já vêm compactadas. */
const TABELA = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
export function crc32(b: Uint8Array) {
  let c = 0xffffffff;
  for (const x of b) c = TABELA[(c ^ x) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

export function fazerZip(arquivos: { nome: string; dados: Uint8Array<ArrayBuffer> }[]): Blob {
  const partes: BlobPart[] = [];
  const indice: BlobPart[] = [];
  let pos = 0;
  let tamIndice = 0;
  for (const { nome, dados } of arquivos) {
    const n = new TextEncoder().encode(nome);
    // Campos iguais nos dois cabeçalhos: versão, nome em UTF-8, sem compactar, data, CRC e tamanhos.
    const comum = new DataView(new ArrayBuffer(26));
    comum.setUint16(0, 20, true);
    comum.setUint16(2, 0x0800, true);
    comum.setUint16(8, 0x21, true);
    comum.setUint32(10, crc32(dados), true);
    comum.setUint32(14, dados.length, true);
    comum.setUint32(18, dados.length, true);
    comum.setUint16(22, n.length, true);
    partes.push(new Uint8Array([0x50, 0x4b, 3, 4]), comum.buffer, n, dados);
    const fim = new DataView(new ArrayBuffer(14));
    fim.setUint32(10, pos, true);
    indice.push(new Uint8Array([0x50, 0x4b, 1, 2, 20, 0]), comum.buffer, fim.buffer, n);
    pos += 30 + n.length + dados.length;
    tamIndice += 46 + n.length;
  }
  const f = new DataView(new ArrayBuffer(22));
  f.setUint32(0, 0x06054b50, true);
  f.setUint16(8, arquivos.length, true);
  f.setUint16(10, arquivos.length, true);
  f.setUint32(12, tamIndice, true);
  f.setUint32(16, pos, true);
  return new Blob([...partes, ...indice, f.buffer], { type: 'application/zip' });
}
