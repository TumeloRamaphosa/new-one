import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from studex_factory import approvals, tools, wiki  # noqa: E402
from studex_factory.agents import AgentSpec, Factory  # noqa: E402
from studex_factory.vault import Vault  # noqa: E402


def make_vault(tmp_path):
    v = Vault(tmp_path / "brain")
    v.ensure()
    v.write_note("Projects", "Studex Coffee", "Café Noir, women-grown coffee from Rwanda. See [[Founders Den]].")
    return v


def scripted_llm(script):
    """A fake brain: returns the scripted assistant messages in order."""
    calls = []

    def chat(messages, tool_schemas=None):
        calls.append({"messages": messages, "tools": tool_schemas})
        return script.pop(0)
    chat.calls = calls
    return chat


def tool_call(name, args, cid="c1"):
    return {"role": "assistant", "content": "", "tool_calls": [
        {"id": cid, "type": "function", "function": {"name": name, "arguments": json.dumps(args)}}]}


def test_vault_search_and_links(tmp_path):
    v = make_vault(tmp_path)
    hits = v.search("coffee rwanda")
    assert hits and hits[0]["title"] == "Studex Coffee"
    assert v.find("Studex Coffee").links == ["Founders Den"]


def test_write_note_never_overwrites(tmp_path):
    v = make_vault(tmp_path)
    p = v.write_note("Projects", "Studex Coffee", "New buyer in Kigali.", author="scout")
    text = p.read_text()
    assert "Café Noir" in text and "New buyer in Kigali." in text and "## Update" in text


def test_agent_uses_agent_reach_then_saves_to_vault(tmp_path, monkeypatch):
    v = make_vault(tmp_path)
    monkeypatch.setattr(tools, "_run_reach", lambda args, timeout=90: json.dumps(
        {"ok": True, "items": [{"text": "Post about a 39-trick Claude Code setup", "args": args}]}))
    brain = scripted_llm([
        tool_call("agent_reach_read", {"url": "https://x.com/someone/status/1"}),
        tool_call("vault_write", {"title": "Claude Code tricks", "body": "Summary...", "links": ["Studex Coffee"]}, "c2"),
        {"role": "assistant", "content": "Read it and saved a summary to the vault."},
    ])
    spec = AgentSpec(id="scout", name="SCOUT", role="Research")
    f = Factory(vault=v, roster={"scout": spec}, chat_fn=brain)
    out = f.get("scout").respond("Read this post and save the key points")

    assert out["reply"] == "Read it and saved a summary to the vault."
    assert [u["tool"] for u in out["tools_used"]] == ["agent_reach_read", "vault_write"]
    assert (v.root / "Agents/scout/Notes/Claude Code tricks.md").exists()
    assert list((v.root / "Agents/scout/Log").glob("*.md"))  # conversation logged
    # the agent was offered the Agent Reach tool
    names = [t["function"]["name"] for t in brain.calls[0]["tools"]]
    assert "agent_reach_read" in names and "agent_reach_search" in names


def test_tool_permissions_are_enforced(tmp_path):
    v = make_vault(tmp_path)
    box = tools.Toolbox(v, "ledger", ["vault_search"])
    assert json.loads(box.call("agent_reach_read", {"url": "x"}))["ok"] is False


def test_approval_needs_founders_typed_yes(tmp_path):
    v = make_vault(tmp_path)
    req = approvals.request_approval(v, "sentinel", "Merge PR #26", "skills ready")
    assert approvals.list_requests(v, "pending")[0]["id"] == req["id"]
    assert approvals.decide(v, req["id"], "approved", "ok sure")["ok"] is False
    assert approvals.decide(v, req["id"], "approved", "yes")["ok"] is True
    assert approvals.list_requests(v, "approved")


def test_wiki_compile(tmp_path):
    v = make_vault(tmp_path)
    v.log("scout", "Agents", "Found 3 coffee buyers in Kigali")
    brain = scripted_llm([
        {"role": "assistant", "content": json.dumps({"topics": [
            {"title": "Studex Coffee", "sources": ["Projects/Studex Coffee.md"]}]})},
        {"role": "assistant", "content": "Café Noir trades women-grown coffee.\n\n## Sources\n- [[Projects/Studex Coffee]]"},
    ])
    out = wiki.compile_wiki(v, chat_fn=brain)
    assert out["updated"] == ["Studex Coffee"]
    assert "[[Studex Coffee]]" in (v.root / "Wiki/index.md").read_text()
    # second run: nothing new
    assert wiki.compile_wiki(v, chat_fn=brain)["updated"] == []
    # agents read the wiki first
    assert v.search("coffee", folder="Wiki")[0]["path"].startswith("Wiki/")
