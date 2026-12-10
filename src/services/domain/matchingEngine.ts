import {
  createMoneyFromPaise,
  diffMoneyPaise,
  formatInrFromPaise,
  multiplyQuantityByPricePaise,
  parseRupeesToPaise,
} from '@/lib/money';
import type {
  AppSettings,
  ExceptionType,
  ExtractedTradeField,
  FieldComparison,
  MatchingOutcome,
  PriorityLevel,
  RiskAssessment,
  SettlementInstruction,
  SettlementReadinessResult,
  Trade,
} from '@/types/domain';

function getFieldVal(fields: ExtractedTradeField[], key: ExtractedTradeField['fieldKey']): string {
  const f = fields.find((item) => item.fieldKey === key);
  if (!f) return '';
  return f.humanCorrectedValue ?? f.normalizedValue ?? f.extractedValue;
}

function getFieldRecord(
  fields: ExtractedTradeField[],
  key: ExtractedTradeField['fieldKey'],
): ExtractedTradeField | undefined {
  return fields.find((item) => item.fieldKey === key);
}

export function compareTradeWithExtractedFields(
  trade: Trade,
  fields: ExtractedTradeField[],
  tolerances: AppSettings['matchingTolerances'],
  counterpartyNameMap: Record<string, string>,
): {
  comparisons: FieldComparison[];
  outcome: MatchingOutcome;
  grossDiscrepancyPaise: number;
} {
  const comparisons: FieldComparison[] = [];

  // 1. Instrument / ISIN
  const isinField = getFieldRecord(fields, 'isin');
  const docIsin = getFieldVal(fields, 'isin');
  comparisons.push({
    fieldKey: 'isin',
    fieldLabel: 'ISIN',
    internalOmsValue: trade.isin,
    brokerConfirmationValue: docIsin || 'MISSING',
    toleranceRuleApplied: 'Exact Match Required',
    status: !docIsin ? 'MISSING' : docIsin === trade.isin ? 'MATCH' : 'MISMATCH',
    evidenceId: isinField?.evidence.id,
    evidenceRef: isinField?.evidence.locationReference,
    verificationStatus: isinField?.evidence.verificationStatus,
  });

  // 2. Side
  const sideField = getFieldRecord(fields, 'side');
  const docSide = getFieldVal(fields, 'side').toUpperCase();
  comparisons.push({
    fieldKey: 'side',
    fieldLabel: 'Buy / Sell Side',
    internalOmsValue: trade.side,
    brokerConfirmationValue: docSide || 'MISSING',
    toleranceRuleApplied: 'Exact Match Required',
    status: !docSide ? 'MISSING' : docSide === trade.side ? 'MATCH' : 'MISMATCH',
    evidenceId: sideField?.evidence.id,
    evidenceRef: sideField?.evidence.locationReference,
    verificationStatus: sideField?.evidence.verificationStatus,
  });

  // 3. Quantity
  const qtyField = getFieldRecord(fields, 'quantity');
  const docQtyRaw = getFieldVal(fields, 'quantity').replace(/,/g, '');
  const docQty = Number(docQtyRaw);
  const qtyDiff = Number.isFinite(docQty) && docQtyRaw !== '' ? docQty - trade.quantity : 0;
  const qtyWithinTol = Math.abs(qtyDiff) <= tolerances.quantityToleranceShares;
  comparisons.push({
    fieldKey: 'quantity',
    fieldLabel: 'Quantity (Shares)',
    internalOmsValue: trade.quantity.toLocaleString('en-IN'),
    brokerConfirmationValue: docQtyRaw ? docQty.toLocaleString('en-IN') : 'MISSING',
    varianceDisplay:
      !docQtyRaw ? 'Missing' : qtyDiff === 0 ? '0' : `${qtyDiff > 0 ? '+' : ''}${qtyDiff} shares`,
    toleranceRuleApplied: `Tolerance: ±${tolerances.quantityToleranceShares} shares`,
    status: !docQtyRaw
      ? 'MISSING'
      : qtyDiff === 0
        ? 'MATCH'
        : qtyWithinTol
          ? 'WITHIN_TOLERANCE'
          : 'MISMATCH',
    evidenceId: qtyField?.evidence.id,
    evidenceRef: qtyField?.evidence.locationReference,
    verificationStatus: qtyField?.evidence.verificationStatus,
  });

  // 4. Price (authoritative integer paise)
  const priceField = getFieldRecord(fields, 'price');
  const docPriceStr = getFieldVal(fields, 'price');
  const docPricePaise = docPriceStr ? parseRupeesToPaise(docPriceStr) : 0;
  const priceDiff = docPriceStr ? diffMoneyPaise(docPricePaise, trade.price.amountPaise) : null;
  const priceDiffAbs = priceDiff ? Math.abs(priceDiff.amountPaise) : 0;
  const priceWithinTol = priceDiff !== null && priceDiffAbs <= tolerances.priceTolerancePaise;
  comparisons.push({
    fieldKey: 'price',
    fieldLabel: 'Execution Price',
    internalOmsValue: formatInrFromPaise(trade.price.amountPaise, 'INR_CODE'),
    brokerConfirmationValue: docPriceStr ? formatInrFromPaise(docPricePaise, 'INR_CODE') : 'MISSING',
    varianceDisplay:
      !priceDiff
        ? 'Missing'
        : priceDiff.amountPaise === 0
          ? 'INR 0.00'
          : `${formatInrFromPaise(priceDiff.amountPaise, 'INR_CODE', true)} / share`,
    variancePaise: priceDiff?.amountPaise ?? 0,
    toleranceRuleApplied: `Tolerance: ±${formatInrFromPaise(tolerances.priceTolerancePaise, 'INR_CODE')}`,
    status: !docPriceStr
      ? 'MISSING'
      : priceDiff?.amountPaise === 0
        ? 'MATCH'
        : priceWithinTol
          ? 'WITHIN_TOLERANCE'
          : 'MISMATCH',
    evidenceId: priceField?.evidence.id,
    evidenceRef: priceField?.evidence.locationReference,
    verificationStatus: priceField?.evidence.verificationStatus,
  });

  // 5. Gross Value
  const effectiveQty = Number.isFinite(docQty) && docQtyRaw !== '' ? docQty : 0;
  const docGross = multiplyQuantityByPricePaise(effectiveQty, docPricePaise);
  const grossDiff = diffMoneyPaise(docGross.amountPaise, trade.grossValue.amountPaise);
  const grossStatus =
    !docQtyRaw || !docPriceStr
      ? 'MISSING'
      : grossDiff.amountPaise === 0
        ? 'MATCH'
        : priceWithinTol && qtyWithinTol
          ? 'WITHIN_TOLERANCE'
          : 'MISMATCH';
  comparisons.push({
    fieldKey: 'grossValue',
    fieldLabel: 'Gross Trade Value',
    internalOmsValue: formatInrFromPaise(trade.grossValue.amountPaise, 'INR_CODE'),
    brokerConfirmationValue:
      docQtyRaw && docPriceStr ? formatInrFromPaise(docGross.amountPaise, 'INR_CODE') : 'MISSING',
    varianceDisplay:
      !docQtyRaw || !docPriceStr
        ? 'Missing'
        : grossDiff.amountPaise === 0
          ? 'INR 0.00'
          : formatInrFromPaise(grossDiff.amountPaise, 'INR_CODE', true),
    variancePaise: grossDiff.amountPaise,
    toleranceRuleApplied: 'Derived (Qty × Price)',
    status: grossStatus,
  });

  // 6. Settlement Date
  const sdField = getFieldRecord(fields, 'settlementDate');
  const docSd = getFieldVal(fields, 'settlementDate');
  const dayDiff =
    docSd && trade.settlementDate
      ? Math.round(
          (new Date(`${docSd}T00:00:00`).getTime() -
            new Date(`${trade.settlementDate}T00:00:00`).getTime()) /
            (1000 * 60 * 60 * 24),
        )
      : 0;
  const sdWithinTol = Math.abs(dayDiff) <= tolerances.settlementDateToleranceDays;
  comparisons.push({
    fieldKey: 'settlementDate',
    fieldLabel: 'Settlement Date',
    internalOmsValue: trade.settlementDate,
    brokerConfirmationValue: docSd || 'MISSING',
    varianceDisplay: !docSd ? 'Missing' : dayDiff === 0 ? '0 days' : `${dayDiff > 0 ? '+' : ''}${dayDiff} day(s)`,
    toleranceRuleApplied: `Tolerance: ±${tolerances.settlementDateToleranceDays} day(s)`,
    status: !docSd ? 'MISSING' : dayDiff === 0 ? 'MATCH' : sdWithinTol ? 'WITHIN_TOLERANCE' : 'MISMATCH',
    evidenceId: sdField?.evidence.id,
    evidenceRef: sdField?.evidence.locationReference,
    verificationStatus: sdField?.evidence.verificationStatus,
  });

  // 7. Counterparty
  const cpField = getFieldRecord(fields, 'counterparty');
  const docCp = getFieldVal(fields, 'counterparty');
  const omsCpName = counterpartyNameMap[trade.counterpartyId] ?? trade.counterpartyId;
  const cpMatched =
    docCp.toLowerCase().includes(omsCpName.toLowerCase().split(' ')[0]) ||
    docCp === trade.counterpartyId;
  comparisons.push({
    fieldKey: 'counterparty',
    fieldLabel: 'Counterparty',
    internalOmsValue: omsCpName,
    brokerConfirmationValue: docCp || 'MISSING',
    toleranceRuleApplied: 'Exact Counterparty Match',
    status: !docCp ? 'MISSING' : cpMatched ? 'MATCH' : 'MISMATCH',
    evidenceId: cpField?.evidence.id,
    evidenceRef: cpField?.evidence.locationReference,
    verificationStatus: cpField?.evidence.verificationStatus,
  });

  const hasMismatch = comparisons.some((c) => c.status === 'MISMATCH' || c.status === 'MISSING');
  const hasTol = comparisons.some((c) => c.status === 'WITHIN_TOLERANCE');
  const outcome: MatchingOutcome = hasMismatch
    ? 'FIELD_MISMATCH'
    : hasTol
      ? 'MATCHED_WITHIN_TOLERANCE'
      : 'CLEAN_MATCH';

  return {
    comparisons,
    outcome,
    grossDiscrepancyPaise: Math.abs(grossDiff.amountPaise),
  };
}

export function evaluateThreeWaySettlement(
  trade: Trade,
  fields: ExtractedTradeField[],
  approvedSsi: SettlementInstruction | undefined,
): SettlementReadinessResult {
  const reasons: string[] = [];
  const mismatchedAttributes: string[] = [];

  if (!approvedSsi || approvedSsi.approvalStatus !== 'APPROVED') {
    reasons.push('No approved active Standing Settlement Instruction found for counterparty.');
    return {
      id: `SET-${trade.id}`,
      tradeId: trade.id,
      approvedSsiId: approvedSsi?.id,
      threeWayStatus: 'MISSING_APPROVED_SSI',
      brokerVsApprovedMatched: false,
      omsVsApprovedMatched: false,
      mismatchedAttributes: ['Approved SSI Missing'],
      reasons,
      checkedAt: new Date().toISOString(),
    };
  }

  const omsVsApprovedMatched = trade.internalSsiId === approvedSsi.id;
  if (!omsVsApprovedMatched) {
    mismatchedAttributes.push('OMS SSI Reference');
    reasons.push(`Internal OMS references ${trade.internalSsiId} instead of approved ${approvedSsi.id}.`);
  }

  const docDp = getFieldVal(fields, 'dpId');
  const docClient = getFieldVal(fields, 'clientId');
  const dpMatches = !docDp || docDp === approvedSsi.dpIdMasked || docDp.startsWith(approvedSsi.dpIdMasked.slice(0, 4));
  const clientMatches =
    !docClient || docClient.slice(-4) === approvedSsi.clientIdMasked.slice(-4);

  if (fields.length === 0) {
    reasons.push('Broker confirmation document not yet received for three-way verification.');
  } else {
    if (!dpMatches) {
      mismatchedAttributes.push('Depository Participant (DP ID)');
      reasons.push(`Broker confirmation DP ID (${docDp}) does not match approved SSI (${approvedSsi.dpIdMasked}).`);
    }
    if (!clientMatches) {
      mismatchedAttributes.push('Beneficiary Client Account');
      reasons.push(`Broker Client ID (${docClient}) differs from approved masked SSI (${approvedSsi.clientIdMasked}).`);
    }
  }

  const brokerVsApprovedMatched = fields.length > 0 && dpMatches && clientMatches;
  const economicBlocked =
    trade.matchStatus === 'MISMATCHED' ||
    trade.matchStatus === 'AMBIGUOUS' ||
    trade.matchStatus === 'UNMATCHED_NO_DOC' ||
    trade.matchStatus === 'UNMATCHED_NO_OMS';

  if (economicBlocked) {
    reasons.push(`Economic matching status is ${trade.matchStatus.replace(/_/g, ' ')}.`);
  }

  let threeWayStatus: SettlementReadinessResult['threeWayStatus'] = 'SETTLEMENT_READY';
  if (!dpMatches || !clientMatches || !omsVsApprovedMatched) {
    threeWayStatus = 'SSI_MISMATCH';
  } else if (economicBlocked) {
    threeWayStatus = 'BLOCKED_EXCEPTION';
  } else if (fields.length === 0 || trade.matchStatus === 'PENDING') {
    threeWayStatus = 'PENDING_REVIEW';
  }

  return {
    id: `SET-${trade.id}`,
    tradeId: trade.id,
    approvedSsiId: approvedSsi.id,
    threeWayStatus,
    brokerVsApprovedMatched,
    omsVsApprovedMatched,
    mismatchedAttributes,
    reasons,
    checkedAt: new Date().toISOString(),
  };
}

export function calculateRiskAssessment(params: {
  exposurePaise: number;
  hoursToSettlementCutoff: number;
  counterpartyRiskTier: 'LOW' | 'MEDIUM' | 'HIGH';
  exceptionType: ExceptionType;
  caseAgeHours: number;
  weights: AppSettings['riskWeights'];
}): RiskAssessment {
  const { exposurePaise, hoursToSettlementCutoff, counterpartyRiskTier, exceptionType, caseAgeHours, weights } =
    params;
  const absRupees = Math.abs(exposurePaise) / 100;
  const exposureRatio = Math.min(1, absRupees / 250000);
  const exposurePoints = Math.round(exposureRatio * weights.exposureWeightPct);

  const isOverdue = hoursToSettlementCutoff < 0;
  const deadlineUrgency = isOverdue
    ? 1
    : hoursToSettlementCutoff <= 2
      ? 0.9
      : hoursToSettlementCutoff <= 6
        ? 0.7
        : hoursToSettlementCutoff <= 18
          ? 0.45
          : 0.2;
  const deadlinePoints = Math.round(deadlineUrgency * weights.deadlineWeightPct);

  const cpFactor = counterpartyRiskTier === 'HIGH' ? 1 : counterpartyRiskTier === 'MEDIUM' ? 0.6 : 0.3;
  const counterpartyPoints = Math.round(cpFactor * weights.counterpartyWeightPct);

  const sevFactor =
    exceptionType === 'SSI_MISMATCH' || exceptionType === 'MISSING_OMS_RECORD'
      ? 1
      : exceptionType === 'PRICE_MISMATCH' || exceptionType === 'QUANTITY_MISMATCH'
        ? 0.85
        : exceptionType === 'DUPLICATE_CONFIRMATION'
          ? 0.5
          : 0.65;
  const severityPoints = Math.round(sevFactor * weights.severityWeightPct);
  const agePoints = Math.min(8, Math.floor(caseAgeHours / 6));

  const priorityScore = Math.min(
    100,
    exposurePoints + deadlinePoints + counterpartyPoints + severityPoints + agePoints,
  );

  const priorityLevel: PriorityLevel =
    isOverdue || priorityScore >= 80
      ? 'CRITICAL'
      : priorityScore >= 60
        ? 'HIGH'
        : priorityScore >= 38
          ? 'MEDIUM'
          : 'LOW';

  return {
    priorityLevel,
    priorityScore,
    financialExposure: createMoneyFromPaise(Math.abs(exposurePaise)),
    hoursToSettlementCutoff,
    isOverdue,
    counterpartyRiskWeight: Math.round(cpFactor * 100),
    scoringBreakdown: {
      exposurePoints,
      deadlinePoints,
      counterpartyPoints,
      severityPoints,
      agePoints,
    },
  };
}
