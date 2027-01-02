/** Salvar tudo em um arquivo e trazer de volta. */
import { useState } from 'react';
import { GameState } from './state/types';
import { Update } from './acoes';
import { Certeza, avisar, baixar } from './comum';
import { Backup, abrirBackup, fazerBackup, trazerBackup } from './backup';
import { daPasta } from './pasta';
import { linhas } from './regras';

const conta = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

export function PainelBackup({ state, update }: { state: GameState; update: Update }) {
  const [ocupado, setOcupado] = useState('');
  const [erro, setErro] = useState('');
  const [aberto, setAberto] = useState<Backup>();
  const fazer = async (texto: string, f: () => Promise<void>) => {
    setOcupado(texto);
    setErro('');
    try {
      await f();
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não deu certo. Tente de novo.');
    }
    setOcupado('');
  };
  const salvar = () =>
    fazer('Salvando…', async () => {
      const { arquivo, faltou, itens } = await fazerBackup(state);
      const d = new Date();
      const dois = (n: number) => String(n).padStart(2, '0');
      const nome = `backup-do-bingo-${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}-${dois(d.getHours())}h${dois(d.getMinutes())}.bingo`;
      baixar(arquivo, nome);
      avisar(`Backup na pasta Downloads, com ${conta(itens, 'foto ou som', 'fotos e sons')}. Copie para o pendrive.`);
      if (faltou) setErro(`${conta(faltou, 'foto ou som não está', 'fotos ou sons não estão')} neste navegador e não entrou no backup.`);
    });
  const e = aberto?.estado;
  const fotos = e?.imagem.photos.filter((f) => !daPasta(f.id)).length ?? 0;
  return (
    <section className="card">
      <h2>💾 Backup</h2>
      <p className="hint">
        Guarda em um arquivo os times, nomes, preços, ajustes, ganhadores, fotos e sons. As pastas do pendrive
        (FOTOS, PRODUTOS e SONS CHÁCARA) não entram: elas já são arquivos.
      </p>
      <div className="row wrap">
        <button className="btn" disabled={!!ocupado} onClick={() => void salvar()}>
          {ocupado || '💾 Salvar backup'}
        </button>
        <label className="btn chip">
          📂 Abrir um backup
          <input
            type="file"
            accept=".bingo"
            disabled={!!ocupado}
            aria-label="Abrir um backup"
            onChange={(ev) => {
              const arquivo = ev.target.files?.[0];
              ev.target.value = '';
              setAberto(undefined);
              if (arquivo) void fazer('Conferindo…', async () => setAberto(await abrirBackup(arquivo)));
            }}
          />
        </label>
      </div>
      {erro && (
        <p className="faixa" role="alert">
          {erro}
        </p>
      )}
      {aberto && e && (
        <div className="faixa-boa">
          <p>
            <strong>
              Backup de{' '}
              {new Date(aberto.quando).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}
            </strong>{' '}
            com {conta(e.teams.length, 'time', 'times')}, {conta(linhas(e.raffle.names).length, 'nome', 'nomes')} no
            sorteio, {conta(fotos, 'foto', 'fotos')}, {conta(e.sons.length, 'som', 'sons')} e{' '}
            {conta(e.historico.length, 'ganhador', 'ganhadores')}. O arquivo está inteiro.
          </p>
          <p className="hint">
            Placar, listas e ajustes voltam a ser os do backup. As fotos e os sons que só existem aqui continuam.
          </p>
          <div className="row wrap">
            <Certeza
              className="btn verde"
              onClick={() =>
                void fazer('Trazendo…', async () => {
                  await trazerBackup(aberto, update);
                  setAberto(undefined);
                  avisar('Pronto, tudo de volta!');
                })
              }
            >
              Trazer tudo de volta
            </Certeza>
            <button className="btn chip" onClick={() => setAberto(undefined)}>
              Cancelar
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
