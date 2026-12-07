# DRAFT - NOT FOR PUBLISHING (needs Agent Chief Lord's review)
Lead Short for 2026-11-07. No local-model seed tonight: Mini llama3.2:3b and MacBook models failed at research hour (~22:09) and again at build hour (~23:05; Mini spinner-only on "Say OK"; MacBook load extreme, Ollama unresponsive). This package is expanded from research.md section 4 only. Every number is the maker's / publisher's own. Nothing published. Needs Ollama ≥ 0.40.15 to try AutoTrust at home.

## Review of any local-model seed
- No usable local draft. Research-hour Mini pass wedged; build-hour Mini "Say OK" produced no text. MacBook skipped (load hundreds; Ollama CLI timed out).
- Spoken form: write decimals in words before any TTS (zero point nine nine six; zero point one oh three; eleven gigabytes). Narration still text-only until Phonon is approved.

## Script (voiceover, about 55 s, plain spoken text)
| Time | Voiceover | On screen |
|---|---|---|
| 0:00-0:06 | "Your AI agents need a referee." | Hook title over agent-swarm silhouette + whistle icon |
| 0:06-0:16 | "Chat models are bad at judging their own work. They rewrite, hedge, and keep talking when you only needed a yes or no." | Chat bubble loop; red stamp "can't self-grade" |
| 0:16-0:28 | "A new kind of open model does not chat at all. It answers yes, no, which one, and how good — with probabilities — in one call." | Cards: YES / NO / WHICH / RATING + probability bars |
| 0:28-0:38 | "Run it at home in Ollama. Put it between your agents to route jobs and catch bad drafts before they ship." | Local laptop → referee gate → agent A / agent B arrows |
| 0:38-0:48 | "The catch: the small text referee still needs about eleven gigabytes. Publisher numbers: yes-no AUROC zero point nine nine six; rating MAE zero point one oh three. Those are the makers' own." | Size badge "~11 GB"; AUROC / MAE chips labelled "makers' numbers" |
| 0:48-0:55 | "Don't make your agents smarter. Give them a referee. Numbers are the makers' own." | End card: whistle + home-lab silhouette |

## Titles
1. Your AI Agents Need a Referee
2. Stop Letting Chat Models Grade Themselves
3. AutoTrust: Yes, No, Which, How Good — No Chat
4. An Eleven-Gigabyte Referee Between Your Agents
5. Don't Make Agents Smarter. Give Them a Referee

## Description
Decision models like AutoTrust (in Ollama v0.40.15, Apache 2.0) do not chat. You pass text or structured state plus questions; they return choice probabilities, yes/no probabilities, and 0–5 ratings in one call (new systemone-style endpoint / ask-choice flags). Fit for a cheap local gate: route a Base44 or WhatsApp message to the right agent, decide whether something needs approval, grade a draft against a checklist, flag sketchy fetched pages. The small text tag autotrust-jev:9b is about 11 GB; larger vision tags are ~26 GB. Publisher held-out numbers (their own): yes/no AUROC 0.996, rating MAE 0.103 on a 0–5 scale. Requires Ollama 0.40.15 or newer. All numbers and claims are from the project makers or release notes and not independently verified. Draft only; not published.

## Thumbnail idea
Left: messy agent chat bubbles arguing. Right: a referee whistle over a clean YES/NO/WHICH/RATING scoreboard. Big text "Your agents need a referee." Small corner tag "makers' numbers" and "~11 GB".

## Shot list (graphics and screen recordings only, no faces)
1. 0-6 s: title card "Your AI agents need a referee."
2. 6-16 s: looping chat model rewriting its own answer; "can't self-grade" stamp.
3. 16-28 s: four decision cards lighting up with probability bars (yes/no/which/rating).
4. 28-38 s: laptop with a referee gate icon routing jobs to two agent lanes.
5. 38-48 s: size badge eleven gigabytes; AUROC and MAE chips with "makers' numbers" label.
6. 48-55 s: end card, whistle + home lab, "Don't make your agents smarter. Give them a referee."

## Backup Short notes (not fully packaged)
- **MiMo V2.6 9B on an 8 GB card:** Xiaomi MiMo-V2.6-Distill-Qwen-9B (MIT) in Ollama 0.40.15; tags about 6.6–8.7 GB; maker scores vs Qwen3.5-9B (SWE Verified 61.1 vs 60.0, Terminal Bench 2.1 37.1 vs 27.0, etc.). Natural first coding worker for the Razer's 8 GB GPU once Linux is on it. Say clearly the scores are Xiaomi's.
- **PLaMo 3 Translate — 53 languages in half a gig:** Preferred Networks, 0.8B Q4 ~0.53 GiB, offline GGUF. PLaMo Community License (free under ¥1B revenue). Translation only. Language list (Zulu / Kinyarwanda etc.) **unchecked** — do not package until checked.
