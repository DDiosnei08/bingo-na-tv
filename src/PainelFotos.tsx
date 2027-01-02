/** Fotos da festa no controle: receber pelo QR code, aprovar e passar na TV. */
import { useEffect, useRef, useState } from 'react';
import { GameState, Photo, Settings } from './state/types';
import { Update, cobrir, novoId } from './acoes';
import { CampoNumero, Certeza, avisar, baixar } from './comum';
import { Situacao, novaSala, receberFotos } from './correio';
import { apagarFoto, guardarFoto, lerFoto, motivoDe, useFoto } from './fotos';
import { daPasta } from './pasta';
import { Falhas, InfoDaPasta } from './InfoPasta';
import { fazerZip } from './zip';

type P = { state: GameState; update: Update };
const FILA = 80;

/** Fica ligado enquanto o controle estiver aberto. */
export function useReceberFotos({ state, update }: P): Situacao {
  const { aberto, sala } = state.fotos;
  const [situacao, setSituacao] = useState<Situacao>('ligando');
  const atual = useRef(state);
  atual.current = state;
  useEffect(() => {
    if (!aberto || !sala) return;
    setSituacao('ligando');
    return receberFotos(
      sala,
      async (id, de, jpeg) => {
        const s = atual.current;
        if ([...s.fotos.pendentes, ...s.imagem.photos].some((f) => f.id === id)) return true;
        if (s.fotos.pendentes.length >= FILA) return false;
        try {
          await guardarFoto(id, new Blob([jpeg], { type: 'image/jpeg' }));
        } catch (e) {
          avisar(`Foto de ${de || 'alguém'} não entrou: ${motivoDe(e)}`);
          throw e;
        }
        update((x) =>
          x.fotos.pendentes.some((f) => f.id === id)
            ? x
            : { ...x, fotos: { ...x.fotos, pendentes: [...x.fotos.pendentes, { id, de }] } },
        );
        return true;
      },
      setSituacao,
    );
  }, [aberto, sala]);
  return situacao;
}

const mudarFotos = (update: Update, f: (l: Photo[]) => Photo[]) =>
  update((s) => ({ ...s, imagem: { ...s.imagem, photos: f(s.imagem.photos) } }));

function decidir(update: Update, ids: string[], sim: boolean) {
  update((s) => {
    const vez = s.fotos.pendentes.filter((f) => ids.includes(f.id));
    return {
      ...s,
      fotos: { ...s.fotos, pendentes: s.fotos.pendentes.filter((f) => !ids.includes(f.id)) },
      imagem: sim
        ? {
            ...s.imagem,
            photos: [
              ...s.imagem.photos,
              ...vez.map((f) => ({ id: f.id, nome: f.de ? `Foto de ${f.de}` : 'Foto da festa', de: f.de, semJogo: true })),
            ],
          }
        : s.imagem,
    };
  });
  if (!sim) ids.forEach((id) => void apagarFoto(id));
}

/** Baixa um .zip com todas: apagar a pasta do jogo apaga as fotos. */
async function salvarTodas(todas: Photo[]) {
  const fotos = todas.filter((f) => !daPasta(f.id));
  if (!fotos.length) return avisar('Essas fotos já estão salvas na pasta FOTOS CHÁCARA.');
  const arquivos = [];
  for (const [i, f] of fotos.entries()) {
    const url = await lerFoto(f.id);
    if (!url) continue;
    const nome = f.nome.replace(/[^\p{L}\p{N} ._-]/gu, '').trim().slice(0, 60) || 'Foto';
    const dados = new Uint8Array(await (await fetch(url)).arrayBuffer());
    arquivos.push({ nome: `${String(i + 1).padStart(3, '0')} ${nome}.jpg`, dados });
  }
  if (!arquivos.length) return avisar('As fotos não estão neste navegador.');
  baixar(fazerZip(arquivos), 'fotos-da-festa.zip');
  avisar(`${arquivos.length} foto(s) em fotos-da-festa.zip, na pasta Downloads.`);
}

function Miniatura({ id }: { id: string }) {
  const src = useFoto(id);
  const [ruim, setRuim] = useState(false);
  if (ruim) return <span className="sem-foto">❌ Não abre</span>;
  return src ? (
    <img src={src} alt="" loading="lazy" decoding="async" onError={() => setRuim(true)} />
  ) : (
    <span className="sem-foto">…</span>
  );
}

export function PainelFotos({ state, update, situacao }: P & { situacao: Situacao }) {
  const { aberto, sala, pendentes } = state.fotos;
  const passando = state.espera === 'fotos';
  return (
    <>
      <section className="card">
        <h2>📱 Fotos do pessoal pelo QR code</h2>
        <p>
          {aberto
            ? { ligando: '🟡 Ligando… Precisa de internet.', pronto: '🟢 Recebendo fotos.', fora: '🔴 Este navegador não consegue receber.' }[situacao]
            : 'Desligado. Ligue para o pessoal mandar fotos do celular.'}
        </p>
        <div className="row wrap">
          <button
            className={'btn' + (aberto ? ' chip' : '')}
            onClick={() =>
              update((s) => ({ ...s, fotos: { ...s.fotos, aberto: !aberto, sala: s.fotos.sala || novaSala() } }))
            }
          >
            {aberto ? 'Parar de receber' : '▶️ Receber fotos'}
          </button>
          {aberto && (
            <button className="btn" onClick={() => cobrir(update, state.espera === 'qr' ? null : 'qr')}>
              {state.espera === 'qr' ? 'Tirar o QR da TV' : '📱 Mostrar o QR na TV'}
            </button>
          )}
          {sala && aberto && (
            <Certeza
              className="btn chip"
              onClick={() => {
                update((s) => ({ ...s, fotos: { ...s.fotos, sala: novaSala() } }));
                avisar('QR novo. O antigo parou de funcionar.');
              }}
            >
              Trocar o QR
            </Certeza>
          )}
        </div>
        <p className="hint">
          Nada aparece na TV sem você aceitar. As fotos passam cifradas por um serviço público gratuito e ficam só neste
          navegador. Deixe este painel aberto.
        </p>
      </section>

      <section className="card">
        <h2>⏳ Para aprovar ({pendentes.length})</h2>
        {!pendentes.length && <p className="hint">Nenhuma foto esperando.</p>}
        {pendentes.length > 1 && (
          <div className="row wrap">
            <Certeza className="btn chip" onClick={() => decidir(update, pendentes.map((f) => f.id), true)}>
              ✅ Aceitar todas
            </Certeza>
            <Certeza className="btn chip" onClick={() => decidir(update, pendentes.map((f) => f.id), false)}>
              ❌ Recusar todas
            </Certeza>
          </div>
        )}
        <div className="galeria">
          {pendentes.map((f) => (
            <figure key={f.id} className="pendente">
              <Miniatura id={f.id} />
              <figcaption>{f.de || 'Sem nome'}</figcaption>
              <div className="row">
                <button className="btn verde" aria-label={`Aceitar foto de ${f.de}`} onClick={() => decidir(update, [f.id], true)}>
                  Aceitar
                </button>
                <button className="btn danger" aria-label={`Recusar foto de ${f.de}`} onClick={() => decidir(update, [f.id], false)}>
                  Recusar
                </button>
              </div>
            </figure>
          ))}
        </div>
      </section>

      <section className="card inteira">
        <h2>🖼️ Fotos guardadas ({state.imagem.photos.length})</h2>
        <div className="row wrap">
          <button className="btn" onClick={() => cobrir(update, passando ? null : 'fotos')}>
            {passando ? '⏹️ Parar de passar na TV' : '📺 Passar as fotos na TV'}
          </button>
          {state.imagem.photos.length > 0 && (
            <button className="btn chip" onClick={() => void salvarTodas(state.imagem.photos)}>
              💾 Salvar todas no computador
            </button>
          )}
        </div>
        <AjustesDaRoda state={state} update={update} />
        <FotosGuardadas state={state} update={update} />
      </section>
    </>
  );
}

function AjustesDaRoda({ state, update }: P) {
  const c = state.settings;
  const muda = (p: Partial<Settings>) => update((s) => ({ ...s, settings: { ...s.settings, ...p } }));
  return (
    <div className="roda-ajustes">
      <label>
        Segundos em cada foto
        <CampoNumero valor={c.fotoSeg} min={3} max={60} aoMudar={(n) => muda({ fotoSeg: n })} />
      </label>
      <label>
        Passar sozinhas com o jogo parado
        <select value={c.fotoParado} onChange={(e) => muda({ fotoParado: Number(e.target.value) })}>
          <option value={0}>Não</option>
          {[2, 5, 10, 15].map((n) => (
            <option key={n} value={n}>
              Depois de {n} minutos
            </option>
          ))}
        </select>
      </label>
      <label className="chave">
        <input type="checkbox" checked={c.fotoMistura} onChange={(e) => muda({ fotoMistura: e.target.checked })} />
        Embaralhar
      </label>
      <label className="chave">
        <input type="checkbox" checked={c.fotoNome} onChange={(e) => muda({ fotoNome: e.target.checked })} />
        Mostrar o nome da foto
      </label>
      {c.fotoParado > 0 && <p className="hint">Qualquer clique neste painel traz o jogo de volta.</p>}
      {c.fotoNome && (
        <p className="hint">
          O nome é o que está escrito embaixo de cada foto. Nome de câmera, como IMG-2026, não aparece.
        </p>
      )}
    </div>
  );
}

export function FotosGuardadas({ state, update }: P) {
  const { photos } = state.imagem;
  const [ocupado, setOcupado] = useState(false);
  const [falhas, setFalhas] = useState<string[]>([]);
  const receber = async (arquivos: File[]) => {
    if (!arquivos.length) return;
    setOcupado(true);
    const novas: Photo[] = [];
    const ruins: string[] = [];
    for (const a of arquivos) {
      const id = novoId();
      try {
        await guardarFoto(id, a);
        novas.push({ id, nome: a.name.replace(/\.[^.]+$/, '') });
      } catch (e) {
        ruins.push(`${a.name}: ${motivoDe(e)}`);
      }
    }
    setOcupado(false);
    setFalhas(ruins);
    mudarFotos(update, (l) => [...l, ...novas]);
    avisar(
      ruins.length
        ? `${ruins.length} foto(s) não entraram. Veja o motivo embaixo do botão.`
        : `${novas.length} foto(s) guardada(s).`,
    );
  };
  const trocar = (id: string, x: Partial<Photo>) =>
    mudarFotos(update, (l) => l.map((f) => (f.id === id ? { ...f, ...x } : f)));
  return (
    <>
      <label className={'btn chip escolher' + (ocupado ? ' ocupado' : '')}>
        {ocupado ? 'Guardando…' : '➕ Adicionar fotos deste computador'}
        <input
          type="file"
          accept="image/*"
          multiple
          disabled={ocupado}
          aria-label="Escolher fotos"
          onChange={(e) => {
            void receber([...(e.target.files ?? [])]);
            e.target.value = '';
          }}
        />
      </label>
      {falhas.length > 0 && (
        <Falhas lista={falhas} dica="Mais fácil: mande pelo QR code. A foto vem direto do celular, sem copiar." />
      )}
      <InfoDaPasta tipo="FOTOS" n={photos.filter((f) => daPasta(f.id)).length}>
        Cole as fotos nela.
      </InfoDaPasta>
      <p className="hint">O nome é a resposta na Imagem Oculta. Marque onde cada foto aparece.</p>
      <div className="galeria">
        {photos.map((f) => (
          <figure key={f.id}>
            <Miniatura id={f.id} />
            <input
              aria-label="Quem ou o que é"
              value={f.nome}
              onChange={(e) => trocar(f.id, { nome: e.target.value })}
            />
            <label className="chave">
              <input type="checkbox" checked={!f.semTv} onChange={() => trocar(f.id, { semTv: !f.semTv })} />
              Passar na TV
            </label>
            <label className="chave">
              <input type="checkbox" checked={!f.semJogo} onChange={() => trocar(f.id, { semJogo: !f.semJogo })} />
              Imagem Oculta
            </label>
            {daPasta(f.id) ? (
              <p className="hint">📁 Da pasta. Para tirar, apague lá.</p>
            ) : (
              <Certeza
                className="btn chip"
                onClick={() => {
                  void apagarFoto(f.id);
                  update((s) => ({
                    ...s,
                    imagem: {
                      ...s.imagem,
                      photos: s.imagem.photos.filter((x) => x.id !== f.id),
                      ...(s.imagem.current === f.id ? { current: '', step: 0 } : {}),
                    },
                  }));
                }}
              >
                Apagar
              </Certeza>
            )}
          </figure>
        ))}
      </div>
    </>
  );
}
