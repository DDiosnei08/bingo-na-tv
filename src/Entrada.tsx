/** O QR code na TV: cartela, fotos ou os dois. */
import { GameState } from './state/types';
import { linkConvite, linkCartela } from './link';
import { qr } from './qr.js';
import { Qr } from './Qr';
import { MAX_CARTELAS } from './Cartela';

export function Entrada({ state }: { state: GameState }) {
  const { settings, fotos } = state;
  const link = linkConvite(state);
  const m = link ? qr(link) : null;
  const cartelas = settings.digitalCards || !fotos.aberto;
  return (
    <div className="tv-entrar">
      {m && <Qr link={link} />}
      <div>
        <h1>{!fotos.aberto ? 'Entre no bingo!' : cartelas ? 'Cartela e fotos!' : 'Mande sua foto!'}</h1>
        {m ? (
          <ol className="passos">
            <li>Aponte a câmera do celular.</li>
            <li>Abra o link e escreva seu nome.</li>
            {cartelas && <li>Marque os números que saírem. Até {MAX_CARTELAS} cartelas por pessoa.</li>}
            {fotos.aberto && <li>Mande as fotos da festa: elas passam aqui na TV.</li>}
          </ol>
        ) : (
          <p className="tv-hint">
            {link ? 'O link é comprido demais para o QR code.' : 'Cole o link público em Ajustes para o QR code aparecer.'}
          </p>
        )}
        {!fotos.aberto && <p className="link">{linkCartela(settings.link)}</p>}
      </div>
    </div>
  );
}
