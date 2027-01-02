/** Cartela no celular do convidado: reserva para quando acabarem as físicas. */
import { useEffect, useState } from 'react';
import { LETTER_COLORS } from './state/types';
import { cartela, sorte } from './regras';
import { Certeza } from './comum';
import { lerConvite } from './link';
import { MandarFoto } from './MandarFoto';

const CHAVE = 'bingo-na-tv:cartelas';
/** Por pessoa. Quem já tinha mais fica só com as primeiras. */
export const MAX_CARTELAS = 2;
type Guardado = Record<string, number[]>;
const nova = () => String(10000 + sorte(90000));

function ler(): Guardado {
  try {
    const g = JSON.parse(localStorage.getItem(CHAVE) ?? '') as Guardado;
    const minhas = Object.entries(g).slice(0, MAX_CARTELAS);
    if (minhas.length) return Object.fromEntries(minhas);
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

const CHAVE_NOME = 'bingo-na-tv:nome';
function lerNome() {
  try {
    return localStorage.getItem(CHAVE_NOME) ?? '';
  } catch {
    return '';
  }
}

export function Convidado({ aoSair }: { aoSair?: () => void }) {
  const [{ sala, cartela: comCartela }] = useState(lerConvite);
  const [nome, setNome] = useState(lerNome);
  const [digitado, setDigitado] = useState('');
  const [cartelas, setCartelas] = useState(ler);
  useEffect(() => {
    try {
      localStorage.setItem(CHAVE, JSON.stringify(cartelas));
    } catch {
      /* segue em memória */
    }
  }, [cartelas]);
  const nums = Object.keys(cartelas);
  if (!nome)
    return (
      <main className="convidado">
        <h1>{comCartela ? 'Entre no bingo 🎱' : 'Fotos da festa 📷'}</h1>
        <form
          className="card entrar"
          onSubmit={(e) => {
            e.preventDefault();
            const n = digitado.trim();
            if (!n) return;
            try {
              localStorage.setItem(CHAVE_NOME, n);
            } catch {
              /* segue em memória */
            }
            setNome(n);
          }}
        >
          <label>
            Seu nome
            <input value={digitado} maxLength={24} autoComplete="given-name" onChange={(e) => setDigitado(e.target.value)} />
          </label>
          <button className="btn big">{comCartela ? 'Pegar minha cartela' : 'Continuar'}</button>
        </form>
        <p className="hint">
          {sala ? 'O nome aparece junto com as fotos que você mandar.' : 'O nome fica só no seu celular.'}
        </p>
      </main>
    );
  if (!comCartela)
    return (
      <main className="convidado">
        <h1>Oi, {nome}!</h1>
        <MandarFoto sala={sala} nome={nome} />
      </main>
    );
  return (
    <main className="convidado">
      <h1>Cartela de {nome}</h1>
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
        {nums.length < MAX_CARTELAS ? (
          <button
            className="btn chip"
            onClick={() => setCartelas((c) => (Object.keys(c).length < MAX_CARTELAS ? { ...c, [nova()]: [] } : c))}
          >
            Mais uma cartela
          </button>
        ) : (
          <p className="hint">Você já tem {MAX_CARTELAS} cartelas, o máximo por pessoa.</p>
        )}
        <Certeza
          className="btn chip"
          onClick={() =>
            setCartelas((c) => Object.fromEntries(Object.keys(c).map((k) => [k, []])))
          }
        >
          Nova rodada: limpar marcas
        </Certeza>
      </div>
      {sala && <MandarFoto sala={sala} nome={nome} />}
      {aoSair && (
        <button className="btn chip" onClick={aoSair}>
          Voltar ao início
        </button>
      )}
    </main>
  );
}
