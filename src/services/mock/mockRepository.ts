import {
  parseRupeesToPaise,
} from '@/lib/money';
import {
  calculateRiskAssessment,
  compareTradeWithExtractedFields,
  evaluateThreeWaySettlement,
} from '@/services/domain/matchingEngine';
import type {
  DecideApprovalInput,
  ITradeSureRepository,
  SubmitApprovalInput,
  UploadDocumentInput,
  VerifyFieldInput,
} from '@/services/repositories/interfaces';
import type {
  AIInvestigation,
  AppSettings,
  ApprovalRequest,
  AuditEvent,
  ConfirmationVersion,
  Counterparty,
  DocumentRecord,
  ExceptionCase,
  ExceptionStatus,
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
import {
  createInitialMockDatabase,
  DEFAULT_SETTINGS,
  type MockDatabaseState,
} from './seedData';

const STORAGE_KEY = 'tradesure_demo_state_v1';

const delay = (ms = 90) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export class MockTradeSureRepository implements ITradeSureRepository {
  private state: MockDatabaseState;

  constructor() {
    this.state = this.loadState();
  }

  private loadState(): MockDatabaseState {
    try {
      const raw = typeof window !== 'undefined' ? window.localStorage.getItem(STORAGE_KEY) : null;
      if (raw) {
        return JSON.parse(raw) as MockDatabaseState;
      }
    } catch {
      // Fallback to fresh deterministic seed if storage unavailable/corrupt
    }
    return createInitialMockDatabase();
  }

  private saveState(): void {
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
      }
    } catch {
      // Ignore quota errors in restricted environments
    }
  }

  private actor(): { id: string; name: string; role: User['role'] | 'SYSTEM' } {
    const u = this.state.users.find((item) => item.id === this.state.currentUserId);
    if (!u) return { id: 'SYSTEM', name: 'TradeSure Demo System', role: 'SYSTEM' };
    return { id: u.id, name: u.fullName, role: u.role };
  }

  private appendAudit(params: {
    category: AuditEvent['category'];
    action: string;
    targetEntityType: string;
    targetEntityId: string;
    previousValue?: string;
    updatedValue?: string;
    result?: AuditEvent['result'];
    summary: string;
  }): void {
    const a = this.actor();
    const nextNum = this.state.auditEvents.length + 1;
    this.state.auditEvents.unshift({
      id: `AUD-2026-${String(nextNum).padStart(4, '0')}`,
      organizationId: this.state.organization.id,
      timestamp: new Date().toISOString(),
      actorUserId: a.id,
      actorDisplayName: a.name,
      actorRole: a.role,
      category: params.category,
      action: params.action,
      targetEntityType: params.targetEntityType,
      targetEntityId: params.targetEntityId,
      previousValue: params.previousValue,
      updatedValue: params.updatedValue,
      result: params.result ?? 'SUCCESS',
      summary: params.summary,
      isImmutable: true,
    });
  }

  private pushNotification(
    recipientUserId: string | 'ALL',
    severity: NotificationItem['severity'],
    title: string,
    message: string,
    targetRoute: string,
  ): void {
    this.state.notifications.unshift({
      id: `NTF-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      recipientUserId,
      severity,
      title,
      message,
      targetRoute,
      isRead: false,
      createdAt: new Date().toISOString(),
    });
  }

  async getOrganization(): Promise<Organization> {
    await delay(40);
    return this.state.organization;
  }

  async listUsers(): Promise<User[]> {
    await delay(60);
    return [...this.state.users];
  }

  async getCurrentUser(): Promise<User | null> {
    if (!this.state.currentUserId) return null;
    return this.state.users.find((u) => u.id === this.state.currentUserId) ?? null;
  }

  async loginDemoUser(userId: string): Promise<User> {
    await delay(120);
    const user = this.state.users.find((u) => u.id === userId && u.status === 'ACTIVE');
    if (!user) {
      throw new Error('Demo account not found or inactive.');
    }
    this.state.currentUserId = user.id;
    user.lastLoginAt = new Date().toISOString();
    this.appendAudit({
      category: 'ADMIN',
      action: 'DEMO_LOGIN',
      targetEntityType: 'User',
      targetEntityId: user.id,
      summary: `Simulated login as ${user.fullName} (${user.role}).`,
    });
    this.saveState();
    return { ...user };
  }

  async logout(): Promise<void> {
    await delay(50);
    this.state.currentUserId = null;
    this.saveState();
  }

  async createUser(
    input: Omit<User, 'id' | 'organizationId' | 'isSimulatedDemoUser' | 'lastLoginAt'>,
  ): Promise<User> {
    await delay(100);
    const newUser: User = {
      ...input,
      id: `USR-${String(this.state.users.length + 1).padStart(3, '0')}`,
      organizationId: this.state.organization.id,
      isSimulatedDemoUser: true,
      lastLoginAt: new Date().toISOString(),
    };
    this.state.users.push(newUser);
    this.appendAudit({
      category: 'ADMIN',
      action: 'USER_CREATED',
      targetEntityType: 'User',
      targetEntityId: newUser.id,
      updatedValue: `${newUser.fullName} (${newUser.role})`,
      summary: `Created simulated demo user ${newUser.fullName} with role ${newUser.role}.`,
    });
    this.saveState();
    return newUser;
  }

  async updateUser(
    userId: string,
    patch: Partial<Pick<User, 'fullName' | 'email' | 'role' | 'title' | 'desk' | 'status'>>,
  ): Promise<User> {
    await delay(90);
    const idx = this.state.users.findIndex((u) => u.id === userId);
    if (idx === -1) throw new Error('User not found.');
    const prev = this.state.users[idx];
    if (patch.status === 'INACTIVE' || (patch.role && patch.role !== 'ADMIN')) {
      const remainingAdmins = this.state.users.filter(
        (u) => u.id !== userId && u.role === 'ADMIN' && u.status === 'ACTIVE',
      );
      if (prev.role === 'ADMIN' && remainingAdmins.length === 0) {
        throw new Error('At least one active System Administrator must remain.');
      }
    }
    const updated = { ...prev, ...patch };
    this.state.users[idx] = updated;
    this.appendAudit({
      category: 'ADMIN',
      action: 'USER_UPDATED',
      targetEntityType: 'User',
      targetEntityId: userId,
      previousValue: `${prev.role}/${prev.status}`,
      updatedValue: `${updated.role}/${updated.status}`,
      summary: `Updated demo user ${updated.fullName}.`,
    });
    this.saveState();
    return updated;
  }

  async listTradeBatches(): Promise<TradeBatch[]> {
    await delay(50);
    return [...this.state.batches];
  }

  async listTrades(): Promise<Trade[]> {
    await delay(70);
    return [...this.state.trades];
  }

  async getTradeById(tradeId: string): Promise<Trade | undefined> {
    await delay(50);
    return this.state.trades.find((t) => t.id === tradeId);
  }

  async listDocuments(): Promise<DocumentRecord[]> {
    await delay(70);
    return [...this.state.documents];
  }

  async getDocumentById(docId: string): Promise<DocumentRecord | undefined> {
    await delay(40);
    return this.state.documents.find((d) => d.id === docId);
  }

  async getExtractedFields(docId: string): Promise<ExtractedTradeField[]> {
    await delay(50);
    return [...(this.state.extractedFieldsByDoc[docId] ?? [])];
  }

  async uploadDocument(input: UploadDocumentInput): Promise<DocumentRecord> {
    await delay(220);
    const seq = 171 + this.state.documents.length;
    const docId = `DOC-2026-0${seq}`;
    const a = this.actor();

    const targetTradeId =
      input.presetScenario === 'RELIANCE_V2_FIXED'
        ? 'TRD-2026-0104'
        : input.presetScenario === 'CLEAN_TCS_FIX'
          ? 'TRD-2026-0146'
          : input.linkedTradeId;

    const linkedTrade = targetTradeId
      ? this.state.trades.find((t) => t.id === targetTradeId)
      : undefined;

    const existingDocsForTrade = targetTradeId
      ? this.state.documents.filter((d) => d.linkedTradeId === targetTradeId)
      : [];
    const versionNumber = existingDocsForTrade.length + 1;

    const cp = this.state.counterparties.find(
      (c) => c.id === (input.counterpartyId ?? linkedTrade?.counterpartyId ?? 'CTP-001'),
    );
    const ssi = this.state.ssis.find((s) => s.counterpartyId === cp?.id && s.approvalStatus === 'APPROVED');

    const isCorrupt = input.presetScenario === 'CORRUPT_FAIL';
    const isDuplicate =
      input.presetScenario === 'DUPLICATE_CONFIRMATION' ||
      this.state.documents.some((d) => d.fileName.toLowerCase() === input.fileName.toLowerCase());
    const isLowConf = input.presetScenario === 'LOW_CONFIDENCE_SCAN';

    const priceDecimal =
      input.presetScenario === 'RELIANCE_V2_FIXED'
        ? '1500.00'
        : linkedTrade
          ? linkedTrade.price.decimal
          : '1500.00';

    const brokerRef = linkedTrade?.brokerRef
      ? versionNumber > 1
        ? `${linkedTrade.brokerRef}-AMD${versionNumber}`
        : linkedTrade.brokerRef
      : `BRK-NEW-${seq}`;

    const previewContent = isCorrupt
      ? 'Simulated parser error: Unable to extract text layer from malformed PDF stream.'
      : [
          `SIMULATED BROKER CONFIRMATION (${input.format}) — ${docId} (v${versionNumber})`,
          `COUNTERPARTY: ${cp?.legalName ?? 'Kotak Institutional Equities (Simulated)'}`,
          `BROKER REF: ${brokerRef}`,
          `SECURITY: ${linkedTrade?.instrumentName ?? 'Reliance Industries Ltd.'} (${linkedTrade?.isin ?? 'INE002A01018'})`,
          `SIDE: ${linkedTrade?.side ?? 'BUY'} | QUANTITY: ${(linkedTrade?.quantity ?? 1000).toLocaleString('en-IN')}`,
          `RATE/SH: INR ${priceDecimal}`,
          `TRADE DATE: ${linkedTrade?.tradeDate ?? '2026-12-10'} | SETTLE DATE: ${linkedTrade?.settlementDate ?? '2026-12-11'}`,
          `DP ID: ${ssi?.dpIdMasked ?? 'IN301540'} | CLIENT: ${ssi?.clientIdMasked ?? 'XXXX4821'}`,
        ].join('\n');

    const newDoc: DocumentRecord = {
      id: docId,
      organizationId: this.state.organization.id,
      fileName: input.fileName,
      format: input.format,
      sourceChannel: input.sourceChannel,
      fileHashSha256: `sha256-sim-${docId.toLowerCase()}`,
      fileSizeBytes: input.fileSizeBytes,
      counterpartyId: cp?.id,
      linkedTradeId: linkedTrade?.id,
      brokerRef,
      versionNumber,
      processingStatus: isCorrupt
        ? 'PROCESSING_FAILED'
        : isDuplicate
          ? 'DUPLICATE_SUSPECTED'
          : 'NEEDS_MANUAL_REVIEW',
      overallConfidence: isCorrupt ? 0 : isLowConf ? 64 : 96,
      errorMessage: isCorrupt
        ? 'Simulated OCR failure: Corrupt document header or unreadable scan.'
        : undefined,
      previewContent,
      uploadedByUserId: a.id,
      uploadedAt: new Date().toISOString(),
    };

    this.state.documents.unshift(newDoc);

    if (!isCorrupt) {
      const fields: ExtractedTradeField[] = [
        {
          id: `${docId}-F-instrumentName`,
          documentId: docId,
          fieldKey: 'instrumentName',
          fieldLabel: 'Instrument',
          extractedValue: linkedTrade?.instrumentName ?? 'Reliance Industries Ltd.',
          normalizedValue: linkedTrade?.instrumentName ?? 'Reliance Industries Ltd.',
          evidence: {
            id: `EV-${docId}-instrumentName`,
            documentId: docId,
            documentRef: `${docId} (v${versionNumber})`,
            locationReference: 'Page 1, Line 4',
            originalExtractedText: `SECURITY: ${linkedTrade?.instrumentName ?? 'Reliance Industries Ltd.'}`,
            confidenceScore: 99,
            extractionVersion: `ext-v1.${versionNumber}`,
            verificationStatus: 'UNVERIFIED',
          },
        },
        {
          id: `${docId}-F-isin`,
          documentId: docId,
          fieldKey: 'isin',
          fieldLabel: 'ISIN',
          extractedValue: linkedTrade?.isin ?? 'INE002A01018',
          normalizedValue: linkedTrade?.isin ?? 'INE002A01018',
          evidence: {
            id: `EV-${docId}-isin`,
            documentId: docId,
            documentRef: `${docId} (v${versionNumber})`,
            locationReference: 'Page 1, Line 4',
            originalExtractedText: `ISIN: ${linkedTrade?.isin ?? 'INE002A01018'}`,
            confidenceScore: 99,
            extractionVersion: `ext-v1.${versionNumber}`,
            verificationStatus: 'UNVERIFIED',
          },
        },
        {
          id: `${docId}-F-side`,
          documentId: docId,
          fieldKey: 'side',
          fieldLabel: 'Side',
          extractedValue: linkedTrade?.side ?? 'BUY',
          normalizedValue: linkedTrade?.side ?? 'BUY',
          evidence: {
            id: `EV-${docId}-side`,
            documentId: docId,
            documentRef: `${docId} (v${versionNumber})`,
            locationReference: 'Page 1, Line 5',
            originalExtractedText: `SIDE: ${linkedTrade?.side ?? 'BUY'}`,
            confidenceScore: 98,
            extractionVersion: `ext-v1.${versionNumber}`,
            verificationStatus: 'UNVERIFIED',
          },
        },
        {
          id: `${docId}-F-quantity`,
          documentId: docId,
          fieldKey: 'quantity',
          fieldLabel: 'Quantity',
          extractedValue: String(linkedTrade?.quantity ?? 1000),
          normalizedValue: String(linkedTrade?.quantity ?? 1000),
          evidence: {
            id: `EV-${docId}-quantity`,
            documentId: docId,
            documentRef: `${docId} (v${versionNumber})`,
            locationReference: 'Page 1, Line 5',
            originalExtractedText: `QUANTITY: ${(linkedTrade?.quantity ?? 1000).toLocaleString('en-IN')}`,
            confidenceScore: 97,
            extractionVersion: `ext-v1.${versionNumber}`,
            verificationStatus: 'UNVERIFIED',
          },
        },
        {
          id: `${docId}-F-price`,
          documentId: docId,
          fieldKey: 'price',
          fieldLabel: 'Execution Price (INR)',
          extractedValue: priceDecimal,
          normalizedValue: priceDecimal,
          evidence: {
            id: `EV-${docId}-price`,
            documentId: docId,
            documentRef: `${docId} (v${versionNumber})`,
            locationReference: 'Page 1, Line 6',
            originalExtractedText: `RATE/SH: INR ${priceDecimal}`,
            confidenceScore: isLowConf ? 64 : 97,
            extractionVersion: `ext-v1.${versionNumber}`,
            verificationStatus: isLowConf ? 'LOW_CONFIDENCE_FLAGGED' : 'UNVERIFIED',
          },
        },
        {
          id: `${docId}-F-settlementDate`,
          documentId: docId,
          fieldKey: 'settlementDate',
          fieldLabel: 'Settlement Date',
          extractedValue: linkedTrade?.settlementDate ?? '2026-12-11',
          normalizedValue: linkedTrade?.settlementDate ?? '2026-12-11',
          evidence: {
            id: `EV-${docId}-settlementDate`,
            documentId: docId,
            documentRef: `${docId} (v${versionNumber})`,
            locationReference: 'Page 1, Line 7',
            originalExtractedText: `SETTLE DATE: ${linkedTrade?.settlementDate ?? '2026-12-11'}`,
            confidenceScore: 98,
            extractionVersion: `ext-v1.${versionNumber}`,
            verificationStatus: 'UNVERIFIED',
          },
        },
        {
          id: `${docId}-F-counterparty`,
          documentId: docId,
          fieldKey: 'counterparty',
          fieldLabel: 'Counterparty',
          extractedValue: cp?.legalName ?? 'Kotak Institutional Equities (Simulated)',
          normalizedValue: cp?.legalName ?? 'Kotak Institutional Equities (Simulated)',
          evidence: {
            id: `EV-${docId}-counterparty`,
            documentId: docId,
            documentRef: `${docId} (v${versionNumber})`,
            locationReference: 'Page 1, Line 2',
            originalExtractedText: `COUNTERPARTY: ${cp?.legalName ?? 'Kotak Institutional Equities'}`,
            confidenceScore: 97,
            extractionVersion: `ext-v1.${versionNumber}`,
            verificationStatus: 'UNVERIFIED',
          },
        },
        {
          id: `${docId}-F-dpId`,
          documentId: docId,
          fieldKey: 'dpId',
          fieldLabel: 'Depository DP ID',
          extractedValue: ssi?.dpIdMasked ?? 'IN301540',
          normalizedValue: ssi?.dpIdMasked ?? 'IN301540',
          evidence: {
            id: `EV-${docId}-dpId`,
            documentId: docId,
            documentRef: `${docId} (v${versionNumber})`,
            locationReference: 'Page 1, Line 8',
            originalExtractedText: `DP ID: ${ssi?.dpIdMasked ?? 'IN301540'}`,
            confidenceScore: 95,
            extractionVersion: `ext-v1.${versionNumber}`,
            verificationStatus: 'UNVERIFIED',
          },
        },
        {
          id: `${docId}-F-clientId`,
          documentId: docId,
          fieldKey: 'clientId',
          fieldLabel: 'Client Account (Masked)',
          extractedValue: ssi?.clientIdMasked ?? 'XXXX4821',
          normalizedValue: ssi?.clientIdMasked ?? 'XXXX4821',
          evidence: {
            id: `EV-${docId}-clientId`,
            documentId: docId,
            documentRef: `${docId} (v${versionNumber})`,
            locationReference: 'Page 1, Line 8',
            originalExtractedText: `CLIENT: ${ssi?.clientIdMasked ?? 'XXXX4821'}`,
            confidenceScore: 95,
            extractionVersion: `ext-v1.${versionNumber}`,
            verificationStatus: 'UNVERIFIED',
          },
        },
      ];
      this.state.extractedFieldsByDoc[docId] = fields;

      if (linkedTrade && !isDuplicate) {
        const prevVersions = this.state.confirmationVersions.filter((v) => v.tradeId === linkedTrade.id);
        const lastVer = prevVersions[prevVersions.length - 1];
        const changedFieldsFromPrevious =
          lastVer && lastVer.extractedSnapshot.priceDecimal !== priceDecimal
            ? [
                {
                  fieldLabel: 'Execution Price',
                  previousValue: `INR ${lastVer.extractedSnapshot.priceDecimal}`,
                  newValue: `INR ${priceDecimal}`,
                },
              ]
            : [];

        this.state.confirmationVersions.push({
          id: `VER-${linkedTrade.id}-V${versionNumber}`,
          tradeId: linkedTrade.id,
          documentId: docId,
          versionNumber,
          receivedAt: newDoc.uploadedAt,
          amendmentReason:
            input.presetScenario === 'RELIANCE_V2_FIXED'
              ? 'Broker issued amended v2 confirmation correcting execution rate to INR 1,500.00.'
              : versionNumber > 1
                ? 'Amended broker confirmation uploaded for verification.'
                : undefined,
          changedFieldsFromPrevious,
          extractedSnapshot: {
            priceDecimal,
            quantity: linkedTrade.quantity,
            settlementDate: linkedTrade.settlementDate,
            dpId: ssi?.dpIdMasked ?? 'IN301540',
            clientId: ssi?.clientIdMasked ?? 'XXXX4821',
            brokerRef,
          },
          verificationStatus: 'PENDING',
          approvalStatus: 'PENDING_REVIEW',
          isAuthoritative: false, // Never auto-trust newest confirmation
        });
      }
    }

    this.appendAudit({
      category: 'DOCUMENT',
      action: isCorrupt ? 'DOCUMENT_FAILED' : isDuplicate ? 'DUPLICATE_DETECTED' : 'DOCUMENT_UPLOADED',
      targetEntityType: 'Document',
      targetEntityId: docId,
      updatedValue: `${newDoc.fileName} (${newDoc.format}, v${versionNumber})`,
      result: isCorrupt ? 'BLOCKED' : isDuplicate ? 'FLAGGED' : 'SUCCESS',
      summary: `Simulated upload of ${newDoc.fileName}${linkedTrade ? ` linked to ${linkedTrade.id}` : ''}.`,
    });

    this.saveState();
    return newDoc;
  }

  async retryDocumentProcessing(docId: string): Promise<DocumentRecord> {
    await delay(180);
    const doc = this.state.documents.find((d) => d.id === docId);
    if (!doc) throw new Error('Document not found.');
    doc.processingStatus = 'NEEDS_MANUAL_REVIEW';
    doc.overallConfidence = 88;
    doc.errorMessage = undefined;
    doc.previewContent = `SIMULATED RECOVERY EXTRACTION FOR ${doc.fileName}\nSECURITY: Reliance Industries Ltd.\nRATE/SH: INR 1500.00`;
    this.appendAudit({
      category: 'DOCUMENT',
      action: 'DOCUMENT_RETRIED',
      targetEntityType: 'Document',
      targetEntityId: docId,
      updatedValue: 'NEEDS_MANUAL_REVIEW',
      summary: `Retried simulated extraction for ${doc.fileName}.`,
    });
    this.saveState();
    return { ...doc };
  }

  async resolveDuplicateDocument(
    docId: string,
    action: 'LINK_AS_AMENDMENT' | 'DISCARD',
  ): Promise<DocumentRecord> {
    await delay(100);
    const doc = this.state.documents.find((d) => d.id === docId);
    if (!doc) throw new Error('Document not found.');
    if (action === 'LINK_AS_AMENDMENT') {
      doc.versionNumber += 1;
      doc.processingStatus = 'NEEDS_MANUAL_REVIEW';
    } else {
      this.state.documents = this.state.documents.filter((d) => d.id !== docId);
    }
    this.appendAudit({
      category: 'DOCUMENT',
      action: action === 'DISCARD' ? 'DUPLICATE_DISCARDED' : 'DUPLICATE_LINKED_AS_V2',
      targetEntityType: 'Document',
      targetEntityId: docId,
      summary: `Duplicate document ${doc.fileName} handled via ${action}.`,
    });
    this.saveState();
    return { ...doc };
  }

  async verifyExtractedField(docId: string, input: VerifyFieldInput): Promise<ExtractedTradeField> {
    await delay(80);
    const fields = this.state.extractedFieldsByDoc[docId];
    if (!fields) throw new Error('Extracted fields not found.');
    const field = fields.find((f) => f.id === input.fieldId);
    if (!field) throw new Error('Field not found.');
    const a = this.actor();
    const prevVal = field.humanCorrectedValue ?? field.normalizedValue;

    if (input.action === 'CORRECT') {
      if (!input.correctedValue || !input.correctionReason?.trim()) {
        throw new Error('Corrected value and audit reason are required.');
      }
      field.humanCorrectedValue = input.correctedValue.trim();
      field.correctionReason = input.correctionReason.trim();
      field.evidence.verificationStatus = 'CORRECTED_BY_HUMAN';
    } else if (input.action === 'FLAG') {
      field.evidence.verificationStatus = 'LOW_CONFIDENCE_FLAGGED';
    } else {
      field.evidence.verificationStatus = 'VERIFIED';
    }
    field.evidence.verifiedByName = a.name;
    field.evidence.verifiedAt = new Date().toISOString();

    this.appendAudit({
      category: 'EXTRACTION',
      action: `FIELD_${input.action}`,
      targetEntityType: 'ExtractedTradeField',
      targetEntityId: field.id,
      previousValue: prevVal,
      updatedValue: field.humanCorrectedValue ?? field.normalizedValue,
      summary: `${input.action} on ${field.fieldLabel} in ${docId} (original "${field.evidence.originalExtractedText}" preserved).`,
    });
    this.saveState();
    return { ...field };
  }

  async approveDocumentExtraction(docId: string): Promise<DocumentRecord> {
    await delay(100);
    const doc = this.state.documents.find((d) => d.id === docId);
    if (!doc) throw new Error('Document not found.');
    const fields = this.state.extractedFieldsByDoc[docId] ?? [];
    for (const f of fields) {
      if (f.evidence.verificationStatus === 'UNVERIFIED') {
        f.evidence.verificationStatus = 'VERIFIED';
        f.evidence.verifiedByName = this.actor().name;
        f.evidence.verifiedAt = new Date().toISOString();
      }
    }
    doc.processingStatus = 'EXTRACTED_VERIFIED';
    this.appendAudit({
      category: 'EXTRACTION',
      action: 'EXTRACTION_APPROVED',
      targetEntityType: 'Document',
      targetEntityId: docId,
      updatedValue: 'EXTRACTED_VERIFIED',
      summary: `Approved extracted Trade Evidence Passport for ${doc.fileName}.`,
    });
    this.saveState();
    return { ...doc };
  }

  async listConfirmationVersions(tradeId: string): Promise<ConfirmationVersion[]> {
    await delay(50);
    return this.state.confirmationVersions
      .filter((v) => v.tradeId === tradeId)
      .sort((a, b) => a.versionNumber - b.versionNumber);
  }

  async selectAuthoritativeVersion(
    tradeId: string,
    versionId: string,
    reason: string,
  ): Promise<ConfirmationVersion[]> {
    await delay(120);
    const versions = this.state.confirmationVersions.filter((v) => v.tradeId === tradeId);
    const target = versions.find((v) => v.id === versionId);
    if (!target) throw new Error('Version not found.');

    for (const v of versions) {
      if (v.id === versionId) {
        v.isAuthoritative = true;
        v.verificationStatus = 'VERIFIED';
        v.approvalStatus = 'AUTHORITATIVE_APPROVED';
      } else {
        v.isAuthoritative = false;
        v.approvalStatus = 'SUPERSEDED';
      }
    }
    const trade = this.state.trades.find((t) => t.id === tradeId);
    if (trade) {
      trade.activeConfirmationVersionId = versionId;
    }

    this.appendAudit({
      category: 'DOCUMENT',
      action: 'CONFIRMATION_VERSION_PROMOTED',
      targetEntityType: 'Trade',
      targetEntityId: tradeId,
      updatedValue: `v${target.versionNumber} (${target.documentId})`,
      summary: `Selected confirmation v${target.versionNumber} as authoritative for ${tradeId}. Reason: ${reason}`,
    });
    this.saveState();
    return [...versions].sort((a, b) => a.versionNumber - b.versionNumber);
  }

  async listMatchingRuns(): Promise<MatchingRun[]> {
    await delay(50);
    return [...this.state.matchingRuns];
  }

  async getMatchingResults(runId: string): Promise<MatchingResult[]> {
    await delay(60);
    return this.state.matchingResults.filter((r) => r.runId === runId);
  }

  async getTradeComparison(tradeId: string): Promise<MatchingResult | undefined> {
    await delay(50);
    const results = this.state.matchingResults.filter((r) => r.tradeId === tradeId);
    return results[results.length - 1];
  }

  async runDeterministicMatching(batchId: string, documentIds: string[]): Promise<MatchingRun> {
    await delay(240);
    const batch = this.state.batches.find((b) => b.id === batchId);
    if (!batch) throw new Error('OMS Batch not found.');

    const batchTrades = this.state.trades.filter((t) => t.batchId === batchId);
    const cpMap = Object.fromEntries(this.state.counterparties.map((c) => [c.id, c.legalName]));
    const runId = `RUN-${Date.now()}`;

    let matchedCount = 0;
    let toleranceMatchedCount = 0;
    let mismatchedCount = 0;
    let unmatchedCount = 0;
    let duplicateCount = 0;
    let ambiguousCount = 0;

    for (const trade of batchTrades) {
      const candidateDocs = this.state.documents.filter(
        (d) => d.linkedTradeId === trade.id && documentIds.includes(d.id),
      );
      const authVer = this.state.confirmationVersions.find(
        (v) => v.id === trade.activeConfirmationVersionId,
      );
      const chosenDoc =
        candidateDocs.find((d) => d.id === authVer?.documentId) ??
        candidateDocs[0];

      if (!chosenDoc) {
        unmatchedCount++;
        trade.matchStatus = 'UNMATCHED_NO_DOC';
        this.state.matchingResults.push({
          id: `MTH-${runId}-${trade.id}`,
          runId,
          tradeId: trade.id,
          outcome: 'MISSING_CONFIRMATION',
          comparisons: [],
          grossDiscrepancyPaise: trade.grossValue.amountPaise,
          evaluatedAt: new Date().toISOString(),
        });
        continue;
      }

      if (chosenDoc.processingStatus === 'DUPLICATE_SUSPECTED') {
        duplicateCount++;
        this.state.matchingResults.push({
          id: `MTH-${runId}-${trade.id}`,
          runId,
          tradeId: trade.id,
          documentId: chosenDoc.id,
          outcome: 'DUPLICATE_CONFIRMATION',
          comparisons: [],
          grossDiscrepancyPaise: 0,
          evaluatedAt: new Date().toISOString(),
        });
        continue;
      }

      const fields = this.state.extractedFieldsByDoc[chosenDoc.id] ?? [];
      const { comparisons, outcome, grossDiscrepancyPaise } = compareTradeWithExtractedFields(
        trade,
        fields,
        this.state.settings.matchingTolerances,
        cpMap,
      );

      if (trade.id === 'TRD-2026-0114') {
        ambiguousCount++;
        trade.matchStatus = 'AMBIGUOUS';
      } else if (outcome === 'CLEAN_MATCH') {
        matchedCount++;
        trade.matchStatus = 'MATCHED';
      } else if (outcome === 'MATCHED_WITHIN_TOLERANCE') {
        toleranceMatchedCount++;
        trade.matchStatus = 'MATCHED_WITHIN_TOLERANCE';
      } else {
        mismatchedCount++;
        trade.matchStatus = 'MISMATCHED';
      }

      this.state.matchingResults.push({
        id: `MTH-${runId}-${trade.id}`,
        runId,
        tradeId: trade.id,
        documentId: chosenDoc.id,
        outcome: trade.id === 'TRD-2026-0114' ? 'AMBIGUOUS_CANDIDATES' : outcome,
        candidateScore: trade.id === 'TRD-2026-0114' ? 84 : 100,
        candidateTradeIds: trade.id === 'TRD-2026-0114' ? [trade.id, 'TRD-2026-0195'] : undefined,
        comparisons,
        grossDiscrepancyPaise,
        evaluatedAt: new Date().toISOString(),
      });

      const ssi = this.state.ssis.find(
        (s) => s.counterpartyId === trade.counterpartyId && s.approvalStatus === 'APPROVED',
      );
      const ssiRes = evaluateThreeWaySettlement(trade, fields, ssi);
      const existingSsiIdx = this.state.settlementResults.findIndex((s) => s.tradeId === trade.id);
      if (existingSsiIdx >= 0) {
        this.state.settlementResults[existingSsiIdx] = ssiRes;
      } else {
        this.state.settlementResults.push(ssiRes);
      }
      trade.settlementStatus =
        ssiRes.threeWayStatus === 'SETTLEMENT_READY'
          ? 'SETTLEMENT_READY'
          : ssiRes.threeWayStatus === 'SSI_MISMATCH'
            ? 'SSI_MISMATCH'
            : 'BLOCKED_EXCEPTION';
    }

    batch.status = mismatchedCount + unmatchedCount > 0 ? 'MATCHED_PARTIAL' : 'MATCHED_COMPLETE';

    const a = this.actor();
    const run: MatchingRun = {
      id: runId,
      batchId,
      batchCode: batch.batchCode,
      executedByUserId: a.id,
      executedByName: a.name,
      executedAt: new Date().toISOString(),
      totalEvaluated: batchTrades.length,
      matchedCount,
      toleranceMatchedCount,
      mismatchedCount,
      unmatchedCount,
      duplicateCount,
      ambiguousCount,
      status: mismatchedCount + unmatchedCount + ambiguousCount > 0 ? 'COMPLETED_WITH_BREAKS' : 'COMPLETED',
    };
    this.state.matchingRuns.unshift(run);

    this.appendAudit({
      category: 'MATCHING',
      action: 'MATCHING_RUN_EXECUTED',
      targetEntityType: 'MatchingRun',
      targetEntityId: runId,
      updatedValue: `${matchedCount} Matched, ${mismatchedCount} Mismatched, ${unmatchedCount} Unmatched`,
      summary: `Executed deterministic matching on ${batch.batchCode} (${batchTrades.length} trades).`,
    });
    this.saveState();
    return run;
  }

  async selectAmbiguousCandidate(resultId: string, tradeId: string): Promise<MatchingResult> {
    await delay(100);
    const res = this.state.matchingResults.find((r) => r.id === resultId);
    if (!res) throw new Error('Matching result not found.');
    res.tradeId = tradeId;
    res.outcome = 'CLEAN_MATCH';
    const trade = this.state.trades.find((t) => t.id === tradeId);
    if (trade) {
      trade.matchStatus = 'MATCHED';
    }
    this.appendAudit({
      category: 'MATCHING',
      action: 'CANDIDATE_SELECTED',
      targetEntityType: 'MatchingResult',
      targetEntityId: resultId,
      updatedValue: tradeId,
      summary: `Analyst bound ambiguous confirmation to trade ${tradeId}.`,
    });
    this.saveState();
    return { ...res };
  }

  async listSettlementReadiness(): Promise<SettlementReadinessResult[]> {
    await delay(60);
    return [...this.state.settlementResults];
  }

  async validateTradeSettlement(tradeId: string): Promise<SettlementReadinessResult> {
    await delay(100);
    const trade = this.state.trades.find((t) => t.id === tradeId);
    if (!trade) throw new Error('Trade not found.');
    const doc = this.state.documents.find((d) => d.linkedTradeId === tradeId);
    const fields = doc ? this.state.extractedFieldsByDoc[doc.id] ?? [] : [];
    const ssi = this.state.ssis.find(
      (s) => s.counterpartyId === trade.counterpartyId && s.approvalStatus === 'APPROVED',
    );
    const res = evaluateThreeWaySettlement(trade, fields, ssi);
    const idx = this.state.settlementResults.findIndex((s) => s.tradeId === tradeId);
    if (idx >= 0) this.state.settlementResults[idx] = res;
    else this.state.settlementResults.push(res);

    trade.settlementStatus =
      res.threeWayStatus === 'SETTLEMENT_READY'
        ? 'SETTLEMENT_READY'
        : res.threeWayStatus === 'SSI_MISMATCH'
          ? 'SSI_MISMATCH'
          : 'BLOCKED_EXCEPTION';

    this.appendAudit({
      category: 'SETTLEMENT',
      action: 'SSI_VALIDATED',
      targetEntityType: 'Trade',
      targetEntityId: tradeId,
      updatedValue: res.threeWayStatus,
      summary: `Three-way settlement readiness checked for ${tradeId}: ${res.threeWayStatus}.`,
    });
    this.saveState();
    return res;
  }

  async listExceptions(): Promise<ExceptionCase[]> {
    await delay(60);
    return [...this.state.exceptions].sort(
      (a, b) => b.riskAssessment.priorityScore - a.riskAssessment.priorityScore,
    );
  }

  async getExceptionById(caseId: string): Promise<ExceptionCase | undefined> {
    await delay(50);
    return this.state.exceptions.find((e) => e.id === caseId);
  }

  async createExceptionFromComparison(tradeId: string, summary?: string): Promise<ExceptionCase> {
    await delay(110);
    const existing = this.state.exceptions.find(
      (e) => e.tradeId === tradeId && e.status !== 'RESOLVED',
    );
    if (existing) return existing;

    const trade = this.state.trades.find((t) => t.id === tradeId);
    if (!trade) throw new Error('Trade not found.');
    const comp = await this.getTradeComparison(tradeId);
    const cp = this.state.counterparties.find((c) => c.id === trade.counterpartyId);
    const newId = `EX-2026-${String(this.state.exceptions.length + 1).padStart(3, '0')}`;
    const exposurePaise = comp?.grossDiscrepancyPaise || 500000;
    const risk = calculateRiskAssessment({
      exposurePaise,
      hoursToSettlementCutoff: 4.5,
      counterpartyRiskTier: cp?.riskTier ?? 'MEDIUM',
      exceptionType: 'PRICE_MISMATCH',
      caseAgeHours: 1,
      weights: this.state.settings.riskWeights,
    });

    const newCase: ExceptionCase = {
      id: newId,
      organizationId: this.state.organization.id,
      tradeId,
      documentId: comp?.documentId,
      matchingResultId: comp?.id,
      counterpartyId: trade.counterpartyId,
      exceptionType: 'PRICE_MISMATCH',
      status: 'OPEN',
      slaDeadlineAt: '2026-12-11T16:30:00+05:30',
      caseAgeHours: 1,
      riskAssessment: risk,
      summary: summary ?? `Exception opened from comparison for ${trade.symbol} (${tradeId}).`,
      comments: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.state.exceptions.unshift(newCase);
    this.appendAudit({
      category: 'EXCEPTION',
      action: 'EXCEPTION_CREATED',
      targetEntityType: 'ExceptionCase',
      targetEntityId: newId,
      updatedValue: newCase.summary,
      summary: `Opened new exception ${newId} for ${tradeId}.`,
    });
    this.saveState();
    return newCase;
  }

  async assignException(caseId: string, assigneeUserId: string): Promise<ExceptionCase> {
    await delay(90);
    const ex = this.state.exceptions.find((e) => e.id === caseId);
    if (!ex) throw new Error('Exception case not found.');
    const user = this.state.users.find((u) => u.id === assigneeUserId);
    if (!user) throw new Error('Assignee not found.');

    const prevAssignee = ex.assignedToUserId;
    ex.assignedToUserId = assigneeUserId;
    if (ex.status === 'OPEN') ex.status = 'IN_INVESTIGATION';
    ex.updatedAt = new Date().toISOString();

    this.pushNotification(
      assigneeUserId,
      ex.riskAssessment.priorityLevel === 'CRITICAL' ? 'CRITICAL' : 'INFO',
      `Assigned ${ex.id}`,
      `${ex.id} (${ex.exceptionType.replace(/_/g, ' ')}) assigned to you.`,
      `/exceptions/${ex.id}`,
    );

    this.appendAudit({
      category: 'EXCEPTION',
      action: 'CASE_ASSIGNED',
      targetEntityType: 'ExceptionCase',
      targetEntityId: caseId,
      previousValue: prevAssignee ?? 'Unassigned',
      updatedValue: user.fullName,
      summary: `Assigned exception ${caseId} to ${user.fullName}.`,
    });
    this.saveState();
    return { ...ex };
  }

  async updateExceptionStatus(
    caseId: string,
    status: ExceptionStatus,
    note?: string,
  ): Promise<ExceptionCase> {
    await delay(90);
    const ex = this.state.exceptions.find((e) => e.id === caseId);
    if (!ex) throw new Error('Exception case not found.');
    if (status === 'RESOLVED') {
      throw new Error('Use Reverify & Resolve after conditions are verified.');
    }
    const prev = ex.status;
    ex.status = status;
    ex.updatedAt = new Date().toISOString();
    if (note?.trim()) {
      const a = this.actor();
      ex.comments.push({
        id: `CMT-${Date.now()}`,
        authorUserId: a.id,
        authorName: a.name,
        authorRole: a.role === 'SYSTEM' ? 'ANALYST' : a.role,
        message: note.trim(),
        createdAt: new Date().toISOString(),
      });
    }
    this.appendAudit({
      category: 'EXCEPTION',
      action: 'STATUS_CHANGED',
      targetEntityType: 'ExceptionCase',
      targetEntityId: caseId,
      previousValue: prev,
      updatedValue: status,
      summary: `Updated ${caseId} status from ${prev} to ${status}.`,
    });
    this.saveState();
    return { ...ex };
  }

  async addCaseComment(caseId: string, message: string): Promise<ExceptionCase> {
    await delay(70);
    const ex = this.state.exceptions.find((e) => e.id === caseId);
    if (!ex) throw new Error('Exception case not found.');
    const a = this.actor();
    ex.comments.push({
      id: `CMT-${Date.now()}`,
      authorUserId: a.id,
      authorName: a.name,
      authorRole: a.role === 'SYSTEM' ? 'ANALYST' : a.role,
      message,
      createdAt: new Date().toISOString(),
    });
    ex.updatedAt = new Date().toISOString();
    this.appendAudit({
      category: 'EXCEPTION',
      action: 'COMMENT_ADDED',
      targetEntityType: 'ExceptionCase',
      targetEntityId: caseId,
      summary: `${a.name} added case comment on ${caseId}.`,
    });
    this.saveState();
    return { ...ex };
  }

  async reverifyAndResolveException(caseId: string): Promise<ExceptionCase> {
    await delay(160);
    const ex = this.state.exceptions.find((e) => e.id === caseId);
    if (!ex) throw new Error('Exception case not found.');

    const hasApprovedAction = this.state.approvals.some(
      (a) => a.exceptionCaseId === caseId && a.status === 'APPROVED',
    );

    if (ex.tradeId) {
      const trade = this.state.trades.find((t) => t.id === ex.tradeId);
      const authVer = this.state.confirmationVersions.find(
        (v) => v.tradeId === ex.tradeId && v.isAuthoritative,
      );
      const docId = authVer?.documentId ?? ex.documentId;
      const fields = docId ? this.state.extractedFieldsByDoc[docId] ?? [] : [];
      if (trade && fields.length > 0) {
        const cpMap = Object.fromEntries(this.state.counterparties.map((c) => [c.id, c.legalName]));
        const { comparisons, outcome, grossDiscrepancyPaise } = compareTradeWithExtractedFields(
          trade,
          fields,
          this.state.settings.matchingTolerances,
          cpMap,
        );
        if (outcome === 'FIELD_MISMATCH' && !hasApprovedAction) {
          throw new Error(
            'Critical discrepancy remains unresolved. Upload/select an amended confirmation or obtain Supervisor approval first.',
          );
        }
        if (outcome === 'CLEAN_MATCH' || outcome === 'MATCHED_WITHIN_TOLERANCE') {
          trade.matchStatus = 'MATCHED';
          trade.settlementStatus = 'SETTLEMENT_READY';
        } else if (hasApprovedAction) {
          trade.matchStatus = 'MATCHED_WITHIN_TOLERANCE';
          trade.settlementStatus = 'SETTLEMENT_READY';
        }
        this.state.matchingResults.push({
          id: `MTH-REVERIFY-${Date.now()}`,
          runId: this.state.matchingRuns[0]?.id ?? 'RUN-20261210-001',
          tradeId: trade.id,
          documentId: docId,
          confirmationVersionId: authVer?.id,
          outcome,
          comparisons,
          grossDiscrepancyPaise,
          evaluatedAt: new Date().toISOString(),
        });
      } else if (!hasApprovedAction) {
        throw new Error('Cannot resolve without verified confirmation or Supervisor approval.');
      }
    } else if (!hasApprovedAction) {
      throw new Error('Cannot resolve case without Supervisor approval.');
    }

    const prev = ex.status;
    ex.status = 'RESOLVED';
    ex.updatedAt = new Date().toISOString();
    this.appendAudit({
      category: 'EXCEPTION',
      action: 'CASE_RESOLVED',
      targetEntityType: 'ExceptionCase',
      targetEntityId: caseId,
      previousValue: prev,
      updatedValue: 'RESOLVED',
      summary: `Reverified trade evidence and resolved exception ${caseId}.`,
    });
    this.saveState();
    return { ...ex };
  }

  async getOrRunAIInvestigation(caseId: string, forceRefresh = false): Promise<AIInvestigation> {
    await delay(forceRefresh ? 240 : 120);
    if (this.state.settings.aiConfig.simulateServiceOutage) {
      return {
        id: `INV-FALLBACK-${caseId}`,
        exceptionCaseId: caseId,
        status: 'UNAVAILABLE_FALLBACK',
        exceptionSummary: 'Simulated AI investigation service is currently unreachable.',
        possibleRootCauses: [],
        detailedExplanation:
          'AI service unavailable (simulated outage). Switch to the Manual Investigation Worksheet using the Trade Evidence Passport and side-by-side comparison.',
        citedEvidence: [],
        similarHistoricalCaseIds: [],
        recommendedActions: [],
        limitationsNotice: 'AI service unavailable — manual review fallback active.',
        brokerClarificationDraft: '',
        confidenceScore: 0,
        generatedAt: new Date().toISOString(),
      };
    }

    const existing = this.state.investigations[caseId];
    if (existing && !forceRefresh) return existing;

    const ex = this.state.exceptions.find((e) => e.id === caseId);
    if (!ex) throw new Error('Exception case not found.');
    const refreshed: AIInvestigation = {
      ...(existing ?? {
        id: `INV-${caseId}`,
        exceptionCaseId: caseId,
        tradeId: ex.tradeId,
        status: 'READY',
        exceptionSummary: ex.summary,
        possibleRootCauses: ['Counterparty confirmation variance detected against OMS order.'],
        detailedExplanation: `Simulated grounded analysis for ${caseId}: ${ex.summary}`,
        citedEvidence: [],
        similarHistoricalCaseIds: ['EX-2026-021'],
        recommendedActions: [
          {
            id: `ACT-${caseId}-1`,
            actionType: 'REQUEST_BROKER_AMENDMENT',
            title: 'Request Broker Amendment',
            rationale: 'Standard resolution workflow requiring Supervisor approval.',
            requiresSupervisorApproval: true,
            estimatedImpactSummary: ex.riskAssessment.financialExposure.decimal + ' INR',
          },
        ],
        limitationsNotice:
          'Simulated AI Investigation: grounded in mock records only; human approval required.',
        brokerClarificationDraft: `Clarification request for ${caseId}: ${ex.summary}`,
        confidenceScore: 89,
        generatedAt: new Date().toISOString(),
      }),
      generatedAt: new Date().toISOString(),
    };
    this.state.investigations[caseId] = refreshed;
    this.appendAudit({
      category: 'AI',
      action: 'AI_INVESTIGATION_GENERATED',
      targetEntityType: 'ExceptionCase',
      targetEntityId: caseId,
      summary: `Generated simulated evidence-backed AI investigation for ${caseId}.`,
    });
    this.saveState();
    return refreshed;
  }

  async listApprovals(): Promise<ApprovalRequest[]> {
    await delay(60);
    return [...this.state.approvals];
  }

  async submitApprovalRequest(input: SubmitApprovalInput): Promise<ApprovalRequest> {
    await delay(120);
    const ex = this.state.exceptions.find((e) => e.id === input.exceptionCaseId);
    if (!ex) throw new Error('Exception case not found.');
    const a = this.actor();
    const id = `APP-2026-${String(this.state.approvals.length + 1).padStart(3, '0')}`;
    const req: ApprovalRequest = {
      id,
      exceptionCaseId: ex.id,
      tradeId: ex.tradeId,
      actionType: input.actionType,
      requestedByUserId: a.id,
      requestedByName: a.name,
      financialImpact: ex.riskAssessment.financialExposure,
      justification: input.justification,
      proposedPayloadSummary: input.proposedPayloadSummary,
      supportingEvidenceSummary: `Linked to ${ex.documentId ?? 'OMS record'} (${ex.exceptionType})`,
      priorityLevel: ex.riskAssessment.priorityLevel,
      status: 'PENDING',
      requestedAt: new Date().toISOString(),
    };
    this.state.approvals.unshift(req);
    ex.status = 'PENDING_APPROVAL';
    ex.updatedAt = new Date().toISOString();

    for (const sup of this.state.users.filter((u) => u.role === 'SUPERVISOR')) {
      this.pushNotification(
        sup.id,
        ex.riskAssessment.priorityLevel === 'CRITICAL' ? 'CRITICAL' : 'WARNING',
        `New Approval Request ${id}`,
        `${a.name} submitted ${input.actionType.replace(/_/g, ' ')} for ${ex.id}.`,
        '/approvals',
      );
    }

    this.appendAudit({
      category: 'APPROVAL',
      action: 'APPROVAL_SUBMITTED',
      targetEntityType: 'ApprovalRequest',
      targetEntityId: id,
      updatedValue: `PENDING (${input.actionType})`,
      summary: `${a.name} submitted Maker approval request ${id} for ${ex.id}.`,
    });
    this.saveState();
    return req;
  }

  async decideApprovalRequest(input: DecideApprovalInput): Promise<ApprovalRequest> {
    await delay(130);
    const req = this.state.approvals.find((a) => a.id === input.approvalId);
    if (!req) throw new Error('Approval request not found.');
    const a = this.actor();
    if (a.role !== 'SUPERVISOR') {
      throw new Error('Only an Operations Supervisor can approve or reject requests.');
    }
    if (req.requestedByUserId === a.id) {
      throw new Error('Maker-Checker violation: you cannot approve or reject your own request.');
    }
    if (!input.comment.trim()) {
      throw new Error('Supervisor decision comment is mandatory.');
    }

    req.status = input.decision;
    req.reviewedByUserId = a.id;
    req.reviewedByName = a.name;
    req.decisionComment = input.comment.trim();
    req.decidedAt = new Date().toISOString();

    const ex = this.state.exceptions.find((e) => e.id === req.exceptionCaseId);
    if (ex) {
      ex.status =
        input.decision === 'APPROVED'
          ? 'PENDING_BROKER_REPLY'
          : 'CHANGES_REQUESTED';
      ex.updatedAt = new Date().toISOString();
      ex.comments.push({
        id: `CMT-${Date.now()}`,
        authorUserId: a.id,
        authorName: a.name,
        authorRole: 'SUPERVISOR',
        message: `[${input.decision}] ${input.comment.trim()}`,
        createdAt: new Date().toISOString(),
      });
    }

    this.pushNotification(
      req.requestedByUserId,
      input.decision === 'APPROVED' ? 'INFO' : 'CRITICAL',
      `Approval ${req.id} ${input.decision}`,
      `${a.name} ${input.decision.toLowerCase()} ${req.id}: ${input.comment.trim()}`,
      `/exceptions/${req.exceptionCaseId}`,
    );

    this.appendAudit({
      category: 'APPROVAL',
      action: `APPROVAL_${input.decision}`,
      targetEntityType: 'ApprovalRequest',
      targetEntityId: req.id,
      previousValue: 'PENDING',
      updatedValue: input.decision,
      result: input.decision === 'APPROVED' ? 'SUCCESS' : 'BLOCKED',
      summary: `Supervisor ${a.name} marked ${req.id} as ${input.decision}.`,
    });
    this.saveState();
    return { ...req };
  }

  async listCounterparties(): Promise<Counterparty[]> {
    await delay(50);
    return [...this.state.counterparties];
  }

  async createCounterparty(
    input: Omit<Counterparty, 'id' | 'organizationId'>,
  ): Promise<Counterparty> {
    await delay(100);
    const created: Counterparty = {
      ...input,
      id: `CTP-${String(this.state.counterparties.length + 1).padStart(3, '0')}`,
      organizationId: this.state.organization.id,
    };
    this.state.counterparties.push(created);
    this.appendAudit({
      category: 'ADMIN',
      action: 'COUNTERPARTY_CREATED',
      targetEntityType: 'Counterparty',
      targetEntityId: created.id,
      updatedValue: created.legalName,
      summary: `Added fictional counterparty ${created.legalName} (${created.code}).`,
    });
    this.saveState();
    return created;
  }

  async updateCounterparty(id: string, patch: Partial<Counterparty>): Promise<Counterparty> {
    await delay(90);
    const idx = this.state.counterparties.findIndex((c) => c.id === id);
    if (idx === -1) throw new Error('Counterparty not found.');
    const updated = { ...this.state.counterparties[idx], ...patch };
    this.state.counterparties[idx] = updated;
    this.appendAudit({
      category: 'ADMIN',
      action: 'COUNTERPARTY_UPDATED',
      targetEntityType: 'Counterparty',
      targetEntityId: id,
      summary: `Updated counterparty ${updated.code}.`,
    });
    this.saveState();
    return updated;
  }

  async listSsis(): Promise<SettlementInstruction[]> {
    await delay(50);
    return [...this.state.ssis];
  }

  async createSsi(
    input: Omit<SettlementInstruction, 'id' | 'version'>,
  ): Promise<SettlementInstruction> {
    await delay(100);
    const created: SettlementInstruction = {
      ...input,
      id: `SSI-${String(this.state.ssis.length + 1).padStart(3, '0')}`,
      version: 1,
    };
    this.state.ssis.push(created);
    this.appendAudit({
      category: 'ADMIN',
      action: 'SSI_CREATED',
      targetEntityType: 'SettlementInstruction',
      targetEntityId: created.id,
      updatedValue: `${created.dpIdMasked} / ${created.clientIdMasked}`,
      summary: `Created masked SSI ${created.id} for counterparty ${created.counterpartyId}.`,
    });
    this.saveState();
    return created;
  }

  async updateSsi(
    id: string,
    patch: Partial<SettlementInstruction>,
  ): Promise<SettlementInstruction> {
    await delay(90);
    const idx = this.state.ssis.findIndex((s) => s.id === id);
    if (idx === -1) throw new Error('SSI record not found.');
    const prev = this.state.ssis[idx];
    const updated = { ...prev, ...patch, version: prev.version + 1 };
    this.state.ssis[idx] = updated;
    this.appendAudit({
      category: 'ADMIN',
      action: 'SSI_UPDATED',
      targetEntityType: 'SettlementInstruction',
      targetEntityId: id,
      previousValue: `v${prev.version} (${prev.approvalStatus})`,
      updatedValue: `v${updated.version} (${updated.approvalStatus})`,
      summary: `Updated SSI ${id} to v${updated.version}.`,
    });
    this.saveState();
    return updated;
  }

  async listNotifications(userId?: string): Promise<NotificationItem[]> {
    await delay(40);
    if (!userId) return [...this.state.notifications];
    return this.state.notifications.filter(
      (n) => n.recipientUserId === 'ALL' || n.recipientUserId === userId,
    );
  }

  async markNotificationRead(notificationId: string): Promise<void> {
    const n = this.state.notifications.find((item) => item.id === notificationId);
    if (n) {
      n.isRead = true;
      this.saveState();
    }
  }

  async markAllNotificationsRead(userId: string): Promise<void> {
    for (const n of this.state.notifications) {
      if (n.recipientUserId === 'ALL' || n.recipientUserId === userId) {
        n.isRead = true;
      }
    }
    this.saveState();
  }

  async listAuditEvents(): Promise<AuditEvent[]> {
    await delay(50);
    return [...this.state.auditEvents];
  }

  async getSettings(): Promise<AppSettings> {
    await delay(40);
    return structuredClone(this.state.settings);
  }

  async updateSettings(patch: Partial<AppSettings>): Promise<AppSettings> {
    await delay(90);
    this.state.settings = {
      ...this.state.settings,
      ...patch,
      matchingTolerances: {
        ...this.state.settings.matchingTolerances,
        ...(patch.matchingTolerances ?? {}),
      },
      riskWeights: {
        ...this.state.settings.riskWeights,
        ...(patch.riskWeights ?? {}),
      },
      aiConfig: {
        ...this.state.settings.aiConfig,
        ...(patch.aiConfig ?? {}),
      },
      notifications: {
        ...this.state.settings.notifications,
        ...(patch.notifications ?? {}),
      },
    };
    this.appendAudit({
      category: 'ADMIN',
      action: 'SETTINGS_UPDATED',
      targetEntityType: 'AppSettings',
      targetEntityId: 'ORG-001',
      summary: 'Updated simulated matching, risk priority, or workspace settings.',
    });
    this.saveState();
    return structuredClone(this.state.settings);
  }

  async resetDemoData(): Promise<void> {
    await delay(120);
    const currentUserId = this.state.currentUserId;
    this.state = createInitialMockDatabase();
    this.state.currentUserId = currentUserId;
    this.saveState();
  }
}

export { parseRupeesToPaise, DEFAULT_SETTINGS };
