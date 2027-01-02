import { useCallback, useEffect, useRef, useState } from 'react';
import { GameState, initialState } from './types';

/**
 * Camada de sincronização celular ↔ TV.
 *
 * A UI só conhece esta interface. A implementação padrão abaixo é
 * LOCAL: guarda o estado em `localStorage` e avisa outras abas da
 * mesma máquina via `BroadcastChannel` (+ evento `storage`).
 * Isso funciona para demo/teste com TV e celular simulados em duas
 * abas do mesmo navegador.
 *
 * ⚠️ Para o celular e a TV em APARELHOS DIFERENTES (o uso real,
 * publicado na Vercel), é preciso plugar um backend de tempo real
 * aqui — por exemplo Supabase (tabela + Realtime) ou Firebase
 * (Firestore `onSnapshot`). Basta criar outra implementação de
 * `GameStateStore` que:
 *   1. `getSnapshot()` devolva o último estado conhecido;
 *   2. `subscribe(listener)` chame o listener a cada mudança vinda
 *      do backend (e devolva a função de cancelar a assinatura);
 *   3. `update(updater)` grave o novo estado no backend.
 * Nenhum componente precisa mudar. Veja o README.
 */
export interface GameStateStore {
  getSnapshot(): GameState;
  subscribe(listener: (state: GameState) => void): () => void;
  update(updater: (prev: GameState) => GameState): void;
}

const STORAGE_KEY = 'bingo-na-tv:game-state';
const CHANNEL_NAME = 'bingo-na-tv';

/** Mescla com o padrão para tolerar estados de versões antigas. */
export function normalize(parsed: Partial<GameState>): GameState {
  return {
    ...initialState,
    ...parsed,
    // Sempre 75, como as cartelas: um jogo salvo com 60 ou 90 bolas volta para 75.
    bingo: {
      ...initialState.bingo,
      ...parsed.bingo,
      maxNumber: 75,
      drawn: (parsed.bingo?.drawn ?? []).filter((n) => n <= 75),
    },
    timer: { ...initialState.timer, ...parsed.timer },
    guess: { ...initialState.guess, ...parsed.guess },
    raffle: { ...initialState.raffle, ...parsed.raffle },
    wheel: { ...initialState.wheel, ...parsed.wheel },
    quiz: { ...initialState.quiz, ...parsed.quiz },
    preco: { ...initialState.preco, ...parsed.preco },
    bomba: { ...initialState.bomba, ...parsed.bomba },
    caixas: { ...initialState.caixas, ...parsed.caixas },
    imagem: { ...initialState.imagem, ...parsed.imagem },
    fotos: { ...initialState.fotos, ...parsed.fotos },
    controle: { ...initialState.controle, ...parsed.controle },
    historico: Array.isArray(parsed.historico) ? parsed.historico : [],
    stop: { ...initialState.stop, ...parsed.stop },
    settings: { ...initialState.settings, ...parsed.settings },
    teams: Array.isArray(parsed.teams) ? parsed.teams : initialState.teams,
  };
}

function loadInitial(): GameState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return normalize(JSON.parse(raw) as Partial<GameState>);
  } catch {
    // Estado corrompido ou armazenamento bloqueado: começa do zero.
  }
  return initialState;
}

class LocalStore implements GameStateStore {
  private state: GameState = loadInitial();
  private listeners = new Set<(s: GameState) => void>();
  private channel: BroadcastChannel | null =
    typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(CHANNEL_NAME) : null;

  constructor() {
    this.channel?.addEventListener('message', (ev: MessageEvent<GameState>) => {
      this.state = normalize(ev.data);
      this.emit();
    });
    window.addEventListener('storage', (ev) => {
      if (ev.key === STORAGE_KEY && ev.newValue) {
        try {
          this.state = normalize(JSON.parse(ev.newValue) as Partial<GameState>);
          this.emit();
        } catch {
          /* ignora */
        }
      }
    });
  }

  private emit() {
    this.listeners.forEach((l) => l(this.state));
  }

  getSnapshot(): GameState {
    return this.state;
  }

  subscribe(listener: (state: GameState) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  update(updater: (prev: GameState) => GameState): void {
    this.state = updater(this.state);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      /* armazenamento cheio/indisponível: segue em memória */
    }
    this.channel?.postMessage(this.state);
    this.emit();
  }
}

/**
 * Instância única da loja. Para usar um backend de tempo real,
 * troque esta linha pela sua implementação de `GameStateStore`.
 */
export const store: GameStateStore = new LocalStore();

/** Hook React: lê o estado e devolve um `update` estável. */
export function useGameState(): [GameState, GameStateStore['update']] {
  const [state, setState] = useState<GameState>(() => store.getSnapshot());
  const updateRef = useRef(store.update.bind(store));

  useEffect(() => store.subscribe(setState), []);

  const update = useCallback<GameStateStore['update']>(
    (updater) => updateRef.current(updater),
    [],
  );
  return [state, update];
}
