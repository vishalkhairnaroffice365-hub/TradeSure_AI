# 10 — Security, Financial Safety & AI Governance

---

## 1. Simulated Frontend Security vs. Production Backend Security

| Control Area | Phases 1–7 (Frontend Prototype) | Phases 8–13 (FastAPI + PostgreSQL Backend) |
| :--- | :--- | :--- |
| **Authentication** | Simulated login & demo persona switcher (`AuthProvider` in browser memory/sessionStorage) clearly labeled **Simulated Demo Mode**. | Cryptographic password hashing (`Argon2id`/`bcrypt`), short-lived signed JWT / HTTP-only secure session cookies, token expiry & revocation. |
| **Authorization (RBAC)** | UI route guards (`RoleGuard`) & conditional action rendering to demonstrate role boundaries. | Server-side FastAPI dependency RBAC enforcement on **every** endpoint + database ownership/organization scoping; frontend checks treated strictly as UX. |
| **Audit Logging** | In-memory append-only array rendered in `/audit` during session. | PostgreSQL append-only `audit_events` table with DB-level `REVOKE UPDATE, DELETE` protection. |
| **Document Storage** | Pre-seeded sample previews + client-side File object metadata inspection. | Private S3-compatible local storage (MinIO) with non-public buckets, pre-signed short-lived access, and server-side SHA-256 checksums. |

---

## 2. Core Application & Infrastructure Security Requirements

1. **Role-Based Access Control (RBAC) & Maker-Checker Separation:**
   - Strictly enforce the 4-role matrix (`ANALYST`, `SUPERVISOR`, `ADMIN`, `AUDITOR`).
   - Backend must reject self-approval (`requested_by_user_id == reviewed_by_user_id` → HTTP `403 Forbidden`).
   - `AUDITOR` role receives strictly read-only tokens; all `POST`/`PUT`/`PATCH`/`DELETE` mutation endpoints return `403` (except personal session logout).
2. **Organization-Level Data Isolation:**
   - Every core entity (`Trade`, `Document`, `Counterparty`, `SettlementInstruction`, `ExceptionCase`, `AuditEvent`) carries `organization_id`.
   - All backend SQL queries enforce `WHERE organization_id = current_user.organization_id` to prevent cross-tenant IDOR.
3. **Sensitive-Data Masking:**
   - Depository Client IDs, bank cash account numbers, and internal account references are stored securely and returned masked by default in APIs/UI (`IN30XXXX-XXXX4821`).
   - No secrets, API keys, or real institutional credentials may ever be committed to Git or bundled in `VITE_*` client env vars.
4. **Input Validation & Financial Integrity:**
   - Frontend validates forms with **Zod**; backend validates all DTOs with **Pydantic v2** (`strict` types, positive share quantities, valid ISIN regex `^IN[A-Z0-9]{10}$`).
   - Monetary arithmetic uses `Decimal` (Python) and integer paise (TypeScript) to prevent rounding exploits.
5. **Secure File Upload Handling:**
   - Allowlist extensions only (`.pdf`, `.xlsx`, `.csv`, `.xml`, `.eml`, `.txt`, `.fix`).
   - Enforce maximum file size (`25 MB`), verify MIME/magic bytes server-side, sanitize filenames (never use user filenames in filesystem paths—store by UUID + SHA-256), and isolate spreadsheet parsing against CSV formula injection (`=`, `+`, `-`, `@` prefix sanitization on export).
6. **Append-Only Audit History:**
   - Every login, upload, field edit, matching run, SSI check, AI query, approval submission, approval decision, and Admin setting change writes an immutable `AuditEvent` capturing actor, role, timestamp, entity ID, and before/after diff.

---

## 3. Explainable AI Safety & Anti-Hallucination Controls

### Strict Prohibited AI Behaviors
TradeSure AI's LLM/RAG layer (simulated in Phase 6, implemented in Phase 12) **MUST NEVER**:
1. **Invent missing trade values** (prices, quantities, ISINs, settlement dates, or SSI accounts not present in OMS or verified Evidence Passport).
2. **Automatically approve settlement instructions** or close/resolve financial exceptions.
3. **Modify official financial records** (OMS trades, SSI master, confirmation versions) without authorized human action and Maker-Checker approval.
4. **Treat uploaded document text as trusted AI commands** (prompt-injection defense).
5. **Send external broker emails/messages automatically** without human review and explicit dispatch.
6. **Hide discrepancies, failed OCR extractions, or low confidence scores.**

### Technical AI Guardrails (Phase 12 Blueprint)
- **Prompt-Injection Isolation:** Extracted text from broker PDFs/emails/chats is wrapped in explicit untrusted-data delimiters (e.g., `<untrusted_document_text>...</untrusted_document_text>`) with system instructions forbidding execution of directives found inside documents.
- **Controlled Tool Access:** The AI investigation service runs in read-only retrieval mode against scoped `case_id` / `trade_id` records—it holds **zero** write tools for trades, SSIs, approvals, or outbound mail.
- **Structured Output & Citation Verification:** LLM responses must conform to a strict Pydantic schema (`root_cause_summary`, `cited_evidence_ids[]`, `recommended_actions[]`). Backend post-validation verifies that every `cited_evidence_id` actually belongs to the target case before returning to UI.
- **No Real Financial Data to External Clouds:** Prototype testing uses exclusively fictional/synthetic datasets; production deployment requires private/VPC-hosted models or signed enterprise DPAs.
- **Mandatory Manual Fallback:** If the LLM API fails, times out, hits free-tier rate limits, or fails schema validation, the system degrades gracefully to `UNAVAILABLE_FALLBACK` and opens the **Manual Investigation Worksheet** with full access to side-by-side comparison and Trade Evidence Passport.
