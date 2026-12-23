# Review: llama3.2:3b narration second pass vs hand package (2026-11-07 ~00:03 SAST)

Source model: little babushka `llama3.2:3b` (~23 s wall, ~288 eval tokens, ~29 tok/s).
MacBook `qwen2.5:14b` SKIPPED (load averages ~55 / ~52 / ~51 at probe — well above ~40).

## Verdict: KEEP hand package as lead
Hand package remains `short1-narration.txt` + `youtube-short-draft.md`. Local pass saved as `short1-narration-local-pass.txt` for audit only.

## Why local is worse
- Word count: local ~231 words vs hand ~123 — too long for a ~55 s Short.
- Filler added: "That's right", "But that's not all", "We'll be looking into that", "food for thought", "You can't be too careful".
- Softened product facts: "use it as a desktop" instead of "puts a real desktop and browser beside your chat"; close line drifted to "follow the makers' guidelines" instead of "Numbers are the makers' own."
- No ranking or license claims (good) and kept oh thirteen / four gigabytes / Ask for approval / Docker / pending advisories / cloud-demos caveat — but polish quality is below the hand script.

Same lesson as 11 PM: small local models need fixed beats reviewed by a human; do not promote the expand as lead.
