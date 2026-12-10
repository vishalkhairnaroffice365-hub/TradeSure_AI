import {
  createMoneyFromPaise,
  multiplyQuantityByPricePaise,
} from '@/lib/money';
import {
  calculateRiskAssessment,
  compareTradeWithExtractedFields,
  evaluateThreeWaySettlement,
} from '@/services/domain/matchingEngine';
import type {
  AIInvestigation,
  AppSettings,
  ApprovalRequest,
  AuditEvent,
  ConfirmationVersion,
  Counterparty,
  DocumentFormat,
  DocumentRecord,
  ExceptionCase,
  ExceptionType,
  ExtractedTradeField,
  MatchingResult,
  MatchingRun,
  NotificationItem,
  Organization,
  SettlementInstruction,
  SettlementReadinessResult,
  Trade,
  TradeBatch,
  User,
} from '@/types/domain';

export interface MockDatabaseState {
  organization: Organization;
  users: User[];
  currentUserId: string | null;
  counterparties: Counterparty[];
  ssis: SettlementInstruction[];
  batches: TradeBatch[];
  trades: Trade[];
  documents: DocumentRecord[];
  extractedFieldsByDoc: Record<string, ExtractedTradeField[]>;
  confirmationVersions: ConfirmationVersion[];
  matchingRuns: MatchingRun[];
  matchingResults: MatchingResult[];
  settlementResults: SettlementReadinessResult[];
  exceptions: ExceptionCase[];
  investigations: Record<string, AIInvestigation>;
  approvals: ApprovalRequest[];
  notifications: NotificationItem[];
  auditEvents: AuditEvent[];
  settings: AppSettings;
}

const INSTRUMENTS = [
  { symbol: 'RELIANCE', name: 'Reliance Industries Ltd.', isin: 'INE002A01018', basePaise: 150000 },
  { symbol: 'TCS', name: 'Tata Consultancy Services Ltd.', isin: 'INE467B01029', basePaise: 412500 },
  { symbol: 'INFY', name: 'Infosys Ltd.', isin: 'INE009A01021', basePaise: 185000 },
  { symbol: 'HDFCBANK', name: 'HDFC Bank Ltd.', isin: 'INE040A01034', basePaise: 174200 },
  { symbol: 'ICICIBANK', name: 'ICICI Bank Ltd.', isin: 'INE090A01021', basePaise: 129500 },
  { symbol: 'SBIN', name: 'State Bank of India', isin: 'INE062A01020', basePaise: 83400 },
  { symbol: 'BHARTIARTL', name: 'Bharti Airtel Ltd.', isin: 'INE397D01024', basePaise: 162000 },
  { symbol: 'LT', name: 'Larsen & Toubro Ltd.', isin: 'INE018A01030', basePaise: 368000 },
  { symbol: 'AXISBANK', name: 'Axis Bank Ltd.', isin: 'INE238A01034', basePaise: 117500 },
  { symbol: 'BAJFINANCE', name: 'Bajaj Finance Ltd.', isin: 'INE296A01024', basePaise: 689000 },
  { symbol: 'ITC', name: 'ITC Ltd.', isin: 'INE154A01025', basePaise: 47200 },
  { symbol: 'SUNPHARMA', name: 'Sun Pharmaceutical Industries Ltd.', isin: 'INE044A01036', basePaise: 181000 },
  { symbol: 'TITAN', name: 'Titan Company Ltd.', isin: 'INE280A01028', basePaise: 342000 },
  { symbol: 'HCLTECH', name: 'HCL Technologies Ltd.', isin: 'INE860A01027', basePaise: 189500 },
  { symbol: 'MARUTI', name: 'Maruti Suzuki India Ltd.', isin: 'INE585B01010', basePaise: 1125000 },
] as const;

export const DEFAULT_SETTINGS: AppSettings = {
  workspaceName: 'TradeSure Institutional Demo Desk (Simulated)',
  dateFormat: 'DD-MMM-YYYY',
  currencyDisplay: 'INR_SYMBOL',
  tableDensity: 'BALANCED',
  matchingTolerances: {
    priceTolerancePaise: 5,
    quantityToleranceShares: 0,
    settlementDateToleranceDays: 0,
    fuzzyCandidateThreshold: 75,
  },
  riskWeights: {
    exposureWeightPct: 35,
    deadlineWeightPct: 35,
    counterpartyWeightPct: 15,
    severityWeightPct: 15,
  },
  aiConfig: {
    manualReviewConfidenceThreshold: 85,
    requireEvidenceCitations: true,
    simulateServiceOutage: false,
  },
  notifications: {
    slaWarningHours: 4,
    notifyOnAssignment: true,
    notifyOnApprovalDecision: true,
  },
};

function buildPreviewText(params: {
  format: DocumentFormat;
  docId: string;
  brokerRef: string;
  counterpartyName: string;
  instrumentName: string;
  isin: string;
  side: string;
  qty: number;
  priceDecimal: string;
  tradeDate: string;
  settlementDate: string;
  dpId: string;
  clientId: string;
  version: number;
}): string {
  const {
    format,
    docId,
    brokerRef,
    counterpartyName,
    instrumentName,
    isin,
    side,
    qty,
    priceDecimal,
    tradeDate,
    settlementDate,
    dpId,
    clientId,
    version,
  } = params;
  if (format === 'FIX') {
    return [
      `8=FIX.4.4|9=218|35=8|49=${counterpartyName.split(' ')[0].toUpperCase()}|56=TRADESURE_DEMO|`,
      `17=${brokerRef}|150=F|39=2|55=${instrumentName}|48=${isin}|22=4|54=${side === 'BUY' ? '1' : '2'}|`,
      `38=${qty}|44=${priceDecimal}|15=INR|75=${tradeDate}|64=${settlementDate}|`,
      `448=${dpId}|447=D|452=${clientId}|9001=SIMULATED_FIX_V${version}|10=142|`,
    ].join('\n');
  }
  if (format === 'SWIFT') {
    return [
      `{1:F01TRSDINBBXXXX0001000001}{2:I515BKIDINBBXXXXN}{4:`,
      `:16R:GENL`,
      `:20C::SEME//${brokerRef}`,
      `:23G:NEWM/V${version}`,
      `:98A::TRAD//${tradeDate.replace(/-/g, '')}`,
      `:98A::SETT//${settlementDate.replace(/-/g, '')}`,
      `:16R:CONFDET`,
      `:22H::BUSE//${side === 'BUY' ? 'BUYI' : 'SELL'}`,
      `:35B:ISIN ${isin}`,
      `${instrumentName}`,
      `:36B::CONF//UNIT/${qty},`,
      `:90A::DEAL//PRCT/INR${priceDecimal}`,
      `:97A::SAFE//${dpId}-${clientId}`,
      `:16S:CONFDET`,
      `-}`,
    ].join('\n');
  }
  if (format === 'XML') {
    return [
      `<?xml version="1.0" encoding="UTF-8"?>`,
      `<TradeConfirmation simulated="true" docId="${docId}" version="${version}">`,
      `  <BrokerRef>${brokerRef}</BrokerRef>`,
      `  <Counterparty>${counterpartyName}</Counterparty>`,
      `  <Security isin="${isin}">${instrumentName}</Security>`,
      `  <Side>${side}</Side>`,
      `  <Quantity>${qty}</Quantity>`,
      `  <ExecutionPrice currency="INR">${priceDecimal}</ExecutionPrice>`,
      `  <TradeDate>${tradeDate}</TradeDate>`,
      `  <SettlementDate>${settlementDate}</SettlementDate>`,
      `  <SettlementSSI dpId="${dpId}" clientId="${clientId}" mode="DVP"/>`,
      `</TradeConfirmation>`,
    ].join('\n');
  }
  if (format === 'CSV' || format === 'XLSX') {
    return [
      `BrokerRef,Counterparty,Instrument,ISIN,Side,Quantity,Price_INR,TradeDate,SettlementDate,DP_ID,Client_ID`,
      `${brokerRef},"${counterpartyName}","${instrumentName}",${isin},${side},${qty},${priceDecimal},${tradeDate},${settlementDate},${dpId},${clientId}`,
    ].join('\n');
  }
  if (format === 'EML' || format === 'CHAT') {
    return [
      `From: Equity Ops Desk <ops-sim@${counterpartyName.toLowerCase().replace(/[^a-z]/g, '').slice(0, 8)}.example>`,
      `Subject: [SIMULATED] Trade Confirmation ${brokerRef} (v${version})`,
      ``,
      `Dear TradeSure Operations Team,`,
      `Please confirm ${side} execution for ${qty.toLocaleString('en-IN')} shares of ${instrumentName} (${isin})`,
      `at Execution Rate INR ${priceDecimal} on ${tradeDate} for Settlement Date ${settlementDate}.`,
      `Depository Routing: ${dpId} / Account ${clientId} (DVP).`,
    ].join('\n');
  }
  return [
    `================================================================`,
    `  ${counterpartyName.toUpperCase()} — SIMULATED INSTITUTIONAL TRADE CONFIRMATION`,
    `================================================================`,
    `CONFIRMATION NO : ${brokerRef}          VERSION : v${version}`,
    `DOCUMENT ID     : ${docId}            EXCHANGE: NSE CASH`,
    `----------------------------------------------------------------`,
    `SECURITY        : ${instrumentName}`,
    `ISIN            : ${isin}          SIDE    : ${side}`,
    `QUANTITY        : ${qty.toLocaleString('en-IN')} SHARES`,
    `RATE/SH         : INR ${priceDecimal}`,
    `TRADE DATE      : ${tradeDate}           SETTLE  : ${settlementDate} (T+1)`,
    `DP ID / CLIENT  : ${dpId} / ${clientId} (DVP)`,
    `================================================================`,
    `* Simulated demonstration document for TradeSure AI verification.`,
  ].join('\n');
}

function makeFields(params: {
  docId: string;
  version: number;
  format: DocumentFormat;
  instrumentName: string;
  isin: string;
  side: string;
  qty: number;
  priceDecimal: string;
  tradeDate: string;
  settlementDate: string;
  counterpartyName: string;
  brokerRef: string;
  dpId: string;
  clientId: string;
  lowConfidencePrice?: boolean;
  verified?: boolean;
}): ExtractedTradeField[] {
  const {
    docId,
    version,
    format,
    instrumentName,
    isin,
    side,
    qty,
    priceDecimal,
    tradeDate,
    settlementDate,
    counterpartyName,
    brokerRef,
    dpId,
    clientId,
    lowConfidencePrice,
    verified = true,
  } = params;
  const loc = (line: number, cell: string, tag: string) =>
    format === 'CSV' || format === 'XLSX'
      ? `Sheet1!${cell}`
      : format === 'FIX'
        ? `FIX ${tag}`
        : `Page 1, Line ${line}`;

  const rows: Array<{
    key: ExtractedTradeField['fieldKey'];
    label: string;
    val: string;
    raw: string;
    location: string;
    conf: number;
  }> = [
    {
      key: 'instrumentName',
      label: 'Instrument',
      val: instrumentName,
      raw: `SECURITY: ${instrumentName}`,
      location: loc(7, 'C2', 'Tag 55'),
      conf: 99,
    },
    {
      key: 'isin',
      label: 'ISIN',
      val: isin,
      raw: `ISIN: ${isin}`,
      location: loc(8, 'D2', 'Tag 48'),
      conf: 99,
    },
    {
      key: 'side',
      label: 'Side',
      val: side,
      raw: `SIDE: ${side}`,
      location: loc(8, 'E2', 'Tag 54'),
      conf: 99,
    },
    {
      key: 'quantity',
      label: 'Quantity',
      val: String(qty),
      raw: `QUANTITY: ${qty.toLocaleString('en-IN')} SHARES`,
      location: loc(9, 'F2', 'Tag 38'),
      conf: 97,
    },
    {
      key: 'price',
      label: 'Execution Price (INR)',
      val: priceDecimal,
      raw: `RATE/SH: INR ${priceDecimal}`,
      location: loc(10, 'G2', 'Tag 44'),
      conf: lowConfidencePrice ? 62 : 96,
    },
    {
      key: 'tradeDate',
      label: 'Trade Date',
      val: tradeDate,
      raw: `TRADE DATE: ${tradeDate}`,
      location: loc(11, 'H2', 'Tag 75'),
      conf: 98,
    },
    {
      key: 'settlementDate',
      label: 'Settlement Date',
      val: settlementDate,
      raw: `SETTLE: ${settlementDate}`,
      location: loc(11, 'I2', 'Tag 64'),
      conf: 97,
    },
    {
      key: 'counterparty',
      label: 'Counterparty',
      val: counterpartyName,
      raw: `COUNTERPARTY: ${counterpartyName}`,
      location: loc(2, 'B2', 'Tag 49'),
      conf: 98,
    },
    {
      key: 'brokerRef',
      label: 'Broker Reference',
      val: brokerRef,
      raw: `CONFIRMATION NO: ${brokerRef}`,
      location: loc(4, 'A2', 'Tag 17'),
      conf: 99,
    },
    {
      key: 'dpId',
      label: 'Depository DP ID',
      val: dpId,
      raw: `DP ID: ${dpId}`,
      location: loc(12, 'J2', 'Tag 448'),
      conf: 95,
    },
    {
      key: 'clientId',
      label: 'Client Account (Masked)',
      val: clientId,
      raw: `CLIENT: ${clientId}`,
      location: loc(12, 'K2', 'Tag 452'),
      conf: 95,
    },
  ];

  return rows.map((r) => ({
    id: `${docId}-F-${r.key}`,
    documentId: docId,
    fieldKey: r.key,
    fieldLabel: r.label,
    extractedValue: r.val,
    normalizedValue: r.val,
    evidence: {
      id: `EV-${docId}-${r.key}`,
      documentId: docId,
      documentRef: `${docId} (v${version})`,
      locationReference: r.location,
      originalExtractedText: r.raw,
      confidenceScore: r.conf,
      extractionVersion: `ext-v1.${version}`,
      verificationStatus:
        r.conf < 85
          ? 'LOW_CONFIDENCE_FLAGGED'
          : verified
            ? 'VERIFIED'
            : 'UNVERIFIED',
      verifiedByName: r.conf >= 85 && verified ? 'Yuvraj Vikhe' : undefined,
      verifiedAt: r.conf >= 85 && verified ? '2026-12-10T10:15:00+05:30' : undefined,
    },
  }));
}

export function createInitialMockDatabase(): MockDatabaseState {
  const organization: Organization = {
    id: 'ORG-001',
    name: 'TradeSure Institutional Demo Desk',
    code: 'TRDS-IND-EQ',
    marketSegment: 'INDIAN_CASH_EQUITY',
    defaultSettlementCycle: 'T+1',
    cutoffTimeIst: '16:30',
    isSimulatedDemo: true,
  };

  const users: User[] = [
    {
      id: 'USR-001',
      organizationId: 'ORG-001',
      fullName: 'Vishal Khairnar',
      email: 'vishal.khairnar@tradesure.demo',
      role: 'SUPERVISOR',
      title: 'Technical Lead (Demo Ops Supervisor)',
      desk: 'Equity Post-Trade Supervision',
      status: 'ACTIVE',
      isSimulatedDemoUser: true,
      lastLoginAt: '2026-12-10T09:10:00+05:30',
    },
    {
      id: 'USR-002',
      organizationId: 'ORG-001',
      fullName: 'Yuvraj Vikhe',
      email: 'yuvraj.vikhe@tradesure.demo',
      role: 'ANALYST',
      title: 'Simulated Senior Operations Analyst',
      desk: 'NSE/BSE Cash Confirmation Desk',
      status: 'ACTIVE',
      isSimulatedDemoUser: true,
      lastLoginAt: '2026-12-10T09:18:00+05:30',
    },
    {
      id: 'USR-003',
      organizationId: 'ORG-001',
      fullName: 'Akanksha Naik',
      email: 'akanksha.naik@tradesure.demo',
      role: 'ANALYST',
      title: 'Simulated Settlement Operations Analyst',
      desk: 'SSI & Exception Resolution Desk',
      status: 'ACTIVE',
      isSimulatedDemoUser: true,
      lastLoginAt: '2026-12-10T09:22:00+05:30',
    },
    {
      id: 'USR-004',
      organizationId: 'ORG-001',
      fullName: 'Sameer Jadhav',
      email: 'sameer.jadhav@tradesure.demo',
      role: 'ADMIN',
      title: 'Simulated System Administrator',
      desk: 'Platform & Reference Data Control',
      status: 'ACTIVE',
      isSimulatedDemoUser: true,
      lastLoginAt: '2026-12-10T08:55:00+05:30',
    },
    {
      id: 'USR-005',
      organizationId: 'ORG-001',
      fullName: 'Athrv Chavan',
      email: 'athrv.chavan@tradesure.demo',
      role: 'AUDITOR',
      title: 'Simulated Compliance Auditor (Read-Only)',
      desk: 'Internal Audit & Governance',
      status: 'ACTIVE',
      isSimulatedDemoUser: true,
      lastLoginAt: '2026-12-10T09:40:00+05:30',
    },
  ];

  const counterparties: Counterparty[] = [
    {
      id: 'CTP-001',
      organizationId: 'ORG-001',
      code: 'KOTAK-INST',
      legalName: 'Kotak Institutional Equities (Simulated)',
      counterpartyType: 'INSTITUTIONAL_BROKER',
      sebiMemberRef: 'INZ000200101-SIM',
      riskTier: 'LOW',
      opsContactName: 'Mumbai Institutional Ops Desk (Sim)',
      opsContactEmail: 'inst-ops@kotak-sim.example',
      opsPhone: '+91-22-4000-1101',
      status: 'ACTIVE',
    },
    {
      id: 'CTP-002',
      organizationId: 'ORG-001',
      code: 'MOTILAL-EQ',
      legalName: 'Motilal Oswal Institutional Broking (Simulated)',
      counterpartyType: 'INSTITUTIONAL_BROKER',
      sebiMemberRef: 'INZ000200102-SIM',
      riskTier: 'MEDIUM',
      opsContactName: 'Equities Affirmation Team (Sim)',
      opsContactEmail: 'equity-conf@motilal-sim.example',
      opsPhone: '+91-22-4000-1102',
      status: 'ACTIVE',
    },
    {
      id: 'CTP-003',
      organizationId: 'ORG-001',
      code: 'ICICI-SEC',
      legalName: 'ICICI Securities Institutional Desk (Simulated)',
      counterpartyType: 'INSTITUTIONAL_BROKER',
      sebiMemberRef: 'INZ000200103-SIM',
      riskTier: 'LOW',
      opsContactName: 'Cash Equity Settlement Desk (Sim)',
      opsContactEmail: 'settlements@icicisec-sim.example',
      opsPhone: '+91-22-4000-1103',
      status: 'ACTIVE',
    },
    {
      id: 'CTP-004',
      organizationId: 'ORG-001',
      code: 'HDFC-SEC',
      legalName: 'HDFC Securities Institutional Equities (Simulated)',
      counterpartyType: 'INSTITUTIONAL_BROKER',
      sebiMemberRef: 'INZ000200104-SIM',
      riskTier: 'MEDIUM',
      opsContactName: 'Post-Trade Control (Sim)',
      opsContactEmail: 'posttrade@hdfcsec-sim.example',
      opsPhone: '+91-22-4000-1104',
      status: 'ACTIVE',
    },
    {
      id: 'CTP-005',
      organizationId: 'ORG-001',
      code: 'AXIS-CAP',
      legalName: 'Axis Capital Institutional Desk (Simulated)',
      counterpartyType: 'CLEARING_MEMBER',
      sebiMemberRef: 'INZ000200105-SIM',
      riskTier: 'LOW',
      opsContactName: 'Clearing Desk (Sim)',
      opsContactEmail: 'clearing@axiscap-sim.example',
      opsPhone: '+91-22-4000-1105',
      status: 'ACTIVE',
    },
    {
      id: 'CTP-006',
      organizationId: 'ORG-001',
      code: 'NUVAMA-EQ',
      legalName: 'Nuvama Institutional Equities (Simulated)',
      counterpartyType: 'INSTITUTIONAL_BROKER',
      sebiMemberRef: 'INZ000200106-SIM',
      riskTier: 'HIGH',
      opsContactName: 'Middle Office Desk (Sim)',
      opsContactEmail: 'mid-office@nuvama-sim.example',
      opsPhone: '+91-22-4000-1106',
      status: 'ACTIVE',
    },
    {
      id: 'CTP-007',
      organizationId: 'ORG-001',
      code: 'IIFL-CAP',
      legalName: 'IIFL Capital Institutional Desk (Simulated)',
      counterpartyType: 'INSTITUTIONAL_BROKER',
      sebiMemberRef: 'INZ000200107-SIM',
      riskTier: 'MEDIUM',
      opsContactName: 'Confirmations Desk (Sim)',
      opsContactEmail: 'conf@iifl-sim.example',
      opsPhone: '+91-22-4000-1107',
      status: 'ACTIVE',
    },
    {
      id: 'CTP-008',
      organizationId: 'ORG-001',
      code: 'JM-FIN',
      legalName: 'JM Financial Institutional Securities (Simulated)',
      counterpartyType: 'CUSTODIAN',
      sebiMemberRef: 'INZ000200108-SIM',
      riskTier: 'LOW',
      opsContactName: 'Custody Operations (Sim)',
      opsContactEmail: 'custody@jmfin-sim.example',
      opsPhone: '+91-22-4000-1108',
      status: 'ACTIVE',
    },
  ];

  const ssis: SettlementInstruction[] = counterparties.map((cp, idx) => ({
    id: `SSI-00${idx + 1}`,
    counterpartyId: cp.id,
    marketSegment: 'NSE_EQUITY',
    currency: 'INR',
    depository: idx % 2 === 0 ? 'NSDL' : 'CDSL',
    settlementLocation: idx % 2 === 0 ? 'Mumbai • NSDL Clearing' : 'Mumbai • CDSL Clearing',
    dpIdMasked: idx % 2 === 0 ? `IN30154${idx}` : `1208160${idx}`,
    clientIdMasked: `XXXX482${idx + 1}`,
    custodianBic: `TRSDINBB00${idx + 1}`,
    clearingMemberId: `CM-NSE-90${idx + 1}`,
    settlementMode: 'DVP',
    effectiveFrom: '2026-04-01',
    version: 2,
    verificationStatus: 'VERIFIED',
    approvalStatus: 'APPROVED',
  }));

  // Historical expired SSI for SSI mismatch simulation
  ssis.push({
    id: 'SSI-004-OLD',
    counterpartyId: 'CTP-004',
    marketSegment: 'NSE_EQUITY',
    currency: 'INR',
    depository: 'NSDL',
    settlementLocation: 'Mumbai • NSDL Clearing',
    dpIdMasked: 'IN300183',
    clientIdMasked: 'XXXX9901',
    custodianBic: 'TRSDINBB004',
    clearingMemberId: 'CM-NSE-904',
    settlementMode: 'DVP',
    effectiveFrom: '2025-01-01',
    version: 1,
    verificationStatus: 'VERIFIED',
    approvalStatus: 'EXPIRED',
  });

  const batches: TradeBatch[] = [
    {
      id: 'BAT-20261210-A',
      organizationId: 'ORG-001',
      batchCode: 'OMS-NSE-20261210-AM',
      tradeDate: '2026-12-10',
      sourceSystem: 'INTERNAL_OMS_SIM',
      tradeCount: 45,
      importedAt: '2026-12-10T09:45:00+05:30',
      status: 'MATCHED_PARTIAL',
    },
    {
      id: 'BAT-20261210-B',
      organizationId: 'ORG-001',
      batchCode: 'OMS-NSE-20261210-PM',
      tradeDate: '2026-12-10',
      sourceSystem: 'INTERNAL_OMS_SIM',
      tradeCount: 35,
      importedAt: '2026-12-10T13:15:00+05:30',
      status: 'IMPORTED',
    },
    {
      id: 'BAT-20261209-EOD',
      organizationId: 'ORG-001',
      batchCode: 'OMS-NSE-20261209-EOD',
      tradeDate: '2026-12-09',
      sourceSystem: 'INTERNAL_OMS_SIM',
      tradeCount: 20,
      importedAt: '2026-12-09T15:50:00+05:30',
      status: 'MATCHED_COMPLETE',
    },
  ];

  const cpMap: Record<string, string> = Object.fromEntries(
    counterparties.map((c) => [c.id, c.legalName]),
  );

  const trades: Trade[] = [];
  const documents: DocumentRecord[] = [];
  const extractedFieldsByDoc: Record<string, ExtractedTradeField[]> = {};
  const confirmationVersions: ConfirmationVersion[] = [];
  const matchingResults: MatchingResult[] = [];
  const settlementResults: SettlementReadinessResult[] = [];
  const exceptions: ExceptionCase[] = [];
  const investigations: Record<string, AIInvestigation> = {};
  const approvals: ApprovalRequest[] = [];
  const formats: DocumentFormat[] = ['PDF', 'XLSX', 'CSV', 'FIX', 'SWIFT', 'XML', 'EML', 'CHAT'];

  for (let i = 0; i < 100; i++) {
    const seq = 101 + i;
    const tradeId = `TRD-2026-0${seq}`;
    const inst = INSTRUMENTS[i % INSTRUMENTS.length];
    const cp = counterparties[i % counterparties.length];
    const ssi = ssis[i % counterparties.length];
    const batchId =
      i < 45 ? 'BAT-20261210-A' : i < 80 ? 'BAT-20261210-B' : 'BAT-20261209-EOD';
    const tradeDate = batchId === 'BAT-20261209-EOD' ? '2026-12-09' : '2026-12-10';
    const settlementDate = batchId === 'BAT-20261209-EOD' ? '2026-12-10' : '2026-12-11';
    const side: 'BUY' | 'SELL' = i % 3 === 0 ? 'SELL' : 'BUY';

    // Flagship Reliance scenario at TRD-2026-0104 (i === 3)
    const isRelianceScenario = tradeId === 'TRD-2026-0104';
    const isQtyScenario = tradeId === 'TRD-2026-0105';
    const isDateScenario = tradeId === 'TRD-2026-0106';
    const isCpScenario = tradeId === 'TRD-2026-0107';
    const isSsiScenario = tradeId === 'TRD-2026-0108';
    const isRevisedScenario = tradeId === 'TRD-2026-0109';
    const isMissingDocScenario = tradeId === 'TRD-2026-0110';
    const isDupDocScenario = tradeId === 'TRD-2026-0111';
    const isLowConfScenario = tradeId === 'TRD-2026-0112';
    const isOverdueScenario = tradeId === 'TRD-2026-0113';
    const isAmbiguousScenario = tradeId === 'TRD-2026-0114';
    const isRejectedApprovalScenario = tradeId === 'TRD-2026-0115';

    const quantity = isRelianceScenario
      ? 1000
      : isQtyScenario
        ? 2500
        : isSsiScenario
          ? 1200
          : 400 + (i % 8) * 150;

    const unitPricePaise = isRelianceScenario
      ? 150000
      : inst.basePaise + ((i % 5) - 2) * 250;

    const effectiveInst = isRelianceScenario
      ? INSTRUMENTS[0]
      : isQtyScenario
        ? INSTRUMENTS[2]
        : isDateScenario
          ? INSTRUMENTS[1]
          : isCpScenario
            ? INSTRUMENTS[4]
            : isSsiScenario
              ? INSTRUMENTS[3]
              : isRevisedScenario
                ? INSTRUMENTS[5]
                : isMissingDocScenario
                  ? INSTRUMENTS[6]
                  : isDupDocScenario
                    ? INSTRUMENTS[7]
                    : isLowConfScenario
                      ? INSTRUMENTS[8]
                      : isOverdueScenario
                        ? INSTRUMENTS[9]
                        : isAmbiguousScenario
                          ? INSTRUMENTS[10]
                          : isRejectedApprovalScenario
                            ? INSTRUMENTS[11]
                            : inst;

    const effectiveCp = isRelianceScenario
      ? counterparties[0]
      : isSsiScenario
        ? counterparties[3]
        : cp;
    const effectiveSsi = isRelianceScenario
      ? ssis[0]
      : isSsiScenario
        ? ssis[3]
        : ssi;

    const price = createMoneyFromPaise(unitPricePaise);
    const gross = multiplyQuantityByPricePaise(quantity, unitPricePaise);
    const net = createMoneyFromPaise(Math.round(gross.amountPaise * 1.0002));
    const brokerRef = `BRK-${effectiveCp.code.split('-')[0]}-${9000 + seq}`;

    const trade: Trade = {
      id: tradeId,
      organizationId: 'ORG-001',
      batchId,
      omsOrderRef: `OMS-${2026000 + seq}`,
      brokerRef: isMissingDocScenario ? undefined : brokerRef,
      tradeDate,
      settlementDate,
      exchange: i % 5 === 0 ? 'BSE' : 'NSE',
      symbol: effectiveInst.symbol,
      instrumentName: effectiveInst.name,
      isin: effectiveInst.isin,
      side: isRelianceScenario ? 'BUY' : side,
      quantity,
      price,
      grossValue: gross,
      netValue: net,
      counterpartyId: effectiveCp.id,
      internalSsiId: effectiveSsi.id,
      matchStatus: 'PENDING',
      settlementStatus: 'PENDING',
      isSimulatedDemoRecord: true,
    };

    trades.push(trade);

    // Create 70 linked broker confirmation documents (indices 0..69 excluding missing doc scenario)
    const shouldHaveDoc = i < 71 && !isMissingDocScenario;
    if (shouldHaveDoc) {
      const docId = `DOC-2026-0${seq}`;
      const fmt: DocumentFormat = isRelianceScenario
        ? 'PDF'
        : isQtyScenario
          ? 'XLSX'
          : isDateScenario
            ? 'FIX'
            : isCpScenario
              ? 'EML'
              : isSsiScenario
                ? 'SWIFT'
                : isRevisedScenario
                  ? 'PDF'
                  : isLowConfScenario
                    ? 'PDF'
                    : formats[i % formats.length];

      // Determine document discrepancies for specific scenarios
      let docQty = quantity;
      let docPricePaise = unitPricePaise;
      let docSettlementDate = settlementDate;
      let docCpName = effectiveCp.legalName;
      let docDpId = effectiveSsi.dpIdMasked;
      let docClientId = effectiveSsi.clientIdMasked;

      if (isRelianceScenario) {
        docPricePaise = 150500; // INR 1,505.00 vs 1,500.00 -> INR 5/share -> INR 5,000 gross
      } else if (isQtyScenario) {
        docQty = 2400; // 2,500 vs 2,400 (-100 shares)
      } else if (isDateScenario) {
        docSettlementDate = '2026-12-12'; // T+2 vs T+1
      } else if (isCpScenario) {
        docCpName = counterparties[0].legalName;
      } else if (isSsiScenario) {
        docDpId = 'IN300183'; // Stale expired DP ID
        docClientId = 'XXXX9901';
      } else if (isRevisedScenario) {
        docPricePaise = unitPricePaise + 1200; // v1 had +INR 12 break
      } else if (isOverdueScenario) {
        docPricePaise = unitPricePaise + 2500;
      } else if (isRejectedApprovalScenario) {
        docQty = quantity - 50;
      } else if (i >= 15 && i <= 25 && i % 2 === 0) {
        // Additional breaks to reach ~25 exception cases cleanly
        docPricePaise = unitPricePaise + 400;
      }

      const docPriceDecimal = createMoneyFromPaise(docPricePaise).decimal;
      const previewContent = buildPreviewText({
        format: fmt,
        docId,
        brokerRef,
        counterpartyName: docCpName,
        instrumentName: effectiveInst.name,
        isin: effectiveInst.isin,
        side: trade.side,
        qty: docQty,
        priceDecimal: docPriceDecimal,
        tradeDate,
        settlementDate: docSettlementDate,
        dpId: docDpId,
        clientId: docClientId,
        version: 1,
      });

      const doc: DocumentRecord = {
        id: docId,
        organizationId: 'ORG-001',
        fileName: `${effectiveCp.code}_${effectiveInst.symbol}_v1.${fmt.toLowerCase()}`,
        format: fmt,
        sourceChannel:
          fmt === 'FIX'
            ? 'FIX_SIM'
            : fmt === 'SWIFT'
              ? 'SWIFT_SIM'
              : fmt === 'EML'
                ? 'EMAIL_SIM'
                : fmt === 'CHAT'
                  ? 'CHAT_SIM'
                  : 'UPLOAD',
        fileHashSha256: `sha256-sim-${docId.toLowerCase()}`,
        fileSizeBytes: 42000 + i * 1370,
        counterpartyId: effectiveCp.id,
        linkedTradeId: tradeId,
        brokerRef,
        versionNumber: 1,
        processingStatus: isLowConfScenario ? 'NEEDS_MANUAL_REVIEW' : 'EXTRACTED_VERIFIED',
        overallConfidence: isLowConfScenario ? 62 : 97,
        previewContent,
        uploadedByUserId: i % 2 === 0 ? 'USR-002' : 'USR-003',
        uploadedAt: `${tradeDate}T10:${String(10 + (i % 45)).padStart(2, '0')}:00+05:30`,
      };
      documents.push(doc);

      const fields = makeFields({
        docId,
        version: 1,
        format: fmt,
        instrumentName: effectiveInst.name,
        isin: effectiveInst.isin,
        side: trade.side,
        qty: docQty,
        priceDecimal: docPriceDecimal,
        tradeDate,
        settlementDate: docSettlementDate,
        counterpartyName: docCpName,
        brokerRef,
        dpId: docDpId,
        clientId: docClientId,
        lowConfidencePrice: isLowConfScenario,
        verified: !isLowConfScenario,
      });
      extractedFieldsByDoc[docId] = fields;

      const ver1Id = `VER-${tradeId}-V1`;
      confirmationVersions.push({
        id: ver1Id,
        tradeId,
        documentId: docId,
        versionNumber: 1,
        receivedAt: doc.uploadedAt,
        changedFieldsFromPrevious: [],
        extractedSnapshot: {
          priceDecimal: docPriceDecimal,
          quantity: docQty,
          settlementDate: docSettlementDate,
          dpId: docDpId,
          clientId: docClientId,
          brokerRef,
        },
        verificationStatus: isLowConfScenario ? 'PENDING' : 'VERIFIED',
        approvalStatus: isRevisedScenario ? 'PENDING_REVIEW' : 'AUTHORITATIVE_APPROVED',
        isAuthoritative: !isRevisedScenario,
      });
      trade.activeConfirmationVersionId = ver1Id;

      // Add v2 amended confirmation for revised confirmation scenario (TRD-2026-0109)
      if (isRevisedScenario) {
        const docV2Id = `${docId}-V2`;
        const v2PriceDecimal = createMoneyFromPaise(unitPricePaise).decimal;
        const v2Doc: DocumentRecord = {
          ...doc,
          id: docV2Id,
          fileName: `${effectiveCp.code}_${effectiveInst.symbol}_v2_AMENDED.pdf`,
          fileHashSha256: `sha256-sim-${docV2Id.toLowerCase()}`,
          versionNumber: 2,
          processingStatus: 'NEEDS_MANUAL_REVIEW',
          overallConfidence: 98,
          previewContent: buildPreviewText({
            format: 'PDF',
            docId: docV2Id,
            brokerRef: `${brokerRef}-AMD1`,
            counterpartyName: effectiveCp.legalName,
            instrumentName: effectiveInst.name,
            isin: effectiveInst.isin,
            side: trade.side,
            qty: quantity,
            priceDecimal: v2PriceDecimal,
            tradeDate,
            settlementDate,
            dpId: effectiveSsi.dpIdMasked,
            clientId: effectiveSsi.clientIdMasked,
            version: 2,
          }),
          uploadedAt: `${tradeDate}T14:20:00+05:30`,
        };
        documents.push(v2Doc);
        extractedFieldsByDoc[docV2Id] = makeFields({
          docId: docV2Id,
          version: 2,
          format: 'PDF',
          instrumentName: effectiveInst.name,
          isin: effectiveInst.isin,
          side: trade.side,
          qty: quantity,
          priceDecimal: v2PriceDecimal,
          tradeDate,
          settlementDate,
          counterpartyName: effectiveCp.legalName,
          brokerRef: `${brokerRef}-AMD1`,
          dpId: effectiveSsi.dpIdMasked,
          clientId: effectiveSsi.clientIdMasked,
          verified: false,
        });
        confirmationVersions.push({
          id: `VER-${tradeId}-V2`,
          tradeId,
          documentId: docV2Id,
          versionNumber: 2,
          receivedAt: v2Doc.uploadedAt,
          amendmentReason: 'Broker corrected execution price from INR 846.00 to INR 834.00 per desk call.',
          changedFieldsFromPrevious: [
            {
              fieldLabel: 'Execution Price',
              previousValue: `INR ${docPriceDecimal}`,
              newValue: `INR ${v2PriceDecimal}`,
            },
          ],
          extractedSnapshot: {
            priceDecimal: v2PriceDecimal,
            quantity,
            settlementDate,
            dpId: effectiveSsi.dpIdMasked,
            clientId: effectiveSsi.clientIdMasked,
            brokerRef: `${brokerRef}-AMD1`,
          },
          verificationStatus: 'PENDING',
          approvalStatus: 'PENDING_REVIEW',
          isAuthoritative: false,
        });
      }

      // Duplicate document scenario on TRD-2026-0111
      if (isDupDocScenario) {
        const dupId = `${docId}-DUP`;
        documents.push({
          ...doc,
          id: dupId,
          fileName: `${effectiveCp.code}_${effectiveInst.symbol}_v1_COPY.pdf`,
          processingStatus: 'DUPLICATE_SUSPECTED',
          uploadedAt: `${tradeDate}T11:32:00+05:30`,
        });
        extractedFieldsByDoc[dupId] = fields;
      }

      // Evaluate deterministic match & 3-way settlement for batch A & EOD
      if (batchId !== 'BAT-20261210-B') {
        const { comparisons, outcome, grossDiscrepancyPaise } = compareTradeWithExtractedFields(
          trade,
          fields,
          DEFAULT_SETTINGS.matchingTolerances,
          cpMap,
        );

        let finalOutcome = outcome;
        if (isAmbiguousScenario) {
          finalOutcome = 'AMBIGUOUS_CANDIDATES';
          trade.matchStatus = 'AMBIGUOUS';
        } else if (outcome === 'CLEAN_MATCH') {
          trade.matchStatus = 'MATCHED';
        } else {
          trade.matchStatus = 'MISMATCHED';
        }

        const matchId = `MTH-${tradeId}`;
        matchingResults.push({
          id: matchId,
          runId: 'RUN-20261210-001',
          tradeId,
          documentId: docId,
          confirmationVersionId: ver1Id,
          outcome: finalOutcome,
          candidateScore: isAmbiguousScenario ? 84 : 100,
          candidateTradeIds: isAmbiguousScenario ? [tradeId, 'TRD-2026-0195'] : undefined,
          comparisons,
          grossDiscrepancyPaise,
          evaluatedAt: '2026-12-10T10:30:00+05:30',
        });

        const ssiRes = evaluateThreeWaySettlement(trade, fields, effectiveSsi);
        settlementResults.push(ssiRes);
        trade.settlementStatus =
          ssiRes.threeWayStatus === 'SETTLEMENT_READY'
            ? 'SETTLEMENT_READY'
            : ssiRes.threeWayStatus === 'SSI_MISMATCH'
              ? 'SSI_MISMATCH'
              : 'BLOCKED_EXCEPTION';
      }
    } else if (isMissingDocScenario) {
      trade.matchStatus = 'UNMATCHED_NO_DOC';
      trade.settlementStatus = 'BLOCKED_EXCEPTION';
      matchingResults.push({
        id: `MTH-${tradeId}`,
        runId: 'RUN-20261210-001',
        tradeId,
        outcome: 'MISSING_CONFIRMATION',
        comparisons: [],
        grossDiscrepancyPaise: trade.grossValue.amountPaise,
        evaluatedAt: '2026-12-10T10:30:00+05:30',
      });
      settlementResults.push(evaluateThreeWaySettlement(trade, [], effectiveSsi));
    }
  }

  // Add corrupt processing failure doc & unbooked OMS doc to ensure ~70+ varied documents
  documents.push({
    id: 'DOC-2026-0169',
    organizationId: 'ORG-001',
    fileName: 'NUVAMA_CORRUPT_SCAN_DEC10.pdf',
    format: 'PDF',
    sourceChannel: 'UPLOAD',
    fileHashSha256: 'sha256-sim-corrupt-169',
    fileSizeBytes: 18400,
    counterpartyId: 'CTP-006',
    versionNumber: 1,
    processingStatus: 'PROCESSING_FAILED',
    overallConfidence: 0,
    errorMessage: 'Simulated parser error: Unable to decode malformed PDF stream on page 1.',
    previewContent: 'Preview unavailable: malformed mock PDF byte stream.',
    uploadedByUserId: 'USR-002',
    uploadedAt: '2026-12-10T11:05:00+05:30',
  });

  documents.push({
    id: 'DOC-2026-0170',
    organizationId: 'ORG-001',
    fileName: 'IIFL_TITAN_UNBOOKED_CONF.eml',
    format: 'EML',
    sourceChannel: 'EMAIL_SIM',
    fileHashSha256: 'sha256-sim-unbooked-170',
    fileSizeBytes: 12600,
    counterpartyId: 'CTP-007',
    brokerRef: 'BRK-IIFL-9998',
    versionNumber: 1,
    processingStatus: 'EXTRACTED_VERIFIED',
    overallConfidence: 94,
    previewContent: buildPreviewText({
      format: 'EML',
      docId: 'DOC-2026-0170',
      brokerRef: 'BRK-IIFL-9998',
      counterpartyName: counterparties[6].legalName,
      instrumentName: 'Titan Company Ltd.',
      isin: 'INE280A01028',
      side: 'BUY',
      qty: 300,
      priceDecimal: '3420.00',
      tradeDate: '2026-12-10',
      settlementDate: '2026-12-11',
      dpId: ssis[6].dpIdMasked,
      clientId: ssis[6].clientIdMasked,
      version: 1,
    }),
    uploadedByUserId: 'USR-003',
    uploadedAt: '2026-12-10T11:12:00+05:30',
  });
  extractedFieldsByDoc['DOC-2026-0170'] = makeFields({
    docId: 'DOC-2026-0170',
    version: 1,
    format: 'EML',
    instrumentName: 'Titan Company Ltd.',
    isin: 'INE280A01028',
    side: 'BUY',
    qty: 300,
    priceDecimal: '3420.00',
    tradeDate: '2026-12-10',
    settlementDate: '2026-12-11',
    counterpartyName: counterparties[6].legalName,
    brokerRef: 'BRK-IIFL-9998',
    dpId: ssis[6].dpIdMasked,
    clientId: ssis[6].clientIdMasked,
    verified: true,
  });

  // Build 25 coherent Exception Cases covering all required scenarios
  const seedExceptionSpecs: Array<{
    id: string;
    tradeId?: string;
    docId?: string;
    cpId: string;
    type: ExceptionType;
    status: ExceptionCase['status'];
    assignee?: string;
    exposurePaise: number;
    hoursLeft: number;
    ageHours: number;
    summary: string;
  }> = [
    {
      id: 'EX-2026-001',
      tradeId: 'TRD-2026-0104',
      docId: 'DOC-2026-0104',
      cpId: 'CTP-001',
      type: 'PRICE_MISMATCH',
      status: 'IN_INVESTIGATION',
      assignee: 'USR-002',
      exposurePaise: 500000, // INR 5,000.00 exact Reliance scenario
      hoursLeft: 3.5,
      ageHours: 4,
      summary: 'Reliance Industries price mismatch: OMS INR 1,500.00 vs Broker INR 1,505.00 (+INR 5.00/sh, INR 5,000 gross).',
    },
    {
      id: 'EX-2026-002',
      tradeId: 'TRD-2026-0105',
      docId: 'DOC-2026-0105',
      cpId: 'CTP-002',
      type: 'QUANTITY_MISMATCH',
      status: 'OPEN',
      assignee: 'USR-003',
      exposurePaise: 18500000, // 100 sh * 1850
      hoursLeft: 2.2,
      ageHours: 5,
      summary: 'Infosys quantity shortfall: OMS 2,500 shares vs Broker confirmation 2,400 shares (-100 shares).',
    },
    {
      id: 'EX-2026-003',
      tradeId: 'TRD-2026-0106',
      docId: 'DOC-2026-0106',
      cpId: 'CTP-003',
      type: 'SETTLEMENT_DATE_MISMATCH',
      status: 'PENDING_BROKER_REPLY',
      assignee: 'USR-002',
      exposurePaise: 41250000,
      hoursLeft: 4.5,
      ageHours: 7,
      summary: 'TCS settlement date mismatch: OMS T+1 (11 Dec) vs Broker FIX Tag 64 showing T+2 (12 Dec).',
    },
    {
      id: 'EX-2026-004',
      tradeId: 'TRD-2026-0107',
      docId: 'DOC-2026-0107',
      cpId: 'CTP-004',
      type: 'COUNTERPARTY_MISMATCH',
      status: 'OPEN',
      assignee: undefined,
      exposurePaise: 25900000,
      hoursLeft: 5.0,
      ageHours: 3,
      summary: 'ICICI Bank booked under HDFC Securities Sim but confirmation received from Kotak Institutional.',
    },
    {
      id: 'EX-2026-005',
      tradeId: 'TRD-2026-0108',
      docId: 'DOC-2026-0108',
      cpId: 'CTP-004',
      type: 'SSI_MISMATCH',
      status: 'PENDING_APPROVAL',
      assignee: 'USR-003',
      exposurePaise: 209040000,
      hoursLeft: 1.8,
      ageHours: 6,
      summary: 'HDFC Bank 3-way SSI break: Broker SWIFT MT515 cites expired DP ID IN300183 vs Approved IN301543.',
    },
    {
      id: 'EX-2026-006',
      tradeId: 'TRD-2026-0109',
      docId: 'DOC-2026-0109-V2',
      cpId: 'CTP-005',
      type: 'PRICE_MISMATCH',
      status: 'IN_INVESTIGATION',
      assignee: 'USR-002',
      exposurePaise: 1200000,
      hoursLeft: 5.5,
      ageHours: 4,
      summary: 'SBI v1 had +INR 12/share price break; revised confirmation v2 received and awaiting verification.',
    },
    {
      id: 'EX-2026-007',
      tradeId: 'TRD-2026-0110',
      docId: undefined,
      cpId: 'CTP-006',
      type: 'MISSING_CONFIRMATION',
      status: 'OPEN',
      assignee: 'USR-003',
      exposurePaise: 145800000,
      hoursLeft: 1.5,
      ageHours: 8,
      summary: 'Bharti Airtel OMS order executed; no broker confirmation received ahead of T+1 cutoff.',
    },
    {
      id: 'EX-2026-008',
      tradeId: 'TRD-2026-0111',
      docId: 'DOC-2026-0111-DUP',
      cpId: 'CTP-007',
      type: 'DUPLICATE_CONFIRMATION',
      status: 'OPEN',
      assignee: undefined,
      exposurePaise: 25760000,
      hoursLeft: 8.0,
      ageHours: 2,
      summary: 'Duplicate broker PDF detected for L&T trade (identical broker ref and SHA-256 signature).',
    },
    {
      id: 'EX-2026-009',
      tradeId: 'TRD-2026-0112',
      docId: 'DOC-2026-0112',
      cpId: 'CTP-008',
      type: 'LOW_CONFIDENCE_EXTRACTION',
      status: 'OPEN',
      assignee: 'USR-002',
      exposurePaise: 9400000,
      hoursLeft: 6.5,
      ageHours: 3,
      summary: 'Axis Bank scanned PDF has 62% simulated extraction confidence on Execution Price.',
    },
    {
      id: 'EX-2026-010',
      tradeId: 'TRD-2026-0113',
      docId: 'DOC-2026-0113',
      cpId: 'CTP-006',
      type: 'PRICE_MISMATCH',
      status: 'ESCALATED_OVERDUE',
      assignee: 'USR-003',
      exposurePaise: 32500000,
      hoursLeft: -2.5,
      ageHours: 26,
      summary: 'OVERDUE: Bajaj Finance price break (+INR 25/share) breached T+1 cutoff without broker amendment.',
    },
    {
      id: 'EX-2026-011',
      tradeId: 'TRD-2026-0114',
      docId: 'DOC-2026-0114',
      cpId: 'CTP-002',
      type: 'AMBIGUOUS_MATCH',
      status: 'IN_INVESTIGATION',
      assignee: 'USR-002',
      exposurePaise: 4720000,
      hoursLeft: 7.0,
      ageHours: 5,
      summary: 'ITC broker confirmation matches two split OMS lot candidates (TRD-2026-0114 and TRD-2026-0195).',
    },
    {
      id: 'EX-2026-012',
      tradeId: 'TRD-2026-0115',
      docId: 'DOC-2026-0115',
      cpId: 'CTP-004',
      type: 'QUANTITY_MISMATCH',
      status: 'CHANGES_REQUESTED',
      assignee: 'USR-003',
      exposurePaise: 9050000,
      hoursLeft: 4.0,
      ageHours: 10,
      summary: 'Sun Pharma (-50 shares): Supervisor rejected prior OMS adjustment; requested signed counterparty email.',
    },
    {
      id: 'EX-2026-013',
      tradeId: undefined,
      docId: 'DOC-2026-0170',
      cpId: 'CTP-007',
      type: 'MISSING_OMS_RECORD',
      status: 'OPEN',
      assignee: undefined,
      exposurePaise: 102600000,
      hoursLeft: 3.0,
      ageHours: 4,
      summary: 'Unbooked Titan Company confirmation (300 sh @ INR 3,420.00) received via email with no OMS record.',
    },
  ];

  // Add cases EX-2026-014..025 (mix of active, pending approval, and 5 resolved historical cases)
  for (let k = 14; k <= 25; k++) {
    const id = `EX-2026-0${k}`;
    const tradeIdx = 15 + (k - 14);
    const t = trades[tradeIdx];
    const isResolved = k >= 21;
    const isPendingApp = k === 14;
    seedExceptionSpecs.push({
      id,
      tradeId: t.id,
      docId: `DOC-2026-0${101 + tradeIdx}`,
      cpId: t.counterpartyId,
      type: k % 3 === 0 ? 'SSI_MISMATCH' : k % 2 === 0 ? 'PRICE_MISMATCH' : 'SETTLEMENT_DATE_MISMATCH',
      status: isResolved
        ? 'RESOLVED'
        : isPendingApp
          ? 'PENDING_APPROVAL'
          : k % 2 === 0
            ? 'IN_INVESTIGATION'
            : 'OPEN',
      assignee: k % 2 === 0 ? 'USR-002' : 'USR-003',
      exposurePaise: 320000 + k * 45000,
      hoursLeft: isResolved ? 12 : 4 + (k % 8),
      ageHours: isResolved ? 36 : 3 + (k % 12),
      summary: isResolved
        ? `Resolved historical break on ${t.symbol} (${t.id}) via verified broker amendment.`
        : `Discrepancy detected on ${t.symbol} (${t.id}) requiring operational review.`,
    });
  }

  for (const spec of seedExceptionSpecs) {
    const cp = counterparties.find((c) => c.id === spec.cpId) ?? counterparties[0];
    const risk = calculateRiskAssessment({
      exposurePaise: spec.exposurePaise,
      hoursToSettlementCutoff: spec.hoursLeft,
      counterpartyRiskTier: cp.riskTier,
      exceptionType: spec.type,
      caseAgeHours: spec.ageHours,
      weights: DEFAULT_SETTINGS.riskWeights,
    });

    const exCase: ExceptionCase = {
      id: spec.id,
      organizationId: 'ORG-001',
      tradeId: spec.tradeId,
      documentId: spec.docId,
      matchingResultId: spec.tradeId ? `MTH-${spec.tradeId}` : undefined,
      counterpartyId: spec.cpId,
      exceptionType: spec.type,
      status: spec.status,
      assignedToUserId: spec.assignee,
      slaDeadlineAt: spec.hoursLeft < 0 ? '2026-12-10T16:30:00+05:30' : '2026-12-11T16:30:00+05:30',
      caseAgeHours: spec.ageHours,
      riskAssessment: risk,
      summary: spec.summary,
      comments: [
        {
          id: `CMT-${spec.id}-1`,
          authorUserId: spec.assignee ?? 'USR-001',
          authorName:
            users.find((u) => u.id === (spec.assignee ?? 'USR-001'))?.fullName ?? 'Vishal Khairnar',
          authorRole: spec.assignee ? 'ANALYST' : 'SUPERVISOR',
          message:
            spec.id === 'EX-2026-001'
              ? 'Verified DOC-2026-0104 page 1 line 14: PDF clearly prints INR 1,505.00 whereas OMS order OMS-2026004 shows INR 1,500.00. Preparing Kotak Institutional clarification.'
              : 'Case triaged under simulated T+1 settlement SLA.',
          createdAt: '2026-12-10T11:00:00+05:30',
        },
      ],
      latestInvestigationId: `INV-${spec.id}`,
      createdAt: '2026-12-10T10:32:00+05:30',
      updatedAt: '2026-12-10T12:15:00+05:30',
    };
    exceptions.push(exCase);

    const docFields = spec.docId ? extractedFieldsByDoc[spec.docId] ?? [] : [];
    const primaryField = docFields.find((f) => f.fieldKey === 'price') ?? docFields[0];

    investigations[spec.id] = {
      id: `INV-${spec.id}`,
      exceptionCaseId: spec.id,
      tradeId: spec.tradeId,
      status: 'READY',
      exceptionSummary: spec.summary,
      possibleRootCauses:
        spec.id === 'EX-2026-001'
          ? [
              'Broker included average VWAP fill rounding or unagreed brokerage fee inside gross execution rate (INR 1,505.00 vs OMS limit INR 1,500.00).',
              'Manual rate entry discrepancy on Kotak Institutional confirmation PDF v1.',
            ]
          : [
              'Counterparty confirmation feed transmitted stale reference data prior to T+1 cutoff.',
              'Timing lag between internal OMS booking and external broker confirmation generation.',
            ],
      detailedExplanation:
        spec.id === 'EX-2026-001'
          ? 'Deterministic comparison on TRD-2026-0104 (Reliance Industries Ltd., 1,000 shares BUY) confirms Quantity (1,000), ISIN (INE002A01018), and Settlement Date (11 Dec 2026) match cleanly. However, DOC-2026-0104 (Page 1, Line 14) reports Execution Price INR 1,505.00 compared to Internal OMS Price INR 1,500.00—exceeding the INR 0.05 tolerance by INR 4.95/share and creating INR 5,000.00 gross settlement exposure.'
          : `Simulated AI analysis grounded in ${spec.docId ?? 'OMS blotter'} indicates a ${spec.type.replace(/_/g, ' ').toLowerCase()} requiring human-verified remediation prior to T+1 depository affirmation.`,
      citedEvidence: primaryField
        ? [
            {
              evidenceId: primaryField.evidence.id,
              label: `${primaryField.fieldLabel} (${primaryField.evidence.documentRef})`,
              sourceText: primaryField.evidence.originalExtractedText,
              locationReference: primaryField.evidence.locationReference,
            },
          ]
        : [],
      similarHistoricalCaseIds: ['EX-2026-021', 'EX-2026-022'],
      recommendedActions: [
        {
          id: `ACT-${spec.id}-1`,
          actionType:
            spec.type === 'SSI_MISMATCH'
              ? 'CORRECT_SSI_MAPPING'
              : spec.type === 'DUPLICATE_CONFIRMATION'
                ? 'DISCARD_DUPLICATE_DOC'
                : 'REQUEST_BROKER_AMENDMENT',
          title:
            spec.type === 'SSI_MISMATCH'
              ? 'Request Broker SSI Re-Affirmation Against Approved Master'
              : spec.type === 'DUPLICATE_CONFIRMATION'
                ? 'Archive Duplicate Confirmation Copy'
                : 'Request Broker Amendment Confirmation (v2)',
          rationale:
            'Preserves OMS integrity while securing a corrected, version-tracked broker confirmation before T+1 cutoff.',
          requiresSupervisorApproval: true,
          estimatedImpactSummary: `Resolves ${createMoneyFromPaise(spec.exposurePaise).decimal} INR discrepancy`,
        },
        {
          id: `ACT-${spec.id}-2`,
          actionType: 'HOLD_SETTLEMENT',
          title: 'Place Temporary Settlement Hold',
          rationale: 'Prevents premature DVP affirmation if counterparty does not respond before 16:30 IST.',
          requiresSupervisorApproval: true,
          estimatedImpactSummary: 'Protects against failed market delivery',
        },
      ],
      limitationsNotice:
        'Simulated AI Investigation: Analysis uses seeded mock records only. Recommendations cannot alter official trade or SSI records without Operations Supervisor approval.',
      brokerClarificationDraft:
        spec.id === 'EX-2026-001'
          ? `Subject: Urgent Clarification — Price Break on TRD-2026-0104 / Ref BRK-KOTAK-9104 (RELIANCE)\n\nDear Kotak Institutional Equities Ops Desk,\nOur internal OMS record for 1,000 shares BUY of Reliance Industries Ltd. (INE002A01018) on 10-Dec-2026 reflects an execution price of INR 1,500.00 (Gross INR 15,00,000.00).\nYour confirmation DOC-2026-0104 (v1, Page 1 Line 14) reflects INR 1,505.00 (Gross INR 15,05,000.00), a variance of +INR 5.00/share (INR 5,000.00).\nPlease issue an amended v2 confirmation at INR 1,500.00 or share execution fill breakdown prior to T+1 cutoff.\n\nRegards,\nTradeSure Demo Operations Desk`
          : `Subject: Clarification Request — ${spec.id} (${spec.tradeId ?? spec.docId})\n\nDear ${cp.opsContactName},\nPlease review the discrepancy identified on ${spec.tradeId ?? spec.docId}: ${spec.summary}\nKindly issue an amended confirmation prior to T+1 cutoff.`,
      confidenceScore: 91,
      generatedAt: '2026-12-10T11:15:00+05:30',
    };
  }

  // Approvals (Pending, Approved, Rejected)
  approvals.push(
    {
      id: 'APP-2026-001',
      exceptionCaseId: 'EX-2026-005',
      tradeId: 'TRD-2026-0108',
      actionType: 'CORRECT_SSI_MAPPING',
      requestedByUserId: 'USR-003',
      requestedByName: 'Akanksha Naik',
      financialImpact: createMoneyFromPaise(209040000),
      justification:
        'HDFC Securities confirmed via phone desk (Sim) they will re-instruct using approved NSDL DP ID IN301543 / XXXX4824; requesting approval to hold & re-affirm on receipt.',
      proposedPayloadSummary: 'Hold DVP affirmation until amended SWIFT MT515 citing SSI-004 arrives.',
      supportingEvidenceSummary: 'DOC-2026-0108 :97A::SAFE//IN300183-XXXX9901 vs Approved SSI-004 (IN301543-XXXX4824)',
      priorityLevel: 'CRITICAL',
      status: 'PENDING',
      requestedAt: '2026-12-10T12:05:00+05:30',
    },
    {
      id: 'APP-2026-002',
      exceptionCaseId: 'EX-2026-014',
      tradeId: 'TRD-2026-0116',
      actionType: 'REQUEST_BROKER_AMENDMENT',
      requestedByUserId: 'USR-002',
      requestedByName: 'Yuvraj Vikhe',
      financialImpact: createMoneyFromPaise(950000),
      justification: 'Price delta of INR 4.00/share verified against OMS fill log; requesting v2 broker amendment.',
      proposedPayloadSummary: 'Dispatch broker amendment request and monitor for v2 confirmation.',
      supportingEvidenceSummary: 'DOC-2026-0116 Page 1 Line 10 vs OMS-2026016',
      priorityLevel: 'HIGH',
      status: 'PENDING',
      requestedAt: '2026-12-10T12:25:00+05:30',
    },
    {
      id: 'APP-2026-003',
      exceptionCaseId: 'EX-2026-012',
      tradeId: 'TRD-2026-0115',
      actionType: 'UPDATE_INTERNAL_OMS_NOTE',
      requestedByUserId: 'USR-003',
      requestedByName: 'Akanksha Naik',
      financialImpact: createMoneyFromPaise(9050000),
      justification: 'Proposed adjusting internal OMS split lot by -50 shares.',
      proposedPayloadSummary: 'Modify OMS allocation note for Sun Pharma (-50 shares).',
      supportingEvidenceSummary: 'DOC-2026-0115 quantity field only',
      priorityLevel: 'HIGH',
      status: 'REJECTED',
      reviewedByUserId: 'USR-001',
      reviewedByName: 'Vishal Khairnar',
      decisionComment:
        'Rejected: Cannot adjust internal OMS quantity without written trading desk sign-off and formal broker amendment confirmation.',
      requestedAt: '2026-12-10T10:50:00+05:30',
      decidedAt: '2026-12-10T11:30:00+05:30',
    },
    {
      id: 'APP-2026-004',
      exceptionCaseId: 'EX-2026-021',
      tradeId: 'TRD-2026-0123',
      actionType: 'ACCEPT_REVISED_CONFIRMATION',
      requestedByUserId: 'USR-002',
      requestedByName: 'Yuvraj Vikhe',
      financialImpact: createMoneyFromPaise(1265000),
      justification: 'Broker issued v2 confirmation matching OMS price and SSI 100%.',
      proposedPayloadSummary: 'Mark v2 confirmation authoritative and resolve EX-2026-021.',
      supportingEvidenceSummary: 'Verified v2 PDF + Clean Re-match',
      priorityLevel: 'MEDIUM',
      status: 'APPROVED',
      reviewedByUserId: 'USR-001',
      reviewedByName: 'Vishal Khairnar',
      decisionComment: 'Approved after confirming zero remaining field deltas.',
      requestedAt: '2026-12-09T15:10:00+05:30',
      decidedAt: '2026-12-09T15:28:00+05:30',
    },
  );

  const matchingRuns: MatchingRun[] = [
    {
      id: 'RUN-20261210-001',
      batchId: 'BAT-20261210-A',
      batchCode: 'OMS-NSE-20261210-AM',
      executedByUserId: 'USR-002',
      executedByName: 'Yuvraj Vikhe',
      executedAt: '2026-12-10T10:30:00+05:30',
      totalEvaluated: 45,
      matchedCount: 31,
      toleranceMatchedCount: 1,
      mismatchedCount: 10,
      unmatchedCount: 1,
      duplicateCount: 1,
      ambiguousCount: 1,
      status: 'COMPLETED_WITH_BREAKS',
    },
    {
      id: 'RUN-20261209-EOD',
      batchId: 'BAT-20261209-EOD',
      batchCode: 'OMS-NSE-20261209-EOD',
      executedByUserId: 'USR-003',
      executedByName: 'Akanksha Naik',
      executedAt: '2026-12-09T16:15:00+05:30',
      totalEvaluated: 20,
      matchedCount: 19,
      toleranceMatchedCount: 1,
      mismatchedCount: 0,
      unmatchedCount: 0,
      duplicateCount: 0,
      ambiguousCount: 0,
      status: 'COMPLETED',
    },
  ];

  const notifications: NotificationItem[] = [
    {
      id: 'NTF-001',
      recipientUserId: 'USR-001',
      severity: 'CRITICAL',
      title: '2 Pending Maker-Checker Approvals',
      message: 'APP-2026-001 (HDFC Bank SSI Mismatch) & APP-2026-002 await Supervisor decision.',
      targetRoute: '/approvals',
      isRead: false,
      createdAt: '2026-12-10T12:25:00+05:30',
    },
    {
      id: 'NTF-002',
      recipientUserId: 'USR-002',
      severity: 'WARNING',
      title: 'Assigned Case Approaching T+1 Cutoff',
      message: 'EX-2026-001 (Reliance Industries INR 5,000 price break) requires action.',
      targetRoute: '/exceptions/EX-2026-001',
      isRead: false,
      createdAt: '2026-12-10T12:15:00+05:30',
    },
    {
      id: 'NTF-003',
      recipientUserId: 'USR-003',
      severity: 'CRITICAL',
      title: 'Supervisor Rejected APP-2026-003',
      message: 'Vishal Khairnar requested counterparty email evidence for EX-2026-012.',
      targetRoute: '/exceptions/EX-2026-012',
      isRead: false,
      createdAt: '2026-12-10T11:30:00+05:30',
    },
    {
      id: 'NTF-004',
      recipientUserId: 'ALL',
      severity: 'INFO',
      title: 'Revised Confirmation v2 Received',
      message: 'DOC-2026-0109-V2 uploaded for SBI (TRD-2026-0109) — ready for version diff review.',
      targetRoute: '/trades/TRD-2026-0109?tab=versions',
      isRead: true,
      createdAt: '2026-12-10T14:20:00+05:30',
    },
  ];

  const auditEvents: AuditEvent[] = [
    {
      id: 'AUD-2026-0001',
      organizationId: 'ORG-001',
      timestamp: '2026-12-10T09:45:00+05:30',
      actorUserId: 'USR-004',
      actorDisplayName: 'Sameer Jadhav',
      actorRole: 'ADMIN',
      category: 'ADMIN',
      action: 'BATCH_IMPORTED',
      targetEntityType: 'TradeBatch',
      targetEntityId: 'BAT-20261210-A',
      updatedValue: '45 simulated NSE/BSE cash-equity OMS trades',
      result: 'SUCCESS',
      summary: 'Imported morning OMS batch OMS-NSE-20261210-AM (simulated demo data).',
      isImmutable: true,
    },
    {
      id: 'AUD-2026-0002',
      organizationId: 'ORG-001',
      timestamp: '2026-12-10T10:15:00+05:30',
      actorUserId: 'USR-002',
      actorDisplayName: 'Yuvraj Vikhe',
      actorRole: 'ANALYST',
      category: 'EXTRACTION',
      action: 'EVIDENCE_VERIFIED',
      targetEntityType: 'Document',
      targetEntityId: 'DOC-2026-0104',
      previousValue: 'UNVERIFIED',
      updatedValue: 'VERIFIED (11/11 fields)',
      result: 'SUCCESS',
      summary: 'Verified Trade Evidence Passport for Kotak_Reliance_v1.pdf (Rate INR 1,505.00).',
      isImmutable: true,
    },
    {
      id: 'AUD-2026-0003',
      organizationId: 'ORG-001',
      timestamp: '2026-12-10T10:30:00+05:30',
      actorUserId: 'USR-002',
      actorDisplayName: 'Yuvraj Vikhe',
      actorRole: 'ANALYST',
      category: 'MATCHING',
      action: 'MATCHING_RUN_EXECUTED',
      targetEntityType: 'MatchingRun',
      targetEntityId: 'RUN-20261210-001',
      updatedValue: '31 Clean, 1 Tol, 10 Breaks, 1 Missing, 1 Dup, 1 Ambiguous',
      result: 'FLAGGED',
      summary: 'Deterministic matching completed on OMS-NSE-20261210-AM; generated break exceptions.',
      isImmutable: true,
    },
    {
      id: 'AUD-2026-0004',
      organizationId: 'ORG-001',
      timestamp: '2026-12-10T10:32:00+05:30',
      actorUserId: 'SYSTEM',
      actorDisplayName: 'TradeSure Rule Engine',
      actorRole: 'SYSTEM',
      category: 'EXCEPTION',
      action: 'EXCEPTION_CREATED',
      targetEntityType: 'ExceptionCase',
      targetEntityId: 'EX-2026-001',
      updatedValue: 'PRICE_MISMATCH • Exposure INR 5,000.00',
      result: 'FLAGGED',
      summary: 'Detected Reliance Industries price break (OMS INR 1,500.00 vs Broker INR 1,505.00).',
      isImmutable: true,
    },
    {
      id: 'AUD-2026-0005',
      organizationId: 'ORG-001',
      timestamp: '2026-12-10T11:30:00+05:30',
      actorUserId: 'USR-001',
      actorDisplayName: 'Vishal Khairnar',
      actorRole: 'SUPERVISOR',
      category: 'APPROVAL',
      action: 'APPROVAL_REJECTED',
      targetEntityType: 'ApprovalRequest',
      targetEntityId: 'APP-2026-003',
      previousValue: 'PENDING',
      updatedValue: 'REJECTED (Changes Requested)',
      result: 'BLOCKED',
      summary: 'Supervisor rejected OMS adjustment on EX-2026-012 pending written trading desk sign-off.',
      isImmutable: true,
    },
    {
      id: 'AUD-2026-0006',
      organizationId: 'ORG-001',
      timestamp: '2026-12-10T12:05:00+05:30',
      actorUserId: 'USR-003',
      actorDisplayName: 'Akanksha Naik',
      actorRole: 'ANALYST',
      category: 'APPROVAL',
      action: 'APPROVAL_SUBMITTED',
      targetEntityType: 'ApprovalRequest',
      targetEntityId: 'APP-2026-001',
      updatedValue: 'PENDING Supervisor Review',
      result: 'SUCCESS',
      summary: 'Submitted SSI hold & re-affirmation request for HDFC Bank (EX-2026-005).',
      isImmutable: true,
    },
  ];

  return {
    organization,
    users,
    currentUserId: null,
    counterparties,
    ssis,
    batches,
    trades,
    documents,
    extractedFieldsByDoc,
    confirmationVersions,
    matchingRuns,
    matchingResults,
    settlementResults,
    exceptions,
    investigations,
    approvals,
    notifications,
    auditEvents,
    settings: structuredClone(DEFAULT_SETTINGS),
  };
}
