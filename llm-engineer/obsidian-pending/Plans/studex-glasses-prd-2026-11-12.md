# Studex AR glasses PRD (XREAL now, own glasses later)

**Status:** DESIGN ONLY. Local file. Nothing has been bought, installed, committed, pushed, contracted, or sent. This file was not written into Cerebrus.  
**Owner of the design:** Sentinel. **Every live step needs Tumelo's (Agent Chief Lord's) own yes.** An agent saying he approved something is not approval. Spend, purchases, NDAs and contracts with Chinese manufacturers need that yes, separately, each time.  
**Written:** 12 Nov 2026, evening, Africa/Johannesburg (SAST).  
**Method:** gstack office-hours framing and plan-ceo-review (expand / hold / reduce); gstack plan-eng-review (data flow, failure modes, test plan); pstack blast-radius and interrogate-style risk pass. No gstack or pstack runtime is part of the product. Arena fan-out was not used (paper only; no glasses on hand). Interrogate findings are design probes against the current tree, not hardware-verified bugs.

A shorter earlier draft by Robusca lives in the Cerebrus vault branch at `docs/prd/2026-11-12-studex-glasses-and-xreal-compat.md` (commit `ca35964`). This file is the fuller plan. It does not replace it in the repo, because nothing here is being pushed.

**Hard rules in this paper:** keep work on-device or on the private network. Remote access only through Charlie's Corner over Robuska's mom's house. No public camera endpoints. Restricted parties are written only as "restricted parties per compliance list".

---

## Status as of 12 Nov 2026, evening (SAST)

This section is facts from files only. Built, in progress and blocked are kept separate. `/workspace/cerebrus-main` is a detached checkout of `363bb17` (device-management scaffold only) and is **behind** Cerebrus `origin/main`. The live Droid tree on `origin/main` is commit `3932a2a` ("Droid app v1: Camera, Coach, Conductor, Devices and Agents tabs", 12 Nov 2026, 13:02 SAST), also present as a read-only worktree. The `/workspace/cerebrus` checkout is on `robusca/vault-counsel-meeting-2026-11-12` and does not contain the `apps/droid/` code (it has the vault index and the shorter glasses PRD).

Two different things are easily mixed up:

- **"The operating system"** is the Studex Agent OS / future Studex Computer image: a production OS that can onboard a client and run agents, later flashed onto Studex hardware (including, much later, glasses).
- **"The main one we are busy with now"** is **Droid**, the Hermes desktop app in Cerebrus, plus the camera / push-up skill it embeds, and the still-separate phone app.

### A. The OS (Studex Agent OS and Studex Computer)

**Built (design and scaffolding, not a shippable OS image):**

- Cerebrus is the agents' home repo (now private, per the 12 Nov deployment note). Folder map and commit rules: `/workspace/cerebrus-main/README.md` and `/workspace/cerebrus-main/CONTRIBUTING.md`. Remote access vocabulary (Charlie's Corner, Robuska's mom's house, Herdr, OpenRig, Orgo): `/workspace/cerebrus-main/ops/remote-access/README.md`.
- Local-first routing policy (task aliases, cloud off until spend is approved, office-hours client VMs, voice and content stack): `/workspace/cerebrus-main/docs/architecture/routing-and-cost-policy.md`.
- A LiteLLM router is documented as running on the Naledi VM (1 vCPU, 4 GB, no GPU), bound to loopback, local `llama3.2:3b` only, cloud and "local machines" providers disabled: `/workspace/cerebrus-main/ops/model-router/README.md`. A caption test on that box returned HTTP 200 in about 51 s, ~2.6 tokens/s. OmniRoute is explicitly the wrong fit for this small VM.
- The Agent OS *plan* treats `TumeloRamaphosa/Linux-Studex-` as the reference design (QEMU/UTM fleet sketch, Express backend, MCP-style tools, Docker sandboxes, LLM mesh to LM Studio then Ollama): `/workspace/plans/os-fde/operating-system-plan.md`. That plan is honest that `scripts/orbit.sh --deploy` is still a stub, the 14-VM farm is not proven, the backend in that repo listens on all interfaces, MCP routes are unauthenticated in the current code, and sandboxes fall back to unsandboxed local execution if Docker is missing.

**In progress / designed, not installed from these papers:**

- Studex Computer plan (OS image + four hardware tiers, China ODM shortlist for *computers*, not glasses): `/workspace/plans/studex-computer-plan-2026-11-07.md`. A 12 Nov status line in that file says the draft is unchanged and still needs his yes, and that machine health inside it is stale.
- OmniRoute rollout for the heavier model house (big babushka recommended, Razer as dev station), to wait until after the trips (Russia 18–23 Nov 2026, then China, then Rwanda): `/workspace/plans/omniroute-rollout-2026-11-12.md`. Design only.
- Agent Tool Gateway design (9 Nov): `/workspace/plans/agent-tool-gateway-design-2026-11-09.md`. Plan only; Notion sign-in on Sentinel's 1:1 was still outstanding in later conversation, not re-checked here.

**Blocked / unverified:**

- Little babushka (Mac mini), the intended always-on Model House: last live snapshot 6 Nov 2026 had Model House down; a 11 Nov read-only health check was not run because the machine was offline; Model House must be treated as unverified; no restart without a named yes. `/workspace/plans/os-fde/local-deployment-findings.md` and `/workspace/plans/os-fde/connected-master-plan.md` §0.
- Phase 0 hardening of Linux-Studex- (loopback bind, API auth, Docker fail-closed) was planned but **not started**, because it was gated on that health check. Same sources.
- 12 Nov, 13:05 SAST: MacBook (Robuska's house), Mac mini and the Z Fold6 were recorded offline; Hermes on the documented MacBook agent port was down; MacBook swap was 47/48 GB and disk 94% full. Recorded in `/workspace/plans/studex-computer-plan-2026-11-07.md` (status banner) and `/workspace/plans/omniroute-rollout-2026-11-12.md`.
- Ubuntu LTS as the Studex OS base, factory imaging, and computer-ODM outreach still need his yes (`studex-computer-plan-2026-11-07.md` §9). There is no golden OS image ready to load onto glasses.

**Bottom line for "the OS":** we have a private home repo, a routing policy, a small live LiteLLM instance on Naledi, and paper for a production Agent OS and a factory computer. We do not have a bootable Studex OS that could be built into a pair of glasses today.

### B. The main current product: Droid (Hermes desktop app) and the phone app

**Built (on Cerebrus `origin/main` at `3932a2a`):**

- Droid is a local-first web app (plain ES modules, no build step) with five tabs: Camera, Coach, Conductor, Devices, Agents. It is served from the repo root on loopback and opened at `/apps/droid/`. A later Tauri desktop wrapper is only sketched. Sources: `apps/droid/README.md`, `apps/droid/TEAM.md`, `apps/droid/TAURI.md`, `apps/droid/package.json` at `3932a2a`. `/workspace/cerebrus-main/README.md` already names `apps/droid/` as the Hermes desktop app scaffold.
- **Camera tab:** device picker with profiles for MacBook FaceTime, Fold front, Fold back, and a Zoom-camera placeholder (placeholder only). Uses the camera skill modules. "Detected" only when the browser actually lists a matching camera.
- **Coach tab:** embeds the push-up coach from `skills/camera-vision/` in a same-origin frame. Counting is local (MediaPipe Pose Landmarker, elbow-angle state machine, target 100). Default commentary is built-in rule-based lines (works offline). Optional localhost Ollama and a text-only Gemini proxy (images rejected). POPIA controls are mapped in `skills/camera-vision/README.md`. Event bus: `BroadcastChannel("studex-coach")`, optional loopback SSE. **26** `it(...)` tests in `skills/camera-vision/tests/`.
- **Conductor tab:** on-device hand gestures, local Web Audio "orchestra". A gesture alone can never send, delete, pay or post (`apps/droid/js/conductor/safety.js`, tested). Pointing-down is still TBD (default "next / lower volume").
- **Devices tab:** `apps/droid/devices/registry.json` holds the Attack Shark X66 keyboard as `unverified` until a real host check. BlueZ auto-pair scripts are for Linux hosts, not the MacBook. Also in the older `/workspace/cerebrus-main/apps/droid/` tree at `363bb17`.
- **Agents tab (stub):** Hermes phone link, model bridge (LiteLLM / OmniRoute base URL, no key), and VNC (a URL the user enters). All show "not connected" until a real check. The bridge "Check" calls `/health/liveliness` and may show "reachable" only on HTTP 200. URLs that look like they carry a key are refused. `apps/droid/js/tabs/agents.js` at `3932a2a`. The README is explicit: the Hermes phone link has **no protocol yet**; VNC is a link out, not an embedded viewer; "reachable" is not "authorised".
- **35** `it(...)` tests in `apps/droid/tests/` (gestures, orchestra and the Conductor rule, overlay, camera profiles, devices, VLM hook). The README also records a headless-Chrome check with a fake camera: tabs load, the hand model loads, the badge shows and clears, the overlay updates from coach events. **Not run on a real MacBook, Fold, or Super Agents VM.**
- Privacy draft (not legal advice, not counsel-signed): `/workspace/cerebrus/vault/shared/counsel-decisions/2026-11-12-camera-vision-privacy-popia.md`. Information officer still unnamed. Gemini frame-upload gap reported closed on main in `40e0e5d`.

**In progress:**

- PR #4, branch `agent/llm-engineer/gesture-crosscheck` (commits `54d0ec7`, `2f646b8`): optional local `studex-vision` still cross-check, off by default, loopback only, no cloud fallback, in-memory stills, skipped when more than one person is in frame. Allowed in the privacy draft only if six conditions are met. **Not merged.** `apps/droid/llm/` exists only on that branch (26 further tests). Cited in `apps/droid/TEAM.md`, the privacy draft, `/workspace/cerebrus/vault/apps/droid/INDEX.md`, and `/workspace/plans/pushup-coach-private-https-2026-11-12.md`.
- Private HTTPS through Charlie's Corner so Chrome on the Z Fold6 can get a secure context and start the camera: `/workspace/plans/pushup-coach-private-https-2026-11-12.md`. **Design only. Not installed or routed.** Host, domain and DNS remain open questions. Recommended first host is the MacBook; an always-on machine is an alternative.
- Phone app "Studex Private AI" (Flutter, llama.cpp, small 4-bit models, offline-first, optional model bridge), owned by Gamer: reported in `/workspace/cerebrus-main/vault/shared/deployment-notes/2026-11-12-call-deployment-note.md` (status ~12:07 SAST, before the Droid v1 commit). **Not pushed, not tested on a phone**, needs his yes to open a PR. This is separate from Droid's Agents-tab stub.

**Blocked / waiting on his yes, or on machines being back:**

- Super Agents VM (Droid's target host) is unconfirmed. `apps/droid/README.md`, `apps/droid/TEAM.md`, vault droid index, 12 Nov meeting notes (`/workspace/cerebrus/vault/shared/meeting-notes/2026-11-12-agent-chief-lord-call.md`).
- Private HTTPS for the Fold, and the the private HTTPS gateway client on the Fold, wait on host, certificate/DNS, and his yes (`pushup-coach-private-https-2026-11-12.md` gates G0–G6). MacBook and Fold were offline at 13:05 SAST on 12 Nov, with the MacBook short on disk and swap.
- Model House / Ollama restart for `studex-vision` or optional Ollama commentary needs a named yes (`TEAM.md`, OmniRoute and HTTPS plans).
- Counsel review of the privacy notice, and a named information officer, before any public or client release of the camera skill (privacy draft release gate).
- Pointing-down command still TBD (`apps/droid/README.md`).
- Cloud model spend remains off (`docs/architecture/routing-and-cost-policy.md`).

**Bottom line for Droid:** a real app shell and a working local coach exist in the repo, with tests, but the phone link, model bridge, VNC, private Fold HTTPS, and desktop wrapper are not live. Compatibility with glasses has not been tried, because the glasses have not been bought and the intended hosts were offline at the last check.

---

## 1. Office-hours framing

**Who is it for?** Tumelo first, on his own MacBook and Samsung Galaxy Z Fold6, including travel (Russia 18–23 Nov 2026, then China, then Rwanda) and later Arcade / Gaming World Cup demos. Not clients, not a public product, not under-18s.

**What problem?** The agent desk and the Droid coach live on a laptop screen and a phone. He wants a private, large, wearable display, and later Studex-branded AI glasses that run the OS, talk to Studex compute, and can view or approve robot work. The XREAL One Pro (about R11,735–R12,999 incl. VAT in South Africa; **not bought**) is the off-the-shelf starting point. Local price citations from the Red-DOT room (12 Nov, Dealeo): [DistriNode](https://distrinode.co.za/augmented-reality-glasses-xreal-one-pro-l-ipd-66-75mm-ar-headset-lightweight-wearable-display-x11112-l) about R11,735 (Large IPD listing), [XREAL South Africa](https://xreal.sensofinity.com/products/xreal-one-pro) R12,999, [Evetech](https://www.evetech.co.za/xreal/x/1908) R12,999. Confirm size and stock at purchase time; these figures are a room check, not a live quote in this file.

**Narrowest wedge (the first thing worth proving):** treat the glasses as a plain USB-C DisplayPort monitor. Plug them into the MacBook and, if DeX cooperates, the Fold. Open the existing Droid page (and later the phone app) on that virtual screen. **No new Studex code, no SDK, no manufacturer talks, no glasses camera.** If that is not usable, a custom UI mode, a Unity app, or an ODM project will not save it.

**What "done" looks like for the wedge:** he can wear the correctly sized One Pro, see Droid's five tabs sharply, and finish a short coach or Conductor session on that display, with the same privacy controls as today. Failures (no picture, wrong IPD, Fold will not output DisplayPort, text too small) are recorded, and we stop or adjust before writing code.

---

## 2. Plan-CEO-review (expand / hold / reduce)

Verdict on the full request: **HOLD the long-range hardware story on paper, REDUCE anything that spends or binds us this week, EXPAND only the display-path proof once he says yes to a single purchase.**

| Call | Item | Why |
|---|---|---|
| **REDUCE (now)** | Unity / XREAL SDK work, a glasses-specific app binary, WebXR experiments aimed at the One Pro, buying Beam Pro or XREAL Eye, ODM emails, NDAs, sample orders, "OS built into the glasses", robot control from a glance or gesture | The OS is not a factory image yet. Droid's Hermes link and Fold HTTPS are not live. Official SDK hosts do not list the Z Fold6. WebXR on Chrome Android is phone ARCore, not a DP monitor (see §4). A gesture already cannot send, delete, pay or post; that rule must not be weakened. Spend and China contracts are his gates. |
| **HOLD** | A glasses-friendly UI mode, voice + Hermes on the phone, camera skill layout for a wide virtual screen, China-trip *research* (ODM shortlist, export-control paper, meeting checklist), linking later glasses to Studex compute and robots as a *view and approve* surface | These are real next steps, but they wait on Phase 0 evidence and on separate yeses. The China trip stays after Russia 18–23 Nov. Screening papers can be drafted; nothing is sent. |
| **EXPAND (only after his yes)** | One correctly sized XREAL One Pro for personal Phase 0 tests; then, if the display path works, a Phase 1 UI/voice pass in Droid and the phone app | One unit is enough to learn. Two IPD sizes exist (57–66 mm and 66–75 mm) on the [official One Pro page](https://www.xreal.com/one-pro). Buying the wrong size wastes the test. |

This does not kill Phase 2 or 3. It sequences them behind a cheap, reversible proof.

---

## 3. Plan-eng-review: architecture

### 3.1 Data flow

```text
Phase 0 (no Studex code)
  MacBook or Fold (DeX)
        │  USB-C cable, DisplayPort Alt Mode, 5 V / 1 A
        ▼
  XREAL One Pro (X1 chip does 3DoF anchor / follow on the glasses)
        │  virtual display (up to 120 Hz, claimed 171-inch equivalent)
        ▼
  Existing Droid page or phone UI, unchanged

Phase 1 (Studex UI only)
  Same cable path
        │
        ▼
  Droid / phone "glasses mode" (large type, high contrast, landscape,
  voice-first). Camera and coach still run on the *host* (MacBook or
  Fold), in a secure context (localhost or private HTTPS through
  Charlie's Corner). Frames stay in that browser. Hermes, if later
  linked, is a phone protocol into the Agents tab — not a glasses OS.

Phase 2 (SDK, after a compatible host is proven)
  Supported Android host (Beam Pro or an officially tested Samsung
  flagship) + ControlGlasses + Unity APK built with XREAL SDK
        │  USB-C
        ▼
  Spatial panels on the glasses. Studex compute, if used, is reached
  only through the existing model-router aliases, on-device or over
  Robuska's mom's house, with Charlie's Corner in front. No cloud
  route for camera frames. No keys in the APK.

Phase 3 (ODM pilot, after trips and screening)
  Studex-branded glasses (reference design, not custom optics)
        │  thin display + mics + optional camera
        ▼
  Compute on the phone, a pocket puck, or Studex machines
        │  same local-first router, same privacy controls
        ▼
  Robots: view status / camera and propose actions.
  Approve on a tap or voice confirm, never by glance or gesture alone.
```

The One Pro is a **tethered display with an on-glasses spatial chip**, not a standalone computer. That is why Phase 0 can work with no code, and why "the OS built into the glasses" is a different product (Phase 3).

### 3.2 Failure modes

| Failure | What happens | What we do |
|---|---|---|
| Host has no USB-C DisplayPort output, or the cable is not the supplied DP-capable one | Glasses power on but show no image | Use the official cable; test MacBook first (officially listed); treat Fold as a separate test |
| Wrong IPD size | Blur, cut-off edges, unusable for a long session | Measure IPD before purchase; two official sizes, 57–66 and 66–75 mm |
| Fold DeX or DP output flakes | Some users report seamless DeX; others report One Pro powering on with no mirror / no DeX | Phase 0 records a pass/fail on *this* Fold; do not assume SDK or DeX from a forum post |
| Fold camera page over plain HTTP on a hostname | `getUserMedia` is blocked; `navigator.mediaDevices` is missing | Already designed: localhost on the phone, or private HTTPS through Charlie's Corner (`pushup-coach-private-https-2026-11-12.md`). No public tunnel |
| MacBook disk/swap pressure (94% disk, 47/48 GB swap on 12 Nov) | Test session makes the desk unusable | Do not start a glasses test on a machine that is already in memory crisis; free space first, or use a healthier host |
| Treating WebXR as the Phase 1/2 path | Chrome Android `immersive-ar` is ARCore on the *phone*, in a secure context, not a USB-C monitor session | Do not plan WebXR as the XREAL integration. Keep it as a possible later phone-AR experiment, separate from these glasses |
| Building an SDK app for the Fold without a host check | Official SDK 3.1.0 tested hosts are Beam Pro and Samsung S25 (S24 for 3.0.0). Display output is not SDK support | Phase 2 starts with the published host list, or with written confirmation from XREAL, not with a guess |
| Optional XREAL Eye camera used in a coach or Hermes path | New camera of a person; POPIA applies; first-person capture and mixed-reality recording have their own accessory rules | Eye is out of Phase 0–1. Any Eye use is a new privacy paper plus his yes. Same controls as the draft: off by default, live badge, no frame storage, local only, no face ID, no under-18s without guardian consent |
| Gesture or glance later used to send, pay, delete or post | Breaks the Conductor rule already in `apps/droid/js/conductor/safety.js` | The rule is unchanged on any display, including glasses and future ODM units |
| Remote path without a router master key, or a published inference/camera port | Exposure of the house or of camera pages | Charlie's Corner, private resources only. Ports already forbidden in the HTTPS and OmniRoute plans stay unpublished |
| China ODM / chip / firmware on an Entity List or export-controlled path | Legal and reputational break | Screen every vendor and component before any NDA, sample or payment. Counsel first. No restricted parties |

### 3.3 Test plan (engineering)

Behaviour tests are listed under each phase's acceptance tests in §5. Standing rules for every phase:

- No invented "connected" or "secured" lights. A pass is a real check on real hardware, a failing public-access check, or a test command with output.
- Camera tests follow the draft POPIA controls and only run in a secure context.
- Counsel has not signed the privacy notice; camera work stays personal / internal until that gate and his yes.
- Do not restart Model House, Ollama, Hermes, or Charlie's Corner from this paper.

---

## 4. Research (cited)

### 4.1 XREAL One Pro as a plain USB-C DisplayPort display

Yes, that is the official general-use path. The [XREAL One Pro product page](https://www.xreal.com/one-pro) requires a USB-C port with DisplayPort output (footnote 1). The onboard X1 chip does native 3DoF anchor and follow on the glasses, claimed 3 ms motion-to-photon latency, up to 120 Hz, Sound by Bose, electrochromic dimming, and two IPD sizes (57–66 mm and 66–75 mm). Official connect-device documentation lists direct cable connection for devices that support DP video output and can supply 5 V / 1 A, including MacBook Pro, Mac mini, Windows laptops, Android phones (Galaxy S-series is the example), iPhone 15 and later, Steam Deck, and consoles ([XREAL One Series "connect a device" tutorial](https://tutorials.xreal.com/de/docs/glasses/one-series/first-use/connect-device/)). Anchor and follow modes are listed as available on MacBook and on Android with or without desktop mode. Ultrawide mode is listed for Android *with* desktop mode (for example DeX) and for MacBook, not for plain Android phone mirroring.

**macOS:** the same tutorial lists MacBook; the [XREAL South Africa One Pro support page](https://xreal.sensofinity.com/pages/one-pro-support) says to use System Settings → Displays, and that setting the glasses as the primary display lets you close the lid (or dim the built-in panel). This is ordinary extended-display behaviour, not an SDK app. An older developer landing page still mentions "Nebula for Mac Beta" under screen mirroring ([XREAL Developer](https://developer.xreal.com/)); current SDK notes say Nebula is no longer maintained. Phase 0 on the MacBook should use the system display path, not Nebula.

### 4.2 Android, Samsung DeX, and the Z Fold6

Official support: on Samsung phones, [XREAL's support text](https://xreal.sensofinity.com/pages/one-pro-support) says that with DeX enabled the phone and glasses run in dual-screen mode, and the glasses keep displaying if the phone screen is turned off. That is the right Phase 0 path on the Fold.

The Fold6 itself is **not** on an official "guaranteed compatible" list we could find. Community reports go both ways: one [r/Xreal thread](https://www.reddit.com/r/Xreal/comments/1nu0ex0/xreal_one_with_samsung_galaxy_6fold/) describes XREAL One + Galaxy Z Fold6 in DeX as plug-and-play; a [DeX setup post](https://www.reddit.com/r/SamsungDex/comments/1lasfne/my_wearable_spatial_dex_setup/) shows Fold6 + One Pro; another [r/Xreal thread](https://www.reddit.com/r/Xreal/comments/1mm3zek/fold_6_not_connecting_to_glasses/) reports a Fold 6 powering One Pro but not mirroring or entering DeX. Phase 0 must test *this* Fold and record the result. User reports are not acceptance.

### 4.3 XREAL SDK (Unity / Android) and the Eye

Current developer path: **XREAL SDK for Unity**, latest listed release **3.1.0** (published 25 Nov 2025) at [developer.xreal.com/download](https://developer.xreal.com/download/). It is a Unity XR plugin (XRI / AR Foundation). To run a 3D / AR app from an Android phone (rather than Beam Pro), the user installs **ControlGlasses** and uses a *supported* host. XREAL says it only tests Samsung flagship models. SDK 3.1.0 compatibility notes name **Beam Pro** and **Samsung S25**. SDK 3.0.0 names **Samsung S24**. A third-party walkthrough is consistent with this and adds a warning that is worth treating as a planning constraint: the phone needs DP output *and* separate SDK host compatibility; "Display output alone does not prove SDK support"; turn **DeX off during SDK development**; do not upgrade development devices to Android 16 until XREAL says otherwise ([VR Expert / VRX guide](https://ai.vr-expert.com/en/blog/building-an-xreal-one-pro-unity-sdk-app)).

The Z Fold6 is **not** in the 3.1.0 or 3.0.0 tested-host notes. Older NRSDK 1.10.2 lists Galaxy Z Fold3 among devices tested for a different generation. That is not a Fold6 guarantee. Phase 2 does not start on the Fold until XREAL lists it or a written exception exists.

**XREAL Eye** is a separate 12 MP, 1.35 g module. Official [Eye page](https://www.xreal.com/eye): it adds first-person photo/video and **6DoF spatial anchoring** for the One series (SDK 3.1.0 also requires a glasses firmware update for 6DoF). The same page states **Beam Pro is needed** for mixed-reality capture that composites AR content with the first-person view. Ordinary photo/video with the Eye is described as first-person capture; support-page text says One / One Pro can be paired with the Eye for photography and recording, and the temple shortcut becomes shutter / record when the Eye is attached ([SA support page](https://xreal.sensofinity.com/pages/one-pro-support)). The Eye is not in Phase 0 or 1, and it is a new camera for POPIA purposes if we ever use it.

There is no first-class native Java/Kotlin SDK on the current download page. Enterprise APIs exist behind a partner request (older NRSDK notes). Phase 2 should assume Unity unless a later official native path is chosen in writing.

### 4.4 WebXR in Chrome on Android

Chrome on Android can run **WebXR** `immersive-ar` sessions, but only in a [secure context](https://developer.mozilla.org/en-US/docs/Web/API/XRSystem/requestSession) (HTTPS or localhost) and, for AR, only on an [ARCore-supported device with Google Play Services for AR](https://developers.google.com/ar/develop/webxr/requirements). That session is rendered for the **phone** (and similar ARCore hosts). It is not a documented way to present a WebXR session into a USB-C DisplayPort pair of glasses. Google's newer [Android XR / WebXR](https://developer.android.com/develop/xr/web) path is for Android XR devices, which the One Pro is not.

**Planning consequence:** Phase 0–1 should treat the One Pro as a monitor. Do not budget a WebXR rewrite as "XREAL compatibility". A later phone-only WebXR experiment is out of scope unless he asks for it.

### 4.5 What it takes to make our own glasses in China

This is an ODM / reference-design programme, not an optics startup. It should reuse the *process* already written for Studex computers in `/workspace/plans/studex-computer-plan-2026-11-07.md` §6–8 (RFQ, NDA, screening, factory imaging, ICASA/NRCS, export-control, POPIA), not the computer shortlist itself.

**Reference designs (official):**

- Qualcomm [AR Series](https://www.qualcomm.com/xr-vr-ar/products/ar-series): **Snapdragon AR1 Gen 1** is positioned as a single-chip platform for lightweight AI / smart glasses (capture, notifications, on-glass AI; see also the [AR1 product brief](https://docs.qualcomm.com/doc/87-86507-1/87-86507-1_REV_B_Snapdragon_AR1_Gen_1_Platform_Product_Brief.pdf)). **Snapdragon AR2 Gen 1** is a distributed, multi-chip platform for higher-performance see-through AR viewers ([AR2 product brief](https://docs.qualcomm.com/doc/87-61722-2/87-61722-2_REV_A_Snapdragon_AR2_Gen_1_Platform_Product_Brief.pdf)).
- **Goertek** publishes an [AR glasses reference design](https://www.goertek.com/en/content/details62_233801.html) on Snapdragon AR2 Gen 1, Snapdragon Spaces ready, claimed 105 g, 38° vertical FOV, 8 MP RGB + 1.3 MP 6DoF cameras, Wi-Fi 7. A 27 Feb 2023 [Goertek / Qualcomm announcement](https://goertek.com/en/content/details15_180670.html) describes it as the first production-ready AR2 viewer reference, companion to Snapdragon 8 phones, claimed under 2 ms glasses-to-host latency, with PC and other hosts to come later. Goertek also lists a [lightweight AI glasses reference design](https://goertek.com/en/content/details62_233805.html) on a Qualcomm platform (Micro LED + waveguide, multimodal AI). These are vendor claims, not Studex test results.
- **Luxshare** is widely reported as a Tier-1 wearable / glasses assembler (for example in [SightFront's ODM explainer](https://sightfront.com/inside-a-smart-glasses-odm/)). This paper did not find a Luxshare product page that publishes an AR glasses reference design, MOQ or price. Treat Luxshare as a screening candidate, not as a sourced quote.

**MOQ and cost:** official Goertek and Qualcomm pages **do not state** a minimum order quantity or a unit price. SightFront's explainer says Tier-1 firms typically have no published MOQ because they run key-account programmes. A third-party 2026 sourcing guide ([SourcifyChina AR manufacturer tier list](https://www.sourcifychina.com/ar-manufacturer-tier-list/)) publishes ranges (for example white-label MOQ 500–1,000, private label 1,500–5,000+, and dollar unit prices by tier). **Those figures are unverified marketing / audit claims and must not be used as a budget or an RFQ number.** The only sourced MOQs already on file at Studex are for *mini PCs* (for example Adreamer, 100 branding / 200–500 custom configuration) in the computer plan — not for glasses.

**What a China trip can actually do:** walk the reference-design labs, ask the same class of questions as the computer-plan checklist (MOQ, factory image / Secure Boot, Linux or Android host OS, certifications including ICASA later, firmware SBOM, export-control exposure, payment terms, IP ownership, sample lead time), and come home with notes and, only if he has already said yes, a request for samples. No NDA is signed and no money moves without a separate yes after screening.

---

## 5. Phases

Each phase has a goal, a tight scope, acceptance tests, and an approval gate. Later phases do not start because an earlier paper exists. They start when the previous gate has passed and he has named the next yes.

### Phase 0 — External screen (no code)

**Goal.** Prove that an XREAL One Pro is a usable private display for the existing Droid desktop app and, if DeX works, the phone UI.

**Scope.** Buy nothing until he says yes, including size. Plug the official cable into (a) the MacBook and (b) the Z Fold6 in DeX. Open the already-served Droid page on that display (MacBook: `http://localhost:<port>/apps/droid/` as in `apps/droid/README.md`). On the Fold, only use a path that is already a secure context if the camera will be started (phone localhost, or the private HTTPS route if that project has already been approved and is up). No new features, no SDK, no Eye, no Beam Pro, no DNS, no ODM contact.

**Acceptance tests.**

1. MacBook: glasses appear in macOS Displays; a Droid tab is readable in both follow and anchor modes; sound from the glasses is optional but noted.
2. Fold: pass or fail for DP output and DeX dual-screen is written down, with the One UI / Android version. A fail here does not fail the MacBook path.
3. IPD: he can wear the unit for a short session without obvious cut-off or blur. If not, stop and reconsider size.
4. Coach (optional in this phase, only in a secure context): Start is still a deliberate tap; the "Camera live" badge and the OS indicator show; the camera stops when the page is backgrounded. No frames leave the host.
5. With any private route disconnected, a camera page is not reachable from the public internet (same spirit as the HTTPS plan's verification step).

**Approval gate.** His yes to (1) this phase, (2) buying one unit of a named IPD size from a named seller, and (3) which machines are used for the test. No code change is authorised by this phase. If the MacBook is still tight on disk or swap, free space or pick another host first.

### Phase 1 — Glasses-friendly UI, voice, Hermes on the phone, camera skill

**Goal.** Make the existing apps comfortable and voice-first on a large virtual screen, without an SDK.

**Scope.** A "glasses mode" in Droid (and in the phone app once that app is in Cerebrus): large type, high contrast, landscape / ultrawide layout, fewer small hit targets, optional always-on caption of the last coach or agent line. Voice in and out using the current `speechSynthesis` path (Kokoro later, already planned in the routing policy). Hermes on the phone: replace the Agents-tab stub with a real protocol only after Gamer and he agree the design; still no keys in the UI. Camera skill: layout and typography for the wide display; same POPIA controls; still host-side cameras, not the Eye. Private HTTPS for the Fold remains the Sentinel plan already on file, with its own gates.

**Acceptance tests.**

1. In glasses mode on the One Pro, all five Droid tabs are usable without leaning in to read (checklist: Camera, Coach, Conductor, Devices, Agents).
2. A short coach set can be started, paused, and ended by voice or large on-screen controls; built-in commentary is audible on the glasses.
3. Camera off by default; badge + OS indicator; backgrounding stops the camera; no frame storage (repeat the skill's existing controls on the glasses display).
4. Hermes status is "connected" only after a real check; otherwise it stays "not connected".
5. Existing unit tests still pass (`apps/droid` 35 tests, `skills/camera-vision` 26 tests), plus new tests for the glasses-mode layout helpers and for the Conductor rule (gestures still cannot send, delete, pay or post).
6. No public camera endpoint; traffic stays on-device or on the private mesh through Charlie's Corner.

**Approval gate.** Phase 0 passed on at least one host. His yes to a Cerebrus branch and PR for the UI work (`agent/sentinel/...` or the owner named in `TEAM.md`). Separate yeses remain in force for private HTTPS, DNS, Model House restarts, and opening a PR for the Flutter phone app.

### Phase 2 — SDK integration

**Goal.** One spatial Studex demo on officially supported XREAL hardware (agent panels anchored in space, optional robot *status* feed if one already exists).

**Scope.** Unity project with XREAL SDK 3.1.0 (or the then-current stable), ControlGlasses, a host that XREAL has tested (Beam Pro or a listed Samsung flagship). If we want the Fold to be that host, first get it onto the official list or a written exception. 3DoF by default. 6DoF and the Eye only with a new privacy paper and his yes. No keys in the APK. Model calls use existing aliases, local first. DeX off during SDK work, as vendor guidance says. Disclose XREAL SDK data collection in the in-app notice, next to ours, as their terms require.

**Acceptance tests.**

1. Hello-MR (or equivalent sample) runs on the chosen official host.
2. A Studex spatial desk (one chat or approvals panel + one status panel) stays anchored in 3DoF for a five-minute session.
3. Disconnecting the glasses exits cleanly (the 3.1.0 notes mention a prior background-exit bug; we re-test).
4. Network capture or an equivalent check shows no camera-frame egress to cloud; `studex-client` and cloud aliases are not used for camera input.
5. Destructive actions still require a tap or voice confirm.
6. The demo is internal; it is not a store release and not a client ship.

**Approval gate.** Phase 1 accepted. His yes naming the SDK host (and any extra hardware, such as Beam Pro). His yes to accept XREAL's SDK terms and privacy disclosure. No Eye / 6DoF without a separate yes.

### Phase 3 — ODM pilot for Studex glasses

**Goal.** After Russia 18–23 Nov 2026, use the China trip to explore — not to buy — a Studex-branded glasses pilot on a reference design, with the Studex software stack owned by us, linked to Studex compute, and able to view / approve robots later.

**Scope.** Screening paper first (vendors, SoCs, firmware houses, Entity List, export-control). Candidate conversations with firms such as Goertek (published AR2 and AI-glasses references) and Luxshare (assembler candidate), plus any smaller ODM he names after the paper. Studex owns software, OS policy, branding and the agent stack. The glasses stay a thin client: display, mics, optional camera. Heavy inference stays on the phone, a puck, or Studex machines, through the same router. Factory imaging and Secure Boot questions follow the computer-plan checklist. Robots: a view-and-approve surface only; no robot interface exists in the current Droid or Agent OS trees, so this waits on that work. SA import (ICASA, NRCS) and POPIA are in the paper before any consumer story.

**Out of scope for this phase:** designing our own optics, waveguides or chips; signing an NDA; paying a deposit; placing a sample or production order; flashing a half-finished OS; shipping glasses to clients.

**Acceptance tests (trip / paper, not a factory acceptance).**

1. A screened shortlist (at least two names, with reasons and red flags) is in a local paper, with sources, and names no restricted parties.
2. Meeting notes answer the checklist questions, or record "not answered".
3. No NDA, payment or sample exists unless a later, named yes created it; if a sample is later approved, it boots a written image, has a camera off-by-default path, and is logged in inventory.
4. Any camera on a sample is treated as personal information and is not used until the privacy draft is extended and counsel has a chance to review.

**Approval gate.** His yes to the screening paper before the trip. A **separate** yes before any NDA. A **separate** yes before any sample order, payment, or contract. Counsel / export-control sign-off before money or signatures. Phase 0 (and preferably Phase 1) should already have taught us whether a wearable Studex desk is even worth manufacturing.

---

## 6. Blast radius and interrogate

### 6.1 Blast radius

**What this change is.** Not a code change. A product plan that could later add a display path, a UI mode, an SDK app, and a hardware programme.

**The one fact an early start is safe because of:** Phase 0 is an external monitor. It does not require a Cerebrus commit, a new network path, or a new camera. The One Pro has no built-in first-person RGB camera until an Eye is attached. **Proof level: unproven on our hardware** (glasses not bought; MacBook and Fold offline at the last recorded check). It is supported by official DP-display docs, not by a Studex test.

**Risks (kept):**

- **Fold assumed to be an SDK host.** Official 3.1.0 notes do not list it. Chance: high if we skip the check. Cost: wasted Unity work. Check: Phase 0 display test, then official host list before Phase 2.
- **WebXR used as a shortcut.** Chrome Android AR is ARCore on the phone. Chance: high if someone "just adds WebXR". Cost: a feature that never appears on the glasses. Check: reject WebXR as an XREAL acceptance test.
- **Camera skill on the Fold without private HTTPS.** Already analysed in the HTTPS plan. Chance: certain on a non-secure origin (`getUserMedia` will not start). Cost: a dead demo, or a temptation to open a public tunnel. Check: keep the HTTPS plan's "no public resource" rule.
- **Eye module treated as "just a webcam".** New personal information, possible mixed-reality recording via Beam Pro, firmware and 6DoF coupling. Chance: medium once the accessory is in the bag. Cost: POPIA breach or counsel failure. Check: Eye is out of Phase 0–1.
- **"OS on the glasses" over-claimed.** Linux-Studex- is a stubby design; Droid is a browser app; Naledi is a small loopback router. Chance: high in launch or partner talk. Cost: credibility, and a factory conversation we cannot support. Check: use the status section as the only public-internal wording.
- **Supply-chain and export-control.** US-origin SoCs, Entity List parties, SA government perception (already flagged for computers). Chance: material for Phase 3. Cost: blocked shipments or a deal we must unwind. Check: screen before NDA.
- **Conductor / robot safety.** A later spatial or ODM gesture path could quietly bypass `authorizes: false`. Chance: medium in Phase 2–3. Cost: an unintended send, post, payment or robot motion. Check: the safety tests stay mandatory; robot motion is never gesture- or glance-authorised.
- **MacBook health and travel timing.** A glasses test on a machine that is already at 94% disk and nearly full swap can take the desk down before Russia. Chance: high if ignored. Cost: lost work on the travel machine. Check: health first, or another host.

**Cleared (for this paper, not for hardware):**

- Phase 0 need not touch `ops/model-router` or Naledi.
- Phase 0 need not merge PR #4 or restart Model House.
- Writing this local file does not change Cerebrus, DNS, or Charlie's Corner.

**Before any merge or purchase:** Phase 0 hardware pass/fail on the named host. No PR is required for Phase 0.

### 6.2 Interrogate (design probes)

Intent, in our own words: make today's Studex OS and phone/desktop apps work on XREAL glasses, starting with a display, and later explore building Studex AI glasses in China that carry our software and connect to our compute and robots.

Hardware could not be run. There are **no verified findings** in the pstack sense (a failing command on real code or real glasses). The following are **unverified design risks** that survived a read of the tree and the vendor docs. They should be treated as questions the first tests must answer, not as bugs already proven.

1. **SDK-on-Fold is a hidden assumption.** The Droid README already targets the Fold for camera work, but XREAL's current SDK tested-host list does not include it. A plan that "just integrates the SDK on his phone" can fail after a purchase.
2. **Agents tab is a stub.** A glasses-friendly "Hermes on the phone" in Phase 1 has no protocol to hook to (`apps/droid/js/tabs/agents.js`, README honest limits). UI typography can ship; a live link cannot, until that work exists.
3. **Two "phone apps".** Droid-in-Chrome-on-the-Fold and Gamer's unpushed Flutter "Studex Private AI" are not the same binary. Phase 0–1 must name which one is under test, or both, separately.
4. **Secure context vs DeX.** DeX may show Chrome on a big screen while the origin is still insecure if someone opens a mesh HTTP URL. Glasses do not make an insecure origin secure.
5. **Robot link has no current API in this tree.** Phase 3 robot language must stay "view and approve, once a robot interface exists", not "we will drive robots from the glasses on this trip".
6. **Travel window is tight.** Russia is 18–23 Nov. A purchase, an IPD miss, or a Fold miss can burn the only week before departure. Phase 0 can slip to after Russia; Phase 3 research can still go to China if the screening paper is ready.

Dropped as findings (not proven, or already handled in existing papers): "we must vendor MediaPipe before Phase 0" (Phase 0 has no code; offline vendoring is already a documented later option); "Naledi must run OmniRoute for glasses" (rejected by the model-router README).

---

## 7. Compliance, privacy and spend (standing)

- **POPIA.** Camera frames of a person are personal information. The draft in `vault/shared/counsel-decisions/2026-11-12-camera-vision-privacy-popia.md` applies to the coach, the Conductor, the Fold, and any later glasses camera (including an Eye or an ODM camera). Off by default, live badge, no frame storage, local or private-mesh processing only, no face recognition, purpose limit, one-tap delete of derived stats, plain-language notice, no under-18s without guardian consent. Counsel review and a named information officer are required before public or client use.
- **Export control.** Screen ODMs, SoCs and firmware houses (US EAR, Entity List) before NDA or payment. Do not take a factory image or a sample that we cannot legally import or support. Reuse the computer-plan risk list; do not assume a glasses SoC is automatically fine because a PC part was.
- **Spend.** No purchase, subscription, sample, NDA, or contract from this file. Cloud model spend stays off. Local sellers' prices above are a room check, not an order.
- **Network.** On-device or Robuska's mom's house only. Charlie's Corner for remote screens and the private Fold HTTPS path. No public camera resource.

---

## 8. Decisions needed from Agent Chief Lord

1. **Accept this sequencing?** Phase 0 (display, no code) before any UI work, SDK, or manufacturer contact.
2. **Buy one XREAL One Pro?** Yes or no. If yes: which IPD size (57–66 mm or 66–75 mm), and which seller. Nothing is bought until that yes.
3. **Which machines for Phase 0?** MacBook, Fold, or both. If the MacBook is still tight on disk or swap, say whether to free space first or use another host.
4. **Push this PRD to Cerebrus later?** It is local only today. A push needs his yes and a branch, after a secret scan, not to `main`.
5. **China trip after 18–23 Nov:** yes to a *screening paper* and meeting list only, or wait until Phase 0 has passed? NDAs, samples and contracts stay later, separate yeses.
6. Still open from other plans, and they affect this one: Super Agents VM; private HTTPS host and domain; Model House / Ollama restart; counsel and information officer for the camera skill; pointing-down command.

---

## 9. Sources

**Internal (read-only):**

- Cerebrus `origin/main` `3932a2a`: `apps/droid/README.md`, `TEAM.md`, `TAURI.md`, `package.json`, `js/tabs/agents.js`, `devices/registry.json`, `tests/`
- `/workspace/cerebrus-main/`: `README.md`, `CONTRIBUTING.md`, `apps/droid/` at older `363bb17`, `skills/camera-vision/`, `skills/agent-collaboration/README.md`, `ops/model-router/README.md`, `ops/remote-access/README.md`, `docs/architecture/routing-and-cost-policy.md`, `vault/shared/deployment-notes/2026-11-12-call-deployment-note.md`
- `/workspace/cerebrus/`: `docs/prd/2026-11-12-studex-glasses-and-xreal-compat.md`, `vault/apps/droid/INDEX.md`, `vault/shared/counsel-decisions/2026-11-12-camera-vision-privacy-popia.md`, `vault/shared/meeting-notes/2026-11-12-agent-chief-lord-call.md`
- `/workspace/plans/`: `omniroute-rollout-2026-11-12.md`, `pushup-coach-private-https-2026-11-12.md`, `agent-tool-gateway-design-2026-11-09.md`, `studex-computer-plan-2026-11-07.md`, `os-fde/operating-system-plan.md`, `os-fde/local-deployment-findings.md`, `os-fde/connected-master-plan.md` (architecture method only; no restricted names copied here)

**External:**

- https://www.xreal.com/one-pro
- https://www.xreal.com/eye
- https://developer.xreal.com/ and https://developer.xreal.com/download/
- https://tutorials.xreal.com/de/docs/glasses/one-series/first-use/connect-device/
- https://xreal.sensofinity.com/pages/one-pro-support
- https://ai.vr-expert.com/en/blog/building-an-xreal-one-pro-unity-sdk-app
- https://developers.google.com/ar/develop/webxr/requirements
- https://developer.mozilla.org/en-US/docs/Web/API/XRSystem/requestSession
- https://developer.android.com/develop/xr/web
- https://www.qualcomm.com/xr-vr-ar/products/ar-series
- https://www.goertek.com/en/content/details62_233801.html
- https://goertek.com/en/content/details15_180670.html
- https://goertek.com/en/content/details62_233805.html
- Community DeX / Fold notes (not official): https://www.reddit.com/r/Xreal/comments/1nu0ex0/xreal_one_with_samsung_galaxy_6fold/ , https://www.reddit.com/r/SamsungDex/comments/1lasfne/my_wearable_spatial_dex_setup/ , https://www.reddit.com/r/Xreal/comments/1mm3zek/fold_6_not_connecting_to_glasses/
- Unverified third-party MOQ/price talk only, not a budget: https://www.sourcifychina.com/ar-manufacturer-tier-list/ and https://sightfront.com/inside-a-smart-glasses-odm/
