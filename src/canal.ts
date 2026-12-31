/** MQTT 3.1.1 mínimo por WebSocket: só o que as fotos precisam (QoS 0). */
const txt = new TextEncoder();
const de = new TextDecoder();

const campo = (b: Uint8Array) => [b.length >> 8, b.length & 255, ...b];
function pacote(tipo: number, corpo: number[], dados: Uint8Array = new Uint8Array()) {
  let n = corpo.length + dados.length;
  const tam: number[] = [];
  do {
    tam.push((n & 127) | (n > 127 ? 128 : 0));
    n >>= 7;
  } while (n);
  const p = new Uint8Array(1 + tam.length + corpo.length + dados.length);
  p.set([tipo, ...tam, ...corpo]);
  p.set(dados, 1 + tam.length + corpo.length);
  return p;
}

export interface Canal {
  publicar(topico: string, dados: Uint8Array): void;
  fechar(): void;
}

/** Liga, assina `topico` e chama `aoAbrir` quando o servidor confirma a assinatura. */
export function abrirCanal(
  url: string,
  topico: string,
  aoReceber: (topico: string, dados: Uint8Array) => void,
  aoAbrir: (c: Canal) => void,
  aoFechar: () => void,
): Canal {
  const ws = new WebSocket(url, 'mqtt');
  ws.binaryType = 'arraybuffer';
  let resto = new Uint8Array();
  let vivo = 0;
  let fim = false;
  const mandar = (p: Uint8Array<ArrayBuffer>) => ws.readyState === WebSocket.OPEN && ws.send(p);
  const acabar = () => {
    if (fim) return;
    fim = true;
    clearInterval(vivo);
    clearTimeout(limite);
    ws.close();
    aoFechar();
  };
  const limite = window.setTimeout(acabar, 12000);
  const canal: Canal = {
    publicar: (t, dados) => mandar(pacote(0x30, campo(txt.encode(t)), dados)),
    fechar: acabar,
  };
  ws.onopen = () => {
    const id = 'b' + Array.from(crypto.getRandomValues(new Uint8Array(9)), (x) => x.toString(36)).join('');
    mandar(pacote(0x10, [...campo(txt.encode('MQTT')), 4, 2, 0, 50, ...campo(txt.encode(id.slice(0, 22)))]));
  };
  let ultimo = Date.now();
  ws.onmessage = (e) => {
    ultimo = Date.now();
    const novo = new Uint8Array(e.data as ArrayBuffer);
    const b = new Uint8Array(resto.length + novo.length);
    b.set(resto);
    b.set(novo, resto.length);
    let i = 0;
    for (;;) {
      let n = 0;
      let k = 0;
      let completo = false;
      while (k < 4 && i + 1 + k < b.length) {
        const x = b[i + 1 + k];
        n += (x & 127) * 128 ** k;
        k++;
        if (x < 128) {
          completo = true;
          break;
        }
      }
      if (!completo || i + 1 + k + n > b.length) break;
      const c = b.subarray(i + 1 + k, i + 1 + k + n);
      const tipo = b[i] >> 4;
      if (tipo === 2) {
        if (c[1]) return acabar();
        mandar(pacote(0x82, [0, 1, ...campo(txt.encode(topico)), 0]));
      } else if (tipo === 9) {
        if (c[2] === 0x80) return acabar();
        clearTimeout(limite);
        vivo = window.setInterval(() => {
          if (Date.now() - ultimo > 70000) return acabar();
          mandar(pacote(0xc0, []));
        }, 25000);
        aoAbrir(canal);
      } else if (tipo === 3) {
        const t = (c[0] << 8) | c[1];
        aoReceber(de.decode(c.subarray(2, 2 + t)), c.slice(2 + t));
      }
      i += 1 + k + n;
    }
    resto = b.slice(i);
  };
  ws.onclose = ws.onerror = acabar;
  return canal;
}
