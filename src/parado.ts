/** Ninguém mexe no jogo há alguns minutos: as fotos passam sozinhas, até o primeiro toque. */
import { useEffect, useRef } from 'react';
import { GameState } from './state/types';
import { Update } from './acoes';

/** Foto chegando ou a própria roda abrindo não é gente mexendo no jogo. */
const NAO_CONTA = ['espera', 'fotos', 'imagem', 'winner'];
const mexeu = (a: GameState, b: GameState) =>
  (Object.keys(b) as (keyof GameState)[]).some(
    (k) => a[k] !== b[k] && !NAO_CONTA.includes(k) && JSON.stringify(a[k]) !== JSON.stringify(b[k]),
  );

export function useParado(state: GameState, update?: Update) {
  const atual = useRef(state);
  const ultima = useRef(Date.now());
  /** Só tira da TV a roda que entrou sozinha; a que alguém ligou fica. */
  const sozinha = useRef(false);

  useEffect(() => {
    const antes = atual.current;
    atual.current = state;
    if (state.espera !== 'fotos') sozinha.current = false;
    if (antes === state || !mexeu(antes, state)) return;
    ultima.current = Date.now();
    if (sozinha.current) update?.(voltar);
  }, [state, update]);

  useEffect(() => {
    if (!update) return;
    const gente = (e: Event) => {
      ultima.current = Date.now();
      if (sozinha.current && e.type !== 'pointermove') update(voltar);
    };
    // No clique, e não ao encostar o dedo: senão o toque passaria para o botão de baixo.
    const eventos = ['click', 'keydown', 'pointermove'] as const;
    eventos.forEach((e) => window.addEventListener(e, gente, true));
    const id = setInterval(() => {
      const s = atual.current;
      const agora = Date.now();
      const min = s.settings.fotoParado;
      if (!min || agora - ultima.current < min * 60_000) return;
      const correndo = [s.timer.running ? s.timer.endsAt : null, s.bomba.endsAt, s.stop.endsAt, s.quiz.helpEnds].some(
        (t) => t && t > agora,
      );
      if (s.espera || correndo || s.bingo.checking || s.bingo.checkingCard) return;
      if (!s.imagem.photos.some((f) => !f.semTv)) return;
      sozinha.current = true;
      update((x) => ({ ...x, espera: 'fotos', winner: null }));
    }, 2000);
    return () => {
      eventos.forEach((e) => window.removeEventListener(e, gente, true));
      clearInterval(id);
    };
  }, [update]);
}
const voltar = (s: GameState): GameState => (s.espera === 'fotos' ? { ...s, espera: null } : s);
