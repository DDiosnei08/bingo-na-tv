/** Roda de fotos na TV: uma por vez, sem repetir até passar todas. */
import { useEffect, useRef, useState } from 'react';
import { GameState } from './state/types';
import { sorte } from './regras';
import { useFoto } from './fotos';

/** As que já passaram nesta volta. Fica fora da tela: fechar e abrir a roda continua de onde parou. */
let vistas: string[] = [];

function escolher(ids: string[], atual: string, mistura: boolean) {
  let livres = ids.filter((x) => x !== atual && !vistas.includes(x));
  if (!livres.length) {
    vistas = [];
    livres = ids.length > 1 ? ids.filter((x) => x !== atual) : ids;
  }
  return livres[mistura ? sorte(livres.length) : 0] ?? '';
}

/** Palavras que a câmera, o WhatsApp e o Windows põem no nome do arquivo. */
const DE_CAMERA =
  /^(img|dsc|dscn|dcim|pxl|mvimg|image|imagem|foto|photo|picture|screenshot|captura|de|tela|whatsapp|wa|at|às|fb|snapchat|signal|burst|hdr|edited|editada|copia|cópia|collage)$/i;
/** O nome da foto, ou '' se foi a câmera que deu: "IMG-20261224-WA0003" não é legenda. */
export const legenda = (nome: string) =>
  nome
    .split(/[\s_\-.()]+/)
    // "2a72d6e4" é código; "Ana2" e "DSC00012" valem pelas letras.
    .map((x) => (/\d.*\p{L}/u.test(x) ? '' : x.replace(/\d/g, '')))
    .some((x) => x.length > 1 && !DE_CAMERA.test(x))
    ? nome
    : '';

export function Roda({ state, classe = 'retrato' }: { state: GameState; classe?: string }) {
  const { fotoSeg, fotoMistura, fotoNome } = state.settings;
  // Uma foto estragada na pasta não pode deixar a TV preta: sai da roda.
  const [ruins, setRuins] = useState<string[]>([]);
  const fotos = state.imagem.photos.filter((f) => !f.semTv && !ruins.includes(f.id));
  const ids = fotos.map((f) => f.id);
  const lista = useRef(ids);
  lista.current = ids;
  const [vez, setVez] = useState({ n: 0, atual: '', proxima: '' });
  const andar = useRef(() => {});
  andar.current = () => {
    const l = lista.current;
    const atual = l.includes(vez.proxima) && vez.proxima !== vez.atual ? vez.proxima : escolher(l, vez.atual, fotoMistura);
    if (atual) vistas.push(atual);
    setVez({ n: vez.n + 1, atual, proxima: escolher(l, atual, fotoMistura) });
  };
  const some = !ids.includes(vez.atual);
  useEffect(() => {
    if (some && ids.length) andar.current();
  }, [some, ids.length]);
  const seg = Math.min(60, Math.max(3, fotoSeg || 6));
  useEffect(() => {
    const id = setInterval(() => andar.current(), seg * 1000);
    return () => clearInterval(id);
  }, [seg]);
  const f = fotos.find((x) => x.id === vez.atual);
  const src = useFoto(f?.id);
  const proxima = useFoto(vez.proxima || undefined);
  useEffect(() => {
    if (proxima) new Image().src = proxima;
  }, [proxima]);
  if (!f) return null;
  const nome = fotoNome ? legenda(f.nome) : '';
  // "Foto de Ana" com "📷 Ana" embaixo diria a mesma coisa duas vezes.
  const texto = [nome === `Foto de ${f.de}` ? '' : nome, f.de && `📷 ${f.de}`].filter(Boolean).join(' · ');
  return (
    <>
      {src && (
        <img key={vez.n + f.id} className={classe} src={src} alt="" onError={() => setRuins((l) => [...l, f.id])} />
      )}
      {texto && <p className="de">{texto}</p>}
    </>
  );
}
