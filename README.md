# Bingo na TV 🎱🎉

Bingo e gincanas da família exibidos na TV e controlados pelo celular.
O sorteio continua sendo **na pedra física** — o app não sorteia nada:
o anfitrião toca no celular o número que saiu e ele aparece gigante na TV,
pra ninguém precisar gritar a pedra.

Um estado compartilhado, três jeitos de usar. A página pergunta ao abrir:

- **Tudo nesta tela** (`?unica=1`): a tela da TV com os botões junto. É o modo
  para **espelhar o celular** ou usar um **notebook com HDMI duplicando a tela**.
- **Controle** (`?controle=1`): comanda o jogo sem aparecer na TV.
- **TV** (`?tv=1`): só exibe, com números bem grandes.

Controle e TV já funcionam juntos em **duas janelas do mesmo computador**: no
controle, toque em "Abrir tela da TV" e arraste a janela para a TV (HDMI no modo
"estender"). Em aparelhos diferentes, falta um backend; veja a seção de sincronização.

## Pronto para usar

`para-o-muse/bingo-tv.html` é o app inteiro em um arquivo, com a voz dentro. Abre
com dois cliques, sem internet e sem instalar nada. `para-o-muse/MENSAGEM.txt` é o
texto para mandar ao Muse junto com ele.

## Jogos

- **🎱 Bingo** com pedras e cartelas físicas: toque no número que saiu e ele enche a
  tela, com voz. Tem repetir, desfazer, nova rodada, prêmio e 15 a 100 bolas (acima de
  75 não usa letras).
- **✅ Conferir cartela:** toque nos números da cartela física. Verde já saiu, vermelho não.
- **🎁 Sorteio** de nomes (lista em Ajustes) ou de números, sem repetir.
- **🎡 Roleta** de prendas e **❓ Quiz** com pontos para as equipes.
- **🏆 Placar** e **⏱️ Cronômetro**: a TV recebe a hora exata de terminar e conta sozinha.
- **🎵 Adivinha a música:** o nome só aparece na TV depois de revelar.
- **🏆 Ganhador** (opcional, em todos os jogos): nome gigante, confete e fanfarra.
- **Se faltar pedra ou cartela** (Ajustes): o app sorteia as bolas e os convidados
  jogam com cartela no celular, pelo QR code. O número da cartela confere o bingo.

Apagar qualquer coisa pede um segundo toque.

## Voz

As falas ficam em `src/voz/*.mp3` e o nome do arquivo é a chave usada no código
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

Build de produção (sai um `index.html` único em `dist/`; copie para
`para-o-muse/bingo-tv.html` quando mudar o código):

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
  acoes.ts       # tudo o que muda o jogo
  regras.ts      # sorteio, quiz e regra da cartela
  qr.js          # QR code sem biblioteca
  som.ts, voz/   # sons e falas gravadas
  comum.tsx      # peças usadas nas telas
  styles.css     # visual de festa
  state/
    types.ts     # tipos do estado compartilhado
    store.ts     # camada de sincronização (troque aqui pelo backend)
```
