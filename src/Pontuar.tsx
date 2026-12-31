/** Dá os pontos da jogada para um time. Uma vez por `rodada`, com desfazer. */
import { createContext, useContext, useEffect, useState } from 'react';
import { GameState, initialState } from './state/types';
import { Update, pontuar, premiar } from './acoes';

/** Trava por um tempo depois do toque, para não disparar duas vezes. */
export function useTrava(ms: number) {
  const [presa, setPresa] = useState(false);
  useEffect(() => {
    if (!presa) return;
    const t = setTimeout(() => setPresa(false), ms);
    return () => clearTimeout(t);
  }, [presa, ms]);
  return [presa, () => setPresa(true)] as const;
}

/** No controle, os pontos ficam no cartão do jogo, e não entre os botões dele. */
export const PontosNoCartao = createContext(false);

export function Pontuar({
  state,
  update,
  valor,
  rodada,
}: {
  state: GameState;
  update: Update;
  valor: number;
  rodada: string;
}) {
  const [dado, setDado] = useState<{ rodada: string; id: string; nome: string; valor: number }>();
  if (useContext(PontosNoCartao)) return null;
  if (!state.teams.length)
    return (
      <button
        className="btn chip"
        onClick={() => update((s) => ({ ...s, teams: initialState.teams }))}
      >
        Criar times Azul e Vermelho
      </button>
    );
  if (dado?.rodada === rodada)
    return (
      <button
        className="btn chip"
        onClick={() => {
          pontuar(update, dado.id, -dado.valor);
          setDado(undefined);
        }}
      >
        ↩️ Tirar os {dado.valor} de {dado.nome}
      </button>
    );
  return (
    <>
      {state.teams.map((t) => (
        <button
          key={t.id}
          className="btn time"
          style={{ background: t.color }}
          onClick={() => {
            premiar(update, t.id, valor);
            setDado({ rodada, id: t.id, nome: t.name, valor });
          }}
        >
          {valor > 0 ? `+${valor}` : valor} {t.name}
        </button>
      ))}
    </>
  );
}
