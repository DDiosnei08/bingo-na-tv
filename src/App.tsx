import { useEffect, useState } from 'react';
import { useGameState } from './state/store';
import { Tela } from './Tela';
import { Controle } from './Controle';
import { Convidado } from './Cartela';
import { Avisos, Bunting } from './comum';
import { ligarSom } from './som';

/**
 * Papel desta tela. Dá pra forçar na URL: ?unica=1, ?controle=1, ?tv=1 ou
 * #cartela. Sem isso, a página pergunta e guarda a escolha só nesta aba.
 */
type Papel = 'unica' | 'controle' | 'tv' | 'cartela';
const CHAVE = 'bingo-na-tv:papel';

function papelInicial(): Papel | null {
  if (location.hash === '#cartela') return 'cartela';
  const q = new URLSearchParams(location.search);
  for (const p of ['unica', 'controle', 'tv'] as const) if (q.has(p)) return p;
  try {
    return sessionStorage.getItem(CHAVE) as Papel | null;
  } catch {
    return null;
  }
}

export default function App() {
  const [state, update] = useGameState();
  const [papel, setPapel] = useState(papelInicial);

  const escolher = (p: Papel | null) => {
    try {
      if (p) sessionStorage.setItem(CHAVE, p);
      else sessionStorage.removeItem(CHAVE);
    } catch {
      /* sem armazenamento: vale até recarregar */
    }
    setPapel(p);
  };
  const sair = () => escolher(null);

  // O som só é liberado depois de um toque; a tela não pode apagar no meio do jogo.
  useEffect(() => {
    const acesa = () => {
      if (document.visibilityState === 'visible')
        navigator.wakeLock?.request('screen').catch(() => {});
    };
    acesa();
    document.addEventListener('visibilitychange', acesa);
    document.addEventListener('pointerdown', ligarSom);
    document.addEventListener('keydown', ligarSom);
    return () => {
      document.removeEventListener('visibilitychange', acesa);
      document.removeEventListener('pointerdown', ligarSom);
      document.removeEventListener('keydown', ligarSom);
    };
  }, []);

  return (
    <>
      {papel === 'unica' && <Tela state={state} update={update} aoSair={sair} />}
      {papel === 'tv' && <Tela state={state} aoSair={sair} />}
      {papel === 'controle' && <Controle state={state} update={update} aoSair={sair} />}
      {papel === 'cartela' && <Convidado aoSair={sair} />}
      {!papel && <Inicio escolher={escolher} cartelas={state.settings.digitalCards} />}
      <Avisos />
    </>
  );
}

function Inicio({ escolher, cartelas }: { escolher: (p: Papel) => void; cartelas: boolean }) {
  return (
    <main className="inicio">
      <Bunting />
      <h1>Bingo na TV 🎱🎉</h1>
      <p>Como esta tela vai ser usada?</p>
      <button className="escolha principal" onClick={() => escolher('unica')}>
        <strong>📱 Tudo nesta tela</strong>
        Celular espelhado na TV ou notebook com cabo HDMI.
      </button>
      <button className="escolha" onClick={() => escolher('controle')}>
        <strong>🎛️ Controle</strong>
        Você comanda aqui e a TV fica em outra janela.
      </button>
      <button className="escolha" onClick={() => escolher('tv')}>
        <strong>📺 TV</strong>
        Só mostra o jogo, sem botões.
      </button>
      {cartelas && (
        <button className="escolha" onClick={() => escolher('cartela')}>
          <strong>🎟️ Minha cartela</strong>
          Para jogar no celular.
        </button>
      )}
    </main>
  );
}
