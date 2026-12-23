#!/usr/bin/env python3
"""Opt-in, bounded inference test for the private OpenAI-compatible bridge.

Does not run a tool or execute a model instruction. A success is proof of a
chat response through the selected alias, not which upstream provider ran.
"""
import argparse
import importlib.util
import json
import os
import secrets
import sys
import time
import urllib.request
from pathlib import Path

spec = importlib.util.spec_from_file_location("fleet_status", Path(__file__).with_name("fleet-status.py"))
fleet = importlib.util.module_from_spec(spec)
spec.loader.exec_module(fleet)


def run(base, key, model):
    url = base.rstrip("/") + "/chat/completions"
    if not fleet.private_url(url) or not base.rstrip("/").endswith("/v1"):
        raise ValueError("Expected a private OpenAI-compatible base ending in /v1")
    if not key or not model or len(model) > 200:
        raise ValueError("Missing scoped key or model alias")
    nonce = "fleet-" + secrets.token_hex(6)
    body = json.dumps({"model": model, "messages": [{"role": "user", "content": "Reply with exactly " + nonce}],
                       "max_tokens": 40, "stream": False}).encode()
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}), fleet.NoRedirect())
    request = urllib.request.Request(url, data=body, headers={"Authorization": "Bearer " + key,
        "Content-Type": "application/json", "Accept": "application/json"}, method="POST")
    start = time.monotonic()
    with opener.open(request, timeout=30) as response:
        raw = response.read(128 * 1024 + 1)
    if len(raw) > 128 * 1024:
        raise ValueError("Response too large")
    data = json.loads(raw)
    answer = data["choices"][0]["message"].get("content")
    usage = data.get("usage") or {}
    receipt = {"checkedAt": fleet.now(), "requestedAlias": model,
               "replyMatched": isinstance(answer, str) and answer.strip() == nonce,
               "latencyMs": round((time.monotonic() - start) * 1000),
               "usage": {k: usage[k] for k in ("prompt_tokens", "completion_tokens", "total_tokens")
                         if isinstance(usage.get(k), int)},
               "caveat": "Alias response only; confirm actual upstream and fallback in private bridge logs."}
    return receipt


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--allow-inference", action="store_true", help="Authorize a single small model request (may incur cost).")
    parser.add_argument("--model", default="studex-routine")
    args = parser.parse_args()
    if not args.allow_inference:
        print("No inference made. Requires explicit --allow-inference.", file=sys.stderr)
        return 2
    try:
        result = run(os.environ.get("OPENAI_BASE_URL", ""), os.environ.get("OPENAI_API_KEY", ""), args.model)
    except Exception:
        print("Inference test failed. Inspect private gateway configuration and logs.", file=sys.stderr)
        return 1
    print(json.dumps(result, indent=2))
    return 0 if result["replyMatched"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
