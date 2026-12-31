"""Lista o que falta gravar: chave -> texto. A chave muda quando o texto muda (igual a src/conteudo.ts)."""
import pathlib, re

SRC = pathlib.Path(__file__).resolve().parent.parent / "src"
U = "zero um dois três quatro cinco seis sete oito nove dez onze doze treze quatorze quinze dezesseis dezessete dezoito dezenove".split()
D = "x x vinte trinta quarenta cinquenta sessenta setenta oitenta noventa".split()
C = "x cento duzentos trezentos quatrocentos quinhentos seiscentos setecentos oitocentos novecentos".split()

def extenso(n):
    if n < 20: return U[n]
    if n < 100: return D[n // 10] + (f" e {U[n % 10]}" if n % 10 else "")
    if n < 1000: return "cem" if n == 100 else C[n // 100] + (f" e {extenso(n % 100)}" if n % 100 else "")
    m = "mil" if n < 2000 else f"{extenso(n // 1000)} mil"
    r = n % 1000
    return m + ((" e " if r < 100 or r % 100 == 0 else " ") + extenso(r) if r else "")

def chave(p, texto):
    h = 0x811C9DC5
    for b in texto.encode("utf-8"): h = ((h ^ b) * 0x01000193) & 0xFFFFFFFF
    s = ""
    while h: h, r = divmod(h, 36); s = "0123456789abcdefghijklmnopqrstuvwxyz"[r] + s
    return p + s

FALADO = {"Thriller": "Tríler", "We Are the Champions": "Uí ár de tchémpions", "Queen": "Cuím", "Michael Jackson": "Máicou Djéquisson",
          "Dom Pedro II": "Dom Pedro Segundo", "14-Bis": "quatorze bis", "Van Gogh": "Van Gógui", "Sydney": "Sídnei", "Melbourne": "Mélburn", "Buzz": "Bâz", "Peter": "Píter", "1 de janeiro": "primeiro de janeiro"}
def falado(t):
    for a, b in FALADO.items(): t = t.replace(a, b)
    return re.sub(r"\d+", lambda m: extenso(int(m[0])), t)

def ler(nome): return [l.strip() for l in (SRC / "conteudo" / nome).read_text("utf-8").splitlines() if l.strip()]
NOMES = dict(zip("ABCDEFGIJLMNOPRSTUV", "á bê cê dê é éfe gê i jota éle ême êne ó pê érre ésse tê u vê".split()))
LETRAS = ["Letra a", "Letra bê", "Letra cê", "Letra dê"]

def todas():
    F = {}
    qs = []
    for l in ler("quiz.txt"):
        if l[0] == "?": qs.append([l[1:].lstrip("123").strip(), [], 0])
        elif l[0] in "-*":
            if l[0] == "*": qs[-1][2] = len(qs[-1][1])
            qs[-1][1].append(l[2:])
    for t, o, c in qs:
        k = "|".join([t, *o])
        duas = len(o) == 2
        ops = "Verdade, ou mentira?" if duas else " ".join(f"{L}: {falado(x)}." for L, x in zip(LETRAS, o))
        F[chave("q", k)] = f"{falado(t)} {ops}"
        F[chave("r", k)] = f"É {o[c].lower()}!" if duas else f"Resposta certa: {LETRAS[c].lower()}. {falado(o[c])}!"
    for l in ler("musicas.txt"):
        if l[0] == "=":
            t, a = [x.strip() for x in l[1:].split("|")]
            F[chave("m", t)] = f"Era {falado(t)}!" if a in ("Todo mundo", "Canção de Natal") else f"Era {falado(t)}, de {falado(a)}!"
        else: F[chave("d", l)] = falado(l)
    for l in ler("prendas.txt"):
        if l[0] != "#": F[chave("p", l)] = l
    for t in ("Azul", "Vermelho", "Verde", "Amarelo"):
        F[chave("t", t)] = f"Ponto para o time {t}!"
        F[chave("c", t)] = f"O campeão da gincana é o time {t}! Parabéns!"
    for l in ler("valores.txt"):
        _, t, v, u = [x.strip() for x in l.split("|")]
        F[chave("v", t)] = falado(t)
        F[chave("w", t)] = f"Resposta: {falado(v)} {'reais' if u == 'R$' else u}!"
    for l in ler("bomba.txt"): F[chave("b", l)] = f"O tema é: {falado(l)}."
    for l in ler("caixas.txt"): F[chave("x", l)] = falado(l.split(" ", 1)[1])
    for l in ler("imagens.txt"): F[chave("i", l)] = f"Era: {l.split(' ', 1)[1]}!"
    for l in "ABCDEFGIJLMNOPRSTUV": F["s" + l] = f"Letra {NOMES[l]}! Valendo!"
    F.update(larga="Tempo esgotado! Larga a caneta!", certeza="Posso confirmar? É a sua resposta final?", errou="Errou!", universitarios="Universitários, vocês têm trinta segundos para ajudar!",
             cartas="Vamos às cartas!", pulou="Pulou! Próxima pergunta.", parou="O time decidiu parar!", milhao="Inacreditável! Acertou todas! O time ganhou o prêmio máximo!",
             milhaocomeco="Está no ar o Show do Milhão da família!", bomba="A bomba acendeu! Falem rápido, e passem a vez!", explodiu="Explodiu! Quem estava falando paga uma prenda!",
             palpites="Cada time dá o seu palpite!", caixa="Escolha uma caixa!", imagem="O que está escondido nesta imagem?", risada="Rá, rá, rá, rá, rá!")
    F["empate"] = "Empatou! Vamos para o desempate!"
    F["dica"] = "Que música é essa? Primeira dica."
    F["entrar"] = "Atenção, pessoal! Apontem a câmera do celular para a tela, e peguem a sua cartela!"
    F["quiz"] = "Vamos ao quiz! Quem souber, levanta a mão!"
    return F

if __name__ == "__main__":
    F = todas(); print(len(F), "falas,", sum(map(len, F.values())), "letras")
    for k, v in list(F.items())[:6] + list(F.items())[-6:]: print(k, "|", v)
