/** O que a TV mostra no Show do Milhão, Preço Certo, Bomba, Caixas e Imagem Oculta. */
import { useEffect, useRef, useState } from 'react';
import { GameState } from './state/types';
import { Confetti, useAnimando, useBomba } from './comum';
import {
  PASSOS,
  PREMIOS,
  VALE,
  escrever,
  falaCaixa,
  garantido,
  imagemAtual,
  maisPerto,
  perguntaAtual,
  valorAtual,
} from './jogos';
import { GIRO, LETRAS, abrirCaixa, escolher } from './jogos';
import { Update } from './acoes';
import { buzina, explosao, tique } from './efeitos';
import { falar, fanfarra } from './som';
import { lerFoto } from './fotos';

type P = { state: GameState; update?: Update };
const time = (s: GameState, id: string) => s.teams.find((t) => t.id === id);

function Contagem({ ate }: { ate: number }) {
  const [agora, setAgora] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setAgora(Date.now()), 250);
    return () => clearInterval(id);
  }, []);
  const s = Math.min(30, Math.max(0, Math.ceil((ate - agora) / 1000)));
  return <p className="tema">🎓 Universitários: {s ? `${s} segundos` : 'tempo esgotado!'}</p>;
}

export function TvQuiz({ state, update }: P) {
  const p = perguntaAtual(state);
  const { quiz } = state;
  const t = time(state, quiz.team);
  if (!p)
    return (
      <div className="tv-center">
        <h1 className="tv-title">💰 Show do Milhão</h1>
        <ol className="passos">
          <li>Um time joga por vez: 10 perguntas, cada vez mais difíceis.</li>
          <li>Ajudas: 3 pulos, universitários e cartas.</li>
          <li>Pode parar e levar os pontos. Se errar, leva só a metade.</li>
        </ol>
      </div>
    );
  if (['errou', 'parou', 'milhao'].includes(quiz.phase))
    return (
      <div className="tv-center">
        {quiz.phase !== 'errou' && <Confetti />}
        <h1 className="tv-title">
          {quiz.phase === 'errou' ? '😢 Que pena!' : quiz.phase === 'parou' ? '🤝 Parou!' : '💰 PRÊMIO MÁXIMO!'}
        </h1>
        {quiz.phase === 'errou' && (
          <p className="tv-hint">
            Resposta certa: {'ABCD'[p.certa]}. {p.opcoes[p.certa]}
          </p>
        )}
        <div className="tv-song">
          {t?.name ?? 'O time'} leva {quiz.won} pontos
        </div>
      </div>
    );
  const certa = quiz.phase === 'certa';
  return (
    <div className="tv-center milhao">
      <div className="escada" aria-label={`Pergunta ${quiz.level} de 10`}>
        {PREMIOS.map((v, i) => (
          <span key={v} className={i + 1 === quiz.level ? 'agora' : i + 1 < quiz.level ? 'ja' : ''}>
            {v}
          </span>
        ))}
      </div>
      {quiz.helpEnds ? (
        <Contagem ate={quiz.helpEnds} />
      ) : (
        <p className="tema">
          {t?.name && `Time ${t.name} · `}vale {PREMIOS[quiz.level - 1]} · garantido {garantido(state)}
        </p>
      )}
      <h1 className="tv-pergunta">{p.texto}</h1>
      <div className={'opcoes' + (certa ? ' reveladas' : '')}>
        {p.opcoes.map((o, k) => (
          <button
            key={k}
            disabled={!update || certa || quiz.out.includes(k)}
            className={
              (certa && k === p.certa ? 'certa' : '') +
              (quiz.choice === k ? ' escolhida' : '') +
              (quiz.out.includes(k) ? ' fora' : '')
            }
            onClick={() => update && escolher(update, k)}
          >
            {'ABCD'[k]}. {o}
          </button>
        ))}
      </div>
    </div>
  );
}

export function TvPreco({ state }: P) {
  const v = valorAtual(state);
  const { guesses, revealed } = state.preco;
  if (!v)
    return (
      <div className="tv-center">
        <h1 className="tv-title">🏷️ Preço Certo</h1>
        <ol className="passos">
          <li>Cada time dá um palpite.</li>
          <li>Quem chegar mais perto ganha 10 pontos.</li>
          <li>Empatou? Os dois ganham.</li>
        </ol>
      </div>
    );
  const perto = revealed ? maisPerto(state) : [];
  return (
    <div className={'tv-center' + (v.foto ? ' com-foto' : '')}>
      {perto.length > 0 && <Confetti />}
      <FotoDoProduto key={v.id} foto={v.foto} emoji={v.emoji} />
      <h1 className="tv-pergunta">{v.texto}</h1>
      {revealed && <div className="valor">{escrever(v.valor, v.unidade)}</div>}
      <div className="palpites">
        {state.teams
          .filter((t) => guesses[t.id] !== undefined)
          .map((t) => (
            <div key={t.id} className={perto.includes(t.id) ? 'perto' : ''} style={{ background: t.color }}>
              {t.name}: {escrever(guesses[t.id], v.unidade)} {perto.includes(t.id) && '🎉'}
            </div>
          ))}
      </div>
    </div>
  );
}

/** Foto que não abre vira o desenho: a pergunta continua valendo. */
function FotoDoProduto({ foto, emoji }: { foto?: string; emoji: string }) {
  const [ruim, setRuim] = useState(false);
  return foto && !ruim ? (
    <img className="foto-produto" src={foto} alt="" onError={() => setRuim(true)} />
  ) : (
    <div className="emojao">{emoji}</div>
  );
}

export function TvBomba({ state }: P) {
  const { theme, endsAt } = state.bomba;
  const fase = useBomba(endsAt);
  const antes = useRef(fase);
  const voz = useRef(state.settings.voice);
  voz.current = state.settings.voice;
  useEffect(() => {
    const estava = antes.current;
    antes.current = fase;
    if (fase === 'acesa') {
      let i = 0;
      const id = setInterval(() => tique(i++), 500);
      return () => clearInterval(id);
    }
    if (fase !== 'explodiu' || estava !== 'acesa') return;
    explosao();
    const id = setTimeout(() => voz.current && void falar(['explodiu']), 1300);
    return () => clearTimeout(id);
  }, [fase]);
  if (fase === 'apagada')
    return (
      <div className="tv-center">
        <div className="emojao">💣</div>
        <h1 className="tv-title">Bomba Relógio</h1>
        <ol className="passos">
          <li>Sai um tema. Fale uma palavra e passe a vez.</li>
          <li>Não vale repetir nem demorar.</li>
          <li>Explodiu na sua vez? Paga uma prenda!</li>
        </ol>
      </div>
    );
  return (
    <div className={'tv-center bomba ' + fase}>
      <div className="emojao">{fase === 'acesa' ? '💣' : '💥'}</div>
      <h1 className="tv-title">{fase === 'acesa' ? theme : 'EXPLODIU!'}</h1>
      {fase === 'explodiu' && <p className="tv-hint">Quem estava falando paga uma prenda!</p>}
    </div>
  );
}

export function TvCaixas({ state, update }: P) {
  const { items, open, id } = state.caixas;
  const ultima = open[open.length - 1];
  const abrindo = useAnimando(id, 2600, () => {
    fanfarra();
    if (state.settings.voice) void falar([falaCaixa(items[ultima])]);
  });
  if (!items.length)
    return (
      <div className="tv-center">
        <h1 className="tv-title">📦 Caixas Misteriosas</h1>
        <p className="tv-hint">Uma pessoa escolhe um número. O que tem dentro?</p>
      </div>
    );
  return (
    <div className="tv-center">
      <h1 className="tv-pergunta">
        {abrindo ? 'Abrindo…' : ultima === undefined ? 'Escolha uma caixa!' : items[ultima]}
      </h1>
      <div className="caixas">
        {items.map((t, i) => {
          const aberta = open.includes(i) && !(abrindo && i === ultima);
          return (
            <button
              key={i}
              disabled={!update || open.includes(i) || abrindo}
              className={(aberta ? 'aberta' : '') + (abrindo && i === ultima ? ' abrindo' : '')}
              onClick={() => update && abrirCaixa(update, i)}
            >
              <span>{aberta ? t.split(' ')[0] : '🎁'}</span>
              {i + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function TvImagem({ state }: P) {
  const { step } = state.imagem;
  const f = imagemAtual(state);
  const tela = useRef<HTMLCanvasElement>(null);
  const [falta, setFalta] = useState(false);
  const id = f?.id;
  const emoji = f && 'emoji' in f ? String(f.emoji) : '';
  useEffect(() => {
    let vale = true;
    const c = tela.current;
    if (!c || !id) return;
    const pintar = (origem: CanvasImageSource, w: number, h: number) => {
      const passo = PASSOS[step];
      c.width = w;
      c.height = h;
      const x = c.getContext('2d')!;
      if (!passo) return x.drawImage(origem, 0, 0, w, h);
      const m = document.createElement('canvas');
      m.width = passo;
      m.height = Math.max(1, Math.round((passo * h) / w));
      m.getContext('2d')!.drawImage(origem, 0, 0, m.width, m.height);
      x.imageSmoothingEnabled = false;
      x.drawImage(m, 0, 0, w, h);
    };
    setFalta(false);
    if (emoji) {
      const e = document.createElement('canvas');
      e.width = e.height = 480;
      const x = e.getContext('2d')!;
      x.fillStyle = '#fff8e7';
      x.fillRect(0, 0, 480, 480);
      x.font = '360px "Segoe UI Emoji", "Noto Color Emoji", "Apple Color Emoji", sans-serif';
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillText(emoji, 240, 260);
      pintar(e, 480, 480);
    } else {
      void lerFoto(id).then((src) => {
        if (!vale) return;
        if (!src) return setFalta(true);
        const img = new Image();
        img.onload = () => vale && pintar(img, img.naturalWidth, img.naturalHeight);
        img.onerror = () => vale && setFalta(true);
        img.src = src;
      });
    }
    return () => {
      vale = false;
    };
  }, [id, emoji, step]);
  if (!f)
    return (
      <div className="tv-center">
        <h1 className="tv-title">🖼️ Imagem Oculta</h1>
        <p className="tv-hint">Quem ou o que é? Quanto antes acertar, mais pontos!</p>
      </div>
    );
  return (
    <div className="tv-center">
      {step === 5 && <Confetti />}
      <canvas ref={tela} className="oculta" role="img" aria-label="Imagem escondida" />
      {falta && <p className="tv-hint">Esta foto não abriu. Escolha outra.</p>}
      <h1 className="tv-pergunta">{step === 5 ? f.nome : `Vale ${VALE[step]} pontos`}</h1>
    </div>
  );
}

export function TvStop({ state }: P) {
  const { letter, endsAt, total, id } = state.stop;
  const voz = useRef(state.settings.voice);
  voz.current = state.settings.voice;
  const girando = useAnimando(id, GIRO, () => voz.current && void falar([`s${letter}|Letra ${letter}!`]));
  const fase = useBomba(endsAt);
  const antes = useRef(fase);
  const [agora, setAgora] = useState(Date.now());
  useEffect(() => {
    const estava = antes.current;
    antes.current = fase;
    if (fase === 'acesa') {
      const t = setInterval(() => setAgora(Date.now()), girando ? 80 : 200);
      return () => clearInterval(t);
    }
    if (fase !== 'explodiu' || estava !== 'acesa') return;
    buzina();
    const t = setTimeout(() => voz.current && void falar(['larga']), 1300);
    return () => clearTimeout(t);
  }, [fase, girando]);
  if (!letter || !endsAt)
    return (
      <div className="tv-center">
        <h1 className="tv-title">✏️ Stop!</h1>
        <ol className="passos">
          <li>Papel e caneta na mão.</li>
          <li>Escreva: nome, animal, fruta, cidade, cor e objeto.</li>
          <li>Buzinou? Larga a caneta!</li>
        </ol>
      </div>
    );
  const s = Math.min(total, Math.max(0, Math.ceil((endsAt - agora) / 1000)));
  return (
    <div className={'tv-center stop' + (fase === 'explodiu' ? ' acabou' : '')}>
      <div className="letra">{girando ? LETRAS[Math.floor(agora / 80) % LETRAS.length] : letter}</div>
      <p className="tv-title">
        {girando ? 'Sorteando…' : fase === 'explodiu' ? 'STOP! Larga a caneta!' : `${s} segundos`}
      </p>
      <p className="tv-hint">Nome · Animal · Fruta · Cidade · Cor · Objeto</p>
    </div>
  );
}
