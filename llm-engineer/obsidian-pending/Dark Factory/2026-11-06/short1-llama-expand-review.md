# Review: short1-llama-expand.txt (llama3.2:3b on little babushka)

Generated ~00:12 SAST in 165 s (241 eval tokens, ~29 tok/s, 195 words). DRAFT only.

## Keep
- Eighteen thousand examples, two SFT then RL, no mid-training/distillation, ~one thousand GPU-hours, open recipe, closing line exact.

## Fix before any use
- Drop the "Hey there / Stay tuned" fluff.
- Restore the missing safety beat: official weights are not out; do not use password-locked downloads that ask for an email unzip code.
- Restore NorthCUA-Nano as a nine-billion-parameter computer-use model with a ~five point six GB Q4 quant (not "five point six GB of quantized storage"), and say we have not run it.
- Name Ling 3.0 Tiny as the ~one point three billion active / tool-calling claim (maker's own), not a vague "tool calling system".
- Trim to about 130-150 spoken words.

## Verdict
Hand-reviewed package from 11 PM (`2026-11-05/youtube-short-draft.md` + `short1-narration.txt`) remains the lead. This expand is a usable skeleton only after the fixes above. Nothing published.
