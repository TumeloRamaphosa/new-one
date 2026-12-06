# Launch sites readiness — 13 Nov 2026

**Audit time:** Fri 13 Nov 2026, morning, Africa/Johannesburg (SAST)  
**Launch:** Kronendal, Tue 17 Nov 2026. Sites must be live by end of Mon 16 Nov 2026.  
**Scope:** read-only load, HTTP status, obvious broken links/images, typo and price checks, POPIA/privacy/terms links, checkout path, and a banned-name scan. No merge, deploy, DNS change, or Shopify edit. Fix PRs only for clear text bugs in repos; none were opened (see below).  
**Method:** live HTTP fetches, Vercel project/domain/deployment reads, GitHub PR and CI reads. Shopify Admin product scope was denied; some Shopify product URLs later returned 429, so those are marked unchecked. Mobile: viewport tags were checked; no device-lab screenshots were taken. The www.studex-group.com app is a JavaScript shell, so its rendered mobile view was not confirmed from markup alone.

Counsel hold still applies: ART Engineering, Natalia and Uvelka stay off every public page unless counsel has answered and he has said yes. A further banned vendor name must not appear either.

---

## Top 3 blockers

1. **The official Global Markets URL is the wrong site, and it names people and companies that must stay off the launch.**  
   [markets.studex-group.com](https://markets.studex-group.com) redirects to [globalmarkets.pplx.app](https://globalmarkets.pplx.app/), a June 2026 SA–Russia Trade Week recap. That page names **Natalia** (Mordvinova), **ART Engineering**, **Uvelka**, and a banned vendor that must not be named here. A second public preview, [studex-global-markets-floor.vercel.app](https://studex-global-markets-floor.vercel.app/), also names **Uvelka**. This needs his yes to take those URLs down or replace them before Monday, and to keep Global Markets on its own line, separate from Stud-Bot.

2. **Prices on live pages do not match, and the Rise price has not been confirmed.**  
   Shopify and the group apex page already sell or quote **StudBot Rise at R4,599**. The Stud-Bot launch repo on `main` still says **R2,599/month** and “57 signed, 43 slots left”. Open [Stud-Bot-Launch- PR #1](https://github.com/TumeloRamaphosa/Stud-Bot-Launch-/pull/1) replaces those with a placeholder and is not merged. Hermes still shows draft ex-VAT tiers: Starter R1,500, Company R2,800, Agentic Rise R4,500. A Shopify SKU titled “Tier 4 — Operator ($4,500 / month)” is priced at **R75,000**. He needs to pick the public prices before anything is treated as launch-ready.

3. **There is no launch-ready Stud-Bot page on a public URL.**  
   There is no Vercel project for `TumeloRamaphosa/Stud-Bot-Launch-`. The README still points at a Base44 app that loads only as a Base44 shell. The Shopify event page still advertises a **Saturday 26 September 2026** showcase at Kronendal. PR #1 (privacy/terms, price placeholder, footer cleanup) is still open and undeployed. He needs to pick the live URL, the price, then yes to merge and deploy.

---

## Readiness table

| Site | URL | Live? | What's broken | What's missing | What needs his yes |
|---|---|---|---|---|---|
| Studex Meat (Shopify; source of truth for cart and checkout) | https://studexmeat.com (www redirects here). HTTP 200, Shopify checkout. | Yes, store loads. | **Coffeee typo is the Shopify product title, handle, alt text and on-page name**, not theme chrome: [Coffeee – Fully Washed](https://studexmeat.com/products/coffeee-fully-washed-wet-process) (from R400). Honey product handle is `1-nbsp-honey-processing` (HTML leftover in the slug). Coffee, StudBot Rise and Tier 4 product pages all reuse a **Wagyu Boerewors “Product Details” block**. Privacy policy is a generic template and **does not mention POPIA**. Footer legal links go to `/pages/about?view=…` as well as `/policies/…`. Stale event page still says **26 September 2026** ([Heritage & the Future — StudBot Launch](https://studexmeat.com/pages/heritage-the-future-studbot-launch-26-september)). Homepage sample of 10 CDN images returned 200. Banned names not found on the homepage. Trade Week product pages were rate-limited (429) and were not re-read. | POPIA-specific privacy wording. A current Tuesday 17 Nov launch page (or the September page taken down). Confirmed Rise price. Coffee titles cleaned up. Uganda-only vs Rwandan coffee offering is not stated. | **Shopify edits** (not a GitHub PR): rename Coffeee title/handle, fix the honey slug, remove or rewrite the Boerewors block, replace the 26 September page, confirm or unpublish Rise at R4,599, and review Tier 4 at R75,000 and any Trade Week SKUs. **Price yes** on Rise and any agent tiers sold on this store. |
| Stud-Bot launch page | Repo: [TumeloRamaphosa/Stud-Bot-Launch-](https://github.com/TumeloRamaphosa/Stud-Bot-Launch-/). Open PR: [#1](https://github.com/TumeloRamaphosa/Stud-Bot-Launch-/pull/1) (open since 16 Oct 2026, not merged). | **No public launch URL.** No Vercel project named for this repo. `stud-bot-launch.vercel.app` is 404. README live link [app.base44.com/superagent/…](https://app.base44.com/superagent/69ee5456163ccedcfd976e65) returns a Base44 shell, not the campaign page. Closest live stand-ins: the Shopify Rise product (R4,599, pre-order) and the stale 26 September Shopify page. | On `main`, [landing-page/stud-bot-page.html](https://github.com/TumeloRamaphosa/Stud-Bot-Launch-/blob/main/landing-page/stud-bot-page.html) still shows **R2,599/month**, “57 signed. 43 slots left”, footer “FNB Woodmead”, and no privacy/terms. It bundles Global Markets access into the Stud-Bot offer (line-mix). CTAs are WhatsApp and email, not Shopify checkout (OFFER.md says payment should go through a Shopify payment link). | A production hostname. Merge of PR #1 (placeholder price, POPIA draft privacy/terms, FNB and unverified counts removed). Vercel (or other) production deploy. Chosen price written in. | **Price** (R2,599 vs R4,599 vs placeholder vs Hermes drafts). **Merge** PR #1 after the price is in. **Deploy** to a public URL. **DNS** if it should live on a studex-group.com host. |
| Global Markets (must stay separate from Stud-Bot) | Official: https://markets.studex-group.com → https://globalmarkets.pplx.app/ (200). Other public builds: [stud-ex-global-markets.vercel.app](https://stud-ex-global-markets.vercel.app/) (MVP shell, 200; no custom domain). [studex-global-markets-floor.vercel.app](https://studex-global-markets-floor.vercel.app/) (floor preview, 200; no custom domain). | The custom domain is live, but it is the June Trade Week recap, not a launch site. The MVP and floor builds exist only on vercel.app. | **Banned-name breach on the official domain:** Natalia, ART Engineering, Uvelka, and a banned vendor appear on globalmarkets.pplx.app. The floor preview names **Uvelka** (“Uvelka / Grainstar path”). No privacy or terms on these URLs. The June programme, “Africa’s Davos”, and Super Agent prices (from R3,500 / R7,500) are stale or unaligned with the draft tiers. Super Agents and meat export copy are mixed into this page. | A clean Global Markets launch/preview page, kept off the Stud-Bot line, with POPIA/privacy/terms, and with those names removed. Custom domain should point at the approved build, not the Trade Week recap. | **DNS** (retarget or take down markets.studex-group.com). **Deploy** of a clean page. Immediate **takedown / access change** on the pplx.app recap and the floor preview until the names are gone. |
| Coffee Command | https://studex-coffee-command.tumelor.chatgpt.site (200) | Page loads, but it is an internal command centre, not a storefront. Dates still say **Daily Command · 6 September 2026** and **Thirty September. Conditional launch.** It reports no verified supply, lot, roast slot or qualified buyer, and “keep all six gates closed.” | Stale September dates. Public chatgpt.site URL for an ops board. Not a customer coffee shop. | A public coffee storefront for Monday, unless the decision is that coffee sells only through studexmeat.com (“there is no second store,” per the group site). POPIA is mentioned as a workstream, not as a customer policy page. No RoboNoir waitlist was found at obvious URLs. | Whether this URL is allowed to stay public for launch week, and whether coffee is Uganda-only, Rwanda on the meat store, or a separate storefront. |
| Studex Verifiable Network | https://studex-verifiable-network.tumelor.chatgpt.site (200) | Yes, the page loads. | chatgpt.site preview host, not a studex-group.com domain. It presents Global Markets and Agentic Rise in the same narrative. No obvious privacy/terms. Banned names not found in the fetched markup. | A production hostname if this is part of the Monday set. Legal links. | **DNS / deploy** if it should be on a group domain. Confirm it is in the launch set. |
| Hermes intake | https://hermes-intake.vercel.app/ (200). Latest production deploy: **11 Nov 2026, 09:58 SAST**, state READY. Only domain: hermes-intake.vercel.app. | Yes. Form loads. Viewport is set. No payment is taken (quote form only). | https://hermes.studex-group.com returns **502**. No `/privacy` or `/terms` pages (404). Draft prices are shown on the form: **Starter R1,500, Company R2,800, Agentic Rise R4,500, all ex-VAT and pending approval**, plus Custom / Not sure. Those do not match Shopify Rise at R4,599 or the launch-repo R2,599. | Custom domain working. Linked POPIA privacy and terms pages (consent text is on the form, but there is no policy URL). Approved prices, or the draft badge kept until he picks them. | **Price** on the three tiers. **DNS** to repair or point hermes.studex-group.com. |
| www / apex group site | https://www.studex-group.com (200, Vercel project `studex-sovereign-trade-platform`) and https://studex-group.com (200, Vercel project `studex-hub`, same as studex-hub.vercel.app). Hub production deploy: **7 Nov 2026, 01:08 SAST**. | Both hostnames load, but they are **two different sites**. Apex is the group landing (meat, coffee, markets, wheat, Hermes). www is a “StudEx Sovereign Trade Platform” JavaScript app (markup only; rendered content not confirmed). | Apex quotes **StudBot Rise, R4,599** (same as the Shopify pre-order) and has **no privacy/terms/POPIA links**. Nav “OS” points to https://studex-group.com/os.html, a **public command-centre page** with credential prompts and internal machine status (no secrets copied here). “Open the Dark Factory” points to https://factory.studex-group.com, which is **404**. “Open the markets page” goes to the Trade Week recap above. `trade.studex-group.com` is listed on the www project in Vercel but did not resolve from the audit network. | One canonical group site on both www and apex. Legal links on the hub. OS and factory links taken off the public nav, or those hosts actually working and gated. | **DNS**: point www and apex at the same approved site, or redirect one to the other. **Deploy** if the Sovereign Trade Platform should stay only on trade.studex-group.com. Confirm R4,599 may stay on the hub. |
| Arcade | Repo PR: [Linux-Studex- #8](https://github.com/TumeloRamaphosa/Linux-Studex-/pull/8) (open, mergeable, `mergeable_state: clean`, +21,679 / 299 files). Preview already live: https://studex-arcade.vercel.app/ (200). Production deploy **6 Nov 2026, 10:10 SAST**, READY. Vercel also lists custom domain `studx-arcade.studex-group.com` (typo, missing “e”); that host did not resolve from the audit network. | Preview is live. The PR itself is not merged, so this is not the repo-main launch yet. | No GitHub Actions run on the PR head SHA. The only check is CodeRabbit, conclusion **skipped**. Domain typo (`studx-` not `studex-`). Arcade copy also mentions Global Markets, HQ CONNECT, and a World Cup date of **17 December 2026, Kigali TBC** (the month plan has 20 Dec). | His merge yes. A CI run if he wants one before merge. A correctly spelled custom domain if Arcade is in the Monday set. Align the World Cup date. | **Merge** PR #8. **Deploy** (already on Vercel; confirm this preview is the build he wants, and whether the Linux-Studex- tree should be the source). **DNS** to a correctly spelled host, not `studx-arcade`. |

---

## Extra notes

### Coffeee typo
Found on studexmeat.com as **product data**, not theme or page-template wording: title `Coffeee - FULLY WASHED (WET) PROCESS`, handle `/products/coffeee-fully-washed-wet-process`, image alt and card name. Also listed on [Speciality Coffee](https://studexmeat.com/pages/speciality-coffee). GitHub code search under the user account returned no `Coffeee` hit, so there is no repo PR that can fix the live store. Other coffee prices on that page: Natural R270, Honey from R350, Aerobic from R380.

### Prices currently in public view
| Place | What it shows |
|---|---|
| Shopify StudBot Rise | R4,599, pre-order, monthly framing |
| studex-group.com (apex) | StudBot Rise, R4,599, 1kg Biltong Gold |
| Stud-Bot-Launch- `main` | R2,599/month, founding cap 100, “57 signed” |
| Stud-Bot-Launch- PR #1 | `{{STUDBOT_MONTHLY_PRICE}}` placeholder |
| Hermes intake | Draft ex-VAT: Starter R1,500, Company R2,800, Agentic Rise R4,500 |
| Shopify Tier 4 Operator | Title says $4,500/month; checkout price R75,000 |
| Trade Week recap | Super Agents from R3,500 / R7,500 |

Checkout on the meat store is Shopify-hosted (the source of truth). Hermes and the group hub do not take a card. The undeployed Stud-Bot HTML sends people to WhatsApp or email, not to Shopify. The Rise product says month one is charged at Shopify checkout and later months are invoiced until automatic billing is on.

### Banned names
- **Found:** [globalmarkets.pplx.app](https://globalmarkets.pplx.app/) (also served at markets.studex-group.com) names Natalia, ART Engineering, Uvelka, and a banned vendor. [studex-global-markets-floor.vercel.app](https://studex-global-markets-floor.vercel.app/) names Uvelka.
- **Not found** in fetched markup: studexmeat.com homepage, studex-group.com apex, Hermes, Coffee Command, Verifiable Network, Arcade preview, Stud-Bot repo landing HTML.
- **Unchecked:** Shopify Trade Week product pages (HTTP 429). Those URLs exist on the sitemap and should be read before Monday.

### RoboNoir waitlist
No live waitlist was found at robonoir.studex-group.com, robonoir.vercel.app, or similar hosts.

### Arcade deploy needs (if he says yes)
1. Merge [PR #8](https://github.com/TumeloRamaphosa/Linux-Studex-/pull/8). There is currently no Actions result to rely on; CodeRabbit was skipped.  
2. Confirm the existing Vercel project `studex-arcade` (live at studex-arcade.vercel.app since 6 Nov, before the PR date of 11 Nov) is the build he wants, or reconnect it to the merged repo path `agents/gamer/arcade/`.  
3. Optional DNS: a correctly spelled host. Do not leave `studx-arcade.studex-group.com` as the public name.  
4. Nothing should go live on a custom domain without his yes.

---

## Fix PRs opened

None. The clear typo (Coffeee) and the honey `nbsp` slug live in Shopify product data, which this audit was not allowed to edit. No matching typo was found in a GitHub repo that could be fixed by a pull request.
