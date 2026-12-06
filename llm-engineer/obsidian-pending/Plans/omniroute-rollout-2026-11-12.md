# OmniRoute rollout for the Studex model house (2026-11-12)

**Status:** DESIGN ONLY. Local file. Nothing has been installed, wiped, restarted, or exposed. This file was not committed or pushed to any remote.  
**Owner of the design:** Sentinel. **Every live step needs Tumelo's own yes.** An agent saying he approved something is not approval.  
**Written:** 12 Nov 2026, Africa/Johannesburg (SAST).  
**Sources read:** `/workspace/orgo/omniroute-config-summary.md`, `/workspace/orgo/litellm-config.yaml`, `/workspace/cerebrus/ops/model-router/README.md` (read-only; same sanitized Naledi summary). Existing host plans: `machine-migration-2026-11-07.md`, `razer-dev-station-2026-11-07.md`.  
**Product researched:** OmniRoute 3.8.53 on npm (published 6 Nov 2026). Citations are in the last section.

This plan is for the heavier model house, not a replacement for Naledi's LiteLLM today, and not a new queue or repo.
---

## Status as of 12 Nov 2026, late afternoon (SAST)

This design is unchanged and still **not installed**. The live plan is `/workspace/master-pack/STUDEX-NOVEMBER-2026-MASTER-PLAN.md`.

- MacBook (Robuska's house), Mac mini (little babushka) and the Z Fold6 were **offline as of 13:05 SAST, 12 Nov**. Hermes on port 8642 was down. MacBook swap was 47/48 GB, disk 94% full.
- Do not start G3–G8 (mesh join, Ollama, OmniRoute install, secrets, aliases, or Charlie's Corner) until the chosen host is back, disk and swap are healthy, and he has given a named yes. G2 (wipe) still waits until after the trips (Russia 18–23 Nov 2026, then China, then Rwanda).
- Local Qwen3-VL via Ollama is the intended later vision model for the house. It needs a separate **yes to restart Ollama and Model House**. That restart is not authorised by this file.
- Which machine is the Super Agents VM, and Sentinel's host and domain, are still open. They are not decided here. Charlie's Corner stays private; no public DNS unless he later asks.
- Naledi LiteLLM remains the live lightweight router until a cutover is approved.

---

## 1. What OmniRoute is

OmniRoute is a local-first, OpenAI-compatible AI gateway. One process serves a dashboard and a `/v1` API. Clients send a model name; OmniRoute routes the request to a connected provider, with optional aliases, named "combos" (fallback chains), and per-key access control.

It is a poor fit for the Naledi VM (1 vCPU, 4 GB RAM, no GPU). The Naledi summary is still right on the weight: Node 22+, a large install, and a default container heap of 1 GB just for the dashboard and light chat. That is why Naledi runs LiteLLM on port 4000, and why OmniRoute is reserved for big babushka or the Razer.

What changed since that Naledi note: headless proxy-only mode is already documented in 3.8.53 as `omniroute serve --headless` or `OMNIROUTE_HEADLESS=1`. It was described there as arriving in 3.8.54+. We should install the then-current stable release when the host exists, and re-read the headless guide at that time.

Useful facts from the current docs:

| Topic | Current product behaviour | What we will do |
|---|---|---|
| Install | `npm install -g omniroute`, then `omniroute` or `omniroute serve`. Arch/Omarchy also has `yay -S omniroute-bin` and a systemd user unit. Docker images exist. Node `>=22.22.2 <23` or `>=24 <27`. | Prefer the AUR package plus a systemd user unit once the host is on Omarchy or CachyOS. npm is the fallback. Pin a stable version. |
| Listen address | Default API/dashboard port is **20128**, path `/v1`. Bind defaults to every interface (`OMNIROUTE_SERVER_HOST`, `HOST`, `API_HOST`). | Force loopback. Never publish 20128, 11434, 4000 or 4173. |
| Auth | Dashboard password (`INITIAL_PASSWORD`, then change it). `JWT_SECRET` signs sessions. `API_KEY_SECRET` encrypts stored endpoint keys. `REQUIRE_API_KEY` is **off** by default. Endpoint keys are created under Dashboard → Endpoints, or `POST /api/keys`. A key can be pinned with `forcedModel` and limited with `/api/keys/{id}/access`. | Treat the dashboard password plus the two secrets as the "master" material. Turn `REQUIRE_API_KEY` on before any remote path exists. Issue one virtual key per agent. |
| Aliases | Dashboard → Settings → Model Aliases, or `POST /api/models/alias`. A client-visible name can point at a provider model or a combo. | Create the same Studex task names Naledi already uses. |
| Combos / fallback | A combo is a named chain. The client must send the exact combo name (or `combo/<name>`). Strategy `priority` tries targets in order and falls through on failure. Built-in `auto` / `auto/*` builds its own pool and is not our task map. | Local aliases stay on the local model. Escalation aliases become a `priority` combo: cloud first, local second — but only after the cloud-spend gate. Until then they are local stand-ins, same as Naledi. |
| Ollama | First-class provider card. A custom OpenAI-compatible provider can also use `http://localhost:11434/v1`. Built-in local providers are allowed to use loopback URLs by default. | Connect only the local Ollama on this host. Do not point OmniRoute at random third-party free tiers. |
| Headless | `omniroute serve --headless` keeps `/v1/*` and the management API, and returns 404 for `/dashboard`. It is not a security boundary. | Use the full dashboard on loopback for setup. Optionally switch to headless later. Charlie's Corner should proxy only `/v1/*` (and health if needed), never the dashboard or `/api/*` management routes. |

Do not use `auto` as a client model in this fleet. Once a cloud provider exists, `auto` can pick it. Studex clients always pass a task alias.

---

## 2. Choice of host

Both candidate machines have 32 GB of RAM. Neither will be flashed until after the trips (Russia 18–23 Nov 2026, then China, then Rwanda). Until then, Naledi LiteLLM stays the live router.

| | **big babushka** (recommended model house) | **Razer** (dev station, not the primary house) |
|---|---|---|
| Role already agreed | Heavier model machine (`machine-migration-2026-11-07.md`) | Software dev station (`razer-dev-station-2026-11-07.md`) |
| Hardware | Windows desktop today. 32 GB RAM. Two 8 GB GPUs. | Laptop. 32 GB RAM. One 8 GB NVIDIA GPU. 1 TB SSD. |
| Planned OS | Wipe to Linux, CachyOS or Omarchy, after trips and an exact-disk confirmation | Wipe to Omarchy (full-disk encryption), after trips and an exact-disk confirmation |
| Why it fits OmniRoute | Two GPUs give more local VRAM for a 14B-class house model plus headroom for the Node process. A desktop stays on the desk and can be the always-on house. | Fine for a coder model in the 7B–8B range, and for agents working on that laptop. A laptop may travel. The existing plan already puts LM Studio, n8n and coding agents on it. Adding OmniRoute plus a house-sized model would contend for the same 8 GB of GPU and the same SSD. |
| Risk | OS and NVIDIA/AMD driver work after the wipe. Confirm GPU vendor and the exact install disk before anything is erased. | Hybrid laptop NVIDIA setup is a known Omarchy weak spot. The 1 TB SSD is not a backup target for any other machine. |

**Recommendation:** put OmniRoute and the local house models on **big babushka**. Keep the Razer as the portable Linux dev station. If Tumelo later wants a warm standby, a smaller local model can run on the Razer, but clients should still aim at the house on big babushka.

This does not replace the existing Model House copies on Robuska's house or little babushka (port 4001 in earlier plans). Those stay as they are until a separate cutover is approved.

---

## 3. Task aliases (same names as Naledi)

Clients keep passing the task name as the `model` field. The names must not change.

| Alias | Cost rule | Naledi today | OmniRoute on the model house |
|---|---|---|---|
| `studex-local` | Local, $0 | Ollama `llama3.2:3b` on that VM | House Ollama model on this host (size chosen at install; Naledi's disabled placeholder was `qwen3:14b`) |
| `default` | Local, $0 | Same local stand-in | Alias → local house model |
| `studex-draft` | Local, $0 | Same | Alias → local house model |
| `studex-caption` | Local, $0 | Same | Alias → local house model |
| `studex-summary` | Local, $0 | Same | Alias → local house model |
| `studex-longform` | Escalate to cloud, fall back to local | Local stand-in; cloud block commented out | Local stand-in until the spend gate. After approval: `priority` combo of cloud, then `studex-local` |
| `studex-client` | Escalate to cloud, fall back to local | Local stand-in; cloud block commented out | Same as `studex-longform`. Scrub internal context before anything uses this alias. Each client keeps its own memory outside the router. |

Cloud provider, when eventually enabled, stays the one already named on Naledi: Gemini `gemini-flash-latest`. The key comes only from the secure box into the process environment (for example `STUDEX_CLOUD_API_KEY`). It is never written into YAML, git, chat, tickets, or this file.

Until that gate, do not create the Gemini connection at all. A disabled-but-present cloud provider is how `auto` or a mis-aimed combo starts spending money.

---

## 4. Secrets: generation and storage

OmniRoute does not have LiteLLM's single `LITELLM_MASTER_KEY`. The equivalent "master" material is three host secrets plus a management password, and then per-agent virtual keys.

Generate on the host, in a root shell, and **print nothing into chat, logs, or tickets**. Write straight into the secure box and into a root-only env file (mode 600) that systemd loads. Never commit that file. Never put secrets in YAML or in git.

Generate, at minimum:

- `JWT_SECRET` — dashboard session signing (`openssl rand -base64 48`)
- `API_KEY_SECRET` — encrypts endpoint keys at rest in SQLite (`openssl rand -hex 32`)
- Dashboard / management password — replace the documented public placeholder `CHANGEME` before first boot. After first login, change it again in the dashboard (or `omniroute reset-password`).
- Optional but recommended: `STORAGE_ENCRYPTION_KEY` for the SQLite data directory (`openssl rand -hex 32`). Back that key up in the same secure box. Losing it means losing the database.
- Optional: `OMNIROUTE_WS_BRIDGE_SECRET` if the WebSocket bridge is left enabled.

Then, only after the dashboard is up on loopback and login works:

- One **management** endpoint key, kept in the secure box, used only by an operator on the host (or later through a tightly scoped private path, which this plan does not open by default).
- One **virtual key per agent**: LLM Engineer, Robusca, Sentinel. Labels only, no values in chat. Each key is limited to the Studex task aliases (and not to `auto`). Spend and rate limits can be added later, especially before cloud is enabled.

Rules:

- `REQUIRE_API_KEY=true` before Charlie's Corner is opened. A saved feature flag in the database can override the env var, so check both.
- `ALLOW_API_KEY_REVEAL=false`.
- `GET /v1/models` does **not** follow `REQUIRE_API_KEY`; it follows the dashboard login posture. Do not treat a 200 from `/v1/models` as proof that inference is locked. Probe `POST /v1/chat/completions` without a key and expect 401.
- Do not use the tokenized `/vscode/<key>/...` URL aliases through Charlie's Corner. Those put a key in the path, which reverse proxies log.
- Do not paste keys into curl examples that will be shared. Use an env var on the host, for example `$OMNIROUTE_KEY`.
- Naledi's LiteLLM still needs its own master key before anyone reaches port 4000 remotely. That is a separate host and a separate secret.

---

## 5. Bind, ports, and how agents reach the house

All of this stays on the chosen host and on the private mesh.

**Local bind**

- Ollama: localhost only, port 11434.
- OmniRoute: localhost only, port 20128 (API at `http://localhost:20128/v1`). Set `OMNIROUTE_SERVER_HOST`, `HOST` and `API_HOST` to loopback. Do not leave the documented default, which listens on every interface.
- Do not move OmniRoute onto port 4000. That port is Naledi's LiteLLM. Do not use 4173 (Naledi's studio dashboard) or 4001 (existing Model House on the Macs).
- Never publish ports **11434, 4000, 4173**, or 20128, on the public internet or on a LAN bind.

**Remote path (only after the Charlie's Corner gate)**

1. The host joins Robuska's mom's house (the private mesh).
2. Charlie's Corner (the private HTTPS gateway) runs so that it can reach `http://localhost:20128` on that same host.
3. Charlie's Corner is reachable only from members of Robuska's mom's house. It is not a public site, and it is not added to studex-group.com unless Tumelo separately asks for a preview and approves DNS.
4. The proxy exposes only `/v1/*` (and, if useful, the public health path). It does not expose `/dashboard`, `/api/*` management, or the tokenized `/vscode/` paths.
5. LLM Engineer, Robusca and Sentinel point their OpenAI-compatible client at that private `/v1` base URL and send their own virtual key as `Authorization: Bearer …`. They pass a task alias as `model`.
6. HTTPS on Charlie's Corner, with the dashboard cookie Secure flag on if the dashboard is ever proxied (it should not be, by default).

Local verification always uses `localhost`, not the proxy. Remote checks wait until the proxy gate is approved.

---

## 6. Relation to Naledi's LiteLLM

Naledi remains the live, lightweight router until the model house is installed, verified on loopback, and a cutover is approved.

| Phase | Naledi LiteLLM (port 4000, loopback) | OmniRoute on the model house (port 20128, loopback) |
|---|---|---|
| Now, through the trips | Production path for task aliases. Cloud still off. No remote publish. | Does not exist yet. This document only. |
| After host wipe + local install | Unchanged. Fleet keeps calling Naledi. | Local Ollama + aliases, cloud off, no Charlie's Corner yet. |
| Optional mesh hook-up | The disabled provider (b), `studex-local-machines`, may later point at the house over the private mesh, using an env URL and a service key. Needs its own yes. | Still loopback. Charlie's Corner may be opened so Naledi, or agents, can reach `/v1`. |
| Client cutover | Stays as fallback. | Agents switch their base URL to Charlie's Corner → OmniRoute, same alias names. |
| Retirement | Only if Tumelo says so, after OmniRoute has been the production path long enough. | Production house. |

Fallback during cutover: if OmniRoute or the house host is down, clients go back to Naledi. Do not delete the Naledi config as part of this rollout.

Naledi's own rule still applies: set a LiteLLM master key before any remote access to that VM.

---

## 7. Phased rollout and approval gates

Flashing or wiping any machine waits until after the trips: Russia 18–23 Nov 2026, then China, then Rwanda. No gate below is started without Tumelo's own yes for that named action. Exact disk confirmation is required before any format or erase.

| Gate | What happens | Needs Tumelo's yes | Stop if |
|---|---|---|---|
| G0. Accept this design | Agree host (recommended: big babushka), OS family, and that this stays a plan until after the trips. | Yes, to lock the host choice. | He wants the Razer, both, or neither. |
| G1. Wait for return | No USB flashing, no wipe, no OmniRoute install on those machines. Naledi keeps serving. | Already standing instruction. | Someone proposes flashing early. |
| G2. Host wipe and OS | Confirm the exact disk and installer. Backups are not stored on the disk being erased (the Razer's 1 TB SSD is not a backup target). Install CachyOS or Omarchy with full-disk encryption. | Yes, naming the machine and the disk. | Disk identity is unclear, or backup is unverified. |
| G3. Mesh only, no publish | Join Robuska's mom's house. Host firewall: no public listeners on 11434, 4000, 4173, 20128. | Yes. | A port is visible outside the mesh. |
| G4. Local inference | Install Ollama (and NVIDIA/AMD drivers as needed). Pull the agreed local model. Bind Ollama to localhost. Smoke-test Ollama on the host. | Yes, including the model name. | VRAM or RAM cannot hold the model cleanly. |
| G5. Install OmniRoute | Install the pinned stable package. Data directory on the host, not in git. Loopback bind. No cloud provider. No Charlie's Corner yet. | Yes. | Process binds to every interface, or install wants a default public password left in place. |
| G6. Master material | Generate secrets into the secure box and the root-only env file. Set `REQUIRE_API_KEY=true`. Confirm a request without a key is rejected. | Yes. | Any secret has been typed into chat, a ticket, or a committed file. Rotate and stop. |
| G7. Aliases, local only | Create `studex-local` and the six task names. Escalation aliases stay on the local stand-in. Issue per-agent virtual keys. Verify with the localhost curls below. | Yes. | An alias resolves to a cloud or `auto` target. |
| G8. Charlie's Corner route | Proxy only `/v1/*` to localhost:20128, mesh-only. Agents get the private base URL and their keys from the secure box, not from chat. | Yes, naming the route. This is a separate gate from install. | Dashboard or management API is exposed, or a port is published. |
| G9. Cloud spend | Uncomment / create the Gemini connection. Inject `STUDEX_CLOUD_API_KEY` from the secure box into the service env only. Repoint `studex-longform` and `studex-client` at a `priority` combo: cloud then local. Set a spend cap if the product allows one on those keys. | Yes, because it costs money. | The key appears in git, YAML, or chat. Cloud is used for `default` / draft / caption / summary. |
| G10. Client cutover | Agents switch from Naledi `:4000` to the Charlie's Corner `/v1` URL. Same aliases. Naledi remains the rollback path. | Yes. | Local or fallback tests fail. |
| G11. Optional retirement | Stop advertising Naledi as the fleet router, or enable Naledi provider (b) as a thin client of the house. | Yes, separate from G10. | House has not been stable in production. |

No live restarts, exposure, or spend happens in G0–G1. This document does not itself open any gate.

---

## 8. Verification (localhost only)

Run these on the model house after G6–G7, before any proxy is opened. Put the test key in an environment variable on that machine. Do not paste it here.

Health (public by design; this does not prove auth is on):

```bash
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:20128/api/monitoring/health
# expect 200
```

Auth posture — completions must refuse a missing key once `REQUIRE_API_KEY` is on:

```bash
curl -s -o /dev/null -w "%{http_code}\n" \
  http://localhost:20128/v1/chat/completions \
  -H "Content-Type: application/json" \
  -d '{"model":"studex-caption","max_tokens":32,"messages":[{"role":"user","content":"ping"}]}'
# expect 401
```

A known local alias must succeed and stay on the local provider (cost zero). Check the routing decision header if present (`X-OmniRoute-Decision`), and confirm the upstream is Ollama on this host:

```bash
curl -s http://localhost:20128/v1/chat/completions \
  -H "Authorization: Bearer $OMNIROUTE_KEY" \
  -H "Content-Type: application/json" \
  -d '{"model":"studex-caption","max_tokens":140,"messages":[{"role":"user","content":"40-word Studbot caption about Studex Wagyu Biltong Gold"}]}'
```

Repeat once each for `default`, `studex-draft`, `studex-summary`, and the two escalation stand-ins (`studex-longform`, `studex-client`) while cloud is still off. All six should land on the local model.

After G9 only, repeat `studex-longform` and `studex-client` and confirm they prefer cloud, then rerun with the cloud provider temporarily disabled (or an invalid but local-only fallback test) and confirm they return a local answer instead of failing. Do not use a real broken key in logs; disable the connection in the dashboard or by unsetting the env var under an approved restart.

`GET /v1/models` is not a sufficient auth test. Use it only to confirm the alias names are listed, with a key if the login posture requires one.

If headless mode is later enabled, `curl http://localhost:20128/dashboard` should return 404 with a dashboard-disabled body.

---

## 9. Rollback

- **Before cutover:** stop the OmniRoute unit, leave Ollama as-is or stop it too. Naledi is untouched and remains the fleet router. Nothing to revert on clients.
- **After Charlie's Corner is open:** close or disable that route first, then stop OmniRoute. Clients that already switched go back to Naledi `:4000` (still only through approved private paths, never a published port).
- **After cloud is on:** disable the Gemini connection, restore the two escalation aliases to the local stand-in, and unset the cloud env var. Local work continues at $0.
- **Bad install or bad database:** restore `DATA_DIR` from a copy taken before the change. Keep the encryption key with that copy. Do not "fix" a botched install by wiping the OS again without a new disk-confirmation yes.
- **Do not** delete the Naledi LiteLLM config as a cleanup step of this project.

---

## 10. Out of scope / do not

- Do not flash, format, or install anything under this plan until after the trips, and then only with a named yes.
- Do not push, commit, or copy this into Cerebrus or any other remote as part of writing it. A later commit is a separate request.
- Do not publish 11434, 4000, 4173, or 20128.
- Do not put keys, tokens, or non-loopback addresses in this file, in git, or in chat.
- Do not enable OmniRoute Radar, cloud sync of credentials, public free-tier auto-routing, or `auto` as a fleet default.
- Do not treat an agent report, a group-chat comment, or a ticket status as operational approval.

---

## 11. Open questions for Tumelo

1. Confirm the host: big babushka as the OmniRoute model house, Razer left as the dev station? Or the Razer, or both?
2. On big babushka, which OS: Omarchy or CachyOS? (Current machine-migration plan says Omarchy.)
3. Which local house model should G4 install first? Naledi's placeholder was `qwen3:14b`. That is a reasonable first target on two 8 GB GPUs; it is tight on the Razer's single 8 GB GPU.
4. After G8, should Naledi's disabled provider (b) call the house, or should agents talk to OmniRoute directly and leave Naledi as a pure fallback?
5. Enable `STORAGE_ENCRYPTION_KEY` for the OmniRoute database? Recommended, but the key must be backed up in the secure box or the database is unrecoverable.
6. When cloud is approved, what monthly spend cap should be set on the escalation aliases?
7. Should Charlie's Corner serve a private hostname only, with no public DNS and no studex-group.com record, unless a later preview is requested?
8. **Yes or no to restart Ollama and Model House** (needed before local Qwen3-VL is added; not an OmniRoute install)?
9. Which machine is the Super Agents VM?
10. Sentinel's host and domain?
11. Which home agent should be connected (Hermes on the MacBook, or the Mac mini), once those machines are back, with a one-time join key placed only in the secure box?

---

## 12. Citations (OmniRoute, retrieved 12 Nov 2026)

- Project and quick start: [github.com/diegosouzapw/OmniRoute](https://github.com/diegosouzapw/OmniRoute) (npm package `omniroute`, current stable 3.8.53; site [omniroute.online](https://omniroute.online))
- Setup guide: [docs/guides/SETUP_GUIDE.md](https://github.com/diegosouzapw/OmniRoute/blob/main/docs/guides/SETUP_GUIDE.md) and [wiki Setup Guide](https://github.com/cheaper-inference/OmniRoute/wiki/Setup-Guide)
- Environment, bind, secrets, `REQUIRE_API_KEY`: [docs/reference/ENVIRONMENT.md](https://github.com/diegosouzapw/OmniRoute/blob/main/docs/reference/ENVIRONMENT.md)
- Headless mode: [docs/guides/HEADLESS.md](https://github.com/diegosouzapw/OmniRoute/blob/main/docs/guides/HEADLESS.md)
- Authorization and key scopes: [docs/architecture/AUTHZ_GUIDE.md](https://github.com/diegosouzapw/OmniRoute/blob/main/docs/architecture/AUTHZ_GUIDE.md)
- API, aliases, keys, Ollama-compatible paths: [docs/reference/API_REFERENCE.md](https://github.com/diegosouzapw/OmniRoute/blob/main/docs/reference/API_REFERENCE.md), [wiki API Reference](https://github.com/cheaper-inference/OmniRoute/wiki/API-Reference), [docs/openapi.yaml](https://github.com/diegosouzapw/OmniRoute/blob/main/docs/openapi.yaml)
- Combos, `priority` fallback, and why not to use `auto` for a named combo: [docs/routing/AUTO-COMBO.md](https://github.com/diegosouzapw/OmniRoute/blob/main/docs/routing/AUTO-COMBO.md)
- Inference auth posture (`/v1/models` vs completions): [docs/security/INFERENCE_AUTH_POSTURE.md](https://github.com/diegosouzapw/OmniRoute/blob/main/docs/security/INFERENCE_AUTH_POSTURE.md)
- Docker loopback publish example and heap sizing: [docs/guides/DOCKER_GUIDE.md](https://github.com/diegosouzapw/OmniRoute/blob/main/docs/guides/DOCKER_GUIDE.md)
- Local Ollama / custom OpenAI-compatible provider: [OmniRoute issue 9288](https://github.com/cheaper-inference/OmniRoute/issues/9288)
- Model alias workaround (Settings → Model Aliases): [OmniRoute discussion 2698](https://github.com/cheaper-inference/OmniRoute/discussions/2698)
