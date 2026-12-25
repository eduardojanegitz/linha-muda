"""Fala com a Qwen3-TTS, copiando a voz de uma referência. Quem chama é o qwen.ts.

Precisa, em .cache-audio/qwen (fora do Git):
  py/    Python 3.12 com torch 2.8.0 e torchaudio 2.8.0 (cu128) e qwen-tts 0.1.1
  base/  o modelo Qwen/Qwen3-TTS-12Hz-1.7B-Base, revisão fd4b254389122332181a7c3db7f27e918eec64e3

Recebe pela entrada: {"vozes": {papel: {audio, texto}}, "falas": [{papel, texto, semente, arquivo}]}
"""
import json
import os
import sys

import soundfile as sf
import torch
from qwen_tts import Qwen3TTSModel

LOTE = 6
TENTATIVAS = 4


def estranha(texto, segundos):
    """O modelo às vezes emenda sons depois da frase ou para antes da hora."""
    esperado = len(texto) / 13
    return segundos > esperado * 2.2 + 1.6 or segundos < esperado * 0.45


pedido = json.loads(sys.stdin.buffer.read())
m = Qwen3TTSModel.from_pretrained(sys.argv[1], device_map="cuda:0", dtype=torch.bfloat16, attn_implementation="sdpa")
vozes = {p: m.create_voice_clone_prompt(ref_audio=v["audio"], ref_text=v["texto"])[0] for p, v in pedido["vozes"].items()}
# Falas de tamanho parecido juntas: o lote só termina com a mais longa.
fila = sorted(pedido["falas"], key=lambda f: len(f["texto"]))
feitas = 0
for volta in range(TENTATIVAS):
    de_novo = []
    for i in range(0, len(fila), LOTE):
        lote = fila[i : i + LOTE]
        torch.manual_seed(sum(f["semente"] for f in lote) + volta * 1000)
        sons, taxa = m.generate_voice_clone(
            text=[f["texto"] for f in lote],
            language=["Portuguese"] * len(lote),
            voice_clone_prompt=[vozes[f["papel"]] for f in lote],
            max_new_tokens=int(max(len(f["texto"]) for f in lote) / 13 * 12.5 * 2.5) + 60,
        )
        for f, som in zip(lote, sons):
            s = len(som) / taxa
            if estranha(f["texto"], s):
                de_novo.append(f)
                print(f"refazendo ({s:.1f} s): {f['texto'][:60]}", file=sys.stderr, flush=True)
                continue
            sf.write(f["arquivo"] + ".parcial", som, taxa, format="WAV", subtype="FLOAT")
            os.replace(f["arquivo"] + ".parcial", f["arquivo"])
            feitas += 1
        print(f"{feitas} de {len(pedido['falas'])} falas", file=sys.stderr, flush=True)
    fila = de_novo
    if not fila:
        break
if fila:
    sys.exit("Estas falas não saíram direito: " + " | ".join(f["texto"] for f in fila))
