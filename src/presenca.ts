/** A janela da TV avisa o controle que está aberta e se o som está ligado. */
import { useEffect, useState } from 'react';
import { somLigado } from './som';

const CANAL = 'bingo-na-tv:presenca';
export type Tv = 'esperando' | 'fechada' | 'muda' | 'pronta';

/** Na TV. */
export function useAvisarPresenca(ativo: boolean) {
  useEffect(() => {
    if (!ativo || typeof BroadcastChannel === 'undefined') return;
    const c = new BroadcastChannel(CANAL);
    const avisar = () => c.postMessage({ som: somLigado() });
    const sair = () => c.postMessage({ saiu: true });
    avisar();
    const id = setInterval(avisar, 1000);
    window.addEventListener('pagehide', sair);
    return () => {
      sair();
      clearInterval(id);
      window.removeEventListener('pagehide', sair);
      c.close();
    };
  }, [ativo]);
}

/** No controle. */
export function useTvAberta(): Tv {
  const [tv, setTv] = useState<Tv>('esperando');
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const c = new BroadcastChannel(CANAL);
    let visto = Date.now();
    c.onmessage = (e: MessageEvent<{ som?: boolean; saiu?: boolean }>) => {
      if (e.data.saiu) return setTv('fechada');
      visto = Date.now();
      setTv(e.data.som ? 'pronta' : 'muda');
    };
    const id = setInterval(() => Date.now() - visto > 5000 && setTv('fechada'), 1000);
    return () => {
      clearInterval(id);
      c.close();
    };
  }, []);
  return tv;
}
