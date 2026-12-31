/** Cartão "Quem ganhou?" dentro do painel de cada jogo. */
import { useRef } from 'react';
import { GameState } from './state/types';
import { Update, pontuar } from './acoes';
import { Pontuar } from './Pontuar';
import { MUSICAS } from './conteudo';
import { VALE, pontosDaCaixa } from './jogos';

/** Quanto vale a jogada de agora e uma chave que muda a cada jogada. */
function jogada(s: GameState, valeImagem: number): { valor: number; rodada: string } | null {
  switch (s.screen) {
    case 'musica':
      return {
        valor: MUSICAS.some((m) => m.id === s.guess.card) ? (4 - s.guess.clues) * 10 : 10,
        rodada: s.guess.title + s.guess.used.length,
      };
    case 'imagem':
      return { valor: s.imagem.current ? valeImagem : 10, rodada: s.imagem.current + s.imagem.used.length };
    case 'caixas': {
      const { items, open, id } = s.caixas;
      const ultima = open[open.length - 1];
      return { valor: (ultima !== undefined && pontosDaCaixa(items[ultima])) || 10, rodada: id + open.length };
    }
    case 'roleta':
      return { valor: 10, rodada: s.wheel.spinId };
    case 'bomba':
      return { valor: 10, rodada: s.bomba.id };
    case 'stop':
      return { valor: 10, rodada: s.stop.id };
    case 'tempo':
      return { valor: 10, rodada: String(s.timer.endsAt) };
    default:
      return null;
  }
}
const SOZINHO: Record<string, string> = {
  quiz: 'O Show do Milhão soma sozinho quando o time para, erra ou ganha.',
  preco: 'O palpite mais perto ganha 10 pontos sozinho.',
};

export function PontosDoJogo({ state, update }: { state: GameState; update: Update }) {
  const { step, current } = state.imagem;
  // Depois de revelar, continua valendo o de antes.
  const vale = useRef({ current, valor: VALE[Math.min(step, 4)] });
  if (step < 5 || vale.current.current !== current)
    vale.current = { current, valor: VALE[Math.min(step, 4)] };
  const j = jogada(state, vale.current.valor);
  if (!j && !SOZINHO[state.screen]) return null;
  return (
    <section className="card">
      <h2>🏆 {j ? 'Quem ganhou?' : 'Pontos dos times'}</h2>
      {j ? (
        <div className="row wrap quem">
          <Pontuar state={state} update={update} valor={j.valor} rodada={state.screen + j.rodada} />
        </div>
      ) : (
        <p className="hint">{SOZINHO[state.screen]}</p>
      )}
      <div className="totais">
        {state.teams.map((t) => (
          <div key={t.id} style={{ borderColor: t.color }}>
            <span>{t.name}</span>
            <strong>{t.points}</strong>
            <button className="btn chip" aria-label={`Menos 5 para ${t.name}`} onClick={() => pontuar(update, t.id, -5)}>
              −5
            </button>
            <button className="btn chip" aria-label={`Mais 5 para ${t.name}`} onClick={() => pontuar(update, t.id, 5)}>
              +5
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}
