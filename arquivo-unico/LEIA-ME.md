# Bingo na TV em arquivo único

Versão separada do app React da raiz, que continua igual. É um HTML só, sem
servidor e sem instalar nada: abre no celular, no notebook ou publicada no Muse.

A TV mostra por **espelhamento** ou **cabo HDMI**. Esta versão não sincroniza
celular e TV em aparelhos diferentes.

## Avaliar

Baixe `bingo-tv.html` e abra no Chrome ou no Edge (F11 para tela cheia).

- **Bingo:** pedras e cartelas físicas. Toque no número que saiu e ele enche a
  tela por 5 segundos, com voz. Tem repetir, desfazer, conferir cartela e nova rodada.
- **Outras abas:** sorteio, roleta de prendas, quiz e placar com cronômetro.
- **Ajustes:** 75 ou 90 bolas, tempo do número na tela, voz, listas e a cartela
  no celular, que vem desligada.

## Arquivos

| Arquivo | Para que serve |
|---|---|
| `bingo-tv.html` | Versão pronta, com a voz dentro (cerca de 1 MB) |
| `bingo-tv-leve.html` | Fonte para editar; usa a voz do próprio aparelho |
| `voz/` e `falas.py` | Gravações e o texto de cada uma |
| `monta.py` | Gera `bingo-tv.html`: `python monta.py` |
| `MENSAGEM-PARA-O-MUSE.txt` | Texto para mandar ao Muse junto com o arquivo |

## Situação

Testado no Edge do PC, em tamanho de TV, celular em pé e celular deitado.
Falta testar no Muse, em um celular real e na TV.

Voz: Phonon (Gradium), voz Débora, licença CC BY-NC 4.0 (uso não comercial, com crédito).
