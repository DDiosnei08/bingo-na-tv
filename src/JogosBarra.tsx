/** Botões do Show do Milhão, Preço Certo, Bomba, Caixas e Imagem Oculta. */
import { useEffect, useRef, useState } from 'react';
import { GameState } from './state/types';
import { Update, cobrir, efeito, irPara } from './acoes';
import { Certeza, avisar, useBomba } from './comum';
import { Pontuar, useTrava } from './Pontuar';
import { EFEITOS } from './efeitos';
import { EXTRAS } from './extras';
import { lerNumero, perguntas } from './conteudo';
import {
  PREMIOS,
  VALE,
  abrirCaixa,
  acenderBomba,
  apagarBomba,
  cancelarStop,
  comecarQuiz,
  confirmar,
  escolher,
  garantido,
  imagemAtual,
  lerPergunta,
  maisNitida,
  novaImagem,
  novasCaixas,
  novoValor,
  palpitar,
  parar,
  pedirCartas,
  pedirUniversitarios,
  perguntaAtual,
  pontosDaCaixa,
  proxima,
  pular,
  revelarImagem,
  revelarValor,
  sairDoQuiz,
  sortearLetra,
  valorAtual,
} from './jogos';

type P = { state: GameState; update: Update; naTela?: boolean };

/** Efeitos para tocar a qualquer momento. Com `teclas`: 1 a 9 e 0 tocam, Esc para tudo. */
export function MesaDeSom({ state, update, teclas }: P & { teclas?: boolean }) {
  const mudar = useRef(update);
  mudar.current = update;
  useEffect(() => {
    if (!teclas) return;
    const ouvir = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return;
      if ((e.target as HTMLElement).closest('input, textarea, select')) return;
      if (e.key === 'Escape') return efeito(mudar.current, 'parar');
      if (!/^\d$/.test(e.key)) return;
      efeito(mudar.current, Object.keys(EFEITOS)[(Number(e.key) + 9) % 10]);
    };
    window.addEventListener('keydown', ouvir);
    return () => window.removeEventListener('keydown', ouvir);
  }, [teclas]);
  const botao = (k: string, nome: string, grupo: string, tecla?: string | number) => {
    const [icone, ...resto] = nome.split(' ');
    return (
      <button key={k} className={'som ' + grupo} title={nome} onClick={() => efeito(update, k)}>
        {teclas && tecla !== undefined && <kbd>{tecla}</kbd>}
        <span aria-hidden>{icone}</span>
        {resto.join(' ')}
      </button>
    );
  };
  const [tv, setTv] = useState(false);
  const grupos = [...new Set(EXTRAS.sons.map((s) => s.grupo))];
  return (
    <div className="mesa sons" role="group" aria-label="Efeitos sonoros">
      {tv && (
        <div className="sons-tv" role="dialog" aria-label="Sons de TV">
          <div className="row">
            <h2>📺 Sons de TV</h2>
            <button className="btn chip" onClick={() => efeito(update, 'parar')}>
              ⏹️ Parar
            </button>
            <button className="btn" onClick={() => setTv(false)}>
              Fechar
            </button>
          </div>
          <div className="sons-grupos">
            {grupos.map((g) => (
              <section key={g}>
                <h3>{g}</h3>
                {EXTRAS.sons
                  .filter((s) => s.grupo === g)
                  .map((s) => (
                    <button key={s.id} onClick={() => efeito(update, 'tv:' + s.id)}>
                      {s.nome}
                    </button>
                  ))}
              </section>
            ))}
          </div>
        </div>
      )}
      {botao('parar', '⏹️ Parar', 'parar', 'Esc')}
      {Object.entries(EFEITOS).map(([k, e], i) =>
        botao(k, e.nome, e.grupo, i < 10 ? (i + 1) % 10 : undefined),
      )}
      {grupos.length > 0 && (
        <button className="som da-tv" title="Silvio, Faustão, Chaves e outros" aria-expanded={tv} onClick={() => setTv(!tv)}>
          <span aria-hidden>📺</span>
          Sons de TV
        </button>
      )}
      {state.sons.map((s) => botao('meu:' + s.id, '⭐ ' + s.nome, 'meu'))}
    </div>
  );
}

const TELAS = { suspense: '❔ Suspense', podio: '🏆 Pódio', contagem: '⏳ Contagem', fotos: '📷 Fotos', qr: '📱 QR code' };

export function TelasDeEspera({ state, update }: P) {
  if (state.espera)
    return (
      <div className="mesa">
        <button className="btn verde" onClick={() => cobrir(update, null)}>
          {state.espera === 'suspense' ? '🎉 Revelar resultado' : `Tirar ${TELAS[state.espera]} da TV`}
        </button>
      </div>
    );
  return (
    <div className="mesa" role="group" aria-label="Telas de espera">
      {(Object.keys(TELAS) as (keyof typeof TELAS)[]).map((k) => (
        <button key={k} className="btn chip tela" onClick={() => cobrir(update, k)}>
          {TELAS[k]}
        </button>
      ))}
    </div>
  );
}

export function AcoesStop({ state, update }: P) {
  const { stop } = state;
  const fase = useBomba(stop.endsAt);
  if (fase === 'acesa')
    return (
      <button className="btn chip" onClick={() => cancelarStop(update)}>
        ✋ Cancelar
      </button>
    );
  return (
    <>
      <button className="btn" onClick={() => sortearLetra(update, 30)}>
        🔤 Sortear letra (30s)
      </button>
      <button className="btn chip" onClick={() => sortearLetra(update, 60)}>
        1 minuto
      </button>
      {fase === 'explodiu' && <Pontuar state={state} update={update} valor={10} rodada={stop.id} />}
    </>
  );
}

export function AcoesQuiz({ state, update, naTela }: P) {
  const { quiz } = state;
  const p = perguntaAtual(state);
  if (!p || ['errou', 'parou', 'milhao'].includes(quiz.phase))
    return (
      <>
        {state.teams.map((t) => (
          <button
            key={t.id}
            className="btn time"
            style={{ background: t.color }}
            onClick={() => comecarQuiz(update, t.id)}
          >
            ▶️ Joga o {t.name}
          </button>
        ))}
        {!state.teams.length && (
          <button className="btn" onClick={() => comecarQuiz(update, '')}>
            ▶️ Começar
          </button>
        )}
        {p && (
          <button className="btn chip" onClick={() => sairDoQuiz(update)}>
            Fechar
          </button>
        )}
        {!p && <span className="hint">{perguntas(quiz.custom).length} perguntas</span>}
      </>
    );
  if (quiz.phase === 'certa')
    return (
      <>
        <button className="btn" onClick={() => proxima(update)}>
          Próxima, valendo {PREMIOS[quiz.level]}
        </button>
        <button className="btn chip" onClick={() => parar(update)}>
          🤝 Parar com {garantido(state)}
        </button>
      </>
    );
  return (
    <>
      {!naTela &&
        p.opcoes.map((o, k) => (
          <button
            key={k}
            disabled={quiz.out.includes(k)}
            className={'btn chip' + (quiz.choice === k ? ' ligado' : '')}
            onClick={() => escolher(update, k)}
          >
            {'ABCD'[k]}. {o}
          </button>
        ))}
      {quiz.choice !== null && (
        <button className="btn verde" onClick={() => confirmar(update)}>
          ✅ Confirmar {'ABCD'[quiz.choice]}
        </button>
      )}
      <button className="btn chip" disabled={!quiz.skips} onClick={() => pular(update)}>
        ⏭️ Pular ({quiz.skips})
      </button>
      <button className="btn chip" disabled={!quiz.uni} onClick={() => pedirUniversitarios(update)}>
        🎓 Universitários
      </button>
      <button
        className="btn chip"
        disabled={!quiz.cards || p.opcoes.length < 4}
        onClick={() => pedirCartas(update)}
      >
        🃏 Cartas
      </button>
      <button className="btn chip" onClick={() => lerPergunta(update)}>
        🔁 Ler
      </button>
      <Certeza className="btn chip" onClick={() => parar(update)}>
        🤝 Parar com {garantido(state)}
      </Certeza>
    </>
  );
}

export function AcoesPreco({ state, update }: P) {
  const { preco, teams } = state;
  const [textos, setTextos] = useState<Record<string, string>>({});
  useEffect(() => setTextos({}), [preco.current]);
  const v = valorAtual(state);
  return (
    <>
      {v &&
        !preco.revealed &&
        teams.map((t) => (
          <input
            key={t.id}
            className="palpite"
            style={{ borderColor: t.color }}
            inputMode="decimal"
            autoComplete="off"
            aria-label={`Palpite do ${t.name}`}
            placeholder={t.name}
            value={textos[t.id] ?? preco.guesses[t.id] ?? ''}
            onChange={(e) => {
              setTextos({ ...textos, [t.id]: e.target.value });
              const n = lerNumero(e.target.value);
              palpitar(update, t.id, Number.isFinite(n) ? n : null);
            }}
          />
        ))}
      {v && !preco.revealed && (
        <button
          className="btn verde"
          onClick={() => {
            if (teams.length && !Object.keys(preco.guesses).length)
              return avisar('Escreva pelo menos um palpite.');
            revelarValor(update);
          }}
        >
          💰 Revelar
        </button>
      )}
      {v && !preco.revealed && Object.keys(preco.guesses).length ? (
        // Já tem palpite: pular agora perderia os pontos da rodada.
        <Certeza className="btn chip" onClick={() => novoValor(update)}>
          Próximo
        </Certeza>
      ) : (
        <button className={'btn' + (v && !preco.revealed ? ' chip' : '')} onClick={() => novoValor(update)}>
          {v ? 'Próximo' : '▶️ Começar'}
        </button>
      )}
    </>
  );
}

export function AcoesBomba({ state, update }: P) {
  const fase = useBomba(state.bomba.endsAt);
  if (fase === 'acesa')
    return (
      <button className="btn chip" onClick={() => apagarBomba(update)}>
        ✋ Cancelar
      </button>
    );
  return (
    <>
      <button className="btn" onClick={() => acenderBomba(update)}>
        💣 {fase === 'explodiu' ? 'Outro tema' : 'Acender a bomba'}
      </button>
      {fase === 'explodiu' && (
        <>
          <Pontuar state={state} update={update} valor={10} rodada={state.bomba.id} />
          <button className="btn chip" onClick={() => irPara(update, 'roleta')}>
            🎡 Prenda na roleta
          </button>
        </>
      )}
    </>
  );
}

export function AcoesCaixas({ state, update, naTela }: P) {
  const { items, open } = state.caixas;
  const [presa, prender] = useTrava(2700);
  const ultima = open[open.length - 1];
  const pontos = ultima === undefined ? 0 : pontosDaCaixa(items[ultima]);
  return (
    <>
      {!naTela &&
        items.map((t, i) => (
          <button
            key={i}
            className="btn chip"
            disabled={presa || open.includes(i)}
            onClick={() => {
              prender();
              abrirCaixa(update, i);
            }}
          >
            {i + 1}: {t}
          </button>
        ))}
      {pontos !== 0 && !presa && (
        <Pontuar state={state} update={update} valor={pontos} rodada={state.caixas.id} />
      )}
      <button
        className={'btn' + (items.length > open.length ? ' chip' : '')}
        onClick={() => novasCaixas(update)}
      >
        📦 {items.length ? 'Trocar as caixas' : 'Colocar as caixas'}
      </button>
    </>
  );
}

export function AcoesImagem({ state, update }: P) {
  const { current, step } = state.imagem;
  const photos = state.imagem.photos.filter((f) => !f.semJogo);
  const f = imagemAtual(state);
  return (
    <>
      {f && step < 5 && (
        <>
          {step < 4 && (
            <button className="btn" onClick={() => maisNitida(update)}>
              🔍 Mais nítida
            </button>
          )}
          <button className="btn verde" onClick={() => revelarImagem(update)}>
            👀 Revelar
          </button>
        </>
      )}
      {f && (
        <PontosDaImagem key={current + state.imagem.used.length} state={state} update={update} />
      )}
      {photos.length > 0 && (
        <button className="btn chip" onClick={() => novaImagem(update, true)}>
          📷 Foto da família ({photos.length})
        </button>
      )}
      <button className={'btn' + (f && step < 5 ? ' chip' : '')} onClick={() => novaImagem(update, false)}>
        🖼️ {f ? 'Outra figura' : 'Começar com figuras'}
      </button>
    </>
  );
}
/** Vale o que valia antes de revelar. */
function PontosDaImagem({ state, update }: P) {
  const { step, current, used } = state.imagem;
  const [passo, setPasso] = useState(Math.min(step, 4));
  useEffect(() => {
    if (step < 5) setPasso(step);
  }, [step]);
  return <Pontuar state={state} update={update} valor={VALE[passo]} rodada={current + used.length} />;
}
