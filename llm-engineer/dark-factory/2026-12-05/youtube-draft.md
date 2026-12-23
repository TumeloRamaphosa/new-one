# Faceless Short draft — FLUNG-8B (2026-12-05) — HELD FOR REVIEW

Drafted on <MODEL_HOUSE_HOST>'s house-small (qwen3:4b, local, 6.7 tok/s, 90 s), then fact-edited by me. Not published, uploaded or scheduled. Every model fact below is the authors' or press claim as reported on 5 Dec; re-check the paper and Hugging Face page before recording.

## Titles (pick one)
1. An 8B AI That Doesn't Predict the Next Word
2. FLUNG-8B: A Language Model Trained Like an Image Model
3. Writing Text All at Once? Meet FLUNG-8B

## Script (~60 s)
- **0–3 s Hook (VO):** "Almost every chatbot writes one word at a time. This new open model tries to write the whole answer at once, then sharpen it."
- **3–15 s (on-screen: "Next-token prediction"):** "Models like Llama or Qwen guess the next word, add it, and guess again. That's why long answers take time."
- **15–30 s (on-screen: "Flow matching → text"):** "FLUNG-8B, from Black Forest Labs, the team behind FLUX images, was trained with flow matching, the same family of ideas behind image generators. It starts from noise and refines the full text step by step."
- **30–45 s (on-screen: "Authors' claims"):** "The authors say it matches open diffusion-style text models on maths, code and instructions, and that a distilled version can be up to thirteen times faster with parallel decoding. Those are their numbers, not ours."
- **45–55 s (on-screen: "Can you run it at home?"):** "Not easily yet. It needs its own sampler, so Ollama and llama.cpp don't support it today."
- **55–60 s Close:** "If text models start working like image models, local AI could get a lot faster. We'll test it when we can."

## Description
FLUNG-8B is an open 8B language model from Black Forest Labs trained with variational flow matching instead of next-token prediction. Benchmark and speed-up figures in this video are the authors' claims and have not been independently tested by us. Links to the paper and model page in the pinned comment.

## Thumbnail idea
Left: a row of words appearing one by one; right: a blurred paragraph snapping into focus; text "NOT next-word".

## Shot list
1. Screen capture: chat UI typing word by word (stock or own recording).
2. Motion graphic: tokens dropping into a sentence one at a time.
3. Motion graphic: noise field resolving into a full paragraph.
4. Screen capture: Hugging Face model page header (no account details visible).
5. Bar label "up to 13×, authors' claim" — no chart implying our own test.
6. Terminal screen: `ollama run` → "not supported yet" caption (illustrative, labeled as such).

## Fact-check log (local draft → edited)
- Local hook said it "uses diffusion" → changed to *flow matching* (related family, but the paper says flow matching).
- Typo "FLUNG-8-8B" fixed.
- Local "Graph showing speed-up from 1 to 13x" would imply a measured result → replaced with a labeled claim card.
- Local VO was ~70 words with beats crammed into 19 s → rewritten to ~140 words over 60 s.
- Local draft kept the caveats asked for (authors' claims, not in Ollama) — no unsupported claims about old CPUs this time, an improvement on the 22:30 research pass.
- Still to verify before recording: paper title/arXiv id, exact Hugging Face repo name, whether any runtime added support.
