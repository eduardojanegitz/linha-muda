# Créditos

## Sons

Todos os sons do jogo (motor, chiado, solavanco e sinais) são calculados por [`scripts/audio/som.ts`](scripts/audio/som.ts). Não há gravações nem efeitos de terceiros.

## Vozes

As vozes provisórias são sintéticas, geradas neste projeto com [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M), voz `pf_dora` (Apache 2.0), na [versão ONNX](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX). A leitura dos fonemas é do [eSpeak NG](https://github.com/espeak-ng/espeak-ng), pelo pacote `espeak-ng` do npm (GPL 3.0 ou posterior), que também serve de voz reserva.

## Ferramentas de produção

O MP3 é gerado com [FFmpeg](https://ffmpeg.org), pelo pacote `ffmpeg-static` (GPL 3.0 ou posterior). A Kokoro roda com o [ONNX Runtime](https://onnxruntime.ai) (MIT). Tudo isso é usado só para gerar o áudio e não faz parte do app publicado.
