import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Plus, Search, ShieldCheck } from 'lucide-react';
import { useToast } from '@/app/providers/ToastProvider';
import { StatusBadge } from '@/components/feedback/StatusBadge';
import { TableSkeleton } from '@/components/feedback/StatePanels';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button, Card, CardHeader, Input, ModalDialog, Select } from '@/components/ui/Primitives';
import { useAuth } from '@/features/auth/AuthContext';
import { tradeSureRepo } from '@/services/repositories';
import type { Counterparty, SettlementInstruction } from '@/types/domain';

export const CounterpartiesAndSsiPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') === 'ssi' ? 'ssi' : 'counterparties';
  const { can } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [cpModalOpen, setCpModalOpen] = useState(false);
  const [ssiModalOpen, setSsiModalOpen] = useState(false);

  const [cpForm, setCpForm] = useState({
    code: '',
    legalName: '',
    counterpartyType: 'INSTITUTIONAL_BROKER' as Counterparty['counterpartyType'],
    sebiMemberRef: 'INZ000200199-SIM',
    riskTier: 'MEDIUM' as Counterparty['riskTier'],
    opsContactName: '',
    opsContactEmail: '',
    opsPhone: '+91-22-4000-1999',
    status: 'ACTIVE' as Counterparty['status'],
  });

  const [ssiForm, setSsiForm] = useState({
    counterpartyId: 'CTP-001',
    marketSegment: 'NSE_EQUITY' as SettlementInstruction['marketSegment'],
    currency: 'INR' as const,
    depository: 'NSDL' as SettlementInstruction['depository'],
    settlementLocation: 'Mumbai • NSDL Clearing',
    dpIdMasked: 'IN30XXXX',
    clientIdMasked: 'XXXX5501',
    custodianBic: 'TRSDINBB009',
    clearingMemberId: 'CM-NSE-909',
    settlementMode: 'DVP' as const,
    effectiveFrom: '2026-12-10',
    verificationStatus: 'VERIFIED' as SettlementInstruction['verificationStatus'],
    approvalStatus: 'APPROVED' as SettlementInstruction['approvalStatus'],
  });

  const { data: counterparties = [], isLoading: loadingCp } = useQuery({
    queryKey: ['counterparties'],
    queryFn: () => tradeSureRepo.listCounterparties(),
  });
  const { data: ssis = [], isLoading: loadingSsi } = useQuery({
    queryKey: ['ssis'],
    queryFn: () => tradeSureRepo.listSsis(),
  });
  const { data: trades = [] } = useQuery({
    queryKey: ['trades'],
    queryFn: () => tradeSureRepo.listTrades(),
  });

  const createCp = useMutation({
    mutationFn: () => tradeSureRepo.createCounterparty(cpForm),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['counterparties'] });
      queryClient.invalidateQueries({ queryKey: ['auditEvents'] });
      setCpModalOpen(false);
      toast({ title: 'Counterparty added (Simulated)', variant: 'success' });
    },
  });

  const toggleCpStatus = useMutation({
    mutationFn: (cp: Counterparty) =>
      tradeSureRepo.updateCounterparty(cp.id, {
        status: cp.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['counterparties'] });
      queryClient.invalidateQueries({ queryKey: ['auditEvents'] });
      toast({ title: 'Counterparty status updated', variant: 'info' });
    },
  });

  const createSsi = useMutation({
    mutationFn: () => tradeSureRepo.createSsi(ssiForm),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ssis'] });
      queryClient.invalidateQueries({ queryKey: ['auditEvents'] });
      setSsiModalOpen(false);
      toast({ title: 'Masked SSI record created', variant: 'success' });
    },
  });

  const cpMap = useMemo(
    () => Object.fromEntries(counterparties.map((c) => [c.id, c])),
    [counterparties],
  );

  const filteredCps = useMemo(() => {
    const q = search.trim().toLowerCase();
    return counterparties.filter(
      (c) =>
        !q ||
        c.code.toLowerCase().includes(q) ||
        c.legalName.toLowerCase().includes(q),
    );
  }, [counterparties, search]);

  const filteredSsis = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ssis.filter((s) => {
      const cp = cpMap[s.counterpartyId];
      return (
        !q ||
        s.id.toLowerCase().includes(q) ||
        s.dpIdMasked.toLowerCase().includes(q) ||
        (cp?.code ?? '').toLowerCase().includes(q)
      );
    });
  }, [ssis, search, cpMap]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Counterparties & Standing Settlement Instructions (SSI)"
        description="Fictional institutional counterparties and masked Indian depository SSIs (no real bank accounts)."
        actions={
          activeTab === 'counterparties'
            ? can('admin:counterparties') && (
                <Button variant="primary" onClick={() => setCpModalOpen(true)}>
                  <Plus className="h-3.5 w-3.5" /> Add Counterparty
                </Button>
              )
            : can('admin:ssi') && (
                <Button variant="primary" onClick={() => setSsiModalOpen(true)}>
                  <Plus className="h-3.5 w-3.5" /> Add Approved SSI
                </Button>
              )
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-2">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setSearchParams({ tab: 'counterparties' })}
            className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium ${
              activeTab === 'counterparties'
                ? 'bg-navy-800 text-white'
                : 'bg-surface text-navy-800 border border-border hover:bg-subtle'
            }`}
          >
            <Building2 className="h-3.5 w-3.5" /> Counterparties ({counterparties.length})
          </button>
          <button
            type="button"
            onClick={() => setSearchParams({ tab: 'ssi' })}
            className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium ${
              activeTab === 'ssi'
                ? 'bg-navy-800 text-white'
                : 'bg-surface text-navy-800 border border-border hover:bg-subtle'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" /> SSI Master ({ssis.length})
          </button>
        </div>

        <div className="relative w-64">
          <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-mutedText" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by code, name, or SSI ID..."
            className="pl-8"
          />
        </div>
      </div>

      {activeTab === 'counterparties' ? (
        loadingCp ? (
          <TableSkeleton rows={6} cols={6} />
        ) : (
          <Card>
            <CardHeader title="Simulated Counterparty Directory" />
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="border-b border-border bg-subtle text-[11px] font-semibold uppercase text-mutedText">
                  <tr>
                    <th className="px-3 py-2">ID / Code</th>
                    <th className="px-3 py-2">Legal Name</th>
                    <th className="px-3 py-2">Type</th>
                    <th className="px-3 py-2">Risk Tier</th>
                    <th className="px-3 py-2">Ops Contact (Fictional)</th>
                    <th className="px-3 py-2 text-right">Trades</th>
                    <th className="px-3 py-2">Status</th>
                    {can('admin:counterparties') && <th className="px-3 py-2">Manage</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredCps.map((cp) => (
                    <tr key={cp.id} className="hover:bg-subtle/60">
                      <td className="px-3 py-2.5 font-mono font-semibold text-navy-800">
                        {cp.code}
                        <p className="text-[10px] font-normal text-mutedText">{cp.id}</p>
                      </td>
                      <td className="px-3 py-2.5 font-medium text-navy-800">{cp.legalName}</td>
                      <td className="px-3 py-2.5 text-[11px] text-mutedText">
                        {cp.counterpartyType.replace(/_/g, ' ')}
                      </td>
                      <td className="px-3 py-2.5">
                        <StatusBadge
                          status={
                            cp.riskTier === 'HIGH'
                              ? 'CRITICAL'
                              : cp.riskTier === 'MEDIUM'
                                ? 'HIGH'
                                : 'LOW'
                          }
                          labelOverride={cp.riskTier}
                        />
                      </td>
                      <td className="px-3 py-2.5">
                        <p>{cp.opsContactName}</p>
                        <p className="text-[10px] text-mutedText">{cp.opsContactEmail}</p>
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums">
                        {trades.filter((t) => t.counterpartyId === cp.id).length}
                      </td>
                      <td className="px-3 py-2.5">
                        <StatusBadge status={cp.status} />
                      </td>
                      {can('admin:counterparties') && (
                        <td className="px-3 py-2.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => toggleCpStatus.mutate(cp)}
                          >
                            {cp.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                          </Button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )
      ) : loadingSsi ? (
        <TableSkeleton rows={6} cols={7} />
      ) : (
        <Card>
          <CardHeader title="Approved Standing Settlement Instructions (Masked References)" />
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="border-b border-border bg-subtle text-[11px] font-semibold uppercase text-mutedText">
                <tr>
                  <th className="px-3 py-2">SSI ID</th>
                  <th className="px-3 py-2">Counterparty</th>
                  <th className="px-3 py-2">Location / Depository</th>
                  <th className="px-3 py-2">Masked Account Ref</th>
                  <th className="px-3 py-2">BIC / Clearing</th>
                  <th className="px-3 py-2">Ver</th>
                  <th className="px-3 py-2">Approval</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredSsis.map((s) => (
                  <tr key={s.id} className="hover:bg-subtle/60">
                    <td className="px-3 py-2.5 font-mono font-semibold text-navy-800">{s.id}</td>
                    <td className="px-3 py-2.5">{cpMap[s.counterpartyId]?.code ?? s.counterpartyId}</td>
                    <td className="px-3 py-2.5">
                      {s.depository} • {s.settlementLocation}
                    </td>
                    <td className="px-3 py-2.5 font-mono font-semibold text-navy-800">
                      {s.dpIdMasked}-{s.clientIdMasked}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-[11px] text-mutedText">
                      {s.custodianBic} • {s.clearingMemberId}
                    </td>
                    <td className="px-3 py-2.5 font-mono">v{s.version}</td>
                    <td className="px-3 py-2.5">
                      <StatusBadge status={s.approvalStatus} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Add Counterparty Modal */}
      <ModalDialog
        open={cpModalOpen}
        onOpenChange={setCpModalOpen}
        title="Add Fictional Counterparty"
        description="System Administrator simulation form."
      >
        <div className="space-y-3 text-xs">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-medium">Short Code</label>
              <Input
                value={cpForm.code}
                onChange={(e) => setCpForm({ ...cpForm, code: e.target.value.toUpperCase() })}
                placeholder="e.g., SBI-CAP"
              />
            </div>
            <div>
              <label className="mb-1 block font-medium">Risk Tier</label>
              <Select
                value={cpForm.riskTier}
                onChange={(e) =>
                  setCpForm({ ...cpForm, riskTier: e.target.value as Counterparty['riskTier'] })
                }
                className="w-full"
              >
                <option value="LOW">LOW</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="HIGH">HIGH</option>
              </Select>
            </div>
          </div>
          <div>
            <label className="mb-1 block font-medium">Legal Name (Simulated)</label>
            <Input
              value={cpForm.legalName}
              onChange={(e) => setCpForm({ ...cpForm, legalName: e.target.value })}
              placeholder="e.g., SBI Capital Institutional (Simulated)"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-medium">Ops Contact Name</label>
              <Input
                value={cpForm.opsContactName}
                onChange={(e) => setCpForm({ ...cpForm, opsContactName: e.target.value })}
                placeholder="Equity Ops Desk"
              />
            </div>
            <div>
              <label className="mb-1 block font-medium">Fictional Ops Email</label>
              <Input
                value={cpForm.opsContactEmail}
                onChange={(e) => setCpForm({ ...cpForm, opsContactEmail: e.target.value })}
                placeholder="ops@sbicap-sim.example"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setCpModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              disabled={!cpForm.code || !cpForm.legalName || createCp.isPending}
              onClick={() => createCp.mutate()}
            >
              Save Counterparty
            </Button>
          </div>
        </div>
      </ModalDialog>

      {/* Add SSI Modal */}
      <ModalDialog
        open={ssiModalOpen}
        onOpenChange={setSsiModalOpen}
        title="Add Masked Standing Settlement Instruction"
        description="Do not enter real bank or depository account credentials."
      >
        <div className="space-y-3 text-xs">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-medium">Counterparty</label>
              <Select
                value={ssiForm.counterpartyId}
                onChange={(e) => setSsiForm({ ...ssiForm, counterpartyId: e.target.value })}
                className="w-full"
              >
                {counterparties.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="mb-1 block font-medium">Depository</label>
              <Select
                value={ssiForm.depository}
                onChange={(e) =>
                  setSsiForm({
                    ...ssiForm,
                    depository: e.target.value as SettlementInstruction['depository'],
                  })
                }
                className="w-full"
              >
                <option value="NSDL">NSDL</option>
                <option value="CDSL">CDSL</option>
              </Select>
            </div>
            <div>
              <label className="mb-1 block font-medium">Masked DP ID</label>
              <Input
                value={ssiForm.dpIdMasked}
                onChange={(e) => setSsiForm({ ...ssiForm, dpIdMasked: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block font-medium">Masked Client Account</label>
              <Input
                value={ssiForm.clientIdMasked}
                onChange={(e) => setSsiForm({ ...ssiForm, clientIdMasked: e.target.value })}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setSsiModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" disabled={createSsi.isPending} onClick={() => createSsi.mutate()}>
              Save Masked SSI
            </Button>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
};
