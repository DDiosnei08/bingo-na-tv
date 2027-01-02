/** No notebook: o QR code de quem vai comandar. Fica só neste painel, nunca na TV. */
import { GameState } from './state/types';
import { Update } from './acoes';
import { Certeza, avisar } from './comum';
import { novaSala } from './correio';
import { linkControle } from './link';
import { Qr } from './Qr';

export function PainelCelular({
  state,
  update,
  ligado,
  celulares,
}: {
  state: GameState;
  update: Update;
  ligado: boolean;
  celulares: number;
}) {
  const { aberto, sala } = state.controle;
  const mudar = (c: Partial<GameState['controle']>) => update((s) => ({ ...s, controle: { ...s.controle, ...c } }));
  return (
    <section className="card inteira celular">
      <h2>📱 Comandar pelo celular</h2>
      <p>
        {!aberto
          ? 'Desligado. Ligue para marcar as pedras e comandar os jogos andando pela festa.'
          : !ligado
            ? '🟡 Ligando… Precisa de internet neste notebook.'
            : celulares
              ? `🟢 ${celulares} ${celulares === 1 ? 'celular comandando' : 'celulares comandando'}.`
              : '🟢 Pronto. Aponte a câmera do celular para o QR code.'}
      </p>
      {aberto && sala && (
        <div className="celular-qr">
          <Qr link={linkControle(sala)} />
          <ol>
            <li>Aponte a câmera do celular e abra o link.</li>
            <li>O celular mostra os mesmos botões deste painel.</li>
            <li>Deixe este painel aberto: é ele que joga. Se a internet cair, comande por aqui.</li>
          </ol>
        </div>
      )}
      <div className="row wrap">
        <button
          className={'btn' + (aberto ? ' chip' : '')}
          onClick={() => mudar({ aberto: !aberto, sala: sala || novaSala() })}
        >
          {aberto ? 'Desligar' : '▶️ Ligar'}
        </button>
        {aberto && (
          <Certeza
            className="btn chip"
            onClick={() => {
              mudar({ sala: novaSala() });
              avisar('QR novo. Os celulares de antes pararam de comandar.');
            }}
          >
            Trocar o QR
          </Certeza>
        )}
      </div>
      <p className="hint">
        Quem ler este QR code comanda o jogo, então mostre só para quem vai ajudar. Ele é diferente do QR das fotos.
        Times, listas, fotos e ajustes só mudam neste notebook.
      </p>
    </section>
  );
}
