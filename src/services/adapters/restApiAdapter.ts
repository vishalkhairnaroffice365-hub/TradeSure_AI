import type { ITradeSureRepository } from '@/services/repositories/interfaces';

/**
 * Phase 13 Adapter Stub.
 * Demonstrates how REST API endpoints will replace MockTradeSureRepository
 * behind the same ITradeSureRepository contract without rewriting UI screens.
 */
export function createRestApiAdapter(baseUrl = '/api/v1'): Partial<ITradeSureRepository> {
  void baseUrl;
  // Implemented in Phase 13 after FastAPI backend (Phases 8-12) is deployed.
  return {};
}
