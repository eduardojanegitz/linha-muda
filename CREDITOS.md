# Créditos

## Sons

Todos os sons do jogo (motor, chiado, solavanco e sinais) são calculados por [`scripts/audio/som.ts`](scripts/audio/som.ts). Não há gravações nem efeitos de terceiros.

## Vozes

As vozes do episódio são sintéticas: não pertencem a nenhuma pessoa. Foram criadas a partir de uma descrição e geradas neste projeto com a [Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS) (Apache 2.0).

A voz reserva, usada também no teste de áudio, é a [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M), voz `pf_dora` (Apache 2.0), na [versão ONNX](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX). A leitura dos fonemas é do [eSpeak NG](https://github.com/espeak-ng/espeak-ng), pelo pacote `espeak-ng` do npm (GPL 3.0 ou posterior), que também serve de voz reserva.

## Ferramentas de produção

O MP3 é gerado com [FFmpeg](https://ffmpeg.org), pelo pacote `ffmpeg-static` (GPL 3.0 ou posterior). A Qwen3-TTS roda com o [PyTorch](https://pytorch.org) (BSD) e a Kokoro, com o [ONNX Runtime](https://onnxruntime.ai) (MIT). Tudo isso é usado só para gerar o áudio e não faz parte do app publicado.

## Fontes

- [Anybody](https://github.com/Etcetera-Type-Co/Anybody), de Tyler Finck (SIL Open Font License 1.1)
- [Figtree](https://github.com/erikdkennedy/figtree), de Erik Kennedy (SIL Open Font License 1.1)

## Imagens

As ilustrações, as letras do nome e a textura de papel são geradas pelo código deste projeto (`npm run arte`).

## Bibliotecas

- [React](https://react.dev) (MIT)
- [GSAP](https://gsap.com) (licença padrão, sem custo)
