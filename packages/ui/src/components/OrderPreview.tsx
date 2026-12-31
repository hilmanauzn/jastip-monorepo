'use client';

import * as React from 'react';
import { ChevronDown, Receipt, Store } from 'lucide-react';
import { cn } from '../utils/cn';
import { Badge } from './Badge';

export interface OrderPreviewItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  includeJastip?: boolean;
}

export interface OrderPreviewGroup {
  restaurantId: string;
  restaurantName: string;
  items: OrderPreviewItem[];
  calculatedFee?: number;
  overrideFee?: number | null;
  finalFee?: number;
  taxServicePercent?: number;
  taxChargePercent?: number;
}

export interface OrderPreviewProps {
  groups: OrderPreviewGroup[];
  ongkir?: number;
  title?: string;
  defaultExpanded?: boolean;
  className?: string;
}

function formatRupiah(amount: number): string {
  return `Rp ${new Intl.NumberFormat('id-ID').format(Math.round(amount))}`;
}

interface GroupTotals {
  subtotal: number;
  quantity: number;
  fee: number;
  isOverride: boolean;
  taxService: number;
  taxCharge: number;
}

function calculateGroupTotals(group: OrderPreviewGroup): GroupTotals {
  const subtotal = group.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const quantity = group.items.reduce((sum, item) => sum + item.quantity, 0);
  const fee =
    group.finalFee !== undefined
      ? group.finalFee
      : group.overrideFee != null
        ? group.overrideFee
        : (group.calculatedFee ?? 0);
  const taxService = Math.round((subtotal * (group.taxServicePercent ?? 0)) / 100);
  const taxCharge = Math.round((subtotal * (group.taxChargePercent ?? 0)) / 100);

  return {
    subtotal,
    quantity,
    fee,
    isOverride: group.overrideFee != null,
    taxService,
    taxCharge,
  };
}

function SummaryRow({
  label,
  value,
  emphasis = false,
}: {
  label: string;
  value: string;
  emphasis?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt
        className={cn(
          emphasis ? 'text-base font-bold text-foreground' : 'text-muted-foreground'
        )}
      >
        {label}
      </dt>
      <dd
        className={cn(
          'tabular-nums',
          emphasis ? 'text-base font-bold text-foreground' : 'text-foreground'
        )}
      >
        {value}
      </dd>
    </div>
  );
}

export function OrderPreview({
  groups,
  ongkir = 0,
  title = 'Ringkasan Pesanan',
  defaultExpanded = true,
  className,
}: OrderPreviewProps) {
  const baseId = React.useId();
  const [toggled, setToggled] = React.useState<Record<string, boolean>>({});

  const visibleGroups = React.useMemo(
    () => groups.filter((group) => group.items.length > 0),
    [groups]
  );

  const groupTotals = React.useMemo(
    () =>
      visibleGroups.map((group) => ({
        group,
        totals: calculateGroupTotals(group),
      })),
    [visibleGroups]
  );

  const summary = React.useMemo(() => {
    return groupTotals.reduce(
      (acc, { totals }) => ({
        subtotal: acc.subtotal + totals.subtotal,
        totalFee: acc.totalFee + totals.fee,
        totalTaxService: acc.totalTaxService + totals.taxService,
        totalTaxCharge: acc.totalTaxCharge + totals.taxCharge,
      }),
      { subtotal: 0, totalFee: 0, totalTaxService: 0, totalTaxCharge: 0 }
    );
  }, [groupTotals]);

  const grandTotal =
    summary.subtotal + summary.totalFee + summary.totalTaxService + summary.totalTaxCharge + ongkir;

  const isEmpty = groupTotals.length === 0;

  return (
    <section
      aria-label={title || 'Ringkasan Pesanan'}
      className={cn('flex flex-col gap-3', className)}
    >
      {title && <h2 className="text-lg font-semibold text-foreground">{title}</h2>}

      {isEmpty ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-card px-6 py-10 text-center shadow-warm-sm">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <Receipt className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="mt-3 text-sm font-semibold text-foreground">
            Belum ada item pesanan
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Pilih menu untuk mulai menyusun ringkasan pesanan.
          </p>
        </div>
      ) : (
        <>
          {groupTotals.map(({ group, totals }) => {
            const expanded = toggled[group.restaurantId] ?? defaultExpanded;
            const triggerId = `${baseId}-trigger-${group.restaurantId}`;
            const panelId = `${baseId}-panel-${group.restaurantId}`;

            return (
              <div
                key={group.restaurantId}
                className="overflow-hidden rounded-xl border border-border bg-card shadow-warm-sm"
              >
                <button
                  type="button"
                  id={triggerId}
                  aria-expanded={expanded}
                  aria-controls={panelId}
                  onClick={() =>
                    setToggled((prev) => ({
                      ...prev,
                      [group.restaurantId]: !expanded,
                    }))
                  }
                  className="flex min-h-[48px] w-full items-center gap-3 px-4 py-3 text-left transition-spring duration-200 hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent/60 text-accent-foreground">
                    <Store className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-foreground">
                      {group.restaurantName}
                    </span>
                    <span className="block text-sm text-muted-foreground">
                      {totals.quantity} item
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    <span className="text-sm font-semibold tabular-nums text-foreground">
                      {formatRupiah(totals.subtotal)}
                    </span>
                    <ChevronDown
                      aria-hidden="true"
                      className={cn(
                        'h-5 w-5 text-muted-foreground transition-spring duration-200',
                        expanded && 'rotate-180'
                      )}
                    />
                  </span>
                </button>

                {expanded && (
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={triggerId}
                    className="border-t border-border px-4 pb-4 pt-3"
                  >
                    <ul className="space-y-2.5">
                      {group.items.map((item) => (
                        <li
                          key={item.id}
                          className="flex items-start justify-between gap-3 text-sm"
                        >
                          <div className="min-w-0">
                            <p className="text-foreground">
                              <span className="tabular-nums">{item.quantity}×</span>{' '}
                              <span className="font-medium">{item.name}</span>
                              {item.includeJastip && (
                                <Badge
                                  variant="warning-subtle"
                                  size="xs"
                                  className="ml-2 align-middle"
                                >
                                  Jastip
                                </Badge>
                              )}
                            </p>
                            <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                              {formatRupiah(item.price)} / item
                            </p>
                          </div>
                          <span className="shrink-0 font-medium tabular-nums text-foreground">
                            {formatRupiah(item.price * item.quantity)}
                          </span>
                        </li>
                      ))}
                    </ul>

                    {(totals.fee > 0 || totals.isOverride || totals.taxService > 0 || totals.taxCharge > 0) && (
                      <dl className="mt-3 space-y-1.5 border-t border-border/70 pt-3 text-sm">
                        {(totals.fee > 0 || totals.isOverride) && (
                          <div className="flex items-center justify-between gap-3 rounded-md bg-warning/10 px-2.5 py-1.5 text-warning">
                            <dt className="flex items-center gap-2 font-medium">
                              <span>Biaya Jastip</span>
                              {totals.isOverride && (
                                <Badge variant="warning-subtle" size="xs">
                                  Override
                                </Badge>
                              )}
                            </dt>
                            <dd className="font-semibold tabular-nums">
                              {formatRupiah(totals.fee)}
                            </dd>
                          </div>
                        )}
                        {totals.taxService > 0 && (
                          <div className="flex items-center justify-between gap-3">
                            <dt className="text-muted-foreground">
                              Pajak Layanan ({group.taxServicePercent ?? 0}%)
                            </dt>
                            <dd className="tabular-nums text-foreground">
                              {formatRupiah(totals.taxService)}
                            </dd>
                          </div>
                        )}
                        {totals.taxCharge > 0 && (
                          <div className="flex items-center justify-between gap-3">
                            <dt className="text-muted-foreground">
                              Biaya Lain ({group.taxChargePercent ?? 0}%)
                            </dt>
                            <dd className="tabular-nums text-foreground">
                              {formatRupiah(totals.taxCharge)}
                            </dd>
                          </div>
                        )}
                      </dl>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          <div className="rounded-xl border border-border bg-card p-4 shadow-warm-sm">
            <dl className="space-y-2 text-sm">
              <SummaryRow label="Subtotal" value={formatRupiah(summary.subtotal)} />
              <SummaryRow label="Total Jastip" value={formatRupiah(summary.totalFee)} />
              <SummaryRow label="Pajak Layanan" value={formatRupiah(summary.totalTaxService)} />
              <SummaryRow label="Biaya Lain" value={formatRupiah(summary.totalTaxCharge)} />
              <SummaryRow label="Ongkir" value={formatRupiah(ongkir)} />
              <div className="mt-2 border-t border-border pt-3">
                <SummaryRow label="Grand Total" value={formatRupiah(grandTotal)} emphasis />
              </div>
            </dl>
          </div>
        </>
      )}
    </section>
  );
}
