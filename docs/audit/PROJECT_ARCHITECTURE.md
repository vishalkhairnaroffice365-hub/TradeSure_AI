# TradeSure AI — Project Architecture

## 1. Application Architecture

TradeSure AI is a client-side React single-page application.

```text
React Pages / Features
  -> TanStack Query
  -> ITradeSureRepository
  -> MockTradeSureRepository
  -> localStorage seed/state
```

Planned future architecture:

```text
React UI
  -> REST API Adapter
  -> FastAPI modular monolith
  -> PostgreSQL
  -> Object storage/document service
  -> Matching/document/AI services
```

The future REST adapter is not implemented. The current repository interface is defined in [interfaces.ts](../../src/services/repositories/interfaces.ts).

## 2. Routing

[AppRouter.tsx](../../src/app/router/AppRouter.tsx) uses React Router nested routes. Protected routes verify a browser demo session. RoleGuard restricts selected routes by user role.

Route guard enforcement is UI-only. Direct API or server enforcement does not exist.

## 3. State Management

- TanStack Query caches and invalidates repository reads.
- React context provides demo authentication.
- `MockTradeSureRepository` owns a mutable local state object.
- State persists to browser localStorage.
- React local state manages dialogs, drawers, search, and layout.

## 4. Component Architecture

- `src/app`: shell, router, provider
- `src/features`: route-level feature modules
- `src/components`: shared UI/brand/layout/feedback components
- `src/services/repositories`: interfaces and adapter selection
- `src/services/mock`: seed and localStorage implementation
- `src/services/domain`: matching engine
- `src/lib`: money and formatting utilities
- `src/types`: canonical domain types
- `src/constants`: role/status mappings

This structure is appropriate for a frontend-first application and supports future repository adapter replacement.

## 5. Authentication Architecture

Demo authentication is selected from five in-product personas. It stores the current user in localStorage and computes permissions locally.

This is not cryptographic authentication and does not protect data or mutation operations.

## 6. Data Architecture

The mock database shape contains organizations, users, trades, batches, documents, extraction fields, confirmation versions, matching results, settlement readiness, exceptions, approvals, counterparties, SSIs, notifications, settings, and audit events.

Financial values use `amountPaise` or decimal-string domain types as designed. Quantity and date comparisons exist in the frontend matching engine.

## 7. API Structure

No HTTP API exists. `createRestApiAdapter()` returns `{}` and is explicitly a Phase 13 stub.

## 8. Styling

Tailwind CSS is used with a custom institutional palette and shared global styles in [index.css](../../src/styles/index.css). The design uses bundled Inter and JetBrains Mono fonts.

## 9. Deployment Configuration

`vercel.json` exists for static deployment configuration. No production environment variables or backend deployment configuration are present.

## 10. Backend, Database and AI Readiness

Readiness is limited:

- Repository interfaces are reusable integration contracts.
- The mock repository has substantial domain behavior that can inform API semantics.
- Domain matching should be moved server-side to ensure authoritative results.
- No database schema or migration system exists.
- No backend framework files exist.
- No document storage/parser exists.
- No vector database or RAG pipeline exists.
- No external AI SDK or API configuration exists.

## 11. Architectural Risks

- LocalStorage is not a database or secure audit store.
- Large mock state can become fragile because all repository mutations share one JSON object.
- Silent localStorage fallback/save behavior can hide data loss.
- Frontend matching logic is authoritative in the demo but should not remain authoritative without server enforcement.
- The REST adapter is incomplete and does not implement the interface.
