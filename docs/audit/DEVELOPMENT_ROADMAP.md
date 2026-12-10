# TradeSure AI — Development Roadmap

## Resume Boundary

Do not start development or move phases until project-owner approval is received. The recommended next step is an approved remediation or frontend sign-off phase, not backend development, until the existing frontend has been verified.

## P0 — Immediate Critical

1. Add a repository `.gitignore` covering:
   - `node_modules`
   - `.env*`
   - `dist`, `coverage`
   - local editor and OS files
2. Restore dependencies with owner-approved `npm install` or `npm ci`.
3. Run and record `npm run build`, `npm run lint`, and `npm test`.
4. Start the Vite application and perform desktop/mobile browser verification.
5. Verify all role guards and maker-checker workflows under real browser interaction.
6. Document no real authentication or backend is production-ready.

## P1 — High Priority

1. Complete missing frontend behavior identified during browser QA.
2. Improve loading, empty, error, retry, and success states.
3. Add accessibility testing and keyboard interaction checks.
4. Establish Playwright smoke tests for core workflows.
5. Reconcile stale architecture documentation with the actual repository implementation.
6. Harden mock persistence with explicit error reporting and test reset behavior.

Reusable components to retain:

- `AppShell`
- `Primitives`
- `FinancialDataTable`
- `StatusBadge`
- `StatePanels`
- `DocumentPreviewPane`
- `EvidencePassportPanel`
- `ITradeSureRepository`
- Domain matching engine and paise utilities

Do not regenerate or replace these components unless browser or test evidence identifies a concrete defect.

## P1 — Backend Integration Requirements

Start only in an approved later phase:

1. Implement FastAPI modular monolith and PostgreSQL schema.
2. Implement real identity/session management and server-side RBAC.
3. Replace localStorage repository with `RestApiAdapter`.
4. Implement object storage and document upload validation.
5. Move matching and three-way settlement validation to server services.
6. Implement durable, append-only audit events.
7. Implement maker-checker enforcement and transaction-safe state transitions.
8. Integrate document parsing and extraction with manual fallback.

## P1 — AI Integration Requirements

Start only after backend/document foundations are approved:

1. Add policy-controlled document extraction.
2. Add evidence grounding and prompt-injection defenses.
3. Use deterministic matching as the authority; never allow AI to invent discrepancies.
4. Implement retrieval and RAG only for approved historical precedents.
5. Require human review and maintain manual fallback.
6. Add model output schema validation and evaluation tests.

## P2 — Medium Priority

1. Add server pagination and indexed search.
2. Add chart/table/export accessibility alternatives.
3. Add notification delivery and read synchronization.
4. Measure bundle size and runtime performance.
5. Standardize documentation and architecture diagrams.
6. Add scheduled report/export controls.

## P3 — Optional

1. Add visual regression snapshots.
2. Expand tenant/workspace branding.
3. Add advanced anomaly detection after deterministic baselines are stable.

## Recommended Sequence

1. Remediate P0 repository/setup issues.
2. Verify frontend build, tests, routes, accessibility, responsiveness, and workflows.
3. Obtain explicit Phase 1/frontend sign-off.
4. Begin approved backend/database phase.
5. Integrate frontend repository adapters after API contracts are stable.
6. Add document intelligence and deterministic matching services.
7. Add controlled RAG/AI capabilities.
8. Perform security, performance, and E2E verification.
9. Only then prepare deployment.
