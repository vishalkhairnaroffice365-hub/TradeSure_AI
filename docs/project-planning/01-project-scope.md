# 01 — Project Scope & Product Definition

**Product Name:** TradeSure AI  
**Project Title:** Explainable AI-Based Trade Confirmation, Settlement Readiness and Exception Resolution Platform  
**Tagline:** *Find the difference. Understand the reason. Resolve it with confidence.*

---

## 1. Problem Statement

Institutional and brokerage financial operations teams receive trade confirmations and post-trade transaction updates across fragmented, inconsistent channels:

1. Broker confirmation PDFs
2. Emails (`.eml`, `.msg`, body text + attachments)
3. Chat messages (institutional desk transcripts / exports)
4. Excel spreadsheets (`.xlsx`, `.xls`)
5. CSV files
6. FIX messages (`ExecutionReport` / `AllocationInstruction` tags)
7. SWIFT message samples (`MT515`, `MT541`, `MT543`, ISO 20022 equivalents)
8. XML documents (FpML / clearing confirmation XML)
9. Order Management Systems (OMS) internal trade blotters
10. Execution Management Systems (EMS) fill records
11. Standing Settlement Instructions (SSI) repositories

Discrepancies across these sources—such as price breaks, share quantity mismatches, incorrect settlement dates, stale broker amendments, or wrong custodian/SSI routing—cause operational delays, manual swivel-chair investigations, financial leakage, and T+1 settlement failures. Operations analysts spend excessive time cross-checking raw PDFs/spreadsheets against internal records without unified lineage or explainable decision support.

---

## 2. Proposed Solution

TradeSure AI provides an integrated post-trade operations console that:

1. **Ingests** trade documents from multiple file formats and operational channels.
2. **Extracts** structured trade attributes using document intelligence with field-level provenance.
3. **Normalizes** heterogeneous records into a canonical trade data schema.
4. **Compares** broker confirmations against internal OMS trade batches deterministically.
5. **Detects** field mismatches, missing confirmations/OMS records, and duplicate submissions.
6. **Validates** three-way readiness across Broker Confirmation, Internal OMS, and Approved SSI.
7. **Tracks** confirmation amendment versions without assuming the newest document is authoritative.
8. **Prioritizes** exceptions using financial exposure, counterparty risk, and T+1 settlement deadlines.
9. **Explains** break causes using grounded, evidence-backed AI analysis.
10. **Recommends** structured corrective actions for human review.
11. **Routes** escalations through analyst assignment and supervisor maker-checker approval workflows.
12. **Records** an immutable, append-only audit and resolution timeline.
13. **Supports** controlled historical learning from supervisor-approved resolutions without mutating financial rules autonomously.

---

## 3. Seven Core Product Differentiators

> **Research Integrity Note:** These capabilities define TradeSure AI's architectural value proposition. They are **not** claimed to be globally unique across all commercial enterprise software without dedicated patent/market verification.

| # | Differentiator | Core Capability & Required Attributes |
| :--- | :--- | :--- |
| **1** | **Trade Evidence Passport** | Every extracted trade field links back to: (a) original document reference, (b) page number or spreadsheet cell / FIX tag, (c) verbatim extracted text, (d) extraction confidence score, (e) extraction version, and (f) analyst verification status. |
| **2** | **Confirmation Version Intelligence** | Tracks `v1`, `v2`, `v3+` broker confirmations for a trade. Never assumes the latest version is automatically right; surfaces field-level deltas, amendment reasons, superseded flags, and explicit approval status. |
| **3** | **Three-Way Settlement Readiness** | Performs structured 3-way validation across **Broker Confirmation ↔ Internal OMS Record ↔ Approved Standing Settlement Instructions (SSI)** (DP ID, Client ID, Custodian BIC, Cash Account, Clearing Member). |
| **4** | **Explainable AI Investigation** | AI explanations are embedded inside Trade/Exception workflows, strictly cite verified Evidence Passport fields and OMS values, quantify rupee exposure, and suggest actionable next steps—never functioning as a disconnected generic chatbot. |
| **5** | **Deadline-Aware Exception Prioritization** | Dynamic priority scoring driven by configurable gross financial impact (INR), T+1 Indian cash-equity settlement cutoff proximity, counterparty risk tier, and case age. |
| **6** | **Human-Approved Resolution** | AI recommends actions (e.g., request broker amendment, propose OMS correction, hold settlement); authorized Operations Supervisors must approve financial or status-changing actions (Maker-Checker governance). |
| **7** | **Controlled Historical Learning** | Approved historical resolutions are indexed as retrieval precedents (Phase 12 RAG) to surface similar past breaks to analysts—never auto-rewriting deterministic matching or risk rules. |

---

## 4. Initial Release Scope (v1 — Indian Cash-Equity Operations)

### In Scope for v1
- **Market Focus:** Indian cash-equity post-trade operations (NSE/BSE listed equities, ISIN `INE...` format, INR currency, **T+1 default settlement cycle**).
- **Simulated Data Inputs:** Fictional broker confirmation PDFs, Excel/CSV blotters, FIX/SWIFT/XML samples, and simulated internal OMS trade batches.
- **Core Workflows:** Document ingestion & upload simulation, field-level Extraction Review with Evidence Passport, deterministic trade matching & candidate comparison, Confirmation Version History, Three-Way SSI Settlement Readiness, deadline-aware Exception Queue, analyst assignment, AI Investigation panel, Supervisor Maker-Checker Approval Queue, Counterparty & SSI master management, Operational Reports, and Audit Log.
- **Development Strategy:** Complete frontend built first with rich, deterministic mock data (Phases 1–7), followed by FastAPI + PostgreSQL + Document Intelligence + ML/GenAI backend (Phases 8–13).

### Explicitly Out of Scope for v1
- Live NSE/BSE/clearing corporation exchange connectivity or stock trading.
- Real monetary settlement, NEFT/RTGS/UPI/clearing bank execution, or custodian API writes.
- Production SWIFT Alliance / FIX drop-copy network connectivity.
- Production broker SFTP/email server polling.
- Autonomous AI financial approvals or unsupervised ledger writes.
- Automatic dispatch of external emails/messages to brokers without human approval and explicit outbound channel setup.

---

## 5. Prototype Capabilities vs. Production Financial Infrastructure

| Dimension | TradeSure AI v1 (Prototype / Academic-Industry Build) | Production Institutional Infrastructure |
| :--- | :--- | :--- |
| **Data Ingestion** | Manual upload & simulated multi-format fixtures (PDF, CSV, XLSX, FIX/SWIFT/XML samples) | High-throughput Kafka/MQ drop-copies, SFTP watchers, FIX engines, SWIFT Gateways |
| **Authentication & Security** | Simulated role-switcher in Phase 2–7; JWT + RBAC + bcrypt/Argon2 in Phase 8+ | Enterprise SSO (SAML 2.0 / OIDC), HSM key management, MFA, IP allowlisting |
| **Settlement & Clearing** | Simulated 3-way validation against mock/seeded SSI master | Live integration with DTCC ALERT, NSDL/CDSL, Clearing Corporation APIs |
| **AI & Document Parsing** | Free-tier / local OCR (Tesseract, PyMuPDF) + provider-agnostic LLM with strict JSON schema | Dedicated GPU OCR clusters, VPC-hosted private LLMs, formal model risk governance |
| **Audit & Compliance** | Append-only PostgreSQL audit event table with exportable CSV/JSON logs | WORM storage, regulatory archiving (SEBI/SEC retention), SIEM streaming |

---

## 6. Future Extensibility Architecture

To support future asset classes (Equity Derivatives/F&O, Government/Corporate Bonds, FX, Mutual Funds) and live integrations without rebuilding the platform:

1. **Canonical Core + Asset Extension Pattern:** Core `Trade` entity holds universal fields (`tradeId`, `instrumentId`, `quantity`, `price`, `settlementDate`, `counterpartyId`), while `assetClass` (`EQUITY_CASH` in v1) governs optional attribute bags (`segment`, `exchange`, `isin` vs. future `expiryDate`, `strikePrice`, `accruedInterest`).
2. **Pluggable Format Parsers:** Document intelligence isolates format extraction (`pdf_parser`, `excel_parser`, `fix_parser`, `swift_parser`) behind a single normalized `ExtractedDocumentPayload` contract.
3. **Rule-Driven Matching Profiles:** Matching tolerances (price tolerance in bps/INR, date rules T+0/T+1/T+2) live in configurable `MatchingRuleProfile` records rather than hardcoded `if/else` equity logic.
4. **Repository Adapter Boundary:** Frontend consumes repository interfaces (`ITradeRepository`, `IExceptionRepository`, etc.), enabling seamless swap from `MockAdapter` (Phases 1–7) to `RestApiAdapter` (Phase 13).
