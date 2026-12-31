U="zero um dois três quatro cinco seis sete oito nove dez onze doze treze quatorze quinze dezesseis dezessete dezoito dezenove".split()
Dz={2:"vinte",3:"trinta",4:"quarenta",5:"cinquenta",6:"sessenta",7:"setenta",8:"oitenta",9:"noventa"}
def ext(n): return U[n] if n<20 else Dz[n//10]+(" e "+U[n%10] if n%10 else "")
F={}
for n in range(1,91):
    e=ext(n).capitalize(); F[str(n)]=f"{e}. {U[n//10].capitalize()}, {U[n%10]}." if n>9 else f"{e}. Número {ext(n)}."
for l,t in zip("BINGO",["bê","i","ene","gê","ó"]): F[l]=f"Letra {t}."
F.update(comeco="Atenção, pessoal! Vai começar o bingo. Preparem as cartelas!",rodada="Nova rodada! Limpem as cartelas, que vai começar de novo.",
 conferir="Opa! Alguém gritou bingo. Vamos conferir a cartela.",falta="Ainda não! Falta sair número. O jogo continua!",
 bingo="Bingo! Cartela conferida. Temos um ganhador! Parabéns!",tempo="Acabou o tempo!",girando="Girando a roleta. Quem vai pagar a prenda?",
 prenda="A prenda está na tela. Agora tem que pagar!",sorteando="Vamos ao sorteio! Quem será?",ganhou="Saiu o nome! Olhem na tela. Parabéns!",
 certa="E a resposta certa é essa aí!",vinte="Já saíram vinte pedras. Olho na cartela!",quarenta="Já saíram quarenta pedras. Tem gente quase batendo!")
