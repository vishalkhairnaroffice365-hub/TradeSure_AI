import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download, Lock, Search } from 'lucide-react';
import { useToast } from '@/app/providers/ToastProvider';
import { StatusBadge } from '@/components/feedback/StatusBadge';
import { ErrorBanner, TableSkeleton } from '@/components/feedback/StatePanels';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button, Card, CardHeader, Input, Select, SlideDrawer } from '@/components/ui/Primitives';
import { formatDateTimeIst } from '@/lib/formatters';
import { tradeSureRepo } from '@/services/repositories';
import type { AuditEvent } from '@/types/domain';

export const AuditLogPage: React.FC = () => {
  const { toast } = useToast();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [actorFilter, setActorFilter] = useState('ALL');
  const [selectedEvent, setSelectedEvent] = useState<AuditEvent | null>(null);

  const { data: events = [], isLoading, error, refetch } = useQuery({
    queryKey: ['auditEvents'],
    queryFn: () => tradeSureRepo.listAuditEvents(),
  });

  const actors = useMemo(
    () => Array.from(new Set(events.map((e) => e.actorDisplayName))),
    [events],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter((e) => {
      if (categoryFilter !== 'ALL' && e.category !== categoryFilter) return false;
      if (actorFilter !== 'ALL' && e.actorDisplayName !== actorFilter) return false;
      if (!q) return true;
      return (
        e.id.toLowerCase().includes(q) ||
        e.action.toLowerCase().includes(q) ||
        e.targetEntityId.toLowerCase().includes(q) ||
        e.summary.toLowerCase().includes(q)
      );
    });
  }, [events, search, categoryFilter, actorFilter]);

  const exportCsv = () => {
    const header = 'EventID,Timestamp,Actor,Role,Category,Action,Entity,Result,Summary';
    const rows = filtered.map((e) =>
      [
        e.id,
        e.timestamp,
        `"${e.actorDisplayName}"`,
        e.actorRole,
        e.category,
        e.action,
        `${e.targetEntityType}:${e.targetEntityId}`,
        e.result,
        `"${e.summary.replace(/"/g, '""')}"`,
      ].join(','),
    );
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'tradesure-audit-log.csv';
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: 'Audit log exported', variant: 'success' });
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Audit Log (Append-Only Ledger)"
        description="Chronological operational and compliance trail. Records are immutable—edit and delete actions are strictly disabled."
        badge={
          <span className="inline-flex items-center gap-1 rounded border border-border bg-subtle px-2 py-0.5 text-[11px] font-medium text-navy-800">
            <Lock className="h-3 w-3 text-teal-700" /> Append-Only
          </span>
        }
        actions={
          <Button variant="outline" onClick={exportCsv}>
            <Download className="h-3.5 w-3.5" /> Export Audit CSV
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-2 rounded-md border border-border bg-surface p-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-mutedText" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Event ID, Action, Entity ID, Summary..."
            className="pl-8"
          />
        </div>
        <Select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
          <option value="ALL">All Categories</option>
          {['DOCUMENT', 'EXTRACTION', 'MATCHING', 'SETTLEMENT', 'EXCEPTION', 'AI', 'APPROVAL', 'ADMIN'].map(
            (cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ),
          )}
        </Select>
        <Select value={actorFilter} onChange={(e) => setActorFilter(e.target.value)}>
          <option value="ALL">All Actors</option>
          {actors.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </Select>
      </div>

      {error ? (
        <ErrorBanner message="Failed to load audit trail." onRetry={() => refetch()} />
      ) : isLoading ? (
        <TableSkeleton rows={8} cols={6} />
      ) : (
        <Card>
          <CardHeader title={`Audit Events (${filtered.length})`} />
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="border-b border-border bg-subtle text-[11px] font-semibold uppercase text-mutedText">
                <tr>
                  <th className="px-3 py-2">Event ID</th>
                  <th className="px-3 py-2">Timestamp</th>
                  <th className="px-3 py-2">User / Actor</th>
                  <th className="px-3 py-2">Action</th>
                  <th className="px-3 py-2">Entity</th>
                  <th className="px-3 py-2">Summary</th>
                  <th className="px-3 py-2">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((ev) => (
                  <tr
                    key={ev.id}
                    onClick={() => setSelectedEvent(ev)}
                    className="cursor-pointer hover:bg-subtle/80"
                  >
                    <td className="px-3 py-2 font-mono font-semibold text-navy-800">{ev.id}</td>
                    <td className="px-3 py-2 whitespace-nowrap text-[11px] text-mutedText">
                      {formatDateTimeIst(ev.timestamp)}
                    </td>
                    <td className="px-3 py-2">
                      <p className="font-medium text-navy-800">{ev.actorDisplayName}</p>
                      <p className="text-[10px] text-mutedText">{ev.actorRole}</p>
                    </td>
                    <td className="px-3 py-2 font-mono text-[11px] font-semibold text-navy-800">
                      {ev.action}
                    </td>
                    <td className="px-3 py-2 font-mono text-[11px] text-teal-800">
                      {ev.targetEntityId}
                    </td>
                    <td className="px-3 py-2 max-w-[300px] truncate">{ev.summary}</td>
                    <td className="px-3 py-2">
                      <StatusBadge
                        status={
                          ev.result === 'SUCCESS'
                            ? 'VERIFIED'
                            : ev.result === 'BLOCKED'
                              ? 'REJECTED'
                              : 'PENDING_REVIEW'
                        }
                        labelOverride={ev.result}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <SlideDrawer
        open={Boolean(selectedEvent)}
        onOpenChange={(o) => !o && setSelectedEvent(null)}
        title={selectedEvent ? `Audit Event — ${selectedEvent.id}` : 'Audit Event'}
      >
        {selectedEvent && (
          <div className="space-y-3 text-xs">
            <div className="rounded border border-border bg-subtle p-3 space-y-1.5">
              <p>
                <strong>Action:</strong>{' '}
                <span className="font-mono">{selectedEvent.action}</span> ({selectedEvent.category})
              </p>
              <p>
                <strong>Actor:</strong> {selectedEvent.actorDisplayName} ({selectedEvent.actorRole})
              </p>
              <p>
                <strong>Target:</strong> {selectedEvent.targetEntityType} /{' '}
                <span className="font-mono">{selectedEvent.targetEntityId}</span>
              </p>
              <p>
                <strong>Timestamp:</strong> {formatDateTimeIst(selectedEvent.timestamp)}
              </p>
              <p>
                <strong>Summary:</strong> {selectedEvent.summary}
              </p>
            </div>

            {(selectedEvent.previousValue || selectedEvent.updatedValue) && (
              <div className="rounded border border-border bg-surface p-3 space-y-2">
                <p className="font-semibold text-navy-800">State Transition</p>
                {selectedEvent.previousValue && (
                  <p className="font-mono text-[11px] text-critical-800">
                    Previous: {selectedEvent.previousValue}
                  </p>
                )}
                {selectedEvent.updatedValue && (
                  <p className="font-mono text-[11px] text-teal-800">
                    Updated: {selectedEvent.updatedValue}
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </SlideDrawer>
    </div>
  );
};
