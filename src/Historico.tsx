/** Quem ganhou cada coisa na festa: a lista no controle e o resumo na TV. */
import { useEffect, useState } from 'react';
import { GameState, Premio, Team } from './state/types';
import { Update, cobrir, mudarPremio } from './acoes';
import { ABAS, Certeza, Confetti } from './comum';
import { Roda } from './Roda';

type P = { state: GameState; update: Update };
const jogoDe = (p: Premio) => ABAS.find((a) => a.id === p.jogo)?.label ?? '';
const icone = (p: Premio) => jogoDe(p).split(' ')[0];
const nomeDe = (p: Premio, times: Team[]) => times.find((t) => t.id === p.time)?.name ?? p.nome;
const hora = (t: number) => new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

interface Linha {
  id: string;
  icone: string;
  nome: string;
  detalhe: string;
}
/** Campeão, bingos, sorteios e, por time, quantas provas ganhou: 40 linhas de "+10" ninguém lê. */
export function linhasDoResumo({ historico, teams }: GameState): Linha[] {
  const linha = (p: Premio, detalhe: string): Linha => ({ id: p.id, icone: icone(p), nome: nomeDe(p, teams), detalhe });
  const campeao = historico.filter((p) => p.jogo === 'placar').map((p) => linha(p, p.detalhe));
  const provas = new Map<string, { nome: string; n: number; pontos: number }>();
  for (const p of historico) {
    if (!p.pontos || p.jogo === 'placar') continue;
    const k = p.time ?? p.nome;
    const t = provas.get(k) ?? { nome: nomeDe(p, teams), n: 0, pontos: 0 };
    provas.set(k, { ...t, n: t.n + 1, pontos: t.pontos + p.pontos });
  }
  const times = [...provas.entries()]
    .sort(([, a], [, b]) => b.pontos - a.pontos)
    .map(([id, t]) => ({
      id,
      icone: '🏅',
      nome: t.nome,
      detalhe: `${t.n} ${t.n === 1 ? 'prova vencida' : 'provas vencidas'} · ${t.pontos} pontos`,
    }));
  const bingos = historico
    .filter((p) => p.jogo === 'bingo')
    .map((p) => {
      const rodada = `Bingo da rodada ${p.rodada}`;
      return { ...linha(p, [p.nome && rodada, p.detalhe].filter(Boolean).join(' · ')), nome: p.nome || rodada };
    });
  const outros = historico
    .filter((p) => !p.pontos && !['placar', 'bingo'].includes(p.jogo))
    .map((p) => linha(p, p.detalhe || (p.jogo === 'sorteio' ? 'Sorteio' : jogoDe(p).replace(/^\S+ /, ''))));
  return [...campeao, ...bingos, ...outros, ...times];
}

const POR_PAGINA = 6;
export function Resumo({ state }: { state: GameState }) {
  const linhas = linhasDoResumo(state);
  const paginas = Math.max(1, Math.ceil(linhas.length / POR_PAGINA));
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((n) => n + 1), 8000);
    return () => clearInterval(id);
  }, []);
  const pagina = i % paginas;
  const temFoto = state.imagem.photos.some((f) => !f.semTv);
  return (
    <>
      <Confetti />
      <h1 className="tv-title">🎉 Os ganhadores da festa</h1>
      <div className={'resumo' + (temFoto ? '' : ' so-lista')}>
        <div className="resumo-lista">
          {linhas.length ? (
            <ol key={pagina}>
              {linhas.slice(pagina * POR_PAGINA, (pagina + 1) * POR_PAGINA).map((l) => (
                <li key={l.id}>
                  <i aria-hidden>{l.icone}</i>
                  <div>
                    <strong>{l.nome}</strong>
                    {l.detalhe && <span>{l.detalhe}</span>}
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className="tv-hint">Ninguém ganhou nada ainda. Bora jogar!</p>
          )}
          {paginas > 1 && (
            <p className="tv-hint">
              {pagina + 1} de {paginas}
            </p>
          )}
        </div>
        {temFoto && (
          <div className="resumo-foto">
            <Roda state={state} classe="" />
          </div>
        )}
      </div>
    </>
  );
}

export function PainelHistorico({ state, update }: P) {
  const { historico } = state;
  const naTv = state.espera === 'resumo';
  return (
    <section className="card inteira">
      <h2>🏅 Quem ganhou ({historico.length})</h2>
      <div className="row wrap">
        <button className="btn" onClick={() => cobrir(update, naTv ? null : 'resumo')}>
          {naTv ? '⏹️ Tirar o resumo da TV' : '🎬 Mostrar o resumo na TV'}
        </button>
      </div>
      <p className="hint">
        Anota sozinho os bingos, os sorteados, os pontos de cada prova e o campeão. Faltou o nome de quem fez bingo?
        Escreva aqui. "Começar a festa do zero", em Ajustes, limpa a lista.
      </p>
      {!historico.length && <p>Nenhum ganhador ainda.</p>}
      <div className="historico">
        {[...historico].reverse().map((p) => (
          <div key={p.id}>
            <span>
              {hora(p.quando)} · {jogoDe(p)}
              {p.rodada ? ` ${p.rodada}` : ''}
            </span>
            <input
              key={nomeDe(p, state.teams)}
              aria-label="Quem ganhou"
              defaultValue={nomeDe(p, state.teams)}
              placeholder="Quem ganhou?"
              maxLength={40}
              onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
              onBlur={(e) => {
                const nome = e.target.value.trim();
                if (nome !== nomeDe(p, state.teams)) mudarPremio(update, p.id, nome);
              }}
            />
            <small>{p.pontos ? `+${p.pontos} pontos${p.detalhe && ` · ${p.detalhe}`}` : p.detalhe}</small>
            <Certeza className="btn chip" onClick={() => mudarPremio(update, p.id, null)}>
              Tirar
            </Certeza>
          </div>
        ))}
      </div>
      {historico.some((p) => p.pontos) && <p className="hint">Tirar daqui não mexe no placar.</p>}
    </section>
  );
}
