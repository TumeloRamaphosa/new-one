# Razer day-one note (Linux not on mesh yet — NO INSTALL TONIGHT)
Short target list for when Linux lands on the Razer (32 GB RAM, 8 GB NVIDIA GPU, 1 TB SSD). Razer was not in the machine list this run. Do not pull, install, or configure anything until the box is on Robuska's mom's house mesh and Agent Chief Lord says yes.

## First coding worker
- **MiMo-V2.6 9B** (Xiaomi; MIT; in Ollama ≥ 0.40.15). Prefer the **~6.6 GB** tag as the first coding / agent worker on the 8 GB card (LM Studio or Ollama). Text + image, thinking + tool use, 256K context per maker notes.
- Maker scores vs Qwen3.5-9B (theirs): SWE Verified 61.1 vs 60.0, SWE Pro 44.6 vs 32.0, Terminal Bench 2.1 37.1 vs 27.0, Toolathlon 35.2 vs 25.9 — always label as Xiaomi's numbers.

## Agent CLI beside OpenHands
- **OpenCode v2.2.6** (7 Nov): shared/pooled MCP connections, `opencode run --worktree`, archived CI sessions, stricter redirect/credential-URL checks. Wire with **Ollama as backend** once MiMo (or qwen2.5:14b) is local. Good Razer-station pair with OpenHands / QwenPaw — pick one primary loop for day one, don't stack five CLIs.

## Fast small chat
- **LFM3-1.7B** (Liquid AI; GGUF Q4_K_M ~1.1 GB / MLX 4-bit ~1 GB; 256K context; 16 languages). Handy for quick drafts on the Razer or phone.
- **Licence flag before product use:** LFM Open License — commercial use only under **US$10M revenue**. Check before any Stud-Bot / client-facing product path.

## Compare when toolcheck is available
- Run MiMo-V2.6 9B vs **qwen2.5:14b** through `toolcheck` (or the light toolcheck prompts already in Dark Factory folders) on the same agent tasks. Keep MacBook qwen2.5:14b as the reference until the Razer numbers are written down.

## Explicitly not tonight
- Razer offline / not on mesh.
- No Ollama install, no model pulls, no OpenCode install, no driver work from this build hour.
- No Ripple-65B or other 30+ GB tags on the 8 GB card.

When Linux + GPU drivers are confirmed, bring this note back with a yes before day-one installs.
