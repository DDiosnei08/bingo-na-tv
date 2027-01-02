/** No celular do convidado: escolher e mandar fotos para a TV. */
import { useRef, useState } from 'react';
import { mandarFoto } from './correio';
import { motivoDe, reduzir } from './fotos';

type Envio = { id: number; arquivo: File; fase: 'espera' | 'indo' | 'chegou' | 'cheia' | 'falhou' | 'formato'; motivo?: string };
const TEXTO: Record<Envio['fase'], string> = {
  espera: '⏳ Na fila',
  indo: '📤 Enviando…',
  chegou: '✅ Chegou! Aparece na TV depois de aprovada.',
  cheia: '😅 Tem muita foto na fila. Tente mais tarde.',
  falhou: '❌ Não chegou. Confira a internet e tente de novo.',
  formato: '❌ Não foi:',
};

export function MandarFoto({ sala, nome }: { sala: string; nome: string }) {
  const [envios, setEnvios] = useState<Envio[]>([]);
  const fila = useRef<Envio[]>([]);
  const ocupado = useRef(false);
  const seq = useRef(0);
  const fase = (id: number, f: Envio['fase'], motivo?: string) =>
    setEnvios((l) => l.map((e) => (e.id === id ? { ...e, fase: f, motivo } : e)));

  const andar = async () => {
    if (ocupado.current) return;
    ocupado.current = true;
    for (let e = fila.current.shift(); e; e = fila.current.shift()) {
      fase(e.id, 'indo');
      let jpeg: ArrayBuffer;
      try {
        jpeg = await reduzir(e.arquivo);
      } catch (erro) {
        fase(e.id, 'formato', motivoDe(erro));
        continue;
      }
      try {
        fase(e.id, (await mandarFoto(sala, nome, jpeg)) ? 'chegou' : 'cheia');
      } catch {
        fase(e.id, 'falhou');
      }
    }
    ocupado.current = false;
  };
  const por = (novos: Envio[]) => {
    fila.current.push(...novos);
    void andar();
  };

  return (
    <section className="card mandar">
      <h2>📷 Mande fotos para a TV</h2>
      <label className="btn big">
        Escolher ou tirar foto
        <input
          type="file"
          accept="image/*"
          multiple
          aria-label="Escolher fotos para mandar"
          onChange={(e) => {
            const novos = [...(e.target.files ?? [])]
              .slice(0, 10)
              .map((arquivo): Envio => ({ id: ++seq.current, arquivo, fase: 'espera' }));
            e.target.value = '';
            setEnvios((l) => [...novos, ...l]);
            por(novos);
          }}
        />
      </label>
      {envios.map((e) => (
        <p key={e.id} className="envio">
          {TEXTO[e.fase]} {e.motivo}
          {(e.fase === 'falhou' || e.fase === 'cheia') && (
            <button
              className="btn chip"
              onClick={() => {
                fase(e.id, 'espera');
                por([e]);
              }}
            >
              Tentar de novo
            </button>
          )}
        </p>
      ))}
      <p className="hint">
        Seu nome vai junto. A foto viaja protegida e só entra na TV se quem comanda aprovar. Mantenha esta página
        aberta até aparecer "Chegou".
      </p>
    </section>
  );
}
