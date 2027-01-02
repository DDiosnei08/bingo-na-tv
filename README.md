# Bingo na TV 🎱🎉

Bingo e gincanas da família exibidos na TV e controlados pelo celular.
O bingo usa **pedras e cartelas físicas**: o anfitrião toca no número que saiu e ele
aparece gigante na TV. Se faltar pedra ou cartela, o app sorteia e dá cartelas por QR code.

Um estado compartilhado, três jeitos de usar. A página pergunta ao abrir:

- **Espelhar esta tela** (`?unica=1`): a tela da TV com os botões junto. É o modo
  para **espelhar o celular** ou usar um **notebook com HDMI duplicando a tela**.
- **Notebook com segunda tela** (`?controle=1`): comanda o jogo sem aparecer na TV.
- **Tela da TV** (`?tv=1`): só exibe, com números bem grandes.

Controle e TV já funcionam juntos em **duas janelas do mesmo computador**: no
controle, toque em "Abrir tela da TV" e arraste a janela para a TV (HDMI no modo
"estender"). Em aparelhos diferentes, falta um backend; veja a seção de sincronização.

## 💻 Notebook ligado na TV (HDMI, segunda tela)

0. Guia completo, com download só do jogo: https://ddiosnei08.github.io/bingo-na-tv/notebook
   Regras de cada jogo, para o pessoal: https://ddiosnei08.github.io/bingo-na-tv/regras
1. [Baixe o ZIP](https://codeload.github.com/DDiosnei08/bingo-na-tv/zip/refs/heads/bingo-unificado),
   sem precisar de conta, e extraia tudo.
2. Ligue o HDMI, aperte **Windows + P** e escolha **Estender**.
3. Na pasta `notebook`, dois cliques em **`ABRIR-BINGO.bat`**.
4. Clique em **Abrir tela da TV**. Se a janela não for sozinha, arraste para a TV. **F11** deixa em tela cheia.
5. No alto-falante do Windows, escolha a TV como saída de som.

Não instala nada, não entra em conta e funciona sem internet. O passo a passo completo
está em `notebook/LEIA-PRIMEIRO.txt`.

**Atualizar o pendrive:** feche o jogo e copie `notebook/bingo-tv.html` e `notebook/ABRIR-BINGO.bat` por cima dos antigos.
Não apague a pasta: `dados-do-jogo` e `extras.js` guardam times, fotos e sons. A versão aparece no fim de Ajustes.

**Pasta FOTOS CHÁCARA:** as fotos coladas nela entram no jogo, sem internet. Ela pode ficar na pasta do jogo, ao lado dela
ou em `EXTRAS`. A página não consegue listar pastas, então o `ABRIR-BINGO.bat` escreve `lista-fotos.js` ao abrir
(`src/pasta.ts` lê). O `.bat` é só ASCII de propósito: acento em `.bat` falha em alguns Windows.

**Extras (opcional):** se houver um `extras.js` ao lado do `bingo-tv.html`, o jogo ganha sons, produtos com foto
e nomes próprios. Ele é montado por `ferramentas/extras.py` e não vai para o Git.

## 📱 Celular espelhado

`para-o-muse/bingo-tv.html` é o app inteiro em um arquivo, com a voz dentro. Abra e
escolha "Espelhar esta tela". `para-o-muse/MENSAGEM.txt` é o texto para o Muse.

## Jogos

O **placar dos times** fica no alto, à direita, em todos os jogos menos no bingo.

- **🎱 Bingo** com pedras e cartelas físicas: toque no número que saiu e ele enche a
  tela, com voz. Tem conferência de cartela, repetir, desfazer e 15 a 100 bolas.
- **🎁 Sorteio** de nomes (lista em Ajustes) ou de números, sem repetir.
- **🎡 Roleta** com 8 tipos de prenda e 36 prendas prontas.
- **💰 Show do Milhão:** um time por vez, 10 perguntas cada vez mais difíceis, valendo até
  100 pontos. Tem 3 pulos, universitários (30 s) e cartas. Parou, leva o garantido; errou, a
  metade. São 74 perguntas dubladas.
- **🎵 Que música é essa?** 20 músicas com 3 dicas faladas (30, 20 ou 10 pontos).
- **🏷️ Preço Certo:** cada time dá um palpite e o mais perto ganha 10. Vem com 15 valores
  prontos; os produtos entram quando você põe o preço em Ajustes.
- **💣 Bomba Relógio:** sai um tema, e ela explode entre 15 e 45 segundos.
- **📦 Caixas Misteriosas:** 5 caixas; o conteúdo aparece só no controle e é editável.
- **🖼️ Imagem Oculta:** 18 figuras prontas ou as suas fotos, de muito borrada a nítida.
- **✏️ Stop:** sorteia a letra, conta 30 s ou 1 min e buzina.
- **⏱️ Tempo** para provas e **🏆 Placar** com "Anunciar o campeão".
- **🎟️ Se faltar pedra ou cartela:** Ajustes > "Tudo pelo sistema, com QR code". A cartela
  roda no celular de cada um (precisa de internet; o link já vem pronto, em `docs/`, pelo
  GitHub Pages). A pessoa marca olhando a TV e o número da cartela confere o bingo.

## Painel de controle

- **Em cima:** o placar. Use − e + (de 5 em 5) ou digite o total de cada time.
- **À esquerda:** os jogos. Tocar em um abre o painel dele, com o conteúdo editável ao lado.
  Embaixo, "Cobrir a TV": suspense, pódio, contagem regressiva e fotos.
- **Embaixo:** a mesa de som. Teclas 1 a 9 e 0; Esc para tudo. As gravações são do Freesound,
  em domínio público (`src/sons/CREDITOS.md`).

Cada jogo que vale pontos tem o cartão "Quem ganhou?", com o valor da jogada e o total dos times.

## Fotos do pessoal

No controle, **📷 Fotos > Receber fotos > Mostrar o QR na TV**. Cada pessoa abre o link, escreve o
nome e manda. A foto espera em "Para aprovar" e só passa na TV se for aceita. "Passar as fotos na TV"
liga e desliga a roda de fotos.

- A foto é diminuída, perde os dados da câmera e sai do celular cifrada (AES-GCM). A chave está só no
  QR code. Quem tem o QR consegue mandar; "Trocar o QR" invalida o antigo.
- O transporte é um servidor público e gratuito de mensagens (HiveMQ, com o EMQX de reserva). Ele não
  tem garantia de funcionar, não guarda as fotos e não consegue abri-las.
- O notebook precisa de internet e do painel aberto. As fotos ficam só no navegador dele.

Em Ajustes > "Meus sons" dá para somar mp3 próprios. Eles, como as fotos, ficam só no
navegador: não ponha trechos de TV neste repositório, que é público.

As **fotos ficam só no navegador** em que foram escolhidas. Nunca ponha fotos da família
neste repositório: ele é público.

Perguntas, músicas, prendas, temas e caixas ficam em `src/conteudo/*.txt`. Em Ajustes dá para somar os da casa.

## Voz

Falas de textos novos: `ferramentas/gravar.py`. As falas ficam em `src/voz/*.mp3` e o nome do arquivo é a chave usada no código
(`1` a `100`, `B` `I` `N` `G` `O`, `comeco`, `bingo`...). Sem gravação, usa a voz do
aparelho. O navegador só libera som depois do primeiro toque na tela.

Feitas com Phonon (Gradium), voz Débora, licença CC BY-NC 4.0: uso não comercial, com crédito.

## Como rodar local

Pré-requisito: Node.js 18+.

```bash
npm install
npm run dev
```

Abra o endereço que o Vite mostrar. Pra simular os dois papéis na mesma
máquina, abra **duas abas**: uma com `?tv=1` e outra com `?controle=1`
(ou redimensione a janela). A sincronização local funciona entre abas do
mesmo navegador.

Build de produção (cada página sai em um arquivo só em `dist/`; copie `index.html` para
`notebook/bingo-tv.html` e `para-o-muse/bingo-tv.html`, e `cartela.html` para `docs/index.html`):

```bash
npm run build   # gera a pasta dist/
npm run preview # serve o build localmente
```

## ⚠️ Sincronização celular ↔ TV (leia antes de publicar)

A sincronização fica isolada em **`src/state/`**:

- `src/state/types.ts` — os tipos do estado compartilhado (`GameState`).
- `src/state/store.ts` — a interface `GameStateStore` e a implementação
  atual.

A implementação atual é **local**: `localStorage` + `BroadcastChannel`.
Ela sincroniza abas do **mesmo navegador na mesma máquina** — ótima pra
demo e teste, mas **não** conecta o celular com a TV em aparelhos
diferentes.

Para o uso real (celular controlando a TV, publicado na Vercel), é preciso
plugar um **backend de tempo real** nessa camada, por exemplo:

- **Supabase**: uma tabela com uma linha de estado (JSON) + Realtime
  assinando as mudanças; ou
- **Firebase/Firestore**: um documento de estado + `onSnapshot`.

Basta escrever outra implementação de `GameStateStore`
(`getSnapshot` / `subscribe` / `update`) e trocar a instância exportada
em `store.ts` — **nenhum componente da interface precisa mudar**.
As credenciais/chaves do serviço escolhido vão em variáveis de ambiente
(`.env.local` no desenvolvimento, painel da Vercel em produção) — nunca
commitadas no repositório.

> Dica de segurança: o nome escondido do “adivinha a música” viaja no
> estado compartilhado (a TV só não exibe antes de revelar). Se quiser
> esconder de verdade de quem inspeciona a rede, guarde o nome num campo
> separado com leitura restrita ao controle e só publique na revelação.

## Como publicar na Vercel

1. Suba este repositório pro GitHub.
2. Na Vercel: **Add New → Project → Import** o repositório.
3. Framework preset: **Vite** (build `npm run build`, saída `dist`) —
   a Vercel detecta sozinha.
4. Se já tiver plugado o backend de tempo real, cadastre as variáveis de
   ambiente do serviço em **Settings → Environment Variables**.
5. Deploy. O mesmo link abre a exibição na TV e o controle no celular.

Sem o backend de tempo real, o site publicado abre normalmente, mas cada
aparelho fica com seu próprio estado local (o celular não comanda a TV).
Veja a seção anterior.

## Estrutura

```
src/
  App.tsx        # escolha do modo desta tela
  Tela.tsx       # o que aparece na TV (e o modo "tudo nesta tela")
  Barra.tsx      # botões de cada jogo
  Controle.tsx   # controle separado
  Ajustes.tsx    # rodada, equipes, listas e opções
  Cartela.tsx    # cartela no celular do convidado
  conteudo/      # perguntas, músicas e prendas
  acoes.ts       # tudo o que muda o jogo
  jogos.ts       # regras do Milhão, Preço, Bomba, Caixas, Imagem e Stop
  JogosTv.tsx, JogosBarra.tsx  # telas e botões desses jogos
  Espera.tsx     # telas de espera e suspense
  efeitos.ts     # efeitos sonoros gerados na hora
  fotos.ts       # fotos guardadas no navegador
  regras.ts      # sorteio, quiz e regra da cartela
  qr.js          # QR code sem biblioteca
  som.ts, voz/   # sons e falas gravadas
  comum.tsx      # peças usadas nas telas
  styles.css     # visual de festa
  state/
    types.ts     # tipos do estado compartilhado
    store.ts     # camada de sincronização (troque aqui pelo backend)
```
