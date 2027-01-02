/**
 * Comandar pelo celular. O notebook é quem joga: o celular mostra uma cópia do jogo e
 * pede cada ação pelo nome (`marcar`, 12). Assim o sorteio, o relógio e o placar são um
 * só, e perder o celular não perde a festa.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { GameState } from './state/types';
import { store } from './state/store';
import { Update, executar, novoId } from './acoes';
import { avisar } from './comum';
import { PRODUTOS } from './conteudo';
import { EXTRAS } from './extras';
import { SONS_DA_PASTA } from './pasta';
import { Linha, abrirLinha } from './linha';
import type { Tv } from './presenca';

/** Nomes que só existem no pendrive: o celular precisa deles para mostrar os botões. */
interface Catalogo {
  sonsDeTv: { id: string; nome: string; grupo: string }[];
  sonsDaPasta: { id: string; nome: string; grupo: string }[];
  produtos: Omit<(typeof PRODUTOS)[number], 'foto'>[];
}
interface Pedido {
  n: number;
  nome: string;
  args: unknown[];
}
interface DoNotebook {
  /** Hora do notebook, sempre crescente: mensagem velha repetida por alguém é ignorada. */
  t: number;
  /** Muda quando o painel é reaberto, na hora `desde`. */
  sessao: string;
  desde: number;
  estado: GameState;
  /** Último pedido feito de cada celular. */
  feito: Record<string, number>;
  tv: Tv;
  catalogo?: Catalogo;
}
interface DoCelular {
  c: string;
  sessao: string;
  pedidos: Pedido[];
  catalogo?: boolean;
}

/* ---------- no notebook ---------- */
/** Sem as chaves, as fotos e o que o celular não mostra: a mensagem fica pequena. */
function resumir(s: GameState): GameState {
  return {
    ...s,
    historico: [],
    controle: { sala: '', aberto: true },
    fotos: { sala: '', aberto: s.fotos.aberto, pendentes: s.fotos.pendentes.map(({ id }) => ({ id, de: '' })) },
    imagem: {
      ...s.imagem,
      photos: s.imagem.photos
        .filter((f) => !f.semJogo || f.id === s.imagem.current)
        .map(({ id, nome }) => ({ id, nome })),
    },
  };
}
const catalogo = (): Catalogo => ({
  sonsDeTv: EXTRAS.sons.map(({ id, nome, grupo }) => ({ id, nome, grupo })),
  sonsDaPasta: SONS_DA_PASTA,
  produtos: PRODUTOS.map(({ foto: _, ...p }) => p),
});
/** Quanto tempo sem notícia até o outro lado ser dado como fora. */
const SUMIU = 25_000;

/** No painel do notebook: atende os celulares. Devolve quantos estão comandando. */
export function useAtenderCelular(state: GameState, update: Update, tv: Tv) {
  const { aberto, sala } = state.controle;
  const [ligado, setLigado] = useState(false);
  const [celulares, setCelulares] = useState(0);
  const tvAgora = useRef(tv);
  tvAgora.current = tv;
  const mandar = useRef<(() => void) | undefined>(undefined);

  useEffect(() => {
    if (!aberto || !sala) return;
    const sessao = novoId();
    const desde = Date.now();
    const quem = new Map<string, { feito: number; visto: number }>();
    let ultimoT = 0;
    let espera = 0;
    let querCatalogo = false;
    const ativos = () => [...quem.values()].filter((x) => Date.now() - x.visto < SUMIU).length;
    let foi: unknown[] = [];
    // O estado vem da loja, e não do React: a resposta já leva o que o pedido mudou.
    const enviar = (resposta: boolean) => {
      const estado = store.getSnapshot();
      if (!ativos() || (!resposta && foi[0] === estado && foi[1] === tvAgora.current)) return;
      foi = [estado, tvAgora.current];
      ultimoT = Math.max(ultimoT + 1, Date.now());
      linha.mandar({
        t: ultimoT,
        sessao,
        desde,
        estado: resumir(estado),
        feito: Object.fromEntries([...quem].map(([k, v]) => [k, v.feito])),
        tv: tvAgora.current,
        catalogo: querCatalogo ? catalogo() : undefined,
      } satisfies DoNotebook);
      querCatalogo = false;
    };
    // Junta mudanças quase simultâneas do painel em uma mensagem só.
    const logo = () => {
      clearTimeout(espera);
      espera = window.setTimeout(enviar, 40, false);
    };
    const linha: Linha = abrirLinha(
      sala,
      'n',
      (bruto) => {
        const m = bruto as DoCelular;
        if (typeof m.c !== 'string' || !Array.isArray(m.pedidos)) return;
        if (!quem.has(m.c) && quem.size >= 30) {
          const [velho] = [...quem].sort(([, a], [, b]) => a.visto - b.visto)[0];
          quem.delete(velho);
        }
        const q = quem.get(m.c) ?? { feito: 0, visto: 0 };
        q.visto = Date.now();
        quem.set(m.c, q);
        setCelulares(ativos());
        if (m.catalogo) querCatalogo = true;
        // Só o próximo da fila: pedido repetido ou gravado por outra pessoa não vale de novo.
        if (m.sessao === sessao)
          for (const p of m.pedidos)
            if (p.n === q.feito + 1 && Array.isArray(p.args)) {
              q.feito = p.n;
              try {
                executar(update, p.nome, p.args);
              } catch {
                /* pedido sem sentido: segue o jogo */
              }
            }
        // Na hora: com a janela escondida, o navegador atrasa os temporizadores.
        enviar(true);
      },
      setLigado,
    );
    mandar.current = logo;
    const id = setInterval(() => setCelulares(ativos()), 5000);
    return () => {
      mandar.current = undefined;
      clearInterval(id);
      clearTimeout(espera);
      linha.fechar();
      setLigado(false);
      setCelulares(0);
    };
  }, [aberto, sala, update]);

  useEffect(() => mandar.current?.(), [state, tv]);
  return { ligado, celulares };
}

/* ---------- no celular ---------- */
/** Aparecem na hora, sem esperar o notebook. As que sorteiam não: só ele sabe o que saiu. */
const NA_HORA = new Set(['marcar', 'desmarcar', 'pontuar', 'lerDaCartela', 'irPara']);
function adiantar(s: GameState, p: Pedido) {
  let r = s;
  if (NA_HORA.has(p.nome)) executar((f) => void (r = f(r)), p.nome, p.args);
  return r;
}
/** O relógio do celular pode estar adiantado ou atrasado em relação ao do notebook. */
function acertarHora(s: GameState, dif: number): GameState {
  const h = (t: number | null) => t && t + dif;
  return {
    ...s,
    timer: { ...s.timer, endsAt: h(s.timer.endsAt) },
    bomba: { ...s.bomba, endsAt: h(s.bomba.endsAt) },
    stop: { ...s.stop, endsAt: h(s.stop.endsAt) },
    quiz: { ...s.quiz, helpEnds: h(s.quiz.helpEnds) },
  };
}
function guardarCatalogo(c: Catalogo) {
  EXTRAS.sons.splice(0, Infinity, ...c.sonsDeTv.map((s) => ({ ...s, dados: '' })));
  SONS_DA_PASTA.splice(0, Infinity, ...c.sonsDaPasta);
  // A foto não vem; o que importa aqui é o nome e o preço.
  PRODUTOS.splice(0, Infinity, ...c.produtos);
}

export type Conexao = 'ligando' | 'procurando' | 'pronto' | 'sumiu';
export function useNotebook(sala: string) {
  const [visao, setVisao] = useState<{ estado: GameState; tv: Tv }>();
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [conexao, setConexao] = useState<Conexao>('ligando');
  const pedir = useRef<(nome: string, args: unknown[]) => void>(() => {});

  useEffect(() => {
    let c = novoId();
    let sessao = '';
    let desde = 0;
    let seq = 0;
    let fila: (Pedido & { desde: number })[] = [];
    let ultimoT = 0;
    let visto = 0;
    let dif = Infinity;
    let ligado = false;
    let temCatalogo = false;
    const mostrar = () => setPedidos([...fila]);
    const situar = () =>
      setConexao(
        !ligado ? (visto ? 'sumiu' : 'ligando') : !visto ? 'procurando' : Date.now() - visto > SUMIU / 2 ? 'sumiu' : 'pronto',
      );
    const falar = () =>
      linha.mandar({
        c,
        sessao,
        pedidos: fila.map(({ n, nome, args }) => ({ n, nome, args })),
        catalogo: !temCatalogo,
      } satisfies DoCelular);
    /** Número novo: pedido velho que ainda esteja no caminho não entra mais na fila. */
    const desistir = (texto: string) => {
      c = novoId();
      seq = 0;
      if (fila.length) avisar(texto);
      fila = [];
      mostrar();
    };
    const linha: Linha = abrirLinha(
      sala,
      'c',
      (bruto) => {
        const m = bruto as DoNotebook;
        if (!(m.t > ultimoT)) return;
        // Dois painéis abertos no notebook: fica com o mais novo enquanto ele responder.
        if (m.sessao !== sessao && m.desde < desde && Date.now() - visto < SUMIU / 2) return;
        if (m.sessao !== sessao) {
          if (sessao) desistir('O painel do notebook foi reaberto. Confira o último toque.');
          sessao = m.sessao;
          desde = m.desde;
        }
        ultimoT = m.t;
        visto = Date.now();
        dif = Math.min(dif, visto - m.t);
        if (m.catalogo) {
          guardarCatalogo(m.catalogo);
          temCatalogo = true;
        }
        const feito = m.feito[c] ?? 0;
        fila = fila.filter((p) => p.n > feito);
        mostrar();
        setVisao({ estado: acertarHora(m.estado, dif), tv: m.tv });
        situar();
      },
      (sim) => {
        const voltou = sim && !ligado;
        ligado = sim;
        if (voltou) falar();
        situar();
      },
    );
    pedir.current = (nome, args) => {
      if (!sessao || !ligado || Date.now() - visto > SUMIU) return avisar('Sem contato com o notebook. Não foi.');
      fila.push({ n: ++seq, nome, args, desde: Date.now() });
      mostrar();
      falar();
    };
    // Sem resposta, pede de novo; depois de 12 s desiste, para não marcar pedra fora de hora.
    const insistir = setInterval(() => {
      if (!fila.length) return;
      if (Date.now() - fila[0].desde > 12_000) desistir('O notebook não respondeu. Confira na TV e toque de novo.');
      else falar();
    }, 1500);
    const sinal = setInterval(() => {
      falar();
      situar();
    }, 6000);
    const acordou = () => {
      if (document.visibilityState !== 'visible') return;
      navigator.wakeLock?.request('screen').catch(() => {});
      if (visto && Date.now() - visto > 8000) linha.religar();
      else falar();
    };
    acordou();
    document.addEventListener('visibilitychange', acordou);
    window.addEventListener('online', linha.religar);
    return () => {
      clearInterval(insistir);
      clearInterval(sinal);
      document.removeEventListener('visibilitychange', acordou);
      window.removeEventListener('online', linha.religar);
      linha.fechar();
    };
  }, [sala]);

  const update = useMemo<Update>(
    () =>
      Object.assign(() => avisar('Isso só dá para mudar no notebook.'), {
        remoto: (nome: string, args: unknown[]) => pedir.current(nome, args),
      }),
    [],
  );
  const state = useMemo(() => visao && pedidos.reduce(adiantar, visao.estado), [visao, pedidos]);
  return { state, tv: visao?.tv ?? 'esperando', update, conexao, esperando: pedidos.length > 0 };
}
