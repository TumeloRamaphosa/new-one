"""HTTP API + talk page. Binds to 127.0.0.1 by default: reach it over the private mesh, never a public port."""
from __future__ import annotations

import base64
from pathlib import Path

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse
from pydantic import BaseModel

from . import approvals, voice, wiki
from .agents import Factory
from .config import FACTORY_ROOT

app = FastAPI(title="Studex Software Factory")
_factory: Factory | None = None


def factory() -> Factory:
    global _factory
    if _factory is None:
        _factory = Factory()
    return _factory


class ChatIn(BaseModel):
    text: str
    speaker: str = "founder"
    speak: bool = False


class Decision(BaseModel):
    decision: str  # approved | declined
    typed: str     # the founder's literal "yes"


@app.get("/")
def index():
    return FileResponse(Path(FACTORY_ROOT) / "web" / "index.html")


@app.get("/studbot")
def studbot_demo():
    return FileResponse(FACTORY_ROOT / "web" / "studbot.html")


@app.get("/api/health")
def health():
    return {"ok": True}


@app.get("/api/agents")
def agents():
    return [{"id": s.id, "name": s.name, "role": s.role, "voice": s.voice, "tools": s.tools,
             "reports_to": s.reports_to} for s in factory().roster.values()]


def _get(agent_id: str):
    try:
        return factory().get(agent_id)
    except KeyError:
        raise HTTPException(404, f"no agent {agent_id}")


def _with_audio(agent, result: dict, speak: bool) -> dict:
    if speak and result["reply"]:
        wav = voice.speak(result["reply"], agent.spec.voice)
        result["audio_wav_b64"] = base64.b64encode(wav).decode() if wav else None
    return result


@app.post("/api/agents/{agent_id}/chat")
def chat(agent_id: str, body: ChatIn):
    agent = _get(agent_id)
    return _with_audio(agent, agent.respond(body.text, body.speaker), body.speak)


@app.post("/api/agents/{agent_id}/talk")
async def talk(agent_id: str, audio: UploadFile = File(...), speaker: str = Form("founder")):
    agent = _get(agent_id)
    try:
        heard = voice.transcribe(await audio.read(), audio.filename or "speech.webm")
    except RuntimeError as e:
        raise HTTPException(503, str(e))
    if not heard:
        return {"agent": agent_id, "heard": "", "reply": "I didn't catch that.", "tools_used": []}
    result = agent.respond(heard, speaker)
    result["heard"] = heard
    return _with_audio(agent, result, True)


@app.get("/api/vault/search")
def vault_search(q: str, wiki_only: bool = False):
    return factory().vault.search(q, 10, folder="Wiki" if wiki_only else None)


@app.post("/api/vault/sync")
def vault_sync():
    return {"pull": factory().vault.pull(), "commit": factory().vault.commit("factory: sync agent notes")}


@app.post("/api/wiki/compile")
def wiki_compile():
    return wiki.compile_wiki(factory().vault)


@app.get("/api/approvals")
def approvals_list(status: str | None = None):
    return approvals.list_requests(factory().vault, status)


@app.post("/api/approvals/{req_id}")
def approvals_decide(req_id: str, body: Decision):
    return approvals.decide(factory().vault, req_id, body.decision, body.typed)
