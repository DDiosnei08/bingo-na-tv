import { useEffect, useState } from 'react';
import { GameState, Settings, Team, Screen } from './state/types';
import { Update, efeito, novoId, pontuar, usarSistema } from './acoes';
import { apagarSom, guardarSom } from './sons';
import { linkCartela } from './link';
import { apagarFoto, guardarFoto, lerFoto } from './fotos';
import { Certeza, avisar } from './comum';

type P = { state: GameState; update: Update };
const TEAM_COLORS = ['#ff4757', '#2f7bff', '#12b886', '#f5a623', '#9b59d0', '#ff6b9d'];

/** Número que só vale ao sair do campo, para não aplicar valores pela metade. */
export function CampoNumero({
  valor,
  min,
  max,
  aoMudar,
  rotulo,
}: {
  rotulo?: string;
  valor: number;
  min: number;
  max: number;
  aoMudar: (n: number) => void;
}) {
  const [texto, setTexto] = useState(String(valor));
  useEffect(() => setTexto(String(valor)), [valor]);
  const aplicar = () => {
    const n = Math.round(Number(texto));
    if (!texto.trim() || !Number.isFinite(n)) return setTexto(String(valor));
    const ok = Math.max(min, Math.min(max, n));
    setTexto(String(ok));
    if (ok !== valor) aoMudar(ok);
  };
  return (
    <input
      type="number"
      aria-label={rotulo}
      min={min}
      max={max}
      value={texto}
      onChange={(e) => setTexto(e.target.value)}
      onBlur={aplicar}
      onKeyDown={(e) => e.key === 'Enter' && aplicar()}
    />
  );
}

export function Rodada({ state, update }: P) {
  const { maxNumber, cardsInPlay, prize, drawn } = state.bingo;
  const sistema = state.settings.systemDraw && state.settings.digitalCards;
  const setMax = (max: number) => {
    const perdidos = drawn.filter((d) => d > max);
    if (perdidos.length)
      return avisar(`Já saiu o ${perdidos[0]}. Comece uma nova rodada para diminuir as bolas.`);
    update((s) => ({ ...s, bingo: { ...s.bingo, maxNumber: max, checking: null } }));
  };
  return (
    <section className="card">
      <h2>Rodada do bingo</h2>
      <div className="row wrap">
        <button
          className={'btn chip' + (sistema ? '' : ' ligado')}
          onClick={() => usarSistema(update, false)}
        >
          Pedras e cartelas de verdade
        </button>
        <button
          className={'btn chip' + (sistema ? ' ligado' : '')}
          onClick={() => {
            usarSistema(update, true);
            avisar('Pronto. A aba "Entrar" mostra o QR code das cartelas.');
          }}
        >
          Tudo pelo sistema, com QR code
        </button>
      </div>
      <label>
        Total de bolas (15–100)
        <div className="row wrap">
          <CampoNumero key={drawn.length + '-' + maxNumber} valor={maxNumber} min={15} max={100} aoMudar={setMax} />
          {[60, 75, 90].map((v) => (
            <button
              key={v}
              className={'btn chip' + (v === maxNumber ? ' ligado' : '')}
              onClick={() => setMax(v)}
            >
              {v} bolas
            </button>
          ))}
        </div>
      </label>
      <label>
        Cartelas em jogo (0 = não mostrar)
        <CampoNumero
          valor={cardsInPlay}
          min={0}
          max={999}
          aoMudar={(n) => update((s) => ({ ...s, bingo: { ...s.bingo, cardsInPlay: n } }))}
        />
      </label>
      <label>
        Prêmio da rodada
        <input
          value={prize}
          maxLength={60}
          placeholder="Ex.: cesta de chocolates"
          onChange={(e) => update((s) => ({ ...s, bingo: { ...s.bingo, prize: e.target.value } }))}
        />
      </label>
    </section>
  );
}

export function Equipes({ state, update }: P) {
  const [name, setName] = useState('');
  const sorted = [...state.teams].sort((a, b) => b.points - a.points);
  const addTeam = () => {
    if (!name.trim()) return;
    const team: Team = {
      id: novoId(),
      name: name.trim(),
      color: TEAM_COLORS[state.teams.length % TEAM_COLORS.length],
      points: 0,
    };
    update((s) => ({ ...s, teams: [...s.teams, team] }));
    setName('');
  };
  return (
    <section className="card">
      <h2>Equipes</h2>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          addTeam();
        }}
      >
        <input
          value={name}
          maxLength={24}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nome da equipe"
        />
        <button className="btn">Adicionar</button>
      </form>
      {sorted.map((t, i) => (
        <div className="team-row" key={t.id} style={{ borderColor: t.color }}>
          <span className="rank-dot" style={{ background: t.color }} />
          <span className="team-name">
            {i === 0 && t.points > 0 ? '👑 ' : `${i + 1}º `}
            {t.name}
          </span>
          <strong>{t.points}</strong>
          <div className="row wrap">
            {[-5, -1, 1, 5, 10].map((d) => (
              <button key={d} className="btn chip" onClick={() => pontuar(update, t.id, d)}>
                {d > 0 ? `+${d}` : d}
              </button>
            ))}
            <Certeza
              className="btn chip"
              onClick={() =>
                update((s) => ({ ...s, teams: s.teams.filter((x) => x.id !== t.id) }))
              }
            >
              Remover
            </Certeza>
          </div>
        </div>
      ))}
      {state.teams.length > 0 && (
        <Certeza
          className="btn chip"
          onClick={() =>
            update((s) => ({ ...s, teams: s.teams.map((t) => ({ ...t, points: 0 })) }))
          }
        >
          Zerar pontos (mantém as equipes)
        </Certeza>
      )}
    </section>
  );
}

export function Ajustes({
  state,
  update,
  aoSair,
  completo,
}: P & { aoSair: () => void; completo?: boolean }) {
  const { settings: c } = state;
  const muda = (p: Partial<Settings>) =>
    update((s) => ({ ...s, settings: { ...s.settings, ...p } }));
  const chave = (k: 'voice' | 'big' | 'systemDraw' | 'digitalCards', texto: string) => (
    <label className="chave">
      <input type="checkbox" checked={c[k]} onChange={(e) => muda({ [k]: e.target.checked })} />
      {texto}
    </label>
  );
  return (
    <>
      <section className="card">
        <h2>Esta tela</h2>
        <div className="row wrap">
          <button className="btn chip" onClick={telaCheia}>
            ⛶ Tela cheia
          </button>
          <button className="btn chip" onClick={aoSair}>
            Trocar o modo desta tela
          </button>
        </div>
        {chave('voice', 'Voz nos números e anúncios')}
        {chave('big', 'Mostrar a pedra em tela cheia quando sai')}
        <label>
          Segundos da pedra em tela cheia
          <CampoNumero valor={c.bigSec} min={1} max={15} aoMudar={(n) => muda({ bigSec: n })} />
        </label>
      </section>
      {completo && <Rodada state={state} update={update} />}
      {completo && <Equipes state={state} update={update} />}
      {completo && (
        <section className="card">
          <h2>Listas dos jogos</h2>
          {(['sorteio', 'roleta', 'quiz', 'preco', 'caixas', 'imagem'] as const).map((tela) => (
            <Conteudo key={tela} tela={tela} state={state} update={update} />
          ))}
        </section>
      )}
      <section className="card">
        <h2>Sons e contagem</h2>
        <Sons state={state} update={update} />
        <label>
          Contagem regressiva até (vazio = próxima meia-noite)
          <input
            type="datetime-local"
            value={c.countdown}
            onChange={(e) => muda({ countdown: e.target.value })}
          />
        </label>
      </section>
      <section className="card">
        <h2>Se faltar pedra ou cartela</h2>
        {chave('systemDraw', 'Sem pedras físicas: o app sorteia')}
        {chave('digitalCards', 'Usar também cartelas no celular (só com 75 bolas)')}
        {c.digitalCards && (
          <>
            <label>
              Cartela do celular ganha com
              <select
                value={c.cardRule}
                onChange={(e) => muda({ cardRule: e.target.value as Settings['cardRule'] })}
              >
                <option value="linha">Linha, coluna ou diagonal</option>
                <option value="cheia">Cartela cheia</option>
              </select>
            </label>
            <label>
              Link público, para o QR code (vazio = {linkCartela('') || 'nenhum'})
              <input
                inputMode="url"
                value={c.link}
                placeholder="https://"
                onChange={(e) => muda({ link: e.target.value })}
              />
            </label>
          </>
        )}
      </section>
      <p className="hint">Voz gerada com Phonon, da Gradium (licença CC BY-NC 4.0).</p>
    </>
  );
}

/** As listas de cada jogo: no controle, ficam no painel do próprio jogo. */
export function Conteudo({ tela, state, update }: P & { tela: Screen }) {
  const { raffle, wheel, quiz, preco, caixas } = state;
  switch (tela) {
    case 'sorteio':
      return (
        <>
        <label>
          Nomes do sorteio, um por linha
          <textarea
            rows={5}
            value={raffle.names}
            onChange={(e) =>
              update((s) => ({ ...s, raffle: { ...s.raffle, names: e.target.value } }))
            }
          />
        </label>
        <label>
          Sem lista de nomes, sortear números de 1 até
          <CampoNumero
            valor={raffle.max}
            min={2}
            max={999}
            aoMudar={(n) => update((s) => ({ ...s, raffle: { ...s.raffle, max: n } }))}
          />
        </label>
        </>
      );
    case 'roleta':
      return (
        <>
        <label>
          Prendas da casa (somam com as prontas), uma por linha
          <textarea
            rows={4}
            value={wheel.custom}
            placeholder={'Imite o tio contando piada\n# 🍉 Comida\nComa uma melancia sem usar as mãos'}
            onChange={(e) =>
              update((s) => ({
                ...s,
                wheel: { ...s.wheel, custom: e.target.value, slot: null, task: '', spinId: '' },
              }))
            }
          />
        </label>
        </>
      );
    case 'quiz':
      return (
        <>
        <details>
          <summary>Perguntas da casa para o Show do Milhão (mostra as respostas)</summary>
          <p className="hint">
            Somam com as prontas. Comece a linha com ? na pergunta, - na alternativa e * na certa. A
            voz do aparelho lê as suas.
          </p>
          <textarea
            rows={8}
            aria-label="Perguntas da casa"
            value={quiz.custom}
            placeholder={'? Quem chegou primeiro na chácara?\n- Tio\n* Avó\n- Primo'}
            onChange={(e) =>
              update((s) => ({ ...s, quiz: { ...s.quiz, custom: e.target.value, current: '', level: 0 } }))
            }
          />
        </details>
        </>
      );
    case 'preco':
      return (
        <>
        <details>
          <summary>Produtos do Preço Certo (mostra os preços)</summary>
          <p className="hint">Um por linha: nome | preço. Produto sem preço não entra no jogo.</p>
          <textarea
            rows={8}
            aria-label="Produtos e preços"
            value={preco.custom}
            onChange={(e) =>
              update((s) => ({ ...s, preco: { ...s.preco, custom: e.target.value, current: '' } }))
            }
          />
        </details>
        </>
      );
    case 'caixas':
      return (
        <>
        <details>
          <summary>Conteúdo das Caixas Misteriosas</summary>
          <p className="hint">
            Um por linha. Com 5 ou mais linhas, só entram as suas. "20 pontos" e "Perde 10 pontos"
            ganham botão no placar.
          </p>
          <textarea
            rows={8}
            aria-label="Conteúdo das caixas"
            value={caixas.custom}
            placeholder={'🍫 Um bombom!\n🏆 20 pontos para o time!'}
            onChange={(e) =>
              update((s) => ({ ...s, caixas: { ...s.caixas, custom: e.target.value } }))
            }
          />
        </details>
        </>
      );
    case 'imagem':
      return <Fotos state={state} update={update} />;
    default:
      return null;
  }
}

function Sons({ state, update }: P) {
  const mudar = (sons: { id: string; nome: string }[]) => update((s) => ({ ...s, sons }));
  const receber = async (arquivos: File[]) => {
    const novos = [...state.sons];
    let falhou = 0;
    for (const a of arquivos) {
      const id = novoId();
      try {
        await guardarSom(id, a);
        novos.push({ id, nome: a.name.replace(/\.[^.]+$/, '').slice(0, 24) });
      } catch {
        falhou++;
      }
    }
    mudar(novos);
    avisar(falhou ? `${falhou} som(ns) não entraram: formato diferente ou grande demais.` : 'Sons guardados.');
  };
  return (
    <>
      <label>
        Meus sons (mp3): aparecem no fim da barra de efeitos
        <input
          type="file"
          accept="audio/*"
          multiple
          aria-label="Escolher sons"
          onChange={(e) => {
            void receber([...(e.target.files ?? [])]);
            e.target.value = '';
          }}
        />
      </label>
      <p className="hint">Ficam só neste navegador, não vão para a internet.</p>
      {state.sons.map((s) => (
        <div key={s.id} className="row foto">
          <input
            aria-label="Nome do som"
            value={s.nome}
            maxLength={24}
            onChange={(e) =>
              mudar(state.sons.map((x) => (x.id === s.id ? { ...x, nome: e.target.value } : x)))
            }
          />
          <button className="btn chip" onClick={() => efeito(update, 'meu:' + s.id)}>
            ▶️ Ouvir na TV
          </button>
          <Certeza
            className="btn chip"
            onClick={() => {
              void apagarSom(s.id);
              mudar(state.sons.filter((x) => x.id !== s.id));
            }}
          >
            Tirar
          </Certeza>
        </div>
      ))}
    </>
  );
}

function Fotos({ state, update }: P) {
  const { photos } = state.imagem;
  const mudar = (photos: { id: string; nome: string }[]) =>
    update((s) => ({ ...s, imagem: { ...s.imagem, photos, current: '', step: 0 } }));
  const receber = async (arquivos: File[]) => {
    const novas = [...photos];
    let falhou = 0;
    for (const a of arquivos) {
      const id = novoId();
      try {
        await guardarFoto(id, a);
        novas.push({ id, nome: a.name.replace(/\.[^.]+$/, '') });
      } catch {
        apagarFoto(id);
        falhou++;
      }
    }
    mudar(novas);
    avisar(
      falhou ? `${falhou} foto(s) não entraram: sem espaço ou formato diferente.` : 'Fotos guardadas.',
    );
  };
  return (
    <details>
      <summary>Fotos da Imagem Oculta e do carrossel (mostra os nomes)</summary>
      <p className="hint">Ficam só neste navegador. Escreva em cada uma quem ou o que é.</p>
      <input
        type="file"
        accept="image/*"
        multiple
        aria-label="Escolher fotos"
        onChange={(e) => {
          void receber([...(e.target.files ?? [])]);
          e.target.value = '';
        }}
      />
      {photos.map((f) => (
        <div key={f.id} className="row foto">
          <img src={lerFoto(f.id) ?? ''} alt="" />
          <input
            aria-label="Quem ou o que é"
            value={f.nome}
            onChange={(e) =>
              mudar(photos.map((x) => (x.id === f.id ? { ...x, nome: e.target.value } : x)))
            }
          />
          <Certeza
            className="btn chip"
            onClick={() => {
              apagarFoto(f.id);
              mudar(photos.filter((x) => x.id !== f.id));
            }}
          >
            Tirar
          </Certeza>
        </div>
      ))}
    </details>
  );
}

async function telaCheia() {
  try {
    await document.documentElement.requestFullscreen();
    await (screen.orientation as unknown as { lock(o: string): Promise<void> }).lock('landscape');
  } catch {
    if (!document.fullscreenElement) avisar('Este navegador não deixa. Vire o celular de lado.');
  }
}
