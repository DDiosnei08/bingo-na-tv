"""Junta bingo-tv-leve.html + voz/*.mp3 em bingo-tv.html (arquivo único, sem servidor)."""
import base64, json, pathlib
from falas import F

AQUI = pathlib.Path(__file__).parent
VAGA = "const VOZ = {};"

html = (AQUI / "bingo-tv-leve.html").read_bytes().decode("utf-8")
assert html.count(VAGA) == 1, "não achei o lugar da voz no bingo-tv-leve.html"
falas = []
for k in F:
    mp3 = AQUI / "voz" / f"{k}.mp3"
    if mp3.exists():
        falas.append(f'{json.dumps(k)}: "{base64.b64encode(mp3.read_bytes()).decode()}"')
html = html.replace(VAGA, "const VOZ = {\n" + ",\n".join(falas) + "\n};")
(AQUI / "bingo-tv.html").write_bytes(html.encode("utf-8"))
print(len(falas), "falas embutidas")
