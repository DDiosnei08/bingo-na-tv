"""Grava as falas que faltam em src/voz com o Phonon (Gradium), voz Débora.
Uso: python gravar.py PASTA_DO_MODELO PASTA_TEMP PARTE PARTES   (precisa de ptts e ffmpeg)"""
import pathlib, subprocess, sys, time
import ptts
from falas import SRC, todas

modelo, temp, i, n = sys.argv[1], pathlib.Path(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4])
temp.mkdir(exist_ok=True)
FILTRO = ("silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.04,areverse,"
          "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.12,areverse,"
          "acompressor=threshold=-20dB:ratio=3:attack=5:release=80,loudnorm=I=-14:TP=-1.5")
P = ptts.TTS(modelo, lang="pt", quant="q8"); t0 = time.time(); feitas = 0
for k, texto in list(todas().items())[i::n]:
    mp3 = SRC / "voz" / f"{k}.mp3"
    if mp3.exists(): continue
    if time.time() - t0 > 85: break
    wav = temp / f"{k}.wav"; P.save(str(wav), texto, voice="Débora")
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(wav), "-af", FILTRO, "-ar", "24000", "-ac", "1", "-b:a", "24k", str(mp3)], check=True)
    feitas += 1
print("gravadas", feitas, "em", round(time.time() - t0), "s; faltam", sum(not (SRC / "voz" / f"{k}.mp3").exists() for k in list(todas())[i::n]))
