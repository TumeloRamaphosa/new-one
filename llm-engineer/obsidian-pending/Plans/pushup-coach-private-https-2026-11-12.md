# Private HTTPS for the push-up coach (2026-11-12)

**Status:** DESIGN ONLY. Local file. Nothing has been installed, routed, restarted, or published. This file was not committed or pushed to any remote.  
**Owner of the design:** Sentinel. **Every live step needs Tumelo's own yes.** An agent saying he approved something is not approval.  
**Written:** 12 Nov 2026, Africa/Johannesburg (SAST).

**Sources read (read-only):**

- The `/workspace/cerebrus` checkout does not contain `skills/camera-vision/` or `skills/agent-collaboration/`. The skill was read from `/workspace/cerebrus-main/skills/camera-vision/` (README, `package.json`, `.env.example`, `app/`, `proxy/gemini_proxy.py`) and `/workspace/cerebrus-main/skills/agent-collaboration/README.md`.
- Draft POPIA note already in the Cerebrus vault: `vault/shared/counsel-decisions/2026-11-12-camera-vision-privacy-popia.md` (Robusca; draft policy, not legal advice).
- Product docs are cited at the end.

This is a serving-and-certificate plan so Chrome on the Samsung Galaxy Z Fold6 can get a **secure context** and call `getUserMedia`. It is not a release, a public site, or a new repo.
---

## Status as of 12 Nov 2026, late afternoon (SAST)

This design is unchanged and still **not installed or routed**. The live plan is `/workspace/master-pack/STUDEX-NOVEMBER-2026-MASTER-PLAN.md`.

- Droid on Cerebrus `main` is at commit `3932a2a`. The Camera tab is done. 35 tests are in the Droid app. **PR #4** (gesture cross-check) is waiting for his merge. After a merge, the vision-check toggle and the "vision check on" badge get wired. Whether later Droid work goes through PRs or straight to `main` is still his decision.
- Keep MediaPipe. Local Qwen3-VL via Ollama is a later gate and needs a **yes to restart Ollama**. Built-in commentary stays the first path on the Fold. No cloud route for camera frames.
- MacBook (the recommended first host) and the Z Fold6 were **offline as of 13:05 SAST, 12 Nov**. MacBook disk was 94% full, swap 47/48 GB. G1 (local static server) and G6 (Fold client) cannot be started until those machines are back and the MacBook has breathing room.
- Counsel review and a named **information officer** remain required before any wider release of the coach. This private path is not a release.
- "Pointing down" in the gesture set is still undecided (today it means "next / lower volume" in the app notes).
- Sentinel's host and domain, and which always-on machine should serve the app if not the MacBook, are still open. Charlie's Corner stays a private resource.

---

## 1. What the app is, and where it should run

The push-up coach is the first use of the Camera Vision skill. It is a small **static web app**: `index.html`, `styles.css`, and ES modules under `app/js/`. There is no required application server.

- **Rep counting** runs in the phone's Chrome tab with MediaPipe Pose Landmarker (loaded from a CDN unless later vendored). Frames are processed in the browser. Counting does not call a vision model per frame.
- **Default commentary** is built-in rule-based lines. It works offline and needs no key and no backend.
- **Optional Ollama commentary** is configured in the page and, today, defaults to the host's local Ollama URL. That is a same-machine path. It is not something the Fold can call unless a later, approved proxy is added. Port **11434 stays unpublished**.
- **Optional Gemini commentary** goes through `proxy/gemini_proxy.py`, which binds to **loopback only** (default port 8788), reads the key from the environment, and stays off unless someone starts it. Its browser allow-list today accepts only localhost origins, so a Charlie's Corner hostname would be rejected until a later approved change. Leave this off for the Fold. Camera frames must not go to a cloud model (see §6).

**How it is served today (MacBook test path in the skill README):**

```bash
cd skills/camera-vision/app
python3 -m http.server 8787
```

Then open `http://localhost:8787/` on that same machine. Port 8787 is the documented default; any free port is fine if it is taken. `file://` will not get a camera.

**For this plan:** run that static file server on one machine already on Robuska's mom's house (the private mesh). Bind it to **localhost only**. Recommended first host is Robuska's house (the MacBook), which is where the skill is already documented to be tested. An always-on machine can be chosen instead; that is an open question, not a wipe or a flash.

Charlie's Corner (the private HTTPS gateway) then terminates HTTPS and proxies to `http://localhost:8787`. The phone never talks to port 8787 directly.

Never publish ports **11434, 4000, 4173, 20128**, or the coach ports **8787** and **8788**.

---

## 2. Why the Fold needs HTTPS

`getUserMedia` and `enumerateDevices` are available only in a [secure context](https://developer.mozilla.org/en-US/docs/Web/Security/Secure_Contexts). On an insecure origin, `navigator.mediaDevices` is `undefined` and the camera cannot start. The skill already throws: "Camera access needs a secure context (localhost or HTTPS)."

A context counts as secure when the page is delivered over trusted HTTPS, or from the device's own localhost. That is why `http://localhost:8787/` works in Chrome on the MacBook, and why the same HTTP URL on a hostname the Fold reaches over the mesh will **not** unlock the camera.

Chrome on Android also will not treat a clicked-through certificate warning as a dependable secure context for this purpose. The [Chromium guidance on powerful features](https://www.chromium.org/Home/chromium-security/deprecating-powerful-features-on-insecure-origins/) lists `getUserMedia` as restricted to secure origins, recommends localhost or a valid certificate, and treats a self-signed interstitial as a last-resort testing path — and the "treat this HTTP origin as secure" flag on Android needs a rooted device, which we will not do.

The phone therefore needs a hostname that Chrome on the Fold trusts for HTTPS, with no warning, so that `window.isSecureContext` is true and the user can allow the camera.

---

## 3. How the private path should work

Recommended shape:

1. Static app listens on localhost:8787 on the chosen host.
2. A **private HTTP/HTTPS resource** is created in Charlie's Corner, with SSL enabled, pointing at that localhost port over `http`.
3. The Fold installs and connects the [the private-mesh Android client](<PRIVATE_GATEWAY_DOCS>) (it sets up a system VPN path). Access is granted only to Tumelo's user and that device.
4. In Chrome on the Fold, open `https://<private-hostname>/`. The client resolves the name privately, traffic stays on the tunnel, and the site connector terminates TLS and reverse-proxies to the local file server.
5. Nothing is reachable from the public internet. [the private HTTPS gateway's private HTTP docs](<PRIVATE_GATEWAY_DOCS>) are explicit: the user must connect with the the private HTTPS gateway client first; the hostname does not grant access from the open internet.

Do **not** create a the private HTTPS gateway **public** resource for this app. A public resource is on the internet, with a login page as the bouncer. That is public exposure, which this plan forbids.

---

## 4. Certificate options

The hostname used in Chrome must present a certificate the Fold already trusts. Three realistic options:

| Option | How it works | Trust in Chrome on Android | What becomes public | Operational cost | Verdict |
|---|---|---|---|---|---|
| **A. the private HTTPS gateway-managed cert on a private hostname** | Charlie's Corner is given a real hostname on a domain already configured in the private HTTPS gateway, SSL is enabled, and the control plane obtains a certificate and pushes it to the site. The site terminates TLS. See [private HTTP / HTTPS](<PRIVATE_GATEWAY_DOCS>). | Yes, if the cert is from a public CA (the usual Let's Encrypt path). No warning, normal padlock. | The certificate's hostname is recorded in Certificate Transparency, as with any public-CA cert. The *app* still should not resolve or answer on the open internet. | Needs a domain in the private HTTPS gateway. ACME **DNS-01** is the safe challenge type (no public HTTP listener). That often means a public DNS record or a delegation (NS or CNAME) so the CA can see a TXT challenge. **Any DNS change is its own gate.** | **Recommended**, if Tumelo is willing to approve the DNS needed for the cert. |
| **B. The mesh's built-in HTTPS certificates** | The private mesh can issue publicly trusted certificates for its own machine hostnames (DNS-01 is handled by the mesh, not by a custom zone). The Fold must be on the mesh and open the mesh HTTPS URL, or Charlie's Corner must be set to use that certificate. | Yes, same public-CA trust as option A. | Enabling this feature publishes the **machine hostname** in Certificate Transparency, a public ledger. Access stays on the mesh, but the name is visible. Do not turn it on if a machine name is sensitive; rename first. | No custom DNS zone is required. It is a mesh-admin switch plus a cert issuance on the host. That switch is still a gate. | Good fallback when we do not want a custom domain, if Tumelo accepts the CT name publication. |
| **C. Local CA (for example mkcert)** | A private certificate authority signs the hostname. The CA certificate must be installed in the Fold's user trust store (Android: Settings → Security → Encryption and credentials → Install a certificate → CA certificate). | A **self-signed leaf alone will not reliably satisfy Chrome on Android**. The user gets a warning; click-through is not a trustworthy secure context. A user-installed CA can work, but it is a serious trust decision (anyone with the CA private key can impersonate sites to that phone), and some Chrome-on-Android versions have been reported to still reject user CAs because of Certificate Transparency checks. | Nothing in public CT, if no public CA is used. | Must install a CA on the Fold, protect the CA private key in the secure box, and never share it. Poor fit for a phone we want to "just open." | **Not recommended** except as a last resort, and only with an explicit yes to install a CA on the phone. |

**Do not** try to get a Let's Encrypt certificate with an HTTP-01 challenge that opens a public port. If ACME is used, use DNS-01 only. the private HTTPS gateway can issue certificates itself with DNS-01 when its authoritative DNS and ACME client are enabled, or it can sync certificates from its HTTPS front end; both are documented in the self-host config guides cited below.

The private hostname should be a boring, non-sensitive name (for example a coach label on a domain Tumelo already uses). Do not put personal or internal machine nicknames in a name that will appear in Certificate Transparency.

---

## 5. Auth in front, and what stays private

**Use the private-resource model, not the public SSO/PIN page.**

- [Private resource authentication](<PRIVATE_GATEWAY_DOCS>) is deny-by-default. Grant the resource only to Tumelo's the private HTTPS gateway user (and, if useful, only the Fold as a machine client). Roles can be used later; start narrow.
- [Platform SSO, PIN, passcode, email OTP and shareable links](<PRIVATE_GATEWAY_DOCS>) are the tools documented for **public** resources. They sit in front of something the internet can already reach. Do not make this app public in order to put a PIN in front of it.
- Once the the private HTTPS gateway client is connected and mapped to the user, the private HTTPS gateway can forward `Remote-User` and related identity headers to the upstream app. The static coach does not need those headers for the first pass.

The static server must not listen on a LAN or mesh interface "as a shortcut." Only Charlie's Corner should be reachable, and only through the connected client. No public tunnel, no published ports, no studex-group.com record unless Tumelo separately asks for a public preview (this plan does not).

---

## 6. Camera frames and POPIA

Camera frames of a person are personal information. The draft vault note already requires private HTTPS behind Charlie's Corner, no open ports, and no public tunnels.

For this private Fold path, hold these controls:

- The camera starts only after a deliberate Start tap. A visible "Camera on" indicator stays up. The OS camera indicator is not suppressed.
- Frames are processed in the Fold's browser memory for pose counting. They are not stored, not written to disk, not sent to logs, and not uploaded.
- The optional "send occasional snapshots" form check stays **off**. Do not enable Gemini or any cloud route for camera input. Commentary on the phone uses the built-in lines unless a later, approved local path is added.
- If Ollama commentary is ever offered to the Fold, it must go through a loopback service on Studex machines and then through the same private HTTPS route. Port 11434 is never published. That is a later gate, not part of the first path.
- Purpose stays rep counting and coaching. No face recognition, no biometric templates, no training on the frames.

This private personal use is not a public or client release. Counsel review and a named information officer remain required before any wider release, as the draft already says.

---

## 7. Phased gates (each needs Tumelo's own yes)

No machine is changed under this document alone.

| Gate | What happens | Needs Tumelo's yes | Stop if |
|---|---|---|---|
| G0. Accept this plan | Confirm host (recommended: Robuska's house), cert option (recommended: A), and that this stays private. | Yes. | He wants a different host, option B or C, or no route at all. |
| G1. Local static server | Start `python3 -m http.server` (or a small supervised file server) on localhost:8787 on the chosen host. Confirm `http://localhost:8787/` still works on that machine. | Yes, naming the host. | The process binds beyond loopback. |
| G2. DNS record, if any | Add or delegate only what ACME DNS-01 or the the private HTTPS gateway domain requires. No public A/AAAA that makes the coach itself a public website. | Yes, naming the exact record. **DNS is always a separate gate.** | The change would publish the app on the open internet. |
| G3. Certificate | Issue or enable the chosen cert (the private HTTPS gateway-managed, or mesh built-in HTTPS, or — only if explicitly chosen — a local CA installed on the Fold). | Yes, including acceptance of Certificate Transparency for the hostname if a public CA is used. | A secret or private key appears in chat, git, or a ticket. Rotate and stop. |
| G4. Charlie's Corner route | Create a **private** HTTP/HTTPS resource, SSL on, destination = localhost:8787 on that site, grant only Tumelo (and the Fold if machine grants are used). | Yes, naming the route and hostname. | The resource is created as public, or a forbidden port is published. |
| G5. Restarts | Any restart of the file server, the site connector, or Charlie's Corner that this work needs. | Yes, naming the process. | A restart would drop unrelated production paths without a plan. |
| G6. Fold client | Install and connect the the private HTTPS gateway Android app on the Fold, then verify in Chrome (see §8). | Yes. | The hostname loads with the client disconnected or from a public network. |
| G7. Later, optional | Proxy local commentary, vendor MediaPipe for offline use, or any Gemini path. CORS, keys, and POPIA must be re-checked. | Separate yes. Default remains built-in commentary only. | A key would go to the browser, or frames would leave the device / private mesh. |

---

## 8. Verification on the Fold

Do these in Chrome on the Galaxy Z Fold6 after G4–G6. Do not paste host secrets into chat; report pass/fail and screenshots if useful.

1. With the the private HTTPS gateway client **disconnected**, the private hostname does not load the app (it should fail to resolve or fail to connect). That is evidence it is not public.
2. Connect the the private HTTPS gateway client. In Chrome, open `https://<private-hostname>/`. There is a normal padlock and **no** certificate warning.
3. In the Chrome console: `window.isSecureContext` is `true`, and `navigator.mediaDevices` is defined.
4. Allow the camera when Chrome and Android ask. Press **Start**. The on-screen "Camera on" indicator is visible, and the OS camera indicator is visible. Front and back cameras can be selected; folding or unfolding may re-enumerate devices.
5. Complete a short count (a few reps is enough). Confirm commentary can use the built-in lines without any optional brain.
6. Confirm, from a quick look at the session, that no snapshot-to-model option was turned on and that ports 11434, 4000, 4173, 20128, 8787 and 8788 are not published.

If the padlock is missing, if `isSecureContext` is false, or if `navigator.mediaDevices` is missing, stop and do not work around it with a click-through warning or a rooted-device Chrome flag.

---

## 9. Rollback

- Disable or delete the Charlie's Corner private resource. The app immediately stops being reachable from the Fold.
- Stop the localhost file server on the host.
- If a DNS record was added only for this cert, remove it (separate yes if someone else now depends on it; if it was added only for this gate, removing it is part of rollback).
- Leave mesh HTTPS, if it was already on for other reasons, as it was unless this work turned it on — in that case, turning it off is a separate yes, because it may affect other names.
- If a local CA was installed on the Fold, remove that user CA from the phone's credential store.
- The MacBook localhost path (`http://localhost:8787/`) remains the fallback for testing on the host itself.

---

## 10. Out of scope / do not

- Do not push, commit, or copy this into a remote as part of writing it.
- Do not publish 11434, 4000, 4173, 20128, 8787 or 8788.
- Do not create a public the private HTTPS gateway resource, a public tunnel, or a studex-group.com record for this app.
- Do not put keys, tokens, or non-loopback addresses in this file, in git, or in chat.
- Do not enable snapshot-to-model, Gemini, or any cloud route for camera frames.
- Do not install a CA on the Fold, change DNS, issue a cert, or create a route without a named yes.
- Do not treat this private path as a public or client release.

---

## 11. Open questions for Tumelo

1. Which host should serve the static app on localhost:8787 — Robuska's house (as in the skill README), or an always-on machine? (The MacBook was offline and tight on disk at 13:05 SAST, 12 Nov.)
2. Confirm cert option A (the private HTTPS gateway-managed cert on a private hostname). If yes, which domain already in Charlie's Corner should the hostname sit on, and are you willing to approve the DNS-01 record or delegation?
3. If A is not wanted, do you accept option B (mesh built-in HTTPS), including that the machine hostname is published in Certificate Transparency?
4. Will the the private HTTPS gateway Android app be installed and connected on the Fold (required for a private resource)?
5. First path limited to static files plus built-in commentary (recommended)? Local Ollama or Gemini for the phone would be a later gate.
6. Should MediaPipe stay on the HTTPS CDN for now, or be vendored under `app/vendor/` so the Fold can run without that extra fetch?
7. Merge PR #4 (gesture cross-check) and Robusca's branch — yes or no? After a merge, the vision toggle and badge get wired.
8. Should later Droid work go through PRs, or continue straight to `main`?
9. What should "pointing down" do?
10. Name an information officer, and confirm counsel review, before any release beyond this private path.
11. Yes or no to restart Ollama (needed before any later local Qwen3-VL commentary path)?
12. Sentinel's host and domain, if the coach hostname should sit with Sentinel?

---

## 12. Citations (retrieved 12 Nov 2026)

**The app and privacy**

- Skill layout and serve command: `/workspace/cerebrus-main/skills/camera-vision/README.md` (static `app/`, port 8787, Fold notes, Charlie's Corner already named as the HTTPS path).
- Draft POPIA controls: `/workspace/cerebrus/vault/shared/counsel-decisions/2026-11-12-camera-vision-privacy-popia.md`.

**the private HTTPS gateway (Charlie's Corner)**

- Private HTTP/HTTPS, cert push, client-only reachability: [docs.the private HTTPS gateway.net/manage/resources/private/private-http](<PRIVATE_GATEWAY_DOCS>)
- Private grants (users, roles, machines): [docs.the private HTTPS gateway.net/manage/resources/private/authentication](<PRIVATE_GATEWAY_DOCS>)
- Public-resource SSO, PIN, passcode (not used here): [docs.the private HTTPS gateway.net/manage/resources/public/authentication](<PRIVATE_GATEWAY_DOCS>)
- Android client (VPN connect, then use a normal browser): [docs.the private HTTPS gateway.net/manage/clients/platforms/android](<PRIVATE_GATEWAY_DOCS>)
- DNS-01 / ACME in self-hosted the private HTTPS gateway: [docs.the private HTTPS gateway.net/self-host/advanced/private-config-file](<PRIVATE_GATEWAY_DOCS>) and [docs.the private HTTPS gateway.net/self-host/advanced/config-file](<PRIVATE_GATEWAY_DOCS>)
- Why wildcards need DNS-01, not HTTP-01: [docs.the private HTTPS gateway.net/manage/resources/public/wildcard-resources](<PRIVATE_GATEWAY_DOCS>)

**Chrome / secure contexts / certificates**

- Secure contexts: [MDN — Secure contexts](https://developer.mozilla.org/en-US/docs/Web/Security/Secure_Contexts), [W3C Secure Contexts](https://w3c.github.io/webappsec-secure-contexts/), [MDN — getUserMedia](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia)
- Powerful features, including `getUserMedia`, restricted to secure origins; limits of self-signed testing and Android flags: [Chromium — Deprecating Powerful Features on Insecure Origins](https://www.chromium.org/Home/chromium-security/deprecating-powerful-features-on-insecure-origins/)
- Local HTTPS and why a locally trusted CA is required for custom hostnames: [web.dev — How to use HTTPS for local development](https://web.dev/articles/how-to-use-local-https), [Let's Encrypt — Certificates for localhost](https://letsencrypt.org/docs/certificates-for-localhost/)
- Secure-context APIs present only on secure origins (Chrome M74+): [WebRTC PSA, discuss-webrtc](https://groups.google.com/g/discuss-webrtc/c/QUdwwa-83K8)
