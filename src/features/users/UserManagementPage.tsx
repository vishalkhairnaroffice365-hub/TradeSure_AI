import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Search } from 'lucide-react';
import { useToast } from '@/app/providers/ToastProvider';
import { StatusBadge } from '@/components/feedback/StatusBadge';
import { ErrorBanner, TableSkeleton } from '@/components/feedback/StatePanels';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button, Card, CardHeader, Input, ModalDialog, Select } from '@/components/ui/Primitives';
import { ROLE_LABELS } from '@/constants/roles';
import { useAuth } from '@/features/auth/AuthContext';
import { formatDateTimeIst, getInitials } from '@/lib/formatters';
import { tradeSureRepo } from '@/services/repositories';
import type { User, UserRole } from '@/types/domain';

export const UserManagementPage: React.FC = () => {
  const { can } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [newUser, setNewUser] = useState({
    fullName: '',
    email: '',
    role: 'ANALYST' as UserRole,
    title: 'Simulated Operations Analyst',
    desk: 'Equity Confirmation Desk',
    status: 'ACTIVE' as User['status'],
  });

  const { data: users = [], isLoading } = useQuery({
    queryKey: ['users'],
    queryFn: () => tradeSureRepo.listUsers(),
  });
  const { data: exceptions = [] } = useQuery({
    queryKey: ['exceptions'],
    queryFn: () => tradeSureRepo.listExceptions(),
  });

  const createMut = useMutation({
    mutationFn: () => tradeSureRepo.createUser(newUser),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      queryClient.invalidateQueries({ queryKey: ['auditEvents'] });
      setModalOpen(false);
      setFormError(null);
      setNewUser({
        fullName: '',
        email: '',
        role: 'ANALYST',
        title: 'Simulated Operations Analyst',
        desk: 'Equity Confirmation Desk',
        status: 'ACTIVE',
      });
      toast({ title: 'Demo user added', variant: 'success' });
    },
  });

  const updateMut = useMutation({
    mutationFn: ({
      userId,
      patch,
    }: {
      userId: string;
      patch: Partial<Pick<User, 'role' | 'status'>>;
    }) => tradeSureRepo.updateUser(userId, patch),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      queryClient.invalidateQueries({ queryKey: ['auditEvents'] });
      setFormError(null);
      toast({ title: 'User record updated', variant: 'info' });
    },
    onError: (err) => setFormError(err instanceof Error ? err.message : 'Unable to update user.'),
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter(
      (u) =>
        !q ||
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q),
    );
  }, [users, search]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="User Management (Simulated Demo Directory)"
        description="Official five-member project team simulated personas. Vishal Khairnar is Technical Lead; application roles are simulated."
        actions={
          can('admin:users') && (
            <Button variant="primary" onClick={() => setModalOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> Add Demo User
            </Button>
          )
        }
      />

      {formError && <ErrorBanner message={formError} />}

      <div className="flex items-center gap-2 rounded-md border border-border bg-surface p-3">
        <div className="relative w-72">
          <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-mutedText" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, or role..."
            className="pl-8"
          />
        </div>
      </div>

      {isLoading ? (
        <TableSkeleton rows={5} cols={6} />
      ) : (
        <Card>
          <CardHeader title={`Simulated Team Roster (${filtered.length})`} />
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="border-b border-border bg-subtle text-[11px] font-semibold uppercase text-mutedText">
                <tr>
                  <th className="px-3 py-2">Employee</th>
                  <th className="px-3 py-2">Demo Email</th>
                  <th className="px-3 py-2">Application Role</th>
                  <th className="px-3 py-2 text-right">Assigned Open</th>
                  <th className="px-3 py-2">Last Activity</th>
                  <th className="px-3 py-2">Status</th>
                  {can('admin:users') && <th className="px-3 py-2">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((u) => {
                  const openCount = exceptions.filter(
                    (e) => e.assignedToUserId === u.id && e.status !== 'RESOLVED',
                  ).length;
                  return (
                    <tr key={u.id} className="hover:bg-subtle/60">
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-7 w-7 items-center justify-center rounded bg-navy-800 text-[11px] font-semibold text-white">
                            {getInitials(u.fullName)}
                          </span>
                          <div>
                            <p className="font-semibold text-navy-800">{u.fullName}</p>
                            <p className="text-[10px] text-mutedText">{u.title}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 font-mono text-[11px]">{u.email}</td>
                      <td className="px-3 py-2.5">
                        {can('admin:users') ? (
                          <Select
                            aria-label={`Role for ${u.fullName}`}
                            value={u.role}
                            onChange={(e) =>
                              updateMut.mutate({
                                userId: u.id,
                                patch: { role: e.target.value as UserRole },
                              })
                            }
                            className="h-7 text-[11px]"
                          >
                            {Object.entries(ROLE_LABELS).map(([k, label]) => (
                              <option key={k} value={k}>
                                {label}
                              </option>
                            ))}
                          </Select>
                        ) : (
                          <span>{ROLE_LABELS[u.role]}</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums font-semibold">
                        {openCount}
                      </td>
                      <td className="px-3 py-2.5 text-[11px] text-mutedText">
                        {formatDateTimeIst(u.lastLoginAt)}
                      </td>
                      <td className="px-3 py-2.5">
                        <StatusBadge status={u.status} />
                      </td>
                      {can('admin:users') && (
                        <td className="px-3 py-2.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              updateMut.mutate({
                                userId: u.id,
                                patch: { status: u.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE' },
                              })
                            }
                          >
                            {u.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                          </Button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <ModalDialog
        open={modalOpen}
        onOpenChange={setModalOpen}
        title="Add Simulated Demo User"
        description="Creates an in-session demo account only (no backend authentication)."
      >
        <div className="space-y-3 text-xs">
          <div>
            <label className="mb-1 block font-medium">Full Name</label>
            <Input
              value={newUser.fullName}
              onChange={(e) => setNewUser({ ...newUser, fullName: e.target.value })}
              placeholder="e.g., Priya Kulkarni (Demo)"
            />
          </div>
          <div>
            <label className="mb-1 block font-medium">Demo Email</label>
            <Input
              type="email"
              value={newUser.email}
              onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
              placeholder="name@tradesure.demo"
            />
          </div>
          <div>
            <label className="mb-1 block font-medium">Simulated Role</label>
            <Select
              value={newUser.role}
              onChange={(e) => setNewUser({ ...newUser, role: e.target.value as UserRole })}
              className="w-full"
            >
              {Object.entries(ROLE_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              disabled={!newUser.fullName || !newUser.email || createMut.isPending}
              onClick={() => createMut.mutate()}
            >
              Add User
            </Button>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
};
