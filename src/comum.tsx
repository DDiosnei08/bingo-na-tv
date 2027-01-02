import { ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { GameState, Screen, colorFor } from './state/types';
import { Update, desmarcar, lerDaCartela, marcar } from './acoes';

export const ABAS: { id: Screen; label: string }[] = [
  { id: 'bingo', label: '🎱 Bingo' },
  { id: 'sorteio', label: '🎁 Sorteio' },
  { id: 'roleta', label: '🎡 Roleta' },
  { id: 'quiz', label: '💰 Milhão' },
  { id: 'musica', label: '🎵 Música' },
  { id: 'preco', label: '🏷️ Preço' },
  { id: 'bomba', label: '💣 Bomba' },
  { id: 'caixas', label: '📦 Caixas' },
  { id: 'imagem', label: '🖼️ Imagem' },
  { id: 'stop', label: '✏️ Stop' },
  { id: 'tempo', label: '⏱️ Tempo' },
  { id: 'placar', label: '🏆 Placar' },
  { id: 'cartelas', label: '🎟️ Entrar' },
];
export const abasDe = (s: GameState) =>
  ABAS.filter((a) => a.id !== 'cartelas' || s.settings.digitalCards);

/* ---------- enfeites ---------- */
export function Bunting() {
  const colors = ['#ff4757', '#f5a623', '#12b886', '#2f7bff', '#9b59d0', '#ff6b9d'];
  return (
    <div className="bunting" aria-hidden>
      {Array.from({ length: 36 }, (_, i) => (
        <span key={i} style={{ borderTopColor: colors[i % colors.length] }} />
      ))}
    </div>
  );
}

export function Confetti() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 80 }, (_, i) => ({
        left: (i * 37) % 100,
        delay: (i % 20) * 0.12,
        color: ['#ff4757', '#f5a623', '#12b886', '#2f7bff', '#ffd93d'][i % 5],
      })),
    [],
  );
  return (
    <div className="confetti" aria-hidden>
      {pieces.map((p, i) => (
        <span
          key={i}
          style={{ left: `${p.left}%`, background: p.color, animationDelay: `${p.delay}s` }}
        />
      ))}
    </div>
  );
}

/** Placar geral, no alto dos jogos que valem ponto. */
export function Times({ state }: { state: GameState }) {
  const resta = useTimerRemaining(state);
  const contando = state.screen !== 'tempo' && state.timer.running && resta > 0;
  if (!state.teams.length && !contando) return null;
  return (
    <div className="times" aria-label="Placar geral">
      {contando && <strong className={'contando' + (resta <= 10 ? ' fim' : '')}>⏱️ {formatTime(resta)}</strong>}
      {state.teams.map((t) => (
        <div key={t.id} style={{ background: t.color }}>
          <span>{t.name}</span>
          <b key={t.points}>{t.points}</b>
        </div>
      ))}
    </div>
  );
}

/* ---------- avisos curtos, só neste aparelho ---------- */
export const avisar = (texto: string) =>
  window.dispatchEvent(new CustomEvent('bingo:aviso', { detail: texto }));

/** Põe um arquivo na pasta Downloads. */
export function baixar(arquivo: Blob, nome: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(arquivo);
  a.download = nome;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
}

export function Avisos() {
  const [texto, setTexto] = useState('');
  useEffect(() => {
    let t = 0;
    const ouvir = (e: Event) => {
      setTexto((e as CustomEvent<string>).detail);
      clearTimeout(t);
      t = window.setTimeout(() => setTexto(''), 3500);
    };
    window.addEventListener('bingo:aviso', ouvir);
    return () => {
      clearTimeout(t);
      window.removeEventListener('bingo:aviso', ouvir);
    };
  }, []);
  return (
    <div className="aviso" role="status" hidden={!texto}>
      {texto}
    </div>
  );
}

/** Botão que apaga coisas: pede um segundo toque (o `confirm()` é bloqueado em alguns sites). */
export function Certeza({
  className = 'btn',
  onClick,
  children,
}: {
  className?: string;
  onClick: () => void;
  children: ReactNode;
}) {
  const [armado, setArmado] = useState(false);
  useEffect(() => {
    if (!armado) return;
    const t = setTimeout(() => setArmado(false), 3500);
    return () => clearTimeout(t);
  }, [armado]);
  return (
    <button
      className={className + (armado ? ' danger armado' : '')}
      onClick={() => {
        setArmado(!armado);
        if (armado) onClick();
      }}
    >
      {armado ? 'Toque de novo para confirmar' : children}
    </button>
  );
}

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

/** Tocar no número: marca. Num que já saiu: pede outro toque para tirar. */
export function useTocarNumero(state: GameState, update: Update) {
  const [armado, setArmado] = useState(0);
  useEffect(() => {
    if (!armado) return;
    const t = setTimeout(() => setArmado(0), 3500);
    return () => clearTimeout(t);
  }, [armado]);
  const tocar = (n: number) => {
    if (state.bingo.checking) return lerDaCartela(update, n);
    if (!state.bingo.drawn.includes(n)) {
      setArmado(0);
      return marcar(update, n);
    }
    if (armado !== n) {
      setArmado(n);
      return avisar(`O ${n} já saiu. Toque de novo para tirar.`);
    }
    setArmado(0);
    desmarcar(update, n);
    avisar(`${n} retirado.`);
  };
  return { armado, tocar };
}

/** Classe e cor de um número do quadro, no jogo e na conferência. */
export function casa(state: GameState, n: number, armado = 0) {
  const { drawn, checking, maxNumber } = state.bingo;
  const saiu = drawn.includes(n);
  if (checking) {
    const lido = checking.includes(n);
    return { classe: lido ? (saiu ? ' ok' : ' nao') : ' apagado', estilo: undefined };
  }
  return {
    classe:
      (saiu ? ' drawn' : '') +
      (n === drawn[drawn.length - 1] ? ' current' : '') +
      (n === armado ? ' armado' : ''),
    estilo: saiu && n !== armado ? { background: colorFor(n, maxNumber) } : undefined,
  };
}

/** `true` por `ms` depois que `id` muda; nunca ao abrir a página. */
export function useAnimando(id: string, ms: number, aoTerminar?: () => void) {
  const anterior = useRef(id);
  const fim = useRef(aoTerminar);
  fim.current = aoTerminar;
  const [feito, setFeito] = useState(id);
  useEffect(() => {
    if (anterior.current === id) return;
    const t = setTimeout(() => {
      anterior.current = id;
      setFeito(id);
      if (id) fim.current?.();
    }, id ? ms : 0);
    return () => clearTimeout(t);
  }, [id, ms]);
  return feito !== id && id !== '';
}

export function useTimerRemaining(state: GameState): number {
  const { timer } = state;
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!timer.running) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(id);
  }, [timer.running, timer.endsAt]);
  if (timer.running && timer.endsAt)
    return Math.max(0, Math.min(timer.endsAt - now, timer.endsAt - Date.now()) / 1000);
  return timer.remainingSec;
}

/** A bomba explode sozinha em cada tela, na hora marcada. */
export function useBomba(endsAt: number | null): 'apagada' | 'acesa' | 'explodiu' {
  const [, refaz] = useState(0);
  useEffect(() => {
    if (!endsAt || endsAt <= Date.now()) return;
    const t = setTimeout(() => refaz((n) => n + 1), endsAt - Date.now() + 20);
    return () => clearTimeout(t);
  }, [endsAt]);
  return !endsAt ? 'apagada' : endsAt > Date.now() ? 'acesa' : 'explodiu';
}

export function formatTime(sec: number): string {
  const s = Math.ceil(sec);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
