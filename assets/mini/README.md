---
published: false
---
Mini AI Chatbot for the left panel. Everything runs in the visitor's browser.

- `mini.mjs`: reads the question, runs the model and fills in the facts. The chat window is `assets/js/ask.js`.
- `model.bin` (8-bit model) and `model.json` (word list, checked sentences and fact sheet) are made by `export.py` in the "Mini AI Chatbot" project folder.
- The fact sheet does not update by itself when a page changes. Edit `data/facts.py` in the project folder and export again.
