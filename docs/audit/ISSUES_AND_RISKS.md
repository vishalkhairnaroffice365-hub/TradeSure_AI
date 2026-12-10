# TradeSure AI — Issues and Risks

## P0 — Critical

1. **Missing `.gitignore`**
   - **Evidence:** Repository root contains no `.gitignore`.
   - **Risk:** Dependencies, environment secrets, build output, or editor state may be accidentally committed.

2. **Dependencies not installed**
   - **Evidence:** `node_modules` is absent; build/lint/test commands cannot resolve executables.
   - **Risk:** Source type-checking and tests cannot be verified in this environment.

3. **Browser verification unavailable**
   - **Evidence:** No browser inspection tool was available for this audit.
   - **Risk:** Responsive behavior, runtime navigation, interaction flows, and screenshot quality are unverified.

4. **No real backend or server authorization**
   - **Evidence:** No FastAPI/API files or database; route guards are browser-only.
   - **Risk:** Demo roles provide no production security.

5. **LocalStorage is authoritative in the demo**
   - **Evidence:** `tradesure_demo_state_v1` persists the full state.
   - **Risk:** Users can modify data, audit logs, approvals, and roles outside application assumptions.

6. **Real document upload/parsing absent**
   - **Evidence:** Document upload stores preset metadata/simulation state.
   - **Risk:** Extraction and evidence workflows are not production-document workflows.

7. **Immutable audit claim is not backed by durable storage**
   - **Evidence:** `isImmutable` is a mock domain flag.
   - **Risk:** Audit records can be modified through browser state.

## P1 — High

1. **REST adapter is a stub**
   - **Evidence:** [restApiAdapter.ts](../../src/services/adapters/restApiAdapter.ts) returns `{}`.

2. **No real AI/RAG integration**
   - **Evidence:** Investigation text is generated from mock data; no model/vector database.

3. **LocalStorage persistence failures are suppressed**
   - **Evidence:** Load/save methods catch errors and fall back or ignore writes.
   - **Risk:** Silent data loss or stale UI state.

4. **Frontend-only maker-checker enforcement**
   - **Evidence:** Repository guard uses current demo actor, but browser state can be changed.
   - **Risk:** Approval separation can be bypassed.

5. **No dependency vulnerability baseline**
   - **Evidence:** Dependencies could not be executed or audited.

6. **No automated browser or E2E suite**
   - **Evidence:** Tests are Vitest/Testing Library unit/component/workflow tests.

7. **Documentation has stale architecture references**
   - **Evidence:** Planning architecture mentions `mockStore.ts`, while implementation uses `mockRepository.ts`.
   - **Risk:** Integrators may search for or modify the wrong module.

## P2 — Medium

1. **Server-side pagination, filtering, and search absent**
2. **No live notification delivery or read synchronization**
3. **No report scheduling or retained export history**
4. **No formal accessibility audit**
5. **No runtime performance/bundle measurement**
6. **No environment configuration documentation**

## Security Recommendations

- Add `.gitignore` before any dependency installation or secret creation.
- Keep all real credentials, API keys, and database URLs outside source control.
- Add server-side authentication and authorization before any real mutation.
- Make audit events append-only at the database/storage layer.
- Move document, SSI, matching, and approval decisions to validated server APIs.
- Keep uploaded document text separate from system prompts and treat it as untrusted input.
- Preserve human approval; never let AI auto-approve or mutate official records.
