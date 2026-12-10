# 09 — Market & Enterprise UI Reference Analysis

---

## 1. Research Methodology & Scope Disclosure

During Phase 0, publicly accessible product literature and enterprise UX design documentation were reviewed via web search.

### External Research Limitations (Explicit Disclosure)
- **No Direct Inspection of Authenticated Portals:** DTCC CTM, OSTTRA Trade Manager, SmartStream, Duco, Broadridge NYFIX, Bloomberg Terminal, and SAP S/4HANA Fiori live applications are commercial/authenticated institutional systems and were **not** logged into or visually inspected directly.
- **URL Format Note:** Source citations returned by web search are Google grounding redirect URLs (`vertexaisearch.cloud.google.com/grounding-api-redirect/...`) pointing to official vendor domains (`dtcc.com`, `dtcclearning.com`, `osttra.com`, `smart.stream`, `du.co`, `broadridge.com`, `bloomberg.com`, `sap.com`, etc.).
- **Originality Commitment:** TradeSure AI adopts industry-standard domain concepts and ergonomic UI principles while creating an **original visual identity, layout architecture, and codebase**. Zero proprietary code, branding, or pixel layouts are copied.

---

## 2. Financial Post-Trade Product Analysis (Verified Observations)

| Platform | Verified Post-Trade & Exception Patterns | TradeSure AI Adaptation |
| :--- | :--- | :--- |
| **DTCC CTM** *(dtcc.com, dtcclearning.com)* | Separates queues into *Matched*, *Mismatched*, and *Not Matched*; highlights exact field-level discrepancies (price, quantity, settlement date, accrued interest, commissions); integrates SSI enrichment via ALERT®; provides explicit remediation actions (*Amend*, *Cancel*, *Reject*, *Force Match* under risk controls); supports T+1 Same-Day Affirmation and Match-to-Instruct (M2i) STP flow. | Clean matched trades bypass exception queue (STP); separate `Mismatched`, `Unmatched`, and `Ambiguous` tabs; integrated Three-Way SSI Validation; explicit Maker-Checker controlled remediation actions. |
| **OSTTRA Trade Manager / triResolve** *(osttra.com)* | Unified portfolio status dashboard with asset-class, counterparty, and break-age filtering; specialized Dispute Manager isolating economic drivers; collaboration comments and immutable audit trail across resolutions. | Counterparty & break-age filters on Exception Queue; dedicated discrepancy driver breakdown; structured internal case notes & append-only Audit Log. |
| **SmartStream** *(smart.stream)* | Centralized operational control view across cash/securities; distinguishes noise reduction from true breaks; embeds AI "Smart Agents" to perform root-cause investigation and propose workflows **under human oversight**. | Deterministic pre-matching filters noise; connected AI Investigation performs root-cause analysis and drafts actions while strictly enforcing Supervisor human approval. |
| **Duco** *(du.co, cfotech.co.uk)* | No-code data normalization across heterogeneous formats; lifecycle aging prioritization; fixed break categorization (*Late Trade*, *Price Discrepancy*, *Quantity Break*); side-by-side internal vs. counterparty comparison; interactive investigation + chaser drafting. | Canonical trade normalization across 8 formats; fixed `ExceptionType` taxonomy; side-by-side Trade Comparison Matrix; grounded broker clarification draft composer. |
| **Broadridge NYFIX** *(broadridge.com)* | Granular block/allocation matching across economic fields + SSIs with configurable tolerance levels; real-time *Matched* vs *Mismatched* feedback; embedded counterparty communication context; immutable regulatory audit readiness for T+1. | Configurable tolerance rules in Settings (`Price`, `Date`); T+1 SLA countdown urgency; integrated broker communication draft; audit-ready timeline. |

---

## 3. Enterprise UI Reference Analysis (Verified Observations)

| Reference UI | Verified UX / Visual Patterns | Application in TradeSure AI |
| :--- | :--- | :--- |
| **Bloomberg Terminal** *(bloomberg.com, bloomberglp.com)* | Extreme scannability over decorative whitespace; monospace/fixed-width numeric alignment to prevent column jitter; keyboard-first command workflows; tiled multi-pane views for cross-referencing without losing context. | `JetBrains Mono` / `tabular-nums` on all prices, quantities, and exposures; `Ctrl+K` global command search; split-pane Extraction Review & Trade Comparison without context switching. |
| **Stripe Dashboard** *(designsystems.one, 925studios.co)* | Calm, high-trust light financial console; balanced medium table density (`~40–48px`); right-aligned numbers vs left-aligned text; subtle muted text hierarchy; soft desaturated pill badges with clear, jargon-free microcopy. | `#F4F6F8` soft grey canvas + `#FFFFFF` crisp 1px-bordered surfaces; `42px` default row height; right-aligned INR figures; soft semantic pill fills (`#CCFBF1`, `#FEF3C7`, `#FEE2E2`) paired with crisp dark AA text. |
| **Linear** *(adminlte.io)* | High-velocity keyboard navigation, compact secondary density option, minimal chrome, crisp icon + semantic status pairing, clean issue/case lifecycle grouping. | Optional `Compact` (`34px`) density preference; `My Assigned Cases` personal triage flow; clean 1.5px Lucide status icons alongside text labels. |
| **SAP Fiori** *(sap.com, zhenqicai.com)* | Explicit configurable density modes (*Condensed*, *Compact*, *Comfortable*); context preservation via sticky columns on wide financial tables; semantic palette rule where **color is never the sole indicator** (mandatory icon + text label). | Sticky `Trade ID` / `Exception ID` columns on narrower screens; mandatory icon + text pairing on every status/priority badge; balanced vs. compact density toggle. |

---

## 4. Original TradeSure AI Visual Synthesis

Combining these verified patterns produces an original institutional UX tailored for Indian cash-equity operations:
- **Light-First Trustworthy Palette:** Deep Navy (`#17243A`) navigation anchor + Soft Grey (`#F4F6F8`) workspace + Muted Teal (`#0F766E`) verification accents.
- **Evidence-First Split Workbench:** Unifies raw source document inspection (PDF/Excel/FIX) directly beside extracted/compared fields (**Trade Evidence Passport**)—solving the primary operational pain point of multi-screen swivel-chair verification.
- **Embedded Governance:** Maker-Checker badges and immutable audit indicators are woven natively into operational panels rather than hidden in back-office logs.
