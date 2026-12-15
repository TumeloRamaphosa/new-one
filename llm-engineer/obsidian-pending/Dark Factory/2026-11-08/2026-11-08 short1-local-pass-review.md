# Review: llama3.2:3b narration second pass vs hand package (2026-11-08 ~00:05 SAST)

Source model: little babushka `llama3.2:3b` (~12.3 s wall, 153 eval tokens, ~26 tok/s after load).
MacBook `qwen2.5:14b` SKIPPED (load averages ~141 / ~128 / ~109 at probe — well above ~40).
ornith:9b smoke EMPTY — not used for drafting.

## Verdict: KEEP hand package as lead
Hand package remains `short1-narration.txt` + `youtube-short-draft.md`. Local pass saved as `short1-narration-local-pass.txt` for audit only.

## Why hand stays lead
- Local output is near-verbatim collapse of the six hand lines into one paragraph (122 words both sides). No clearer spoken cadence for TTS beats.
- No new filler inventing claims (good vs 2026-11-07 OWUI expand), but also no useful polish: same facts, worse line breaks for shot timing.
- All fixed AutoTrust referee beats preserved; AUROC / MAE / eleven gigabytes / makers' own kept. No ranking or license inventions.

Same rule: do not promote a small-model expand as lead without fixed-beat human review.
