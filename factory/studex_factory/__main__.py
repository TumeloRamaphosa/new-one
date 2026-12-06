"""CLI.

  python -m studex_factory serve                 start the API + talk page
  python -m studex_factory chat robusca "hi"     one text turn with an agent
  python -m studex_factory compile-wiki          compile raw notes into Wiki/ (cron: 02:00 SAST)
  python -m studex_factory sync                  pull + commit the vault
  python -m studex_factory approvals             list pending approvals
"""
from __future__ import annotations

import json
import sys


def main(argv: list[str]) -> int:
    cmd = argv[0] if argv else "serve"
    if cmd == "serve":
        import uvicorn
        from .config import settings
        uvicorn.run("studex_factory.server:app", host=settings.host, port=settings.port)
        return 0

    from .agents import Factory
    f = Factory()
    if cmd == "chat" and len(argv) >= 3:
        print(f.get(argv[1]).respond(" ".join(argv[2:]))["reply"])
    elif cmd == "compile-wiki":
        from .wiki import compile_wiki
        print(json.dumps(compile_wiki(f.vault), indent=2))
    elif cmd == "sync":
        print(f.vault.pull())
        print(f.vault.commit("factory: sync agent notes"))
    elif cmd == "approvals":
        from .approvals import list_requests
        print(json.dumps(list_requests(f.vault, "pending"), indent=2))
    else:
        print(__doc__)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
