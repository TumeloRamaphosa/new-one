# Hermes — AI Intake Agent: Product Requirements Document

**Classification:** INTERNAL / DRAFT — not for external distribution
**Company:** Studex (South Africa)
**Product owner:** Tumelo Ramaphosa (Agent Chief Lord)
**Document status:** Draft v0.1 — pending owner review and approval
**Date:** 28 October 2026

> **How to read this document:** Statements marked **[ASSUMPTION]** are working assumptions that have not been confirmed and must be validated before build. Values marked **TBD** are unknown and need an owner decision or baseline data. Pricing shown is **draft, ex-VAT, and pending approval**.

---

## 1. Overview

Hermes is Studex's AI intake agent. It meets prospective customers, talks with them by voice to understand what they want, signs them up for an account, starts building their requested solution, takes payment through a cash-flow/payment system, and then walks them through what was built — a preview build, a live website link, and a video — while confirming that a full customer-facing PRD will be delivered to them.

Hermes already exists in one form: a MiniMax-based agent used for WhatsApp lead handling. This PRD describes extending Hermes into an end-to-end intake-to-first-delivery experience.

**[ASSUMPTION]** The voice intake channel(s) (e.g. web voice widget, phone line, WhatsApp voice notes) have not been decided. This PRD is written channel-agnostic; channel selection is an open question (Section 11).

**[ASSUMPTION]** "Starts building what they want" means Hermes triggers Studex's existing agent/OS build tooling to generate an initial preview (e.g. a site, agent configuration, or workflow), not that Hermes alone produces production-ready software.

### 1.1 Problem
- Prospects currently need human time to qualify, scope, and onboard, which slows conversion. **[ASSUMPTION — baseline not measured]**
- Requirements captured informally (chat, calls) are lost or inconsistent, making builds slower.
- Prospects want to see something tangible before or shortly after paying.

### 1.2 Target users
- **Prospective customers:** South African small businesses, companies, and individuals interested in Studex AI agents / Stud-Bot tiers. **[ASSUMPTION]**
- **Internal users:** the Studex owner and team, who approve outbound messages, approve charges, and review builds.

---

## 2. Goals and Non-Goals

### 2.1 Goals
1. Capture a prospect's goals and requirements through a natural voice conversation and turn them into a structured requirements record.
2. Convert qualified prospects into signed-up accounts with POPIA-compliant consent.
3. Shorten the time from first conversation to first visible build.
4. Collect payment through a South African-friendly payment flow, with **human (owner) approval before any charge**.
5. Deliver a consistent package: customer PRD, preview build, website link, and video.
6. Keep the owner in control: no outbound sends and no charges without owner approval.

### 2.2 Non-Goals (for this version)
- Fully autonomous charging or billing without human approval.
- Sending outbound marketing, cold outreach, or follow-ups without owner approval.
- Delivering production-grade, final builds automatically; the preview is a starting point.
- Replacing human sales/support for complex, custom, or enterprise negotiations.
- Committing to any specific payment vendor in this document (vendor selection follows screening).
- Legal advice; compliance requirements here must be confirmed by a qualified reviewer.

---

## 3. User Flow

### 3.1 Step by step
1. **Voice intake** — Hermes greets the prospect, states it is an AI agent, asks for consent to process personal information and (separately) to record the call, then captures goals, requirements, budget, and timeline.
2. **Sign-up** — Hermes creates an account for the prospect (name, email, phone, company), captures POPIA consent and marketing opt-in/opt-out preferences, and verifies contact details.
3. **Start build** — Hermes converts the requirements into a build brief and triggers an initial preview build.
4. **Payment** — Hermes presents the recommended tier/quote (ex-VAT, with VAT shown separately), prepares a payment request, and routes it to the owner for approval before any charge is made.
5. **Elaborate and set expectations** — Hermes reads back an elaborated summary of the request, confirms understanding, and tells the prospect they will receive a full PRD.
6. **Show what was built** — Hermes presents the preview build and explains what it does and what is still to come.
7. **Show the website** — Hermes shares the website/preview link.
8. **Video** — Hermes includes a video (e.g. walkthrough of the build or an explainer) as part of the experience.

**[ASSUMPTION]** Steps 3 and 4 may run in parallel or in either order depending on tier; the order above follows the brief. Whether the build starts before payment is confirmed is an open owner decision (Section 11).

### 3.2 Flow diagram

```mermaid
flowchart TD
    A[Prospect arrives<br/>voice channel / WhatsApp lead] --> B{AI disclosure +<br/>POPIA consent +<br/>recording consent?}
    B -- No --> B1[Offer text-only or human follow-up<br/>no recording, honour opt-out]
    B -- Yes --> C[1. Voice intake:<br/>goals, requirements, budget, timeline]
    C --> D[2. Sign-up:<br/>account + consent + opt-in/opt-out]
    D --> E[3. Start build:<br/>build brief -> preview build]
    D --> F[4. Payment:<br/>quote ex-VAT, VAT shown]
    F --> G{Owner approval<br/>before charge?}
    G -- Rejected / changes --> F
    G -- Approved --> H[Payment request sent<br/>card / EFT gateway]
    H --> I{Payment complete?}
    I -- No --> I1[Reminder only with owner approval<br/>or human follow-up]
    I -- Yes --> J[Receipt / tax invoice]
    E --> K[5. Elaborate request +<br/>promise full PRD]
    J --> K
    K --> L[6. Show preview build]
    L --> M[7. Share website link]
    M --> N[8. Video walkthrough]
    N --> O[Deliverables package:<br/>customer PRD, preview, link, video]
    O --> P[CSAT survey + handoff to Studex team]
```

---

## 4. Features — Functional Requirements per Step

Requirement IDs use the format `HRM-<step>.<n>`. Priority: **P0** = must have for launch, **P1** = should have, **P2** = nice to have.

### 4.1 Step 1 — Voice intake
| ID | Requirement | Priority |
|---|---|---|
| HRM-1.1 | Hermes discloses at the start that it is an AI agent acting for Studex. | P0 |
| HRM-1.2 | Hermes requests POPIA consent to process personal information, explaining purpose, before collecting personal details. | P0 |
| HRM-1.3 | Hermes requests separate, explicit consent before recording; if declined, no audio is stored (transcript/notes only if consented). | P0 |
| HRM-1.4 | Hermes captures structured fields: business name, contact person, goals, problem, required features, channels, budget range, timeline, decision-maker. | P0 |
| HRM-1.5 | Hermes asks clarifying questions when requirements are ambiguous and reads back a summary for confirmation. | P0 |
| HRM-1.6 | Hermes supports English at launch; other South African languages are **TBD**. **[ASSUMPTION]** | P1 |
| HRM-1.7 | Hermes offers a handoff to a human at any time on request. | P0 |
| HRM-1.8 | Hermes never asks for or accepts passwords, card numbers, API keys, or other secrets in conversation; if offered, it declines and redirects to the secure flow. | P0 |
| HRM-1.9 | WhatsApp leads handled by the existing MiniMax-based Hermes can be continued into voice intake with context carried over. **[ASSUMPTION — integration approach TBD]** | P1 |

### 4.2 Step 2 — Sign-up
| ID | Requirement | Priority |
|---|---|---|
| HRM-2.1 | Create a customer account with minimum necessary data (name, email, phone, company). | P0 |
| HRM-2.2 | Record POPIA consent with timestamp, channel, consent text version, and purpose. | P0 |
| HRM-2.3 | Capture marketing preference as a separate opt-in; default is not opted in. | P0 |
| HRM-2.4 | Verify email and/or phone (e.g. one-time link or code delivered through the secure system, not read aloud into chat logs). | P0 |
| HRM-2.5 | Link the intake record, consent records, and account. | P0 |
| HRM-2.6 | Provide access to the privacy notice and a way to request access, correction, or deletion. | P0 |

### 4.3 Step 3 — Start build
| ID | Requirement | Priority |
|---|---|---|
| HRM-3.1 | Generate a build brief from the confirmed requirements. | P0 |
| HRM-3.2 | Trigger Studex's build tooling to produce an initial preview build. **[ASSUMPTION — tooling and interface TBD]** | P0 |
| HRM-3.3 | Track build status (queued, building, ready, failed) and expose it to Hermes and the owner. | P0 |
| HRM-3.4 | On failure, notify the owner and tell the customer a person will follow up — no false claims of completion. | P0 |
| HRM-3.5 | Previews are hosted on a non-production, access-controlled or unlisted URL. | P1 |

### 4.4 Step 4 — Payments
See Section 5 for detail.
| ID | Requirement | Priority |
|---|---|---|
| HRM-4.1 | Present a quote with tier, price **ex-VAT**, VAT amount, and total. | P0 |
| HRM-4.2 | Route every charge/payment request to the owner for approval before it is sent or executed. | P0 |
| HRM-4.3 | Card and payment details are entered only on the payment provider's hosted page — never in chat or voice. | P0 |
| HRM-4.4 | Record payment status and issue receipt/tax invoice on completion. | P0 |
| HRM-4.5 | Payment reminders are sent only with owner approval. | P0 |

### 4.5 Step 5 — Elaborate and set expectations
| ID | Requirement | Priority |
|---|---|---|
| HRM-5.1 | Hermes produces an elaborated version of the request (scope, assumptions, out-of-scope) and reads/presents it back. | P0 |
| HRM-5.2 | Hermes tells the customer they will receive a full PRD and states the expected delivery window (**TBD**). | P0 |
| HRM-5.3 | The customer can correct or add requirements; changes are versioned. | P1 |

### 4.6 Step 6 — Show what was built
| ID | Requirement | Priority |
|---|---|---|
| HRM-6.1 | Present the preview build with a plain-language explanation of what works now and what is pending. | P0 |
| HRM-6.2 | Capture customer feedback on the preview into the requirements record. | P1 |

### 4.7 Step 7 — Show the website
| ID | Requirement | Priority |
|---|---|---|
| HRM-7.1 | Share the website/preview link through the customer's consented channel. | P0 |
| HRM-7.2 | Link sharing to a new recipient or channel requires owner approval. | P0 |

### 4.8 Step 8 — Video
| ID | Requirement | Priority |
|---|---|---|
| HRM-8.1 | Include a video in the experience — either a recorded/generated walkthrough of the preview or a standard Studex explainer. **[ASSUMPTION — which type is TBD]** | P0 |
| HRM-8.2 | Videos must not include other customers' data or any personal information without consent. | P0 |
| HRM-8.3 | Provide captions or a text summary for accessibility. | P2 |

### 4.9 Cross-cutting
| ID | Requirement | Priority |
|---|---|---|
| HRM-X.1 | **No outbound sends** (email, WhatsApp, SMS, calls) without owner approval. | P0 |
| HRM-X.2 | Full audit log of conversations (where consented), approvals, charges, and sends. | P0 |
| HRM-X.3 | Owner dashboard/queue for approvals (charges, outbound messages, link shares). | P0 |
| HRM-X.4 | Secrets are stored in a secrets manager, never in prompts, transcripts, or chat. | P0 |
| HRM-X.5 | Opt-out keywords/requests ("stop", "unsubscribe", "don't contact me") are honoured immediately on every channel. | P0 |

---

## 5. Payments — Cash-Flow System

### 5.1 Principles
- **Human approval before charging:** Hermes may prepare a quote and payment request, but no charge, payment link, debit order, or invoice is sent or executed without owner approval.
- **Prices ex-VAT:** All prices are quoted ex-VAT, with VAT shown as a separate line and a total. **[ASSUMPTION]** Studex's VAT registration status and the applicable rate must be confirmed by finance before tax invoices are issued.
- **No card data in chat:** Payment details are captured only on the provider's hosted, PCI-compliant page.

### 5.2 Payment options (generic — no vendor committed)
South African-friendly options to evaluate:
- **Card payments** via a locally supported, PCI-DSS compliant hosted card gateway (credit/debit, including 3-D Secure).
- **Instant EFT / pay-by-bank** via a gateway that supports major South African banks.
- **Manual EFT** against a tax invoice with a unique payment reference, reconciled by the team.
- **Recurring billing / debit orders** for monthly tiers, if subscription pricing is approved. **[ASSUMPTION]**

Vendor selection is out of scope for this document and must follow Studex's vendor screening and due diligence before any provider is named or integrated.

### 5.3 Draft pricing hooks (pending approval)
| Tier (Stud-Bot) | Draft price (ex-VAT) | Status |
|---|---|---|
| Starter | R1,500 | Draft — pending approval |
| Company | R2,800 | Draft — pending approval |
| Agentic Rise | R4,500 | Draft — pending approval |

**TBD:** whether these are once-off, monthly, or setup fees; what each tier includes; deposit vs full payment; refund policy.

### 5.4 Payment flow
1. Hermes recommends a tier based on captured requirements and explains what is included.
2. Hermes creates a draft quote (ex-VAT, VAT, total) and places it in the owner approval queue.
3. Owner approves, edits, or rejects.
4. On approval, the system sends the hosted payment link or invoice via the customer's consented channel.
5. Payment status is received from the provider (e.g. webhook) and recorded.
6. Receipt/tax invoice is issued; the customer's record is updated.
7. Failed/abandoned payments create a task for the owner; any reminder requires approval.

---

## 6. Deliverables to the Customer

| Deliverable | Description | Timing |
|---|---|---|
| **Customer PRD** | Full requirements document based on the intake: goals, scope, features, assumptions, out-of-scope, timeline, pricing tier. Reviewed by Studex before sending. | TBD (target window to be set) |
| **Preview build** | Initial build generated from the build brief, clearly labelled as a preview. | TBD |
| **Website link** | Link to the preview/website, shared via the customer's consented channel. | With preview |
| **Video** | Walkthrough of what was built or a Studex explainer video. | With preview |

**[ASSUMPTION]** The customer PRD is reviewed by a human before it is sent; sending it is an outbound action requiring owner approval.

---

## 7. Success Metrics

Baselines are not yet measured; all targets are **TBD** until baseline data exists.

| Metric | Definition | Target |
|---|---|---|
| Intake completion rate | % of consenting prospects who complete voice intake | TBD |
| Intake-to-sign-up conversion | % of completed intakes that create an account | TBD |
| Sign-up-to-paid conversion | % of accounts that complete payment | TBD |
| Time-to-first-build | Time from completed intake to preview build ready | TBD |
| Payment completion rate | % of approved payment requests that are paid | TBD |
| Owner approval turnaround | Median time from request to owner approval decision | TBD |
| PRD delivery time | Time from intake to customer PRD sent | TBD |
| CSAT | Post-experience customer satisfaction score | TBD |
| Human handoff rate | % of conversations escalated to a person | TBD (monitor) |
| Consent/opt-out compliance | % of opt-outs honoured within SLA; unconsented recordings | 100% honoured; 0 unconsented recordings |
| Unapproved outbound sends / charges | Count of sends or charges without owner approval | 0 |

---

## 8. Risks and Compliance

### 8.1 POPIA and consent
- **Consent at voice intake:** Hermes obtains consent to process personal information before collecting it, stating the purpose. Consent events are logged.
- **Consent at sign-up:** Consent is reconfirmed and stored with the account (timestamp, channel, version of notice).
- **Recording consent:** Separate, explicit consent is required before recording audio. If declined, no recording is kept.
- **Opt-outs honoured:** Opt-out requests are honoured immediately and propagated across all channels; marketing is opt-in only.
- **Data subject rights:** Customers can request access, correction, or deletion of their information.
- **Minimisation and retention:** Collect only what is needed; retention periods for recordings and transcripts are **TBD** and need confirmation.
- **Information Officer:** Studex's Information Officer registration and responsibilities must be confirmed. **[ASSUMPTION]**
- **Cross-border processing:** Hermes uses a MiniMax-based model; where personal information is processed outside South Africa, POPIA cross-border transfer requirements must be reviewed. **[ASSUMPTION — hosting/processing location to be confirmed]**

### 8.2 Operational controls
- **No outbound sends without owner approval** — applies to email, WhatsApp, SMS, calls, PRDs, links, and payment reminders.
- **No charges without owner approval.**
- **No secrets in chat** — Hermes never requests, repeats, or stores passwords, card numbers, OTPs, or API keys in conversation; secrets live in a secrets manager.
- **AI disclosure** — Hermes always identifies itself as an AI agent.

### 8.3 Risk register
| Risk | Impact | Mitigation |
|---|---|---|
| Misunderstood requirements lead to wrong build | Rework, low CSAT | Read-back confirmation; human-reviewed customer PRD |
| Build fails or is low quality | Trust loss | Clear "preview" labelling; owner notified; no false completion claims |
| Charging without approval or wrong amount | Financial/legal | Mandatory owner approval; ex-VAT + VAT shown; audit log |
| Recording without consent | POPIA breach | Recording off by default; explicit consent gate |
| Opt-out not honoured | POPIA breach, reputational | Global suppression list checked before every send |
| Secrets/card data shared in chat | Security breach | Refuse and redirect; redact transcripts; hosted payment pages |
| Hallucinated promises (pricing, timelines) | Legal/customer trust | Hermes uses only approved pricing and states draft/TBD items as such |
| Owner approval bottleneck | Slower conversion | Approval queue with notifications; track turnaround metric |
| Vendor risk in payment/voice providers | Compliance | Vendor screening before selection |

---

## 9. Dependencies
- Voice channel and speech-to-text/text-to-speech capability (**TBD**).
- Existing MiniMax-based Hermes (WhatsApp leads).
- Studex build tooling for preview generation (**TBD interface**).
- Account system and consent store.
- Payment gateway (to be selected after screening).
- Hosting for preview websites.
- Video production/generation approach (**TBD**).

## 10. Release Plan (proposed)
- **Phase 1:** Voice intake + consent + sign-up + requirements record; owner approval queue.
- **Phase 2:** Build brief + preview build + website link + video.
- **Phase 3:** Payment integration with approval gate; customer PRD delivery.
- **Phase 4:** Metrics dashboard, CSAT, language expansion.

**[ASSUMPTION]** Phasing is a proposal for owner review.

## 11. Open Questions
1. Which voice channel(s) launch first (web, phone, WhatsApp voice)?
2. Does the build start before payment, after payment, or after a deposit?
3. Are Stud-Bot tier prices once-off, monthly, or setup + monthly? What does each include?
4. Which payment gateway(s) pass vendor screening?
5. What is the delivery window promised for the customer PRD?
6. What type of video: per-customer walkthrough or standard explainer?
7. Retention periods for recordings and transcripts?
8. Where is personal information processed/hosted for the MiniMax-based agent?
9. Which languages beyond English, and when?

---

*INTERNAL / DRAFT — Studex. Prepared for review by Tumelo Ramaphosa (Agent Chief Lord). Not approved for external use.*
