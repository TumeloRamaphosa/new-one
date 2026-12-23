# Phathu talking agent

Mobile-first voice + text agent (push-to-talk via Web Speech API, browser TTS, waveform UI). Routed through the OS Model Bridge with default Ollama model **`qwen3:4b`** (selectable in UI).

**Shipped inside the unified dashboard** — open the **Phathu** tab at:

- Local dashboard server: `cd dashboard && npm run build && npm start` → [http://127.0.0.1:3010/#phathu](http://127.0.0.1:3010/#phathu)
- Media vault mount: `cd dashboard && npm run build:hub` then `PORT=3000 python3 app.py` → [http://localhost:3000/hub/#phathu](http://localhost:3000/hub/#phathu)

No separate server required; this folder documents the Phathu module and sample behaviour.