import { useEffect, useState } from 'react';
import { useGameState } from './state/store';
import { Tela } from './Tela';
import { Controle } from './Controle';
import { Convidado } from './Cartela';
import { Avisos, Bunting } from './comum';
import { ligarSom } from './som';
import { lerConvite } from './link';
import { juntarPasta } from './pasta';

/**
 * Papel desta tela. Dá pra forçar na URL: ?unica=1, ?controle=1, ?tv=1 ou
 * #cartela. Sem isso, a página pergunta e guarda a escolha só nesta aba.
 */
type Papel = 'unica' | 'controle' | 'tv' | 'cartela';
const CHAVE = 'bingo-na-tv:papel';

function papelInicial(): Papel | null {
  if (location.hash.startsWith('#cartela') || lerConvite().sala) return 'cartela';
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
  useEffect(() => {
    const nome = { unica: '', controle: ' - Controle', tv: ' - TV', cartela: ' - Cartela' };
    document.title = 'Bingo na TV' + (papel ? nome[papel] : '');
  }, [papel]);

  // Quem comanda põe na roda as fotos da pasta; a janela da TV recebe pelo estado.
  useEffect(() => {
    if (papel !== 'controle' && papel !== 'unica') return;
    update((s) => {
      const photos = juntarPasta(s.imagem.photos);
      return photos === s.imagem.photos ? s : { ...s, imagem: { ...s.imagem, photos } };
    });
  }, [papel, update]);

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
        <strong>📱 Espelhar esta tela</strong>
        Celular espelhado na TV. Os botões aparecem junto.
      </button>
      <button className="escolha" onClick={() => escolher('controle')}>
        <strong>💻 Notebook com segunda tela</strong>
        Você comanda aqui e a TV mostra só o jogo.
      </button>
      <button className="escolha" onClick={() => escolher('tv')}>
        <strong>📺 Tela da TV</strong>
        A janela que vai para a TV, sem botões.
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
