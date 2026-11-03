'use client';

import * as React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../utils/cn';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  TableCaption,
} from './Table';
import { Button } from './Button';
import { Input } from './Input';
import { Select } from './Select';
import { Badge } from './Badge';
import { Skeleton } from './Skeleton';
import { EmptyState } from './EmptyState';
import { ChevronUp, ChevronDown, Search, Filter, ChevronLeft, ChevronRight } from 'lucide-react';
import { Card } from './Card';

export interface Column<T> {
  key: string;
  label: string;
  align?: 'left' | 'center' | 'right';
  sortable?: boolean;
  filterable?: boolean;
  filterOptions?: { value: string; label: string }[];
  render?: (row: T, value: unknown) => React.ReactNode;
  width?: string;
  className?: string;
}

export interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  rowKey: string;
  loading?: boolean;
  emptyState?: {
    illustration?: 'box' | 'order' | 'menu' | 'customer' | 'tenant' | 'analytics' | 'search' | 'generic';
    title?: string;
    description?: string;
    action?: React.ReactNode;
  };
  onRowClick?: (row: T) => void;
  sortable?: boolean;
  filterable?: boolean;
  pagination?: {
    page: number;
    pageSize: number;
    total: number;
    onPageChange: (page: number) => void;
    onPageSizeChange: (pageSize: number) => void;
  };
  serverSide?: {
    onSort?: (key: string, direction: 'asc' | 'desc') => void;
    onFilter?: (filters: Record<string, string>) => void;
    sortKey?: string;
    sortDirection?: 'asc' | 'desc';
    filters?: Record<string, string>;
  };
  className?: string;
  caption?: string;
}

function SortIcon({ direction }: { direction: 'asc' | 'desc' | 'none' }) {
  if (direction === 'asc') return <ChevronUp className="h-4 w-4 text-primary" />;
  if (direction === 'desc') return <ChevronDown className="h-4 w-4 text-primary" />;
  return (
    <span className="flex flex-col gap-0.5 text-muted-foreground/50">
      <ChevronUp className="h-3 w-3" />
      <ChevronDown className="h-3 w-3" />
    </span>
  );
}

function FilterCell<T>({
  column,
  value,
  onChange,
  options,
}: {
  column: Column<T>;
  value: string;
  onChange: (value: string) => void;
  options?: { value: string; label: string }[];
}) {
  if (options) {
    return (
      <Select
        value={value}
        onValueChange={onChange}
        placeholder="Semua"
        options={[{ value: '', label: 'Semua' }, ...options]}
        size="sm"
        className="w-full"
      />
    );
  }
  return (
    <Input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder="Filter..."
      size="sm"
      leftIcon={<Search className="h-4 w-4" />}
      className="w-full"
    />
  );
}

function SkeletonRow<T>({ columns }: { columns: Column<T>[] }) {
  return (
    <TableRow>
      {columns.map((col) => (
        <TableCell key={col.key} align={col.align} className={col.className}>
          <Skeleton className="h-4 w-full" variant="text" />
        </TableCell>
      ))}
    </TableRow>
  );
}

export function DataTable<T extends Record<string, unknown>>({
  columns,
  data,
  rowKey,
  loading = false,
  emptyState,
  onRowClick,
  sortable = true,
  filterable = true,
  pagination,
  serverSide,
  className,
  caption,
}: DataTableProps<T>) {
  const [localSort, setLocalSort] = React.useState<{ key: string; direction: 'asc' | 'desc' } | null>(null);
  const [localFilters, setLocalFilters] = React.useState<Record<string, string>>({});

  const sortKey = serverSide?.sortKey || localSort?.key;
  const sortDirection = serverSide?.sortDirection || localSort?.direction || 'none';
  const filters: Record<string, string> = serverSide?.filters || localFilters;

  const handleSort = (key: string) => {
    if (!sortable) return;
    const column = columns.find((c) => c.key === key);
    if (!column?.sortable) return;

    if (serverSide?.onSort) {
      serverSide.onSort(key, sortKey === key && sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setLocalSort((prev) => ({
        key,
        direction: prev?.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
      }));
    }
  };

  const handleFilter = (key: string, value: string) => {
    if (serverSide?.onFilter) {
      const newFilters = { ...filters, [key]: value };
      if (value === '') delete newFilters[key];
      serverSide.onFilter(newFilters);
    } else {
      setLocalFilters((prev) => {
        const next = { ...prev, [key]: value };
        if (value === '') delete next[key];
        return next;
      });
    }
  };

  const processedData = React.useMemo(() => {
    let result = [...data];

    if (filterable) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value) {
          result = result.filter((row) =>
            String(row[key] ?? '').toLowerCase().includes(value.toLowerCase())
          );
        }
      });
    }

    if (sortable && sortKey) {
      result.sort((a, b) => {
        const aVal = a[sortKey];
        const bVal = b[sortKey];
        if (aVal == null && bVal == null) return 0;
        if (aVal == null) return 1;
        if (bVal == null) return -1;
        const cmp = String(aVal).localeCompare(String(bVal), undefined, { numeric: true });
        return sortDirection === 'asc' ? cmp : -cmp;
      });
    }

    return result;
  }, [data, filters, sortKey, sortDirection, filterable, sortable]);

  const displayData = pagination ? processedData : processedData;

  if (loading) {
    return (
      <Card className={cn('overflow-hidden', className)}>
        <Table>
          {caption && <TableCaption>{caption}</TableCaption>}
          <TableHeader>
            <TableRow>
              {columns.map((col) => (
                <TableHead key={col.key} align={col.align} className={col.className} style={{ width: col.width }}>
                  <div className="flex items-center gap-2">
                    {col.label}
                    {col.sortable && <SortIcon direction="none" />}
                  </div>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {Array.from({ length: 5 }).map((_, i) => (
              <SkeletonRow key={i} columns={columns} />
            ))}
          </TableBody>
        </Table>
      </Card>
    );
  }

  if (displayData.length === 0) {
    return (
      <Card className={cn('overflow-hidden', className)}>
        <EmptyState
          illustration={emptyState?.illustration || 'generic'}
          title={emptyState?.title}
          description={emptyState?.description}
          action={emptyState?.action}
          size="md"
        />
      </Card>
    );
  }

  return (
    <Card className={cn('overflow-hidden', className)}>
      <Table>
        {caption && <TableCaption>{caption}</TableCaption>}
        <TableHeader>
          <TableRow>
            {columns.map((col) => (
              <TableHead
                key={col.key}
                align={col.align}
                className={col.className}
                style={{ width: col.width }}
              >
                <div className="flex items-center gap-2">
                  {col.label}
                  {col.sortable && (
                    <button
                      onClick={() => handleSort(col.key)}
                      className="flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
                      aria-label={`Urutkan ${col.label} ${sortKey === col.key ? (sortDirection === 'asc' ? 'menurun' : 'menaik') : 'menaik'}`}
                    >
                      <SortIcon
                        direction={
                          sortKey === col.key
                            ? sortDirection
                            : 'none'
                        }
                      />
                    </button>
                  )}
                </div>
              </TableHead>
            ))}
          </TableRow>
          {filterable && (
            <TableRow className="border-t border-border/60 bg-muted/50">
              {columns.map((col) => (
                <TableCell key={col.key} align={col.align} className={col.className}>
                  {col.filterable ? (
                    <FilterCell
                      column={col}
                      value={filters[col.key] || ''}
                      onChange={(v) => handleFilter(col.key, v)}
                      options={col.filterOptions}
                    />
                  ) : null}
                </TableCell>
              ))}
            </TableRow>
          )}
        </TableHeader>
        <TableBody>
          {displayData.map((row) => (
            <TableRow
              key={String(row[rowKey])}
              interactive={!!onRowClick}
              onClick={() => onRowClick?.(row)}
            >
              {columns.map((col) => (
                <TableCell key={col.key} align={col.align} className={col.className}>
                  {col.render
                    ? col.render(row, row[col.key])
                    : row[col.key] != null
                    ? String(row[col.key])
                    : <span className="text-muted-foreground">—</span>}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {pagination && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 border-t border-border bg-muted/30">
          <div className="text-sm text-muted-foreground">
            Menampilkan <span className="font-medium">
              {((pagination.page - 1) * pagination.pageSize) + 1}
            </span>{' '}
            sampai <span className="font-medium">
              {Math.min(pagination.page * pagination.pageSize, pagination.total)}
            </span>{' '}
            dari <span className="font-medium">{pagination.total}</span> data
          </div>
          <div className="flex items-center gap-2">
            <Select
              value={String(pagination.pageSize)}
              onValueChange={(v) => pagination.onPageSizeChange(Number(v))}
              options={[
                { value: '10', label: '10 per halaman' },
                { value: '25', label: '25 per halaman' },
                { value: '50', label: '50 per halaman' },
                { value: '100', label: '100 per halaman' },
              ]}
              size="sm"
              className="w-[150px]"
            />
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon"
                onClick={() => pagination.onPageChange(1)}
                disabled={pagination.page === 1}
                aria-label="Halaman pertama"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={() => pagination.onPageChange(pagination.page - 1)}
                disabled={pagination.page === 1}
                aria-label="Halaman sebelumnya"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="px-3 text-sm font-medium text-foreground">
                {pagination.page}
              </span>
              <Button
                variant="outline"
                size="icon"
                onClick={() => pagination.onPageChange(pagination.page + 1)}
                disabled={pagination.page * pagination.pageSize >= pagination.total}
                aria-label="Halaman selanjutnya"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={() => pagination.onPageChange(Math.ceil(pagination.total / pagination.pageSize))}
                disabled={pagination.page * pagination.pageSize >= pagination.total}
                aria-label="Halaman terakhir"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      )}

      <div className="sm:hidden space-y-3" role="list" aria-label="Data as cards">
        {displayData.map((row) => (
          <Card key={String(row[rowKey])} className="p-4 card-hover border-border" role="listitem">
            <dl className="space-y-2">
              {columns.map((col) => (
                <div key={col.key} className="flex items-center justify-between gap-2">
                  <dt className="text-xs text-muted-foreground font-medium">{col.label}</dt>
                  <dd className={cn(
                    'text-sm font-medium text-foreground truncate text-right',
                    col.align === 'right' && 'font-mono tabular-nums',
                    col.align === 'center' && 'text-center'
                  )}>
                    {col.render ? col.render(row, row[col.key]) : (row[col.key] as React.ReactNode ?? <span className="text-muted-foreground">—</span>)}
                  </dd>
                </div>
              ))}
            </dl>
          </Card>
        ))}
      </div>
    </Card>
  );
}

export { DataTable as default };