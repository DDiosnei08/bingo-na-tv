"""Monta o extras.js da pasta do jogo: sons de TV, produtos com foto e nomes. Não vai para o Git.
Uso: python extras.py PASTA SAIDA   (na PASTA: sons.json, produtos.json, falas/*.mp3, nomes.txt)"""
import base64, json, pathlib, sys

P, saida = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
b64 = lambda f: base64.b64encode((P / f).read_bytes()).decode()
ler = lambda f: json.loads((P / f).read_text("utf-8"))
nomes = [l.strip() for l in (P / "nomes.txt").read_text("utf-8-sig").splitlines() if l.strip() and l.strip()[0] != "#"]
E = dict(
    sons=[dict(id=s["id"], nome=s["nome"], grupo=s["grupo"], dados=b64(s["arquivo"])) for s in ler("sons.json")],
    produtos=[dict(nome=p["nome"], preco=p["preco"], foto=b64(p["arquivo"])) for p in ler("produtos.json")],
    falas={f.stem: b64(f"falas/{f.name}") for f in sorted((P / "falas").glob("*.mp3"))},
    nomes="\n".join(nomes),
)
saida.write_text("window.BINGO_EXTRAS = " + json.dumps(E, ensure_ascii=False) + ";\n", "utf-8")
print({k: len(v) for k, v in E.items() if k != "nomes"}, len(nomes), "nomes,", round(saida.stat().st_size / 1e6, 1), "MB")
