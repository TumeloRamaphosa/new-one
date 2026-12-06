# The Studex Computer: Plan (draft for Agent Chief Lord's yes)

> **12 Nov 2026 status (SAST):** This draft is unchanged and still needs his yes. It is not the live master plan. Use `/workspace/master-pack/STUDEX-NOVEMBER-2026-MASTER-PLAN.md`.  
> Machine health in this file is **stale**. As of 13:05 SAST, 12 Nov: MacBook, Mac mini and Z Fold6 were offline; Hermes on port 8642 was down; MacBook swap was 47/48 GB and disk 94% full. OmniRoute remains design-only and waits until after the trips: `/workspace/plans/omniroute-rollout-2026-11-12.md`.

Prepared by LLM ENGINEER, 7 Nov 2026 (SAST). Status: DRAFT. Nothing gets bought, installed, sent or booked without his yes.

## 1. Vision
One Studex machine that comes with our agent fleet (Hermes, OpenClaw, Model House) and local models already on it. It works offline first, keeps data on the device (POPIA), and ships in four tiers: Education, Business, Enterprise and Government.
- Phase 1 (now): prove it on Apple machines we already own.
- Phase 2 (China trip, this month): our own Linux-based computer, built by Chinese ODMs, with the Studex OS image loaded at the factory.

## 2. Inputs from the Drive folder (StudBot source package, Katjana, Sep 2026)
- README, CONNECTION-PROMPT, FLEET-PROTOCOL, ONBOARDING-PROMPT, WHATSAPP-BRIDGE: the fleet roster (14 agents), how agents connect, and red lines (no data leaves our private network, no destructive commands, no key files).
  - This is the base for the agent layer the Studex Computer will ship with.
- Studex-Software-Requirements-Intake (.md/.html): the client intake form, which already asks "cloud / must stay in SA / on-premises (sovereign)" and POPIA questions.
  - We reuse it as the order form for each tier.
- Existing pricing tiers (R599 to R85k a month) are a ready-made model: hardware plus a monthly agent subscription.
- The "00 START HERE" subfolder is empty. The "Notebook Videos" subfolder was not opened.
- Note: the onboarding file contains banking and contact details. They are deliberately NOT copied here.

## 3. Phase 1: Apple stack (the "Studex Computer v0")
| Layer | Robuska's house (MacBook Pro M1 Max) | Little babushka (Mac mini) |
|---|---|---|
| Models | Ollama 0.40.8, MLX | Ollama 0.40.15 |
| Gateway | Model House (LiteLLM) on port 4001 | Model House on port 4001 (auth-gated) |
| Agents | Hermes 0.22.5, OpenClaw 2026.7.1-2 | Hermes 0.22.7 |
| UI | Open WebUI (research: 0.13 with terminal, browser and desktop tabs, and model handoff) | none |
| Computer-use | Mage-VL-Cowork 4B (research only, needs a security check first) | none |

Phase 1 milestones (each needs his yes):
1. Upgrade Hermes to v0.23 and OpenClaw to 2026.11.1, after a backup. The Snyk critical finding is still open after the upgrade.
2. Evaluate Open WebUI 0.13 as the single "desk" in front of Model House.
3. Sandbox-test Mage-VL-Cowork 4B on the Orgo VM, never on the host.
4. Write a "golden image" spec: the list of services, models and agent configs. This becomes the Phase 2 factory image.
5. Reach 22 GiB or more free on the Mini (cleanup pack B+C+D+E).

## 4. Phase 2: Linux OS base, distro options
| Option | Pros | Cons | Fit |
|---|---|---|---|
| A. Ubuntu 24.04/26.04 LTS | Best driver support (AMD XDNA, Intel NPU, Ollama), long-term support | Canonical branding/licensing review | **Recommended base** for Edu, Business and Enterprise |
| B. Debian 13 | Fully free, stable; Radxa/CIX Arm support | Slower to get new NPU drivers | Arm boxes, Government build |
| C. Fedora/RHEL-family (AlmaLinux) | SELinux, enterprise familiarity | Smaller consumer ecosystem | Enterprise alternative |
| D. openKylin / Kylin / UOS (Chinese) | Required for Chinese government xinchuang | Not wanted for SA government sovereignty; perception risk | Only if an ODM's China-domestic line demands it |

Studex OS = our base distro + a Studex desktop + preinstalled Ollama, Model House, Open WebUI and the agent fleet + full-disk encryption + a signed update channel.

## 5. Tier spec sheets (targets, not quotes)
| Spec | Education | Business | Enterprise | Government |
|---|---|---|---|---|
| Form | 11.6–14" laptop / Chromebook-class, rugged-ish | Mini PC + optional 14" laptop | Mini workstation | Laptop + rugged tablet; desktop |
| CPU/SoC | Intel N-series / Core 3, or Arm (Rockchip/MediaTek) | AMD Ryzen AI 7 350 / Intel Core Ultra 5 | AMD Ryzen AI Max 395 (unified memory) | Ryzen AI / Core Ultra vPro-class; Arm CIX P1 option |
| NPU | ≥10–15 TOPS (optional) | ≥40–50 TOPS | 50 TOPS NPU, ~126 TOPS combined | ≥40 TOPS |
| RAM | 8–16 GB | 32 GB | 64–128 GB unified | 32 GB |
| Storage | 128–256 GB | 1 TB NVMe | 2 TB+ NVMe, two M.2 slots | 1 TB NVMe, self-encrypting (SED) |
| Local models | 1–3B (tutor) | 7–8B plus agents | 30–70B quantized, multi-user | 7–14B fully offline |
| Security | TPM 2.0, parental/kiosk mode, MDM | TPM 2.0, FDE, Secure Boot | TPM, FDE, Secure Boot, BIOS lock, remote attestation | TPM 2.0, FDE, BIOS/firmware source review, port lockdown, tamper seals, SA-only data |
| Durability | Drop/spill tested | Standard | Standard | IP65 / MIL-STD-810H option |
| Target landed price (ZAR, estimate to validate) | R4k–R7k | R10k–R18k | R35k–R60k | R15k–R30k |

## 6. Manufacturer shortlist (sources linked; verify all claims in person)
**Education**
- Bitland (Shenzhen): laptop/board ODM. Lists Lenovo, Google, ASUS, Tongfang and iFlytek as partners, and has Chromebook designs. https://www.bitland.com.cn/page/znzz.html, http://www.bitland.com.cn/product/chromebook.html
- Hampoo (Shenzhen): ODM/IDH for education and office laptops and tablets. Works with Intel and Rockchip. https://www.fmw.com.cn/pinpai/209559.html
- Adreamer: claims 5 years of supplying an education client, with over 500k AI learning devices a year. http://www.adreamertech.com.cn/new/180/195/612

**Business**
- Adreamer (Shenzhen): AI mini PC ODM with a PB10–PB15 range on Win/Linux, custom OS images, MOQ 100 units (branding only) and 200–500 (custom configuration). https://www.adreamertech.com/NewsDetail/7627845.html
- ACEPC: IDH and ODM with BIOS customisation, OEM MOQ 500, factories in Shenzhen, Mexico and Brazil. https://www.acepcs.com/F2M-AI-mini-pc.html
- Gigabee: fanless, industrial and AI edge mini PCs (Core Ultra NPU). https://gigabeetek.com/
- CYX: AI2000 AIPC on Intel Ultra or AMD AI 300. https://www.cyx-minipc.com/ai2000-product/
- Retail reference brands for benchmarking (usually don't do ODM work): Beelink, Minisforum, GMKtec. http://www.adreamertech.com.cn/new/180/195/612

**Enterprise**
- Adreamer PB15 (Ryzen AI Max 395, 128 GB, 2 TB): https://www.adreamertech.com/NewsDetail/7627845.html
- CYX AI2000: see the Business link above.
- Radxa Orion O6 (CIX P1 Arm, 30 TOPS NPU, up to 64 GB, Debian/Ubuntu, UEFI) as an Arm reference design and edge node. https://docs.radxa.com/en/orion/o6

**Government (SA sovereignty, not Chinese xinchuang)**
- Emdoor Information (Shenzhen, A-share listed): rugged tablets and laptops, Linux customisation and hardening, and ODM services from first design to production (EVT/DVT/PVT). https://www.emdoorrugged.com/linux-customization-solutions-for-rugged-devices.html, https://www.prnewswire.com/news-releases/emdoor-information-strengthens-odm-customization-for-rugged-computing-solutions-302869827.html
- Gigabee: industrial and fanless boxes for locked-down kiosks. https://gigabeetek.com/
- Context only: Chinese-government PC makers (Great Wall/Phytium, Tongfang, Inspur, Lenovo Kaitian) build for China's domestic programme. They are a poor fit for SA government, where a "Chinese state supply chain" label is a risk. https://www.chinadaily.com.cn/a/202008/04/WS5f28cc59a31083481725e14b.html, https://www.laitimes.com/en/article/6n9k1_73lum.html, https://pbxscience.com/china-steps-up-push-to-replace-windows-in-government-offices-citing-security-rules/

## 7. China trip meeting checklist
Before the trip:
- [ ] He picks 4–6 ODMs.
- [ ] Send the RFQ pack: tier sheets, Studex OS image requirements, volumes.
- [ ] Sign NDAs.
- [ ] Book meetings in Shenzhen, mostly Longgang, Pingshan and Guangming.
- [ ] Ship a Studex OS test USB image.
- [ ] Bring: the golden-image USB, a model test script (tokens/sec on an 8B model), a TPM/Secure Boot checklist, and the SA plug/ICASA list.

Questions for every ODM:
1. MOQ for (a) branding only, (b) custom configuration, (c) custom board? Unit price at 100, 500 and 1,000 units?
2. Will you flash our Linux image at the factory? Can we enrol our own Secure Boot keys? Is BIOS source or AMI/Insyde customisation available?
3. NPU driver support on Linux (AMD XDNA / Intel NPU / CIX)? Which kernel? Who maintains it?
4. Certifications held: CE, FCC, CB, RoHS. Will you support SA ICASA and NRCS/SABS LOA?
5. Firmware supply chain: who writes the BIOS and EC firmware, and can we have an SBOM? Remote management engine off by default?
6. Sample lead time, bulk lead time, warranty, RMA in SA, spare parts for 3–5 years?
7. Component longevity (memory and SSD brands), and ability to swap to non-Chinese SSDs for the Government tier?
8. Export-control exposure: any US-origin parts that restrict resale?
9. Payment terms, Incoterms (FOB Shenzhen vs DDP Johannesburg), and IP ownership of custom designs?
10. References: existing education, government or enterprise customers outside China?

## 8. Risks
- **Export controls**: US EAR rules on advanced AI chips and Entity List suppliers. Check each ODM and chip against the Entity List. Avoid high-end NVIDIA parts in a China build, and keep AMD/Intel consumer parts.
- **Government security certification (SA)**: SA government buyers may need SITA processes, the State Security Agency (or its successor) to vet "secure" devices, and the B-BBEE/local-content rules (PPPFA). Firmware made in China will draw scrutiny. Plan for local final assembly and imaging in SA, plus independent firmware review.
- **POPIA**: on-device models and SA-only data, encryption at rest, an information officer, and no telemetry by default. Update servers in SA.
- **Import and compliance**: ICASA type approval for radios (Wi-Fi/LTE), NRCS LOA for chargers, and customs duty. Budget 8–12 weeks.
- **Driver and NPU maturity on Linux**: Arm and NPU stacks are still early. For example, Orion O6 driver stacks are labelled development-grade.
- **Reputational**: avoid Chinese government-programme vendors for SA government.
- **Vendor claims are unverified** marketing until samples are tested.

## 9. Next steps needing his yes
1. Yes or no on Ubuntu LTS as the Studex OS base (Option A).
2. Yes on tonight's Phase 1 research: Open WebUI 0.13 and Mage-VL-Cowork in the sandbox.
3. Pick the ODMs to contact. I'll draft the RFQ emails, and nothing gets sent without his yes.
4. Trip dates and city, so meetings can be scheduled.
5. Budget for samples (around 6–10 units across tiers).
6. Yes on talking to an SA compliance adviser (ICASA, NRCS, SITA, POPIA).
