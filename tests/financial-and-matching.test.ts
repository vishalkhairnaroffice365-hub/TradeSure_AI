import { describe, expect, it } from 'vitest';
import {
  diffMoneyPaise,
  formatInrFromPaise,
  multiplyQuantityByPricePaise,
  parseRupeesToPaise,
} from '@/lib/money';
import {
  calculateRiskAssessment,
  compareTradeWithExtractedFields,
  evaluateThreeWaySettlement,
} from '@/services/domain/matchingEngine';
import { createInitialMockDatabase, DEFAULT_SETTINGS } from '@/services/mock/seedData';

describe('Financial Precision (Integer Paise)', () => {
  it('computes exact paise without IEEE-754 float drift', () => {
    const unitPaise = parseRupeesToPaise('1505.00');
    expect(unitPaise).toBe(150500);
    const gross = multiplyQuantityByPricePaise(1000, unitPaise);
    expect(gross.amountPaise).toBe(150500000);
    expect(gross.decimal).toBe('1505000.00');
    expect(formatInrFromPaise(gross.amountPaise, 'INR_CODE')).toBe('INR 15,05,000.00');
  });

  it('computes Reliance INR 5/share and INR 5,000 gross discrepancy accurately', () => {
    const db = createInitialMockDatabase();
    const reliance = db.trades.find((t) => t.id === 'TRD-2026-0104')!;
    const fields = db.extractedFieldsByDoc['DOC-2026-0104'];
    const cpMap = Object.fromEntries(db.counterparties.map((c) => [c.id, c.legalName]));

    const result = compareTradeWithExtractedFields(
      reliance,
      fields,
      DEFAULT_SETTINGS.matchingTolerances,
      cpMap,
    );

    expect(result.outcome).toBe('FIELD_MISMATCH');
    expect(result.grossDiscrepancyPaise).toBe(500000);
    const priceComp = result.comparisons.find((c) => c.fieldKey === 'price')!;
    expect(priceComp.status).toBe('MISMATCH');
    expect(priceComp.variancePaise).toBe(500);
    expect(diffMoneyPaise(150500, 150000).amountPaise).toBe(500);
  });
});

describe('Three-Way Settlement Readiness & Risk Engine', () => {
  it('detects stale DP ID SSI mismatch on TRD-2026-0108', () => {
    const db = createInitialMockDatabase();
    const trade = db.trades.find((t) => t.id === 'TRD-2026-0108')!;
    const fields = db.extractedFieldsByDoc['DOC-2026-0108'];
    const approvedSsi = db.ssis.find(
      (s) => s.counterpartyId === trade.counterpartyId && s.approvalStatus === 'APPROVED',
    );
    const ssiResult = evaluateThreeWaySettlement(trade, fields, approvedSsi);
    expect(ssiResult.threeWayStatus).toBe('SSI_MISMATCH');
    expect(ssiResult.mismatchedAttributes).toContain('Depository Participant (DP ID)');
  });

  it('scores overdue T+1 exceptions as CRITICAL', () => {
    const risk = calculateRiskAssessment({
      exposurePaise: 32500000,
      hoursToSettlementCutoff: -2.5,
      counterpartyRiskTier: 'HIGH',
      exceptionType: 'PRICE_MISMATCH',
      caseAgeHours: 26,
      weights: DEFAULT_SETTINGS.riskWeights,
    });
    expect(risk.isOverdue).toBe(true);
    expect(risk.priorityLevel).toBe('CRITICAL');
    expect(risk.priorityScore).toBeGreaterThanOrEqual(80);
  });
});
