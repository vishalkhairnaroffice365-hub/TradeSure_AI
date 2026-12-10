import React, { useState } from 'react';
import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
  type VisibilityState,
} from '@tanstack/react-table';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Columns3 } from 'lucide-react';
import { cn } from '@/lib/formatters';
import { EmptyState } from '@/components/feedback/StatePanels';

interface FinancialDataTableProps<TData> {
  data: TData[];
  columns: ColumnDef<TData, unknown>[];
  density?: 'BALANCED' | 'COMPACT';
  pageSize?: number;
  onRowClick?: (row: TData) => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: React.ReactNode;
  enableColumnToggle?: boolean;
  getRowClassName?: (row: TData) => string;
}

export function FinancialDataTable<TData>({
  data,
  columns,
  density = 'BALANCED',
  pageSize = 15,
  onRowClick,
  emptyTitle = 'No matching records',
  emptyDescription = 'Adjust your active filters or search terms to view records.',
  emptyAction,
  enableColumnToggle = false,
  getRowClassName,
}: FinancialDataTableProps<TData>) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [showColMenu, setShowColMenu] = useState(false);

  const table = useReactTable({
    data,
    columns,
    state: { sorting, columnVisibility },
    onSortingChange: setSorting,
    onColumnVisibilityChange: setColumnVisibility,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize } },
  });

  if (data.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} />;
  }

  const rowPad = density === 'COMPACT' ? 'py-1.5 px-2.5' : 'py-2.5 px-3';

  return (
    <div className="rounded-md border border-border bg-surface">
      {enableColumnToggle && (
        <div className="relative flex justify-end border-b border-border bg-subtle px-3 py-1.5">
          <button
            type="button"
            onClick={() => setShowColMenu((v) => !v)}
            className="inline-flex items-center gap-1 rounded border border-border bg-surface px-2 py-1 text-[11px] font-medium text-navy-800 hover:bg-slate-50"
          >
            <Columns3 className="h-3 w-3" /> Columns
          </button>
          {showColMenu && (
            <div className="absolute right-3 top-9 z-20 w-48 rounded-md border border-border bg-surface p-2 shadow-md">
              {table
                .getAllLeafColumns()
                .filter((col) => col.getCanHide())
                .map((col) => (
                  <label
                    key={col.id}
                    className="flex cursor-pointer items-center gap-2 rounded px-1.5 py-1 text-xs hover:bg-subtle"
                  >
                    <input
                      type="checkbox"
                      checked={col.getIsVisible()}
                      onChange={col.getToggleVisibilityHandler()}
                      className="accent-teal-700"
                    />
                    <span className="truncate">
                      {typeof col.columnDef.header === 'string' ? col.columnDef.header : col.id}
                    </span>
                  </label>
                ))}
            </div>
          )}
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead className="border-b border-border bg-subtle text-[11px] font-semibold uppercase tracking-wider text-mutedText">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  const sorted = header.column.getIsSorted();
                  const metaAlign = (header.column.columnDef.meta as { align?: 'right' | 'left' } | undefined)?.align;
                  return (
                    <th
                      key={header.id}
                      scope="col"
                      aria-sort={
                        sorted === 'asc'
                          ? 'ascending'
                          : sorted === 'desc'
                            ? 'descending'
                            : 'none'
                      }
                      className={cn(
                        'whitespace-nowrap px-3 py-2.5 select-none',
                        metaAlign === 'right' && 'text-right',
                      )}
                    >
                      {header.isPlaceholder ? null : canSort ? (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className={cn(
                            'inline-flex items-center gap-1 hover:text-navy-800',
                            metaAlign === 'right' && 'flex-row-reverse',
                          )}
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          {sorted === 'asc' ? (
                            <ArrowUp className="h-3 w-3 text-teal-700" />
                          ) : sorted === 'desc' ? (
                            <ArrowDown className="h-3 w-3 text-teal-700" />
                          ) : (
                            <ArrowUpDown className="h-3 w-3 opacity-40" />
                          )}
                        </button>
                      ) : (
                        flexRender(header.column.columnDef.header, header.getContext())
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-border/80">
            {table.getRowModel().rows.map((row) => (
              <tr
                key={row.id}
                onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                tabIndex={onRowClick ? 0 : undefined}
                onKeyDown={
                  onRowClick
                    ? (e) => {
                        if (e.key === 'Enter') onRowClick(row.original);
                      }
                    : undefined
                }
                className={cn(
                  'transition-colors hover:bg-slate-50/90',
                  onRowClick && 'cursor-pointer focus:bg-teal-50/40 focus:outline-none',
                  getRowClassName?.(row.original),
                )}
              >
                {row.getVisibleCells().map((cell) => {
                  const metaAlign = (cell.column.columnDef.meta as { align?: 'right' | 'left' } | undefined)?.align;
                  return (
                    <td
                      key={cell.id}
                      className={cn(
                        'whitespace-nowrap text-navy-800',
                        rowPad,
                        metaAlign === 'right' && 'text-right tabular-nums',
                      )}
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-subtle/60 px-3 py-2 text-[11px] text-mutedText">
        <div className="tabular-nums">
          Showing {table.getState().pagination.pageIndex * table.getState().pagination.pageSize + 1}–
          {Math.min(
            (table.getState().pagination.pageIndex + 1) * table.getState().pagination.pageSize,
            data.length,
          )}{' '}
          of {data.length} records
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            aria-label="Previous page"
            className="inline-flex h-7 items-center gap-1 rounded border border-border bg-surface px-2 text-xs text-navy-800 hover:bg-slate-50 disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" /> Prev
          </button>
          <span className="px-2 tabular-nums font-medium text-navy-800">
            Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount()}
          </span>
          <button
            type="button"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
            aria-label="Next page"
            className="inline-flex h-7 items-center gap-1 rounded border border-border bg-surface px-2 text-xs text-navy-800 hover:bg-slate-50 disabled:opacity-40"
          >
            Next <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
