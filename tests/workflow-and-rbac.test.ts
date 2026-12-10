import { beforeEach, describe, expect, it } from 'vitest';
import { hasPermission } from '@/constants/roles';
import { MockTradeSureRepository } from '@/services/mock/mockRepository';

describe('Connected Post-Trade Workflow & Maker-Checker Governance', () => {
  let repo: MockTradeSureRepository;

  beforeEach(() => {
    window.localStorage.clear();
    repo = new MockTradeSureRepository();
  });

  it('enforces RBAC role boundaries across the 4 simulated roles', () => {
    expect(hasPermission('ANALYST', 'exception:submit_approval')).toBe(true);
    expect(hasPermission('ANALYST', 'approval:decide')).toBe(false);
    expect(hasPermission('SUPERVISOR', 'approval:decide')).toBe(true);
    expect(hasPermission('ADMIN', 'admin:ssi')).toBe(true);
    expect(hasPermission('AUDITOR', 'trade:read')).toBe(true);
    expect(hasPermission('AUDITOR', 'document:upload')).toBe(false);
    expect(hasPermission('AUDITOR', 'approval:decide')).toBe(false);
  });

  it('runs complete Analyst -> Maker -> Supervisor -> Revised v2 -> Resolve workflow', async () => {
    // 1. Login as Operations Analyst (Yuvraj Vikhe)
    const analyst = await repo.loginDemoUser('USR-002');
    expect(analyst.fullName).toBe('Yuvraj Vikhe');

    // 2. Submit Maker approval on Reliance EX-2026-001
    const app = await repo.submitApprovalRequest({
      exceptionCaseId: 'EX-2026-001',
      actionType: 'REQUEST_BROKER_AMENDMENT',
      justification: 'Verified DOC-2026-0104 page 1 rate INR 1,505 vs OMS INR 1,500.',
      proposedPayloadSummary: 'Request v2 amended confirmation at INR 1,500.00',
    });
    expect(app.status).toBe('PENDING');

    // 3. Analyst cannot approve own request
    await expect(
      repo.decideApprovalRequest({
        approvalId: app.id,
        decision: 'APPROVED',
        comment: 'Self-approve attempt',
      }),
    ).rejects.toThrow(/Supervisor/i);

    // 4. Switch to Operations Supervisor (Vishal Khairnar) and approve
    await repo.loginDemoUser('USR-001');
    const decided = await repo.decideApprovalRequest({
      approvalId: app.id,
      decision: 'APPROVED',
      comment: 'Approved: obtain amended v2 PDF prior to T+1 cutoff.',
    });
    expect(decided.status).toBe('APPROVED');

    // 5. Upload simulated Reliance v2 confirmation fixing price to 1500.00
    const v2Doc = await repo.uploadDocument({
      fileName: 'Kotak_RELIANCE_v2_AMENDED.pdf',
      format: 'PDF',
      fileSizeBytes: 51200,
      sourceChannel: 'UPLOAD',
      counterpartyId: 'CTP-001',
      linkedTradeId: 'TRD-2026-0104',
      presetScenario: 'RELIANCE_V2_FIXED',
    });
    await repo.approveDocumentExtraction(v2Doc.id);

    // 6. Promote v2 as authoritative (never auto-accepted on upload)
    const versions = await repo.listConfirmationVersions('TRD-2026-0104');
    const v2 = versions.find((v) => v.versionNumber === 2)!;
    expect(v2.isAuthoritative).toBe(false);
    await repo.selectAuthoritativeVersion(
      'TRD-2026-0104',
      v2.id,
      'Verified v2 matches OMS INR 1,500.00',
    );

    // 7. Reverify and resolve EX-2026-001
    const resolved = await repo.reverifyAndResolveException('EX-2026-001');
    expect(resolved.status).toBe('RESOLVED');

    const trade = await repo.getTradeById('TRD-2026-0104');
    expect(trade?.matchStatus).toBe('MATCHED');
    expect(trade?.settlementStatus).toBe('SETTLEMENT_READY');

    // 8. Audit trail captured actions
    const audits = await repo.listAuditEvents();
    expect(audits.some((a) => a.action === 'CASE_RESOLVED' && a.targetEntityId === 'EX-2026-001')).toBe(
      true,
    );
  });
});
