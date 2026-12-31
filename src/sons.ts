/** Sons escolhidos pela pessoa. Ficam só neste navegador, no IndexedDB, e a janela da TV lê de lá. */
function banco(): Promise<IDBDatabase> {
  return new Promise((ok, erro) => {
    const r = indexedDB.open('bingo-na-tv', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('sons');
    r.onsuccess = () => ok(r.result);
    r.onerror = () => erro(r.error);
  });
}
export async function usar<T>(modo: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await banco();
  try {
    return await new Promise((ok, erro) => {
      const t = db.transaction('sons', modo);
      const r = f(t.objectStore('sons'));
      t.oncomplete = () => ok(r.result);
      t.onabort = t.onerror = () => erro(t.error);
    });
  } finally {
    db.close();
  }
}
export const lerSom = (id: string) => usar<ArrayBuffer | undefined>('readonly', (s) => s.get(id));
export const apagarSom = (id: string) => usar('readwrite', (s) => s.delete(id));

/** Só guarda se o navegador souber tocar o arquivo. */
export async function guardarSom(id: string, arquivo: File) {
  if (arquivo.size > 8e6) throw new Error('grande demais');
  const dados = await arquivo.arrayBuffer();
  await new OfflineAudioContext(1, 1, 44100).decodeAudioData(dados.slice(0));
  await usar('readwrite', (s) => s.put(dados, id));
}
