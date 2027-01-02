/** Sons e voz. A voz é gravada (src/voz); sem gravação, usa a voz do aparelho. */
import { EXTRAS } from './extras';

const arquivos = __SEM_SOM__
  ? {}
  : import.meta.glob<string>('./voz/*.mp3', {
      eager: true,
      query: '?inline',
      import: 'default',
    });
const VOZ: Record<string, string> = {};
for (const [k, v] of Object.entries(arquivos)) VOZ[k.slice(6, -4)] = v;
for (const [k, v] of Object.entries(EXTRAS.falas)) VOZ[k] = 'data:audio/mpeg;base64,' + v;

let ac: AudioContext | undefined;
let vez = 0;
let tocando: AudioBufferSourceNode | null = null;
const prontas: Record<string, Promise<AudioBuffer>> = {};

/** O navegador só libera som depois de um toque. */
export function ligarSom() {
  try {
    ac ??= new AudioContext();
    if (ac.state !== 'running') void ac.resume();
  } catch {
    /* sem áudio: segue a festa */
  }
}
export const contexto = () => (ac?.state === 'running' ? ac : undefined);
export const somLigado = () => ac?.state === 'running';

export function tom(freq: number, atraso = 0, dur = 0.18) {
  if (!ac || !somLigado()) return;
  const o = ac.createOscillator();
  const g = ac.createGain();
  const t = ac.currentTime + atraso;
  o.type = 'triangle';
  o.frequency.value = freq;
  g.gain.setValueAtTime(0.25, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(ac.destination);
  o.start(t);
  o.stop(t + dur);
}
export const fanfarra = () => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tom(f, i * 0.16, 0.5));

function clipe(ctx: AudioContext, k: string) {
  return (prontas[k] ??= ctx.decodeAudioData(
    Uint8Array.from(atob(VOZ[k].split(',')[1]), (c) => c.charCodeAt(0)).buffer,
  ));
}

export function calar() {
  vez++;
  try {
    tocando?.stop();
  } catch {
    /* já tinha acabado */
  }
  tocando = null;
  window.speechSynthesis?.cancel();
}

/** Fala as chaves em sequência. Uma fala nova corta a anterior. */
export async function falar(chaves: string[]) {
  calar();
  const v = vez;
  const pares = chaves.filter(Boolean).map((c) => c.split('|'));
  const ks = pares.map((x) => x[0]);
  if (!ks.length) return;
  if (ac && somLigado() && ks.every((k) => VOZ[k])) {
    try {
      for (const k of ks) {
        const b = await clipe(ac, k);
        if (v !== vez) return;
        const s = (tocando = ac.createBufferSource());
        s.buffer = b;
        s.connect(ac.destination);
        await new Promise((ok) => {
          s.onended = ok;
          s.start();
        });
        if (v !== vez) return;
        window.dispatchEvent(new CustomEvent('bingo:falou', { detail: k }));
      }
      return;
    } catch {
      /* gravação com problema: tenta a voz do aparelho */
    }
  }
  // Sem gravação: lê o texto, a letra ou o número com a voz do aparelho.
  const texto = pares.map(([k, t]) => t ?? (/^([BINGO]|\d+)$/.test(k) ? k : '')).join(' ').trim();
  if (!texto || !('speechSynthesis' in window)) return;
  const u = new SpeechSynthesisUtterance(texto);
  u.lang = 'pt-BR';
  u.rate = 0.9;
  speechSynthesis.speak(u);
}
