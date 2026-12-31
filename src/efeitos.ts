/** Efeitos sonoros feitos na hora pelo navegador, sem nenhum arquivo. */
import { contexto, falar, fanfarra, tom } from './som';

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

/** Bossinha de espera; tocar de novo desliga. */
let fundo = 0;
function elevador() {
  if (fundo) {
    clearInterval(fundo);
    fundo = 0;
    return;
  }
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
  compasso();
  fundo = window.setInterval(compasso, 1800);
}

/** Na ordem das teclas 1 a 9 e 0. */
export const EFEITOS: Record<string, { nome: string; tocar: () => void }> = {
  aplausos: {
    nome: '👏 Aplausos',
    tocar: () =>
      vezes(110, () => chiado(Math.random() ** 1.3 * 2.8, 0.05, 900 + Math.random() * 1600, 0.35)),
  },
  triste: {
    nome: '😢 Que pena',
    tocar: () => [311, 293, 277, 262].forEach((f, i) => desliza(f, i === 3 ? f * 0.8 : f * 0.98, i * 0.38, i === 3 ? 1.2 : 0.34, 'triangle', 0.3)),
  },
  tambor: {
    nome: '🥁 Suspense',
    tocar: () => {
      vezes(44, (i) => chiado(i * 0.05, 0.09, 220, 0.25 + i * 0.012, 'lowpass'));
      chiado(2.25, 1, 5000, 0.5, 'highpass');
    },
  },
  gongo: {
    nome: '🔔 Gongo',
    tocar: () =>
      [98, 147, 211, 293, 377].forEach((f, i) => desliza(f, f * 0.985, 0, 3.4 - i * 0.45, 'sine', 0.32 - i * 0.05)),
  },
  elevador: { nome: '🎶 Elevador', tocar: () => elevador() },
  erro: {
    nome: '❌ Errou',
    tocar: () => {
      vezes(2, (i) => desliza(155, 140, i * 0.28, i ? 0.7 : 0.22, 'sawtooth'));
      errou = window.setTimeout(() => void falar(['errou']), 900);
    },
  },
  corneta: {
    nome: '📯 Corneta',
    tocar: () => [0, 0.17, 0.34, 0.5].forEach((t, i) => desliza(440, 466, t, i === 3 ? 0.9 : 0.13, 'sawtooth')),
  },
  risada: { nome: '😂 Risada', tocar: () => {
      clearTimeout(errou);
      void falar(['risada']);
    } },
  caixa: {
    nome: '💰 Caixa',
    tocar: () => {
      chiado(0, 0.08, 3000, 0.5);
      chiado(0.12, 0.08, 2200, 0.5);
      tom(1568, 0.22, 0.6);
      tom(2093, 0.22, 0.9);
    },
  },
  vitoria: { nome: '🎺 Vitória', tocar: fanfarra },
};
export const tocarEfeito = (k: string) => EFEITOS[k]?.tocar();
export const tique = (i: number) => tom(i % 2 ? 1150 : 900, 0, 0.05);
export const explosao = () => {
  chiado(0, 1.8, 420, 1, 'lowpass');
  desliza(160, 35, 0, 1.2, 'sine', 0.8);
};
export const buzina = () => [0, 0.5].forEach((t) => [330, 392].forEach((f) => desliza(f, f, t, t ? 1 : 0.4, 'sawtooth', 0.22)));
