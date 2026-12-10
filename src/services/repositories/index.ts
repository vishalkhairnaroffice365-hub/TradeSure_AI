import { MockTradeSureRepository } from '@/services/mock/mockRepository';
import type { ITradeSureRepository } from '@/services/repositories/interfaces';

/**
 * Central Repository Registry.
 * Phases 1-7 use MockTradeSureRepository.
 * Phase 13 will swap this binding to RestApiAdapter behind ITradeSureRepository.
 */
export const tradeSureRepo: ITradeSureRepository = new MockTradeSureRepository();
export type { ITradeSureRepository };
