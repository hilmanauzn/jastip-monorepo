'use client';

import * as React from 'react';
import { cn } from '../utils/cn';
import { Card } from './Card';

const Table = React.forwardRef<HTMLTableElement, React.HTMLAttributes<HTMLTableElement>>(
  ({ className, ...props }, ref) => (
    <div className="relative w-full overflow-auto scrollbar-friendly rounded-lg border border-border">
      <table ref={ref} className={cn('w-full caption-bottom text-sm', className)} {...props} />
    </div>
  )
);
Table.displayName = 'Table';

const TableHeader = React.forwardRef<HTMLTableSectionElement, React.HTMLAttributes<HTMLTableSectionElement>>(
  ({ className, ...props }, ref) => (
    <thead ref={ref} className={cn('[&_tr]:border-b border-border bg-muted', className)} {...props} />
  )
);
TableHeader.displayName = 'TableHeader';

const TableBody = React.forwardRef<HTMLTableSectionElement, React.HTMLAttributes<HTMLTableSectionElement>>(
  ({ className, ...props }, ref) => (
    <tbody
      ref={ref}
      className={cn('[&_tr:last-child]:border-0 divide-y divide-border/60', className)}
      {...props}
    />
  )
);
TableBody.displayName = 'TableBody';

const TableFooter = React.forwardRef<HTMLTableSectionElement, React.HTMLAttributes<HTMLTableSectionElement>>(
  ({ className, ...props }, ref) => (
    <tfoot
      ref={ref}
      className={cn('border-t border-border bg-muted font-medium [&>tr]:last:border-b-0', className)}
      {...props}
    />
  )
);
TableFooter.displayName = 'TableFooter';

const TableRow = React.forwardRef<
  HTMLTableRowElement,
  React.HTMLAttributes<HTMLTableRowElement> & { interactive?: boolean }
>(({ className, interactive = false, ...props }, ref) => (
  <tr
    ref={ref}
    className={cn(
      'border-b border-border/60 transition-colors',
      'h-14',
      interactive && 'card-hover cursor-pointer',
      interactive && 'hover:shadow-warm-sm hover:-translate-y-0.5',
      'data-[state=selected]:bg-primary/5',
      className
    )}
    {...props}
  />
));
TableRow.displayName = 'TableRow';

const TableHead = React.forwardRef<HTMLTableCellElement, React.ThHTMLAttributes<HTMLTableCellElement>>(
  ({ className, ...props }, ref) => (
    <th
      ref={ref}
      className={cn(
        'h-12 px-4 text-left align-middle',
        'font-medium text-xs text-muted-foreground uppercase tracking-wider',
        '[&:has([role=checkbox])]:pr-0',
        'whitespace-nowrap',
        'border-b border-border',
        className
      )}
      {...props}
    />
  )
);
TableHead.displayName = 'TableHead';

const TableCell = React.forwardRef<
  HTMLTableCellElement,
  React.TdHTMLAttributes<HTMLTableCellElement> & { align?: 'left' | 'center' | 'right' }
>(({ className, align = 'left', ...props }, ref) => (
  <td
    ref={ref}
    className={cn(
      'px-4 py-3 align-middle',
      '[&:has([role=checkbox])]:pr-0',
      align === 'center' && 'text-center',
      align === 'right' && 'text-right',
      className
    )}
    {...props}
  />
));
TableCell.displayName = 'TableCell';

const TableCaption = React.forwardRef<HTMLTableCaptionElement, React.HTMLAttributes<HTMLTableCaptionElement>>(
  ({ className, ...props }, ref) => (
    <caption ref={ref} className={cn('mt-4 text-sm text-muted-foreground', className)} {...props} />
  )
);
TableCaption.displayName = 'TableCaption';

// Mobile card view wrapper
interface TableCardViewProps {
  children?: React.ReactNode;
  columns: Array<{
    key: string;
    label: string;
    align?: 'left' | 'center' | 'right';
    render?: (row: Record<string, unknown>) => React.ReactNode;
  }>;
  data: Record<string, unknown>[];
  rowKey: string;
}

const TableCardView = React.forwardRef<HTMLDivElement, TableCardViewProps>(
  ({ children, columns, data, rowKey }, ref) => (
    <div ref={ref} className="sm:hidden space-y-3" role="list" aria-label="Data as cards">
      {data.map((row) => (
        <Card key={String(row[rowKey])} className="p-4 card-hover border-border" role="listitem">
          <dl className="space-y-2">
            {columns.map((col) => (
              <div key={col.key} className="flex items-center justify-between gap-2">
                <dt className="text-xs text-muted-foreground font-medium">{col.label}</dt>
                <dd
                  className={cn(
                    'text-sm font-medium text-foreground truncate text-right',
                    col.align === 'right' && 'font-mono tabular-nums',
                    col.align === 'center' && 'text-center'
                  )}
                >
                  {col.render ? col.render(row) : (row[col.key] as React.ReactNode)}
                </dd>
              </div>
            ))}
          </dl>
        </Card>
      ))}
    </div>
  )
);
TableCardView.displayName = 'TableCardView';

export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
};
