---
published: false
---
Question search for the left panel. Everything runs in the visitor's browser.

- `core.mjs`: text to vectors, and ranking. `worker.mjs`: runs it in the background. The chat window is `assets/js/ask.js`.
- `index.json` is made on every deploy by `.github/scripts/ask-index.mjs` from the finished pages, so edits to the site are picked up by themselves.
- Extra phrasings visitors may use are in `.github/scripts/ask-hints.json`.
- `model/`: all-MiniLM-L6-v2 (Apache-2.0), 8-bit ONNX version from huggingface.co/Xenova/all-MiniLM-L6-v2.
- `vendor/`: onnxruntime-web 1.31.1 (MIT) and @huggingface/tokenizers 0.3.0 (Apache-2.0).
