/** Efeitos sonoros feitos na hora pelo navegador, sem nenhum arquivo. */
import { contexto, falar, fanfarra, tom } from './som';
import { EXTRAS } from './extras';
import { lerSom } from './sons';
import { SONS_DA_PASTA, daPasta, enderecoDaPasta } from './pasta';

const arquivos: Record<string, string> = __SEM_SOM__
  ? {}
  : import.meta.glob<string>('./sons/*.mp3', {
      eager: true,
      query: '?inline',
      import: 'default',
    });
const prontos: Record<string, Promise<AudioBuffer>> = {};
const tocando = new Set<AudioBufferSourceNode>();

function tocarBuffer(b: AudioBuffer, loop = false) {
  const ac = contexto();
  if (!ac) return;
  const s = ac.createBufferSource();
  const g = ac.createGain();
  s.buffer = b;
  s.loop = loop;
  g.gain.value = loop ? 0.35 : 0.9;
  s.connect(g).connect(ac.destination);
  tocando.add(s);
  s.onended = () => tocando.delete(s);
  s.start();
  return s;
}
/** A gravação de `sons/`, ou `null` se não houver. */
function carregar(k: string): Promise<AudioBuffer> | null {
  const url = arquivos[`./sons/${k}.mp3`];
  const ac = contexto();
  if (!ac || !url) return null;
  return (prontos[k] ??= ac.decodeAudioData(
    Uint8Array.from(atob(url.split(',')[1]), (c) => c.charCodeAt(0)).buffer,
  ));
}
/** Toca a gravação; sem ela, o som gerado. */
function gravado(k: string, reserva: () => void, depois?: () => void) {
  const g = carregar(k);
  if (g) g.then((b) => void tocarBuffer(b), reserva);
  else reserva();
  depois?.();
}
/** O mesmo, repetindo até chamar a função devolvida. */
function fundoGravado(k: string, reserva: () => () => void) {
  const g = carregar(k);
  if (!g) return reserva();
  let parou = false;
  let parar = () => {};
  g.then(
    (b) => {
      if (parou) return;
      const s = tocarBuffer(b, true);
      parar = () => s?.stop();
    },
    () => {
      if (!parou) parar = reserva();
    },
  );
  return () => {
    parou = true;
    parar();
  };
}

function chiado(atraso: number, dur: number, freq: number, vol: number, tipo: BiquadFilterType = 'bandpass') {
  const ac = contexto();
  if (!ac) return;
  const n = Math.ceil(ac.sampleRate * dur);
  const b = ac.createBuffer(1, n, ac.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const s = ac.createBufferSource();
  s.buffer = b;
  const f = ac.createBiquadFilter();
  f.type = tipo;
  f.frequency.value = freq;
  const g = ac.createGain();
  const t = ac.currentTime + atraso;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f).connect(g).connect(ac.destination);
  s.start(t);
}
/** Nota que desliza de uma altura para outra. */
function desliza(de: number, para: number, atraso: number, dur: number, tipo: OscillatorType, vol = 0.2) {
  const ac = contexto();
  if (!ac) return;
  const o = ac.createOscillator();
  const g = ac.createGain();
  const t = ac.currentTime + atraso;
  o.type = tipo;
  o.frequency.setValueAtTime(de, t);
  o.frequency.exponentialRampToValueAtTime(para, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.setValueAtTime(vol, t + dur * 0.7);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(ac.destination);
  o.start(t);
  o.stop(t + dur);
}
const vezes = (n: number, f: (i: number) => void) => Array.from({ length: n }, (_, i) => f(i));

let errou = 0;

/** Um fundo por vez; tocar de novo desliga. */
let fundo = { nome: '', parar: () => {} };
function alternarFundo(nome: string, comecar: () => () => void) {
  const antes = fundo.nome;
  fundo.parar();
  fundo = { nome: '', parar: () => {} };
  if (antes !== nome) fundo = { nome, parar: comecar() };
}
export function pararSons() {
  clearTimeout(errou);
  alternarFundo('', () => () => {});
  tocando.forEach((s) => s.stop());
  tocando.clear();
  somDaPasta?.pause();
}
function repetir(f: () => void, ms: number) {
  f();
  const id = setInterval(f, ms);
  return () => clearInterval(id);
}
function trilha() {
  let n = 0;
  return repetir(() => {
    const f = [110, 110, 131, 123][n++ % 4];
    [0, 0.5, 1, 1.5].forEach((a) => desliza(f / 2, f / 2, a, 0.4, 'triangle', 0.3));
    [0, 0.25, 0.75, 1.25, 1.75].forEach((a, i) => desliza(f * (i % 2 ? 4.76 : 4), f * (i % 2 ? 4.76 : 4), a, 0.2, 'sine', 0.06));
  }, 2000);
}
function elevador() {
  const acordes = [
    [262, 330, 392, 494],
    [220, 262, 330, 392],
    [294, 349, 440, 523],
    [196, 247, 294, 349],
  ];
  const melodia = [784, 0, 659, 698, 0, 587, 659, 0];
  let n = 0;
  const compasso = () => {
    const a = acordes[n % 4];
    desliza(a[0] / 2, a[0] / 2, 0, 0.5, 'sine', 0.22);
    desliza(a[2] / 2, a[2] / 2, 0.9, 0.5, 'sine', 0.2);
    [0.3, 0.75, 1.35].forEach((t) => a.forEach((f) => desliza(f, f, t, 0.22, 'triangle', 0.05)));
    melodia.forEach((f, i) => f && desliza(f * (n % 2 ? 0.891 : 1), f * (n % 2 ? 0.891 : 1), i * 0.225, 0.3, 'sine', 0.09));
    n++;
  };
  return repetir(compasso, 1800);
}

/** Sons de reserva, gerados na hora. */
const GERADOS: Record<string, () => void> = {
  aplausos: () =>
      vezes(110, () => chiado(Math.random() ** 1.3 * 2.8, 0.05, 900 + Math.random() * 1600, 0.35)),
  triste: () => [311, 293, 277, 262].forEach((f, i) => desliza(f, i === 3 ? f * 0.8 : f * 0.98, i * 0.38, i === 3 ? 1.2 : 0.34, 'triangle', 0.3)),
  tambor: () => {
      vezes(44, (i) => chiado(i * 0.05, 0.09, 220, 0.25 + i * 0.012, 'lowpass'));
      chiado(2.25, 1, 5000, 0.5, 'highpass');
    },
  gongo: () =>
      [98, 147, 211, 293, 377].forEach((f, i) => desliza(f, f * 0.985, 0, 3.4 - i * 0.45, 'sine', 0.32 - i * 0.05)),
  corneta: () => [0, 0.17, 0.34, 0.5].forEach((t, i) => desliza(440, 466, t, i === 3 ? 0.9 : 0.13, 'sawtooth')),
  caixa: () => {
      chiado(0, 0.08, 3000, 0.5);
      chiado(0.12, 0.08, 2200, 0.5);
      tom(1568, 0.22, 0.6);
      tom(2093, 0.22, 0.9);
    },
  certo: () => [1319, 1760].forEach((f, i) => tom(f, i * 0.12, 0.5)),
  erro: () => vezes(2, (i) => desliza(155, 140, i * 0.28, i ? 0.7 : 0.22, 'sawtooth')),
  vitoria: fanfarra,
  grilo: () => vezes(4, (i) => vezes(5, (k) => desliza(4300, 4400, i * 0.7 + k * 0.05, 0.03, 'sine', 0.12))),
  cavalo: () => vezes(9, (i) => desliza(1100 - i * 60, 850 - i * 55, i * 0.09, 0.09, 'sawtooth', 0.14)),
};
const som = (nome: string, grupo: Efeito['grupo'], k: string, depois?: () => void): Efeito => ({
  nome,
  grupo,
  tocar: () => gravado(k, GERADOS[k], depois),
});
interface Efeito {
  nome: string;
  grupo: 'bom' | 'ruim' | 'tensao' | 'fundo';
  tocar: () => void;
}
/** Os 10 primeiros respondem às teclas 1 a 9 e 0. */
export const EFEITOS: Record<string, Efeito> = {
  aplausos: som('👏 Aplausos', 'bom', 'aplausos'),
  certo: som('✅ Acertou', 'bom', 'certo'),
  vitoria: som('🎺 Vitória', 'bom', 'vitoria'),
  caixa: som('💰 Caixa', 'bom', 'caixa'),
  erro: som('❌ Errou', 'ruim', 'erro', () => {
    clearTimeout(errou);
    errou = window.setTimeout(() => void falar(['errou']), 900);
  }),
  triste: som('😢 Que pena', 'ruim', 'triste'),
  risada: {
    nome: '😂 Risada',
    grupo: 'ruim',
    tocar: () => {
      clearTimeout(errou);
      gravado('risada', () => void falar(['risada']));
    },
  },
  tambor: som('🥁 Tambor', 'tensao', 'tambor'),
  gongo: som('🔔 Gongo', 'tensao', 'gongo'),
  corneta: som('📯 Buzina', 'tensao', 'corneta'),
  grilo: som('🦗 Grilo', 'ruim', 'grilo'),
  cavalo: som('🐴 Cavalo', 'ruim', 'cavalo'),
  trilha: { nome: '😰 Trilha', grupo: 'fundo', tocar: () => alternarFundo('trilha', () => fundoGravado('trilha', trilha)) },
  elevador: { nome: '🎶 Elevador', grupo: 'fundo', tocar: () => alternarFundo('elevador', () => fundoGravado('elevador', elevador)) },
};
let sonsDeTv: AudioBufferSourceNode | undefined;
let somDaPasta: HTMLAudioElement | undefined;
/** `parar`, um efeito daqui, `tv:id` de `extras.js`, `pasta:caminho` ou `meu:id` para um som da pessoa. */
export async function tocarEfeito(k: string) {
  if (k === 'parar') return pararSons();
  if (k.startsWith('tv:')) {
    const som = EXTRAS.sons.find((s) => s.id === k.slice(3));
    const ac = contexto();
    if (!ac || !som) return;
    const b = await (prontos[k] ??= ac.decodeAudioData(Uint8Array.from(atob(som.dados), (c) => c.charCodeAt(0)).buffer));
    // Um por vez: são falas, e duas juntas ninguém entende.
    sonsDeTv?.stop();
    sonsDeTv = tocarBuffer(b);
    return;
  }
  if (daPasta(k)) {
    if (!SONS_DA_PASTA.some((s) => s.id === k)) return;
    // Um por vez, como os de TV. Um <audio>, porque a página não pode ler o arquivo da pasta.
    somDaPasta?.pause();
    somDaPasta = new Audio(enderecoDaPasta(k));
    somDaPasta.volume = 0.9;
    return somDaPasta.play().catch(() => {});
  }
  if (!k.startsWith('meu:')) return EFEITOS[k]?.tocar();
  const ac = contexto();
  const dados = await lerSom(k.slice(4)).catch(() => undefined);
  if (ac && dados) tocarBuffer(await ac.decodeAudioData(dados));
}
export const tique = (i: number) => tom(i % 2 ? 1150 : 900, 0, 0.05);
export const explosao = () => {
  chiado(0, 1.8, 420, 1, 'lowpass');
  desliza(160, 35, 0, 1.2, 'sine', 0.8);
};
export const buzina = () => [0, 0.5].forEach((t) => [330, 392].forEach((f) => desliza(f, f, t, t ? 1 : 0.4, 'sawtooth', 0.22)));
