/** Cartela no celular do convidado: reserva para quando acabarem as físicas. */
import { useEffect, useState } from 'react';
import { LETTER_COLORS } from './state/types';
import { cartela, sorte } from './regras';
import { Certeza } from './comum';

const CHAVE = 'bingo-na-tv:cartelas';
type Guardado = Record<string, number[]>;
const nova = () => String(1000 + sorte(9000));

function ler(): Guardado {
  try {
    const g = JSON.parse(localStorage.getItem(CHAVE) ?? '') as Guardado;
    if (Object.keys(g).length) return g;
  } catch {
    /* primeira vez */
  }
  return { [nova()]: [] };
}

export function CartelaVista({
  num,
  marcados,
  aoTocar,
}: {
  num: number;
  marcados: number[];
  aoTocar?: (n: number) => void;
}) {
  return (
    <div className="cartela">
      {[...'BINGO'].map((l) => (
        <div key={l} className="h" style={{ background: LETTER_COLORS[l] }}>
          {l}
        </div>
      ))}
      {cartela(num)
        .flat()
        .map((n) =>
          n ? (
            <button
              key={n}
              className={marcados.includes(n) ? 'm' : ''}
              aria-pressed={marcados.includes(n)}
              disabled={!aoTocar}
              onClick={() => aoTocar?.(n)}
            >
              {n}
            </button>
          ) : (
            <div key="livre" className="livre">
              Livre
            </div>
          ),
        )}
    </div>
  );
}

const MIMICA =
  'Filme: Titanic|Filme: O Rei Leão|Filme: Esqueceram de Mim|Animal: Girafa|Animal: Pinguim|Animal: Canguru|Animal: Caranguejo|Profissão: Dentista|Profissão: Bombeiro|Profissão: Cabeleireiro|Objeto: Guarda-chuva|Objeto: Liquidificador|Ação: Andar de bicicleta|Ação: Pescar|Ação: Trocar pneu|Ação: Fazer churrasco|Música: Asa Branca|Natal: Papai Noel|Natal: Rena|Festa: Estourar espumante'.split(
    '|',
  );

export function Convidado({ aoSair }: { aoSair: () => void }) {
  const [cartelas, setCartelas] = useState(ler);
  const [palavra, setPalavra] = useState(() => sorte(MIMICA.length));
  const [ver, setVer] = useState(false);
  useEffect(() => {
    try {
      localStorage.setItem(CHAVE, JSON.stringify(cartelas));
    } catch {
      /* segue em memória */
    }
  }, [cartelas]);
  const nums = Object.keys(cartelas);
  return (
    <main className="convidado">
      <h1>Minha cartela</h1>
      <p>Toque nos números que saírem na TV. Fechou? Grite BINGO e fale o número da cartela.</p>
      {nums.map((num) => (
        <section key={num}>
          <p>Cartela número</p>
          <strong className="numero">{num}</strong>
          <CartelaVista
            num={Number(num)}
            marcados={cartelas[num]}
            aoTocar={(n) =>
              setCartelas((c) => ({
                ...c,
                [num]: c[num].includes(n) ? c[num].filter((x) => x !== n) : [...c[num], n],
              }))
            }
          />
        </section>
      ))}
      <div className="row wrap center-row">
        <button
          className="btn chip"
          disabled={nums.length >= 4}
          onClick={() => setCartelas((c) => ({ ...c, [nova()]: [] }))}
        >
          Mais uma cartela
        </button>
        <Certeza
          className="btn chip"
          onClick={() =>
            setCartelas((c) => Object.fromEntries(Object.keys(c).map((k) => [k, []])))
          }
        >
          Limpar marcas
        </Certeza>
      </div>
      <section>
        <h2>Mímica</h2>
        <p>Segure para ver a palavra. Só você vê.</p>
        <button
          className="btn chip palavra"
          onPointerDown={() => setVer(true)}
          onPointerUp={() => setVer(false)}
          onPointerLeave={() => setVer(false)}
          onPointerCancel={() => setVer(false)}
          onContextMenu={(e) => e.preventDefault()}
        >
          {ver ? MIMICA[palavra] : 'Segure aqui'}
        </button>
        <button
          className="btn chip"
          onClick={() => setPalavra((p) => (p + 1 + sorte(MIMICA.length - 1)) % MIMICA.length)}
        >
          Outra palavra
        </button>
      </section>
      <button className="btn chip" onClick={aoSair}>
        Voltar ao início
      </button>
    </main>
  );
}
