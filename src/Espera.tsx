/** Telas de espera e suspense: cobrem a TV entre uma brincadeira e outra. */
import { useEffect, useMemo, useState } from 'react';
import { GameState } from './state/types';
import { Confetti } from './comum';
import { pararSons, tocarEfeito } from './efeitos';
import { useFoto } from './fotos';
import { Entrada } from './Entrada';

export function Espera({ state, aoFechar }: { state: GameState; aoFechar?: () => void }) {
  const { espera } = state;
  if (!espera || state.winner) return null;
  return (
    <div className={'espera tela-' + espera}>
      {espera === 'podio' && <Podio state={state} />}
      {espera === 'contagem' && <Contagem quando={state.settings.countdown} />}
      {espera === 'fotos' && <Carrossel state={state} />}
      {espera === 'suspense' && <Suspense />}
      {espera === 'qr' && <Entrada state={state} />}
      {aoFechar && (
        <button className="btn chip" onClick={aoFechar}>
          {espera === 'suspense' ? '🎉 Revelar' : 'Voltar ao jogo'}
        </button>
      )}
    </div>
  );
}

function Suspense() {
  useEffect(() => {
    tocarEfeito('tambor');
    const id = setInterval(() => tocarEfeito('tambor'), 5600);
    return () => {
      clearInterval(id);
      pararSons();
    };
  }, []);
  return <div className="interrogacao">?</div>;
}

function Podio({ state }: { state: GameState }) {
  const lugares = [...state.teams].sort((a, b) => b.points - a.points);
  // Empate divide o mesmo lugar.
  const lugar = (p: number) => 1 + lugares.filter((t) => t.points > p).length;
  const tres = lugares.slice(0, 3);
  const ordem = tres.length === 3 ? [tres[1], tres[0], tres[2]] : tres;
  return (
    <>
      <Confetti />
      <h1 className="tv-title">🏆 Placar geral</h1>
      <div className="degraus">
        {ordem.map((t) => (
          <div key={t.id}>
            <strong>{t.name}</strong>
            <div className={'degrau d' + lugar(t.points)} style={{ background: t.color }}>
              <span>{['🥇', '🥈', '🥉'][lugar(t.points) - 1]}</span>
              {t.points}
            </div>
          </div>
        ))}
      </div>
      {lugares.length > 3 && (
        <p className="tv-hint">
          {lugares.slice(3).map((t) => `${t.name}: ${t.points}`).join(' · ')}
        </p>
      )}
    </>
  );
}

/** Sem horário nos Ajustes, conta para a próxima meia-noite. */
function Contagem({ quando }: { quando: string }) {
  const alvo = useMemo(() => {
    const t = quando ? new Date(quando).getTime() : NaN;
    return Number.isFinite(t) ? t : new Date().setHours(24, 0, 0, 0);
  }, [quando]);
  const [agora, setAgora] = useState(Date.now());
  const chegou = agora >= alvo;
  useEffect(() => {
    if (chegou) return;
    const id = setInterval(() => setAgora(Date.now()), 200);
    return () => clearInterval(id);
  }, [chegou]);
  const s = Math.max(0, Math.ceil((alvo - agora) / 1000));
  useEffect(() => {
    if (s === 0) tocarEfeito('vitoria');
  }, [s === 0]);
  const d = (n: number) => String(n).padStart(2, '0');
  if (chegou)
    return (
      <>
        <Confetti />
        <h1 className="tv-title">🎆 Chegou a hora! 🎆</h1>
      </>
    );
  return (
    <>
      <h1 className="tv-title">⏳ Contagem regressiva</h1>
      <div className="relogio">
        {s >= 86400 && <small>{Math.floor(s / 86400)}d </small>}
        {d(Math.floor(s / 3600) % 24)}:{d(Math.floor(s / 60) % 60)}:{d(s % 60)}
      </div>
    </>
  );
}

function Carrossel({ state }: { state: GameState }) {
  // Uma foto estragada na pasta não pode deixar a TV preta: sai da roda.
  const [ruins, setRuins] = useState<string[]>([]);
  const fotos = state.imagem.photos.filter((f) => !f.semTv && !ruins.includes(f.id));
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((n) => n + 1), 6000);
    return () => clearInterval(id);
  }, []);
  const f = fotos[i % (fotos.length || 1)];
  const src = useFoto(f?.id);
  const proxima = useFoto(fotos[(i + 1) % (fotos.length || 1)]?.id);
  useEffect(() => {
    if (proxima) new Image().src = proxima;
  }, [proxima]);
  if (!f) return <h1 className="tv-title">📷 As fotos da festa aparecem aqui</h1>;
  return (
    <>
      {src && (
        <img key={i + f.id} className="retrato" src={src} alt="" onError={() => setRuins((l) => [...l, f.id])} />
      )}
      {f.de && <p className="de">📷 {f.de}</p>}
    </>
  );
}
