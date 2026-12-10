import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { AlertTriangle, Search, UserPlus } from 'lucide-react';
import { useToast } from '@/app/providers/ToastProvider';
import { StatusBadge } from '@/components/feedback/StatusBadge';
import { ErrorBanner, TableSkeleton } from '@/components/feedback/StatePanels';
import { PageHeader } from '@/components/layout/PageHeader';
import { FinancialDataTable } from '@/components/tables/FinancialDataTable';
import { Button, Input, Select } from '@/components/ui/Primitives';
import { useAuth } from '@/features/auth/AuthContext';
import { formatHoursRemaining } from '@/lib/formatters';
import { formatInrFromPaise, sumMoneyPaise } from '@/lib/money';
import { tradeSureRepo } from '@/services/repositories';
import type { ExceptionCase } from '@/types/domain';

interface ExceptionQueuePageProps {
  scope?: 'all' | 'assigned';
}

export const ExceptionQueuePage: React.FC<ExceptionQueuePageProps> = ({ scope = 'all' }) => {
  const { user, can } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [assigneeFilter, setAssigneeFilter] = useState('ALL');

  const { data: exceptions = [], isLoading, error, refetch } = useQuery({
    queryKey: ['exceptions'],
    queryFn: () => tradeSureRepo.listExceptions(),
  });
  const { data: users = [] } = useQuery({
    queryKey: ['users'],
    queryFn: () => tradeSureRepo.listUsers(),
  });
  const { data: counterparties = [] } = useQuery({
    queryKey: ['counterparties'],
    queryFn: () => tradeSureRepo.listCounterparties(),
  });
  const { data: settings } = useQuery({
    queryKey: ['settings'],
    queryFn: () => tradeSureRepo.getSettings(),
  });

  const assignMutation = useMutation({
    mutationFn: ({ caseId, assigneeId }: { caseId: string; assigneeId: string }) =>
      tradeSureRepo.assignException(caseId, assigneeId),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['exceptions'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['auditEvents'] });
      toast({
        title: `Assigned ${updated.id}`,
        description: 'Notification and audit log updated.',
        variant: 'success',
      });
    },
  });

  const userMap = useMemo(() => Object.fromEntries(users.map((u) => [u.id, u.fullName])), [users]);
  const cpMap = useMemo(
    () => Object.fromEntries(counterparties.map((c) => [c.id, c.code])),
    [counterparties],
  );
  const currencyMode = settings?.currencyDisplay ?? 'INR_SYMBOL';

  const baseList = useMemo(() => {
    if (scope === 'assigned') {
      return exceptions.filter((e) => e.assignedToUserId === user?.id);
    }
    return exceptions;
  }, [exceptions, scope, user?.id]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return baseList.filter((e) => {
      if (priorityFilter !== 'ALL' && e.riskAssessment.priorityLevel !== priorityFilter) return false;
      if (statusFilter !== 'ALL' && e.status !== statusFilter) return false;
      if (assigneeFilter === 'UNASSIGNED' && e.assignedToUserId) return false;
      if (
        assigneeFilter !== 'ALL' &&
        assigneeFilter !== 'UNASSIGNED' &&
        e.assignedToUserId !== assigneeFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        e.id.toLowerCase().includes(q) ||
        (e.tradeId ?? '').toLowerCase().includes(q) ||
        e.summary.toLowerCase().includes(q) ||
        e.exceptionType.toLowerCase().includes(q)
      );
    });
  }, [baseList, search, priorityFilter, statusFilter, assigneeFilter]);

  const openFiltered = filtered.filter((e) => e.status !== 'RESOLVED');
  const totalExposure = sumMoneyPaise(
    openFiltered.map((e) => e.riskAssessment.financialExposure),
  );

  const columns = useMemo<ColumnDef<ExceptionCase, unknown>[]>(
    () => [
      {
        accessorKey: 'id',
        header: 'Exception',
        cell: ({ row }) => (
          <div>
            <p className="font-mono font-semibold text-navy-800">{row.original.id}</p>
            <p className="font-mono text-[10px] text-mutedText">
              {row.original.tradeId ?? row.original.documentId ?? 'Unlinked'}
            </p>
          </div>
        ),
      },
      {
        accessorKey: 'exceptionType',
        header: 'Type',
        cell: ({ row }) => (
          <div className="max-w-[230px]">
            <p className="font-medium text-navy-800">
              {row.original.exceptionType.replace(/_/g, ' ')}
            </p>
            <p className="truncate text-[10px] text-mutedText">{row.original.summary}</p>
          </div>
        ),
      },
      {
        id: 'priorityScore',
        header: 'Priority',
        accessorFn: (r) => r.riskAssessment.priorityScore,
        cell: ({ row }) => (
          <div className="flex items-center gap-1.5">
            <StatusBadge status={row.original.riskAssessment.priorityLevel} />
            <span className="font-mono text-[11px] font-semibold tabular-nums text-navy-800">
              {row.original.riskAssessment.priorityScore}
            </span>
          </div>
        ),
      },
      {
        id: 'exposure',
        header: 'Exposure',
        accessorFn: (r) => r.riskAssessment.financialExposure.amountPaise,
        meta: { align: 'right' },
        cell: ({ row }) => (
          <span className="font-semibold text-navy-800">
            {formatInrFromPaise(
              row.original.riskAssessment.financialExposure.amountPaise,
              currencyMode,
            )}
          </span>
        ),
      },
      {
        accessorKey: 'counterpartyId',
        header: 'Counterparty',
        cell: ({ row }) => (
          <span className="font-mono text-[11px]">
            {cpMap[row.original.counterpartyId ?? ''] ?? '—'}
          </span>
        ),
      },
      {
        id: 'deadline',
        header: 'T+1 Cutoff',
        accessorFn: (r) => r.riskAssessment.hoursToSettlementCutoff,
        cell: ({ row }) => (
          <span
            className={`font-medium tabular-nums ${
              row.original.riskAssessment.isOverdue
                ? 'text-critical-800 font-semibold'
                : row.original.riskAssessment.hoursToSettlementCutoff <= 3
                  ? 'text-warning-800'
                  : 'text-navy-800'
            }`}
          >
            {formatHoursRemaining(row.original.riskAssessment.hoursToSettlementCutoff)}
          </span>
        ),
      },
      {
        accessorKey: 'caseAgeHours',
        header: 'Age',
        meta: { align: 'right' },
        cell: ({ row }) => `${row.original.caseAgeHours}h`,
      },
      {
        accessorKey: 'assignedToUserId',
        header: 'Assignee',
        cell: ({ row }) => (
          <div onClick={(e) => e.stopPropagation()}>
            {can('exception:assign_any') ? (
              <Select
                aria-label={`Assign ${row.original.id}`}
                value={row.original.assignedToUserId ?? ''}
                onChange={(e) =>
                  e.target.value &&
                  assignMutation.mutate({ caseId: row.original.id, assigneeId: e.target.value })
                }
                className="h-7 text-[11px]"
              >
                <option value="">Unassigned</option>
                {users
                  .filter((u) => u.role === 'ANALYST' || u.role === 'SUPERVISOR')
                  .map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.fullName}
                    </option>
                  ))}
              </Select>
            ) : row.original.assignedToUserId ? (
              <span>{userMap[row.original.assignedToUserId] ?? row.original.assignedToUserId}</span>
            ) : can('exception:assign_self') && user ? (
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  assignMutation.mutate({ caseId: row.original.id, assigneeId: user.id })
                }
              >
                <UserPlus className="h-3 w-3" /> Claim
              </Button>
            ) : (
              <span className="text-mutedText">Unassigned</span>
            )}
          </div>
        ),
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
    ],
    [assignMutation, can, cpMap, currencyMode, user, userMap, users],
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title={scope === 'assigned' ? 'My Assigned Cases' : 'Exception Queue'}
        description={
          scope === 'assigned'
            ? `Personal operational workbench for ${user?.fullName} (${openFiltered.length} open cases).`
            : 'Deadline-aware prioritized trade breaks, SSI mismatches, and missing confirmations.'
        }
        badge={
          <span className="inline-flex items-center gap-1 rounded border border-critical/30 bg-critical-50 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-critical-800">
            <AlertTriangle className="h-3 w-3" />
            {openFiltered.length} Open • {formatInrFromPaise(totalExposure.amountPaise, currencyMode)} Exposure
          </span>
        }
      />

      <div className="flex flex-wrap items-center gap-2 rounded-md border border-border bg-surface p-3">
        <div className="relative min-w-[200px] flex-1">
          <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-mutedText" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Exception ID, Trade ID, Break..."
            className="pl-8"
          />
        </div>
        <Select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}>
          <option value="ALL">All Priorities</option>
          <option value="CRITICAL">Critical</option>
          <option value="HIGH">High</option>
          <option value="MEDIUM">Medium</option>
          <option value="LOW">Low</option>
        </Select>
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="ALL">All Statuses</option>
          <option value="OPEN">Open</option>
          <option value="IN_INVESTIGATION">In Investigation</option>
          <option value="PENDING_APPROVAL">Pending Approval</option>
          <option value="CHANGES_REQUESTED">Changes Requested</option>
          <option value="ESCALATED_OVERDUE">Overdue Escalation</option>
          <option value="RESOLVED">Resolved</option>
        </Select>
        {scope === 'all' && (
          <Select value={assigneeFilter} onChange={(e) => setAssigneeFilter(e.target.value)}>
            <option value="ALL">All Assignees</option>
            <option value="UNASSIGNED">Unassigned</option>
            {users
              .filter((u) => u.role === 'ANALYST' || u.role === 'SUPERVISOR')
              .map((u) => (
                <option key={u.id} value={u.id}>
                  {u.fullName}
                </option>
              ))}
          </Select>
        )}
      </div>

      {error ? (
        <ErrorBanner message="Failed to load exception queue." onRetry={() => refetch()} />
      ) : isLoading ? (
        <TableSkeleton rows={7} cols={7} />
      ) : (
        <FinancialDataTable
          data={filtered}
          columns={columns}
          density={settings?.tableDensity ?? 'BALANCED'}
          onRowClick={(ex) => navigate(`/exceptions/${ex.id}`)}
          getRowClassName={(ex) =>
            ex.riskAssessment.isOverdue && ex.status !== 'RESOLVED'
              ? 'bg-critical-50/40'
              : ''
          }
          emptyTitle={scope === 'assigned' ? 'No assigned cases' : 'No matching exceptions'}
          emptyDescription={
            scope === 'assigned'
              ? 'Claim an unassigned break from the Exception Queue to begin investigation.'
              : 'Adjust your filters to inspect other exception records.'
          }
          emptyAction={
            scope === 'assigned' ? (
              <Button size="sm" variant="primary" onClick={() => navigate('/exceptions')}>
                Browse Exception Queue
              </Button>
            ) : undefined
          }
        />
      )}
    </div>
  );
};
