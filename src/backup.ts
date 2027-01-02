/**
 * Backup em um arquivo só: times, nomes, preços, ajustes, histórico, fotos e sons.
 * Formato: marca, tamanho e conferência do índice, índice em JSON e os arquivos em seguida.
 * Tudo é conferido antes de mexer no jogo: cópia cortada não estraga o que já existe.
 */
import { GameState } from './state/types';
import { normalize } from './state/store';
import { Update } from './acoes';
import { usar } from './sons';
import { lerFoto } from './fotos';
import { LISTA_LIDA, daPasta, juntarPasta } from './pasta';
import { crc32 } from './zip';

const MARCA = 'BINGOTV1';
interface Parte {
  /** A mesma chave do banco do navegador: `foto:<id>` ou o id do som. */
  k: string;
  tam: number;
  crc: number;
}
interface Indice {
  quando: number;
  estado: GameState;
  partes: Parte[];
}
export interface Backup extends Indice {
  ler: (i: number) => Promise<ArrayBuffer>;
}

/** O que só vale na hora não volta: nem relógio correndo, nem ganhador aberto, nem chave de celular. */
const semHora = (s: GameState): GameState => ({
  ...s,
  espera: null,
  winner: null,
  signal: null,
  fx: null,
  bingo: { ...s.bingo, checking: null, checkingCard: null },
  timer: { ...s.timer, running: false, endsAt: null },
  bomba: { ...s.bomba, endsAt: null, theme: '' },
  stop: { ...s.stop, endsAt: null, letter: '', id: '' },
  quiz: { ...s.quiz, helpEnds: null },
  fotos: { ...s.fotos, aberto: false },
  controle: { sala: '', aberto: false },
});

const guardados = (s: GameState) => [
  ...s.imagem.photos.filter((f) => !daPasta(f.id)).map((f) => 'foto:' + f.id),
  ...s.fotos.pendentes.map((f) => 'foto:' + f.id),
  ...s.sons.map((x) => x.id),
];

async function lerGuardado(k: string): Promise<ArrayBuffer | undefined> {
  const dados = await usar<ArrayBuffer | undefined>('readonly', (s) => s.get(k)).catch(() => undefined);
  if (dados || !k.startsWith('foto:')) return dados;
  // Foto de uma versão antiga do jogo, guardada em outro lugar.
  const url = await lerFoto(k.slice(5));
  return url ? (await fetch(url)).arrayBuffer() : undefined;
}

export async function fazerBackup(s: GameState): Promise<{ arquivo: Blob; faltou: number; itens: number }> {
  const partes: Parte[] = [];
  const corpo: Blob[] = [];
  let faltou = 0;
  for (const k of guardados(s)) {
    const dados = await lerGuardado(k);
    if (!dados) {
      faltou++;
      continue;
    }
    partes.push({ k, tam: dados.byteLength, crc: crc32(new Uint8Array(dados)) });
    corpo.push(new Blob([dados]));
  }
  const indice = new TextEncoder().encode(
    JSON.stringify({ quando: Date.now(), estado: semHora(s), partes } satisfies Indice),
  );
  const inicio = new DataView(new ArrayBuffer(8));
  inicio.setUint32(0, indice.length, true);
  inicio.setUint32(4, crc32(indice), true);
  return { arquivo: new Blob([MARCA, inicio.buffer, indice, ...corpo]), faltou, itens: partes.length };
}

const CORTADO = 'O arquivo de backup veio cortado ou estragado. Copie de novo. Nada mudou no jogo.';
/** Abre e confere tudo. Falha com uma frase para mostrar na tela. */
export async function abrirBackup(arquivo: File): Promise<Backup> {
  if (!arquivo.size) throw new Error('O arquivo está vazio. A cópia falhou: copie de novo.');
  if ((await arquivo.slice(0, 8).text()) !== MARCA) throw new Error('Este arquivo não é um backup do Bingo na TV.');
  const inicio = new DataView(await arquivo.slice(8, 16).arrayBuffer());
  if (inicio.byteLength < 8) throw new Error(CORTADO);
  const fim = 16 + inicio.getUint32(0, true);
  const bruto = new Uint8Array(await arquivo.slice(16, fim).arrayBuffer());
  if (bruto.length !== fim - 16 || crc32(bruto) !== inicio.getUint32(4, true)) throw new Error(CORTADO);
  const indice = JSON.parse(new TextDecoder().decode(bruto)) as Indice;
  const onde: number[] = [];
  let pos = fim;
  for (const p of indice.partes) {
    onde.push(pos);
    pos += p.tam;
  }
  if (pos !== arquivo.size) throw new Error(CORTADO);
  const ler = (i: number) => arquivo.slice(onde[i], onde[i] + indice.partes[i].tam).arrayBuffer();
  for (const [i, p] of indice.partes.entries())
    if (crc32(new Uint8Array(await ler(i))) !== p.crc) throw new Error(CORTADO);
  return { ...indice, estado: normalize(indice.estado), ler };
}

const soNovos = <T extends { id: string }>(volta: T[], aqui: T[]) => [
  ...volta,
  ...aqui.filter((x) => !volta.some((v) => v.id === x.id)),
];
/** Volta ao que era no backup. Foto e som que só existem aqui continuam: backup nunca apaga nada. */
export async function trazerBackup(b: Backup, update: Update) {
  for (const [i, p] of b.partes.entries()) {
    const dados = await b.ler(i);
    await usar('readwrite', (s) => s.put(dados, p.k)).catch(() => {
      throw new Error('Não há espaço para guardar as fotos do backup. Libere espaço e tente de novo. Nada mudou no jogo.');
    });
  }
  update((aqui) => {
    const volta = semHora(b.estado);
    const photos = soNovos(volta.imagem.photos, aqui.imagem.photos);
    return {
      ...volta,
      imagem: {
        ...volta.imagem,
        photos: LISTA_LIDA ? juntarPasta(photos) : photos.filter((f) => !daPasta(f.id)),
      },
      sons: soNovos(volta.sons, aqui.sons),
      fotos: {
        ...aqui.fotos,
        sala: aqui.fotos.sala || volta.fotos.sala,
        pendentes: soNovos(volta.fotos.pendentes, aqui.fotos.pendentes),
      },
      controle: aqui.controle,
    };
  });
}
