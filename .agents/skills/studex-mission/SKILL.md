---
name: studex-mission
description: Run a draft-only Studex production mission with Robusca, independent work and evidence review.
---
Read AGENTS.md. From repository root run python3 studex_ops/mission.py start "Robusca Awakening" and use the printed directory. If the command cannot run, stop and report why.

Robusca gives each worker the exact directory, goal, charter and its own lane only. Invoke quill and bloop concurrently if available. Each reads brief.md. Quill produces evidence.md with paths and exact excerpts. Bloop produces shots.md. Wait for both, then invoke plix for draft.md. Use a fresh vexa session to read the actual files and originals. Vexa returns a verdict and exact findings. No other worker can declare PASS. If any agent is unavailable, mark blocked rather than simulating that agent.

Before each invocation run python3 studex_ops/mission.py claim DIR ROLE. Stop on refusal. After each invocation run python3 studex_ops/mission.py finish DIR ROLE. Replace DIR and ROLE with actual values. For vexa, save the returned review verbatim as review.md before finish. Vexa's first line must be PASS or FAIL, followed by findings and the three SHA256 values in manifest.json. A failure requires human examination. For a missing worker output retry once using claim. Never retry a completed lane.

Run python3 studex_ops/mission.py report DIR. Show the owner evidence, unresolved issues and next decision. Stop before any external action. The ledger counts local claims only. Antigravity model usage is separate and may consume quota. Do not start paid generations or call external APIs.
