import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Shield } from 'lucide-react';
import { useToast } from '@/app/providers/ToastProvider';
import { StatusBadge } from '@/components/feedback/StatusBadge';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button, Card, CardHeader, Select } from '@/components/ui/Primitives';
import { ROLE_LABELS, ROLE_PERMISSIONS } from '@/constants/roles';
import { useAuth } from '@/features/auth/AuthContext';
import { formatDateTimeIst, getInitials } from '@/lib/formatters';
import { tradeSureRepo } from '@/services/repositories';
import type { AppSettings } from '@/types/domain';

export const UserProfilePage: React.FC = () => {
  const { user, loginAsDemoUser } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: settings } = useQuery({
    queryKey: ['settings'],
    queryFn: () => tradeSureRepo.getSettings(),
  });
  const { data: exceptions = [] } = useQuery({
    queryKey: ['exceptions'],
    queryFn: () => tradeSureRepo.listExceptions(),
  });
  const { data: auditEvents = [] } = useQuery({
    queryKey: ['auditEvents'],
    queryFn: () => tradeSureRepo.listAuditEvents(),
  });
  const { data: allUsers = [] } = useQuery({
    queryKey: ['users'],
    queryFn: () => tradeSureRepo.listUsers(),
  });

  const [density, setDensity] = useState<AppSettings['tableDensity']>(
    settings?.tableDensity ?? 'BALANCED',
  );
  const [currencyDisplay, setCurrencyDisplay] = useState<AppSettings['currencyDisplay']>(
    settings?.currencyDisplay ?? 'INR_SYMBOL',
  );

  const savePrefs = useMutation({
    mutationFn: () =>
      tradeSureRepo.updateSettings({
        tableDensity: density,
        currencyDisplay,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings'] });
      toast({ title: 'Preferences saved', description: 'Display settings updated.', variant: 'success' });
    },
  });

  if (!user) return null;

  const assignedCount = exceptions.filter(
    (e) => e.assignedToUserId === user.id && e.status !== 'RESOLVED',
  ).length;
  const userEvents = auditEvents.filter((a) => a.actorUserId === user.id).slice(0, 6);
  const permissions = ROLE_PERMISSIONS[user.role];

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <PageHeader
        title="User Profile & Preferences"
        description="Simulated demo persona details, role capabilities, and personal console preferences."
        badge={<StatusBadge status="ACTIVE" labelOverride="Simulated Demo Profile" />}
      />

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader title="Identity & Role" />
          <div className="space-y-4 p-4 text-xs">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-md bg-navy-800 text-sm font-semibold text-white">
                {getInitials(user.fullName)}
              </div>
              <div>
                <p className="text-sm font-semibold text-navy-800">{user.fullName}</p>
                <p className="text-mutedText">{user.email}</p>
                <p className="mt-0.5 font-medium text-teal-800">{ROLE_LABELS[user.role]}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded bg-subtle p-3">
              <div>
                <p className="text-[10px] uppercase text-mutedText">Desk</p>
                <p className="font-medium text-navy-800">{user.desk}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase text-mutedText">Open Assigned Cases</p>
                <p className="font-semibold tabular-nums text-navy-800">{assignedCount}</p>
              </div>
              <div className="col-span-2">
                <p className="text-[10px] uppercase text-mutedText">Simulated Role Designation</p>
                <p className="font-medium text-navy-800">{user.title}</p>
              </div>
            </div>

            <div>
              <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase text-mutedText">
                <Shield className="h-3.5 w-3.5 text-teal-700" /> Authorized Capabilities ({permissions.length})
              </p>
              <div className="flex flex-wrap gap-1.5">
                {permissions.map((perm) => (
                  <span
                    key={perm}
                    className="inline-flex items-center gap-1 rounded border border-border bg-subtle px-2 py-0.5 font-mono text-[10px] text-navy-800"
                  >
                    <Check className="h-2.5 w-2.5 text-teal-700" /> {perm}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Workspace Display Preferences" />
            <div className="space-y-3 p-4 text-xs">
              <div>
                <label htmlFor="pref-density" className="mb-1 block font-medium text-navy-800">
                  Data Table Row Density
                </label>
                <Select
                  id="pref-density"
                  value={density}
                  onChange={(e) => setDensity(e.target.value as AppSettings['tableDensity'])}
                  className="w-full"
                >
                  <option value="BALANCED">Balanced (42px row height — Recommended)</option>
                  <option value="COMPACT">Compact (34px high-density grid)</option>
                </Select>
              </div>
              <div>
                <label htmlFor="pref-currency" className="mb-1 block font-medium text-navy-800">
                  Currency Prefix Format
                </label>
                <Select
                  id="pref-currency"
                  value={currencyDisplay}
                  onChange={(e) =>
                    setCurrencyDisplay(e.target.value as AppSettings['currencyDisplay'])
                  }
                  className="w-full"
                >
                  <option value="INR_SYMBOL">₹ Symbol (₹15,05,000.00)</option>
                  <option value="INR_CODE">ISO Code (INR 15,05,000.00)</option>
                </Select>
              </div>
              <Button
                variant="primary"
                onClick={() => savePrefs.mutate()}
                disabled={savePrefs.isPending}
              >
                {savePrefs.isPending ? 'Saving...' : 'Save Preferences'}
              </Button>
            </div>
          </Card>

          <Card>
            <CardHeader title="Quick Demo Persona Switcher" />
            <div className="flex flex-wrap gap-2 p-4">
              {allUsers
                .filter((u) => u.status === 'ACTIVE')
                .map((u) => (
                  <Button
                    key={u.id}
                    size="sm"
                    variant={u.id === user.id ? 'primary' : 'outline'}
                    onClick={() => loginAsDemoUser(u.id)}
                  >
                    {u.fullName} ({u.role})
                  </Button>
                ))}
            </div>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader title="Recent Simulated Activity" />
        <div className="divide-y divide-border text-xs">
          {userEvents.length === 0 ? (
            <p className="p-4 text-mutedText">No recent activity recorded for this demo persona.</p>
          ) : (
            userEvents.map((ev) => (
              <div key={ev.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
                <div>
                  <span className="font-mono text-[11px] font-semibold text-navy-800">
                    {ev.action}
                  </span>
                  <span className="mx-2 text-slate-300">•</span>
                  <span className="text-navy-800">{ev.summary}</span>
                </div>
                <span className="text-[11px] text-mutedText">{formatDateTimeIst(ev.timestamp)}</span>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
};
