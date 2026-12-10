import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { Download, Play, Search } from 'lucide-react';
import { useToast } from '@/app/providers/ToastProvider';
import { ErrorBanner, TableSkeleton } from '@/components/feedback/StatePanels';
import { StatusBadge } from '@/components/feedback/StatusBadge';
import { PageHeader } from '@/components/layout/PageHeader';
import { FinancialDataTable } from '@/components/tables/FinancialDataTable';
import { Button, Input, Select } from '@/components/ui/Primitives';
import { useAuth } from '@/features/auth/AuthContext';
import { formatDate, formatInteger } from '@/lib/formatters';
import { formatInrFromPaise } from '@/lib/money';
import { tradeSureRepo } from '@/services/repositories';
import type { Trade } from '@/types/domain';

export const TradeBookPage: React.FC = () => {
  const navigate = useNavigate();
  const { can } = useAuth();
  const { toast } = useToast();

  const [search, setSearch] = useState('');
  const [matchFilter, setMatchFilter] = useState('ALL');
  const [settlementFilter, setSettlementFilter] = useState('ALL');
  const [cpFilter, setCpFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('ALL');

  const { data: trades = [], isLoading, error, refetch } = useQuery({
    queryKey: ['trades'],
    queryFn: () => tradeSureRepo.listTrades(),
  });
  const { data: counterparties = [] } = useQuery({
    queryKey: ['counterparties'],
    queryFn: () => tradeSureRepo.listCounterparties(),
  });
  const { data: settings } = useQuery({
    queryKey: ['settings'],
    queryFn: () => tradeSureRepo.getSettings(),
  });

  const cpNameById = useMemo(
    () => Object.fromEntries(counterparties.map((c) => [c.id, c.code])),
    [counterparties],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return trades.filter((t) => {
      if (matchFilter !== 'ALL' && t.matchStatus !== matchFilter) return false;
      if (settlementFilter !== 'ALL' && t.settlementStatus !== settlementFilter) return false;
      if (cpFilter !== 'ALL' && t.counterpartyId !== cpFilter) return false;
      if (dateFilter !== 'ALL' && t.tradeDate !== dateFilter) return false;
      if (!q) return true;
      return (
        t.id.toLowerCase().includes(q) ||
        t.symbol.toLowerCase().includes(q) ||
        t.instrumentName.toLowerCase().includes(q) ||
        t.isin.toLowerCase().includes(q) ||
        (t.brokerRef ?? '').toLowerCase().includes(q)
      );
    });
  }, [trades, search, matchFilter, settlementFilter, cpFilter, dateFilter]);

  const currencyMode = settings?.currencyDisplay ?? 'INR_SYMBOL';
  const dateFormat = settings?.dateFormat ?? 'DD-MMM-YYYY';

  const columns = useMemo<ColumnDef<Trade, unknown>[]>(
    () => [
      {
        accessorKey: 'id',
        header: 'Trade ID',
        cell: ({ row }) => (
          <span className="font-mono text-xs font-semibold text-navy-800">{row.original.id}</span>
        ),
      },
      {
        accessorKey: 'symbol',
        header: 'Instrument',
        cell: ({ row }) => (
          <div>
            <p className="font-semibold text-navy-800">{row.original.symbol}</p>
            <p className="text-[10px] text-mutedText">{row.original.isin}</p>
          </div>
        ),
      },
      {
        accessorKey: 'side',
        header: 'Side',
        cell: ({ row }) => (
          <span
            className={`font-semibold ${
              row.original.side === 'BUY' ? 'text-teal-800' : 'text-info-800'
            }`}
          >
            {row.original.side}
          </span>
        ),
      },
      {
        accessorKey: 'quantity',
        header: 'Qty',
        meta: { align: 'right' },
        cell: ({ row }) => formatInteger(row.original.quantity),
      },
      {
        id: 'price',
        header: 'Price',
        accessorFn: (r) => r.price.amountPaise,
        meta: { align: 'right' },
        cell: ({ row }) => formatInrFromPaise(row.original.price.amountPaise, currencyMode),
      },
      {
        id: 'grossValue',
        header: 'Trade Value',
        accessorFn: (r) => r.grossValue.amountPaise,
        meta: { align: 'right' },
        cell: ({ row }) => (
          <span className="font-medium">
            {formatInrFromPaise(row.original.grossValue.amountPaise, currencyMode)}
          </span>
        ),
      },
      {
        accessorKey: 'counterpartyId',
        header: 'Counterparty',
        cell: ({ row }) => (
          <span className="font-mono text-[11px]">
            {cpNameById[row.original.counterpartyId] ?? row.original.counterpartyId}
          </span>
        ),
      },
      {
        accessorKey: 'tradeDate',
        header: 'Trade Date',
        cell: ({ row }) => formatDate(row.original.tradeDate, dateFormat),
      },
      {
        accessorKey: 'settlementDate',
        header: 'Settle Date',
        cell: ({ row }) => formatDate(row.original.settlementDate, dateFormat),
      },
      {
        accessorKey: 'matchStatus',
        header: 'Matching',
        cell: ({ row }) => <StatusBadge status={row.original.matchStatus} />,
      },
      {
        accessorKey: 'settlementStatus',
        header: 'Settlement',
        cell: ({ row }) => <StatusBadge status={row.original.settlementStatus} />,
      },
    ],
    [cpNameById, currencyMode, dateFormat],
  );

  const exportCsv = () => {
    const header =
      'TradeID,Symbol,ISIN,Side,Quantity,PriceINR,GrossValueINR,Counterparty,TradeDate,SettlementDate,MatchStatus,SettlementStatus';
    const rows = filtered.map((t) =>
      [
        t.id,
        t.symbol,
        t.isin,
        t.side,
        t.quantity,
        t.price.decimal,
        t.grossValue.decimal,
        cpNameById[t.counterpartyId] ?? t.counterpartyId,
        t.tradeDate,
        t.settlementDate,
        t.matchStatus,
        t.settlementStatus,
      ].join(','),
    );
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'tradesure-demo-trade-book.csv';
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: 'Export complete', description: `Exported ${filtered.length} simulated trades.`, variant: 'success' });
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Trade Book (Internal OMS)"
        description="Simulated Indian cash-equity internal OMS records. Click any row for full trade details and comparison."
        actions={
          <>
            {can('reports:export') && (
              <Button variant="outline" onClick={exportCsv}>
                <Download className="h-3.5 w-3.5" /> Export CSV
              </Button>
            )}
            {can('matching:run') && (
              <Button variant="primary" onClick={() => navigate('/matching')}>
                <Play className="h-3.5 w-3.5" /> Run Batch Matching
              </Button>
            )}
          </>
        }
      />

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center gap-2 rounded-md border border-border bg-surface p-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-mutedText" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Trade ID, Symbol, ISIN, Broker Ref..."
            className="pl-8"
          />
        </div>
        <Select value={matchFilter} onChange={(e) => setMatchFilter(e.target.value)}>
          <option value="ALL">All Match Statuses</option>
          <option value="MATCHED">Matched</option>
          <option value="MISMATCHED">Mismatched</option>
          <option value="AMBIGUOUS">Ambiguous</option>
          <option value="UNMATCHED_NO_DOC">Missing Confirmation</option>
          <option value="PENDING">Pending</option>
        </Select>
        <Select value={settlementFilter} onChange={(e) => setSettlementFilter(e.target.value)}>
          <option value="ALL">All Settlement Statuses</option>
          <option value="SETTLEMENT_READY">Settlement Ready</option>
          <option value="SSI_MISMATCH">SSI Mismatch</option>
          <option value="BLOCKED_EXCEPTION">Blocked Exception</option>
          <option value="PENDING">Pending</option>
        </Select>
        <Select value={cpFilter} onChange={(e) => setCpFilter(e.target.value)}>
          <option value="ALL">All Counterparties</option>
          {counterparties.map((c) => (
            <option key={c.id} value={c.id}>
              {c.code}
            </option>
          ))}
        </Select>
        <Select value={dateFilter} onChange={(e) => setDateFilter(e.target.value)}>
          <option value="ALL">All Trade Dates</option>
          <option value="2026-12-10">2026-12-10</option>
          <option value="2026-12-09">2026-12-09</option>
        </Select>
        {(search || matchFilter !== 'ALL' || settlementFilter !== 'ALL' || cpFilter !== 'ALL' || dateFilter !== 'ALL') && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setSearch('');
              setMatchFilter('ALL');
              setSettlementFilter('ALL');
              setCpFilter('ALL');
              setDateFilter('ALL');
            }}
          >
            Reset
          </Button>
        )}
      </div>

      {error ? (
        <ErrorBanner message="Failed to load trade book." onRetry={() => refetch()} />
      ) : isLoading ? (
        <TableSkeleton rows={8} cols={7} />
      ) : (
        <FinancialDataTable
          data={filtered}
          columns={columns}
          density={settings?.tableDensity ?? 'BALANCED'}
          enableColumnToggle
          onRowClick={(row) => navigate(`/trades/${row.id}`)}
          emptyAction={
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setSearch('');
                setMatchFilter('ALL');
                setSettlementFilter('ALL');
              }}
            >
              Reset Filters
            </Button>
          }
        />
      )}
    </div>
  );
};
