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
"estender"). Com internet, o celular também comanda: **📱 Celular > Ligar** e leia o QR code.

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

**Pastas de colar**, sem internet: `FOTOS CHÁCARA` (roda de fotos), `PRODUTOS CHÁCARA` (`Panetone - 24,90.jpg` entra no Preço
Certo) e `SONS CHÁCARA` (mp3 vira botão). Podem ficar na pasta do jogo, ao lado dela ou em `EXTRAS`. A página não consegue listar pastas, então o `ABRIR-BINGO.bat` escreve `lista-fotos.js` ao abrir
(`src/pasta.ts` lê). O `.bat` é só ASCII de propósito: acento em `.bat` falha em alguns Windows.

**Backup:** em Ajustes, "Salvar backup" gera um `.bingo` com times, listas, ajustes, ganhadores, fotos e sons (`src/backup.ts`).
O arquivo é conferido inteiro antes de voltar, e restaurar não apaga o que só existe no jogo.

**Extras (opcional):** se houver um `extras.js` ao lado do `bingo-tv.html`, o jogo ganha sons, produtos com foto
e nomes próprios. Ele é montado por `ferramentas/extras.py` e não vai para o Git.

## 📱 Celular espelhado

`para-o-muse/bingo-tv.html` é o app inteiro em um arquivo, com a voz dentro. Abra e
escolha "Espelhar esta tela". `para-o-muse/MENSAGEM.txt` é o texto para o Muse.

## Jogos

O **placar dos times** fica no alto, à direita, em todos os jogos menos no bingo.

- **🎱 Bingo** com pedras e cartelas físicas: toque no número que saiu e ele enche a
  tela, com voz. Tem conferência de cartela, repetir, desfazer e 75 bolas.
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
- **🎟️ Cartela no celular:** em "Rodada do bingo", "Pedras de verdade e cartela no celular" ou "Tudo pelo
  sistema, com QR code". São até 2 cartelas por pessoa. A cartela
  roda no celular de cada um (precisa de internet; o link já vem pronto, em `docs/`, pelo
  GitHub Pages). A pessoa marca olhando a TV e o número da cartela confere o bingo.

## Painel de controle

- **Em cima:** o placar. Use − e + (de 5 em 5) ou digite o total de cada time.
- **À esquerda:** os jogos. Tocar em um abre o painel dele, com o conteúdo editável ao lado.
  Embaixo, "Cobrir a TV": suspense, pódio, contagem regressiva e fotos.
- **Embaixo:** a mesa de som. Teclas 1 a 9 e 0; Esc para tudo. As gravações são do Freesound,
  em domínio público (`src/sons/CREDITOS.md`).

Cada jogo que vale pontos tem o cartão "Quem ganhou?", com o valor da jogada e o total dos times.

**🏅 Ganhadores** anota sozinho bingos, sorteados, provas e o campeão, e mostra o resumo na TV com as fotos.

## Fotos do pessoal

No controle, **📷 Fotos > Receber fotos > Mostrar o QR na TV**. Cada pessoa abre o link, escreve o
nome e manda. A foto espera em "Para aprovar" e só passa na TV se for aceita. "Passar as fotos na TV"
liga e desliga a roda de fotos, com tempo, ordem, nome e "passar sozinha com o jogo parado".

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
`notebook/bingo-tv.html`, `para-o-muse/bingo-tv.html` e `docs/jogar/index.html`; `cartela.html` para `docs/index.html`; e
`controle.html` para `docs/controle/index.html`):

```bash
npm run build   # gera a pasta dist/
npm run preview # serve o build localmente
```

## Sincronização

- **Painel e TV** são duas janelas do mesmo navegador: `src/state/store.ts` usa `localStorage` + `BroadcastChannel`.
- **Celular que comanda** (`docs/controle/`, feito por `src/Remoto.tsx`) não guarda o jogo. Ele recebe uma cópia do estado e
  pede cada ação pelo nome; o painel executa (`executar` em `src/acoes.ts`) e devolve o resultado. Cada pedido tem número, então
  mensagem repetida não vale duas vezes. `src/celular.ts` tem as regras e `src/linha.ts` a conexão cifrada (AES-GCM), pelos
  servidores gratuitos das fotos, os dois ao mesmo tempo.
- A chave vai depois do `#` no link do QR e não chega ao site. Quem tem o QR comanda o jogo; "Trocar o QR" corta os antigos.

## Publicar

O site é a pasta `docs/` da branch `bingo-unificado`, pelo GitHub Pages. Publicar é copiar o build para lá e dar push.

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
  pasta.ts       # pastas de colar do pendrive
  Roda.tsx, parado.ts  # roda de fotos na TV
  Historico.tsx  # ganhadores e resumo
  backup.ts      # salvar e trazer de volta
  celular.ts, linha.ts, Remoto.tsx  # comandar pelo celular
  regras.ts      # sorteio, quiz e regra da cartela
  qr.js          # QR code sem biblioteca
  som.ts, voz/   # sons e falas gravadas
  comum.tsx      # peças usadas nas telas
  styles.css     # visual de festa
  state/
    types.ts     # tipos do estado compartilhado
    store.ts     # sincronização entre o painel e a TV
```
