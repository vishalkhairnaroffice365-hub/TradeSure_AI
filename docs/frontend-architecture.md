# TradeSure AI — Frontend Architecture (`docs/frontend-architecture.md`)

**Scope:** Complete Frontend Implementation (Simulated Demo Environment — Phases 1–7 consolidated).  
**Stack:** React 18, TypeScript (`strict: true`), Vite, Tailwind CSS, React Router, Radix UI primitives, TanStack Table, TanStack Query, React Hook Form + Zod, Recharts, Lucide React, Vitest + React Testing Library.

---

## 1. Layered Architecture & Future API Swap

```text
Pages & Feature Components (src/features/*)
  ↓
TanStack Query Hooks & Domain Services (src/services/domain/*)
  ↓
Repository Interfaces (src/services/repositories/interfaces.ts)
  ↓
MockStore & MockRepositoryAdapter (src/services/mock/* — localStorage-persisted)
  ┄┄┄ (Phase 13 Adapter Swap) ┄┄┄
RestApiAdapter (src/services/adapters/) → FastAPI Backend → PostgreSQL
```

- **Zero Hardcoded Large Datasets in UI:** All 25 screens read and mutate state strictly through repository contracts (`tradeRepo`, `documentRepo`, `matchingRepo`, `settlementRepo`, `exceptionRepo`, `approvalRepo`, `investigationRepo`, `adminRepo`, `auditRepo`).
- **Unified Stateful Mock Store:** A single reactive mock store (`src/services/mock/mockStore.ts`) persists workflow mutations to `localStorage` (`tradesure_demo_state_v1`) and emits notifications + immutable `AuditEvent` records automatically when actions occur (upload, verify, match, assign, submit approval, approve/reject, resolve).
- **Financial Precision:** All authoritative monetary calculations use integer paise (`amountPaise`) via `src/lib/money.ts` (`createMoney`, `diffMoneyPaise`, `formatInr`) to eliminate floating-point drift.

---

## 2. Folder Organization

- `src/app/` — `AppProviders`, `router/` (with `RoleGuard`), `layouts/AppShell` (collapsible navy sidebar, compact header, `Ctrl+K` global search, notifications popover).
- `src/components/` — Reusable UI primitives (`ui/`), `tables/FinancialDataTable`, `charts/`, `feedback/` (`StatusBadge`, `ConfidenceBadge`, `EmptyState`, `ErrorBanner`, `EvidencePassportPanel`, `PermissionDenied`).
- `src/features/` — Cohesive domain modules covering all 25 screens (`auth`, `dashboard`, `trade-book`, `documents`, `extraction-review`, `matching`, `settlement`, `exceptions`, `investigation`, `approvals`, `counterparties`, `reports`, `audit`, `users`, `settings`).
- `src/services/` — `domain/` (deterministic matching engine, 3-way SSI validator, deadline-aware risk scorer), `repositories/` (interfaces), `mock/` (deterministic generator for ~100 trades, ~70 documents, ~25 exceptions, 8 counterparties, SSIs, versions, 5 official team users + Reliance `1,500 vs 1,505` scenario), `adapters/` (Phase 13 REST contract stub).
- `src/types/`, `src/lib/`, `src/constants/`, `src/styles/`, `tests/`.
