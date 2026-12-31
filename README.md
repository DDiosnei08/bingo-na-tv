# Bingo na TV 🎱🎉

Bingo e gincanas da família exibidos na TV e controlados pelo celular.
O sorteio continua sendo **na pedra física** — o app não sorteia nada:
o anfitrião toca no celular o número que saiu e ele aparece gigante na TV,
pra ninguém precisar gritar a pedra.

Um estado compartilhado, dois papéis:

- **TV** (tela larga, navegador da TV): só exibe, com números bem grandes
  pra quem está longe enxergar.
- **Celular** (controle): o anfitrião comanda tudo. **A aba aberta no
  celular decide a tela que aparece na TV.**

Dá pra forçar o papel na URL: `?tv=1` (exibição) ou `?controle=1` (celular).
Sem parâmetro, o papel é escolhido pela largura da tela (≥ 900px = TV).

## Modos

### 🎱 Bingo
- Toca no celular o número que saiu na pedra; tocar de novo desmarca.
- TV mostra a bola gigante com a letra **B-I-N-G-O** e o selo “SAIU AGORA”,
  o painel completo (sorteados acesos na cor da letra, o último pulsando
  em dourado), a lista **“na ordem que saiu”** e a contagem
  sorteados/faltam.
- Editável no celular: total de bolas (15–100, atalhos 60/75/90, preservando
  os sorteados que ainda cabem), cartelas em jogo e prêmio da rodada
  (aparecem na TV).
- **Desfazer último** e **jogo novo** (com confirmação).

### 🏆 Placar de equipes
- Equipes com cor própria, botões +1/+5/+10/−1/−5.
- TV mostra em ordem de quem está ganhando, com coroa 👑 no líder.
- Zerar pontos mantém as equipes cadastradas.

### ⏱️ Cronômetro
- Tempos prontos de 30s a 10min, pausar/continuar/zerar, ajuste ±10s/±1min.
- **Sem delay no tempo total:** o celular manda a hora exata de terminar e
  a TV conta sozinha localmente, sem depender da internet a cada segundo.

### 🎵 Adivinha a música
- O anfitrião escolhe e toca a música no YouTube (fora do app) e guarda o
  nome só no celular.
- Na TV aparece só “Que música é essa?” com equalizador dançando — **o nome
  nunca aparece na TV antes de revelar**.
- Acertaram → **Revelar na TV**: o nome surge grandão com confete.

### 🏆 Ganhador (opcional, em todos os modos)
- Botão no celular pra anunciar quem ganhou: nome digitado ou equipe.
- O nome aparece gigante na TV com confete, bandeirinhas e fanfarra
  (se o som estiver ativado na TV), junto do prêmio/pontos/música.
- Fica na tela até tocar **“Fechar na TV”** no celular.
- **Nunca é obrigatório**: dá pra encerrar e começar outra rodada sem
  preencher nome nenhum.

Visual de festa de família (bandeirinhas, cores alegres, alto contraste),
margens seguras pra overscan de TV, sem rolagem nem corte em 960×540,
controle usável em tela de celular (~390px).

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

Build de produção:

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
  App.tsx          # telas da TV e do controle (4 modos + ganhador)
  styles.css       # visual de festa, layout TV/celular
  main.tsx         # entrada
  state/
    types.ts       # tipos do estado compartilhado
    store.ts       # camada de sincronização (troque aqui pelo backend)
```
