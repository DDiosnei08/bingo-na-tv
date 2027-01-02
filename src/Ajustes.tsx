import { useState } from 'react';
import { GameState, Settings, Team, Screen } from './state/types';
import { Update, comecarDoZero, efeito, novoId, pontuar, usarSistema } from './acoes';
import { FotosGuardadas } from './PainelFotos';
import { apagarSom, guardarSom } from './sons';
import { linkCartela } from './link';
import { CampoNumero, Certeza, avisar } from './comum';
import { linhas } from './regras';
import { PRODUTOS, valores } from './conteudo';
import { PRODUTOS_DA_PASTA } from './pasta';
import { PainelBackup } from './PainelBackup';
import { InfoDaPasta, InfoDosSons, useEstragados } from './InfoPasta';
import { escrever, novoValor } from './jogos';

type P = { state: GameState; update: Update };
const TEAM_COLORS = ['#ff4757', '#2f7bff', '#12b886', '#f5a623', '#9b59d0', '#ff6b9d'];
const COR_DO_NOME = ['vermelh', 'azul', 'verde', 'amarel', 'rox', 'rosa'];
/** A cor que o nome diz ou a primeira que ninguém usa. */
function corLivre(nome: string, times: Team[]) {
  const livres = TEAM_COLORS.filter((c) => !times.some((t) => t.color === c));
  const dita = TEAM_COLORS[COR_DO_NOME.findIndex((n) => nome.toLowerCase().includes(n))];
  return (livres.includes(dita) ? dita : livres[0]) ?? TEAM_COLORS[times.length % TEAM_COLORS.length];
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
      color: corLivre(name, state.teams),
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
            <input
              aria-label={`Nome do time ${i + 1}`}
              defaultValue={t.name}
              maxLength={24}
              onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
              onBlur={(e) => {
                const nome = e.target.value.trim();
                if (!nome) e.target.value = t.name;
                else if (nome !== t.name)
                  update((s) => ({ ...s, teams: s.teams.map((x) => (x.id === t.id ? { ...x, name: nome } : x)) }));
              }}
            />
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
  const chave = (k: 'voice' | 'cheia' | 'systemDraw' | 'digitalCards', texto: string) => (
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
        {chave('cheia', 'Cobrir a tela inteira com a pedra que saiu')}
        <label>
          Segundos da pedra em destaque
          <CampoNumero valor={c.bigSec} min={1} max={15} aoMudar={(n) => muda({ bigSec: n })} />
        </label>
      </section>
      {completo && <Rodada state={state} update={update} />}
      {completo && <Equipes state={state} update={update} />}
      {completo && (
        <section className="card">
          <h2>Listas dos jogos</h2>
          {(['sorteio', 'roleta', 'quiz', 'preco', 'caixas'] as const).map((tela) => (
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
      <PainelBackup state={state} update={update} />
      <section className="card">
        <h2>Antes da festa</h2>
        <p className="hint">
          Apaga pedras, pontos, sorteados, quem ganhou e perguntas já usadas nos testes. Guarda times, listas, fotos, sons e ajustes.
        </p>
        <Certeza
          className="btn chip"
          onClick={() => {
            comecarDoZero(update);
            avisar('Tudo zerado. Boa festa!');
          }}
        >
          🧹 Começar a festa do zero
        </Certeza>
      </section>
      <p className="hint">Versão do jogo: {__VERSAO__}</p>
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
        <Nomes texto={raffle.names} />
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
        <ProdutosDaPasta extras={preco.custom} />
        {PRODUTOS.length > 0 && (
          <details>
            <summary>{valores(preco.custom).filter((v) => v.foto).length} produtos com foto (mostra os preços)</summary>
            <p className="hint">
              Toque em um para mostrar na TV. Para trocar o preço, escreva o mesmo nome na lista de cima com o preço novo.
            </p>
            <div className="produtos">
              {valores(preco.custom)
                .filter((v) => v.foto)
                .map((v) => (
                  <button key={v.id} className={preco.used.includes(v.id) ? 'usado' : ''} onClick={() => novoValor(update, v.id)}>
                    <img src={v.foto} alt="" loading="lazy" />
                    {v.texto.slice('Quanto custa: '.length, -1)}
                    <strong>{escrever(v.valor, v.unidade)}</strong>
                  </button>
                ))}
            </div>
          </details>
        )}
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
      return <FotosGuardadas state={state} update={update} />;
    default:
      return null;
  }
}

function ProdutosDaPasta({ extras }: { extras: string }) {
  const prontos = valores(extras);
  const semPreco = PRODUTOS_DA_PASTA.filter((p) => !prontos.some((v) => v.foto === p.foto));
  const ruins = useEstragados(PRODUTOS_DA_PASTA.map((p) => ({ nome: p.nome, url: p.foto })));
  return (
    <InfoDaPasta
      tipo="PRODUTOS"
      n={PRODUTOS_DA_PASTA.length - semPreco.length}
      falhas={[
        ...semPreco.map((p) =>
          p.preco >= 0
            ? `${p.nome}: tem outro com o mesmo nome.`
            : `${p.nome}: falta o preço no nome. Renomeie a foto assim: ${p.nome} - 24,90`,
        ),
        ...ruins,
      ]}
    >
      Cole a foto com o nome e o preço: <strong>Panetone - 24,90.jpg</strong>
    </InfoDaPasta>
  );
}

/** Quantos entram no sorteio, e quem ficaria de fora por ter o nome igual. */
function Nomes({ texto }: { texto: string }) {
  const l = linhas(texto);
  const repetidos = [...new Set(l.filter((n, i) => l.indexOf(n) !== i))];
  if (!l.length) return null;
  return (
    <p className="hint">
      {new Set(l).size} nomes no sorteio.
      {repetidos.length > 0 && (
        <strong> Nome repetido conta uma vez só: {repetidos.join(', ')}. Ponha o sobrenome se forem pessoas diferentes.</strong>
      )}
    </p>
  );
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
      <InfoDosSons />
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

async function telaCheia() {
  try {
    await document.documentElement.requestFullscreen();
    await (screen.orientation as unknown as { lock(o: string): Promise<void> }).lock('landscape');
  } catch {
    if (!document.fullscreenElement) avisar('Este navegador não deixa. Vire o celular de lado.');
  }
}
