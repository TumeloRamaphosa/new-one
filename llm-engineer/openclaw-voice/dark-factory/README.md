# Dark Factory voice bridge (mock)

Orgo computer: **Ryde 1 RSA** (`c58657ad-9223-4bd5-b37c-9b897fa6cfc7`)

## Paths on the VM
- Page: `/workspace/openclaw-voice/dark-factory/index.html`
- Server: `/workspace/openclaw-voice/dark-factory/server.py`
- Knowledge: `/workspace/openclaw-voice/dark-factory/agent-knowledge.md`
- PRDs: `/root/voice-intake/prds/`
- Leads: `/root/voice-intake/leads/`
- OpenClaw config: `/root/.openclaw/openclaw.json` (voice-call provider: mock)
- Gateway log: `/workspace/openclaw-voice/gateway.log`

## Start (on the Orgo VM)
```bash
export PATH=/opt/node24/bin:$PATH HOME=/root
cd /workspace/openclaw-voice/dark-factory && python3 server.py &
openclaw gateway run &
# open http://127.0.0.1:8787/ in Chrome on the VM
```

Ports: Dark Factory `8787`, OpenClaw Gateway `18789`, voice-call webhook `3334` (loopback).
