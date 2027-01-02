/** O que o jogo achou em cada pasta do pendrive, e o que não entrou. */
import { ReactNode, useEffect, useRef, useState } from 'react';
import { LISTA_LIDA, SONS_DA_PASTA, Tipo, enderecoDaPasta, naoAbrem, pastasDe } from './pasta';

/** Só no jogo aberto do computador ou do pendrive: na internet não há pasta. */
export function InfoDaPasta({
  tipo,
  n,
  children,
  falhas = [],
}: {
  tipo: Tipo;
  /** Quantos entraram no jogo. */
  n: number;
  children: ReactNode;
  falhas?: string[];
}) {
  if (location.protocol !== 'file:') return null;
  const nome = `${tipo} CHÁCARA`;
  if (!LISTA_LIDA) return <p className="hint">📁 Para usar a pasta {nome}, abra o jogo pelo ABRIR-BINGO.</p>;
  const ruins = [...naoAbrem(tipo), ...falhas];
  return (
    <>
      <p>
        📁 <strong>Pasta {nome}: {n || 'nada ainda'}.</strong> {children} Depois feche o jogo e abra de novo pelo
        ABRIR-BINGO.
      </p>
      <p className="hint">{pastasDe(tipo).join(' e ')}</p>
      {ruins.length > 0 && <Falhas lista={ruins} />}
    </>
  );
}

export function Falhas({ lista, dica }: { lista: string[]; dica?: string }) {
  return (
    <div className="faixa falhas" role="alert">
      <p>Não entraram ({lista.length}):</p>
      <ul>
        {lista.map((f, i) => (
          <li key={i}>{f}</li>
        ))}
      </ul>
      {dica && <p>{dica}</p>}
    </div>
  );
}

/** Experimenta abrir cada arquivo, para avisar antes da festa qual veio vazio ou estragado. */
export function useEstragados(arquivos: { nome: string; url: string }[], som = false) {
  const [ruins, setRuins] = useState<string[]>([]);
  const lista = useRef(arquivos);
  useEffect(() => {
    const testes = lista.current.map(({ nome, url }) => {
      const a = som ? new Audio() : new Image();
      if (a instanceof Audio) a.preload = 'metadata';
      a.onerror = () => setRuins((l) => [...l, `${nome}: o arquivo está vazio ou estragado. Copie de novo.`]);
      a.src = url;
      return a;
    });
    return () => {
      setRuins([]);
      testes.forEach((a) => {
        a.onerror = null;
        a.removeAttribute('src');
      });
    };
  }, [som]);
  return ruins;
}

export function InfoDosSons() {
  const ruins = useEstragados(
    SONS_DA_PASTA.map((s) => ({ nome: s.nome, url: enderecoDaPasta(s.id) })),
    true,
  );
  return (
    <InfoDaPasta tipo="SONS" n={SONS_DA_PASTA.length - ruins.length} falhas={ruins}>
      Cole os MP3 nela e eles viram botão na mesa de som.
    </InfoDaPasta>
  );
}
