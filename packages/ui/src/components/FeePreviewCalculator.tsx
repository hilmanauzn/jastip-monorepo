'use client';

import * as React from 'react';
import { CheckCircle2, Receipt } from 'lucide-react';
import { cn } from '../utils/cn';
import { Badge } from './Badge';
import type { JastipRuleType } from './RuleTypeSelector';

export interface FeePreviewRule {
  type: JastipRuleType;
  fee?: number | null;
  multiple?: number | null;
  minOrderQty?: number | null;
}

export interface FeePreviewCalculatorProps {
  subtotal: number;
  qtyIncludeJastip?: number;
  rule?: FeePreviewRule | null;
  overrideFee?: number | null;
  taxServicePercent?: number;
  taxChargePercent?: number;
  ongkir?: number;
  title?: string;
  saved?: boolean;
  className?: string;
}

const rupiahFormatter = new Intl.NumberFormat('id-ID');

function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `Rp ${rupiahFormatter.format(safe)}`;
}

function describeRule(rule: FeePreviewRule): string {
  switch (rule.type) {
    case 'PER_UNIT':
      return 'Per unit';
    case 'PER_MULTIPLE': {
      const multiple = rule.multiple && rule.multiple > 0 ? rule.multiple : 1;
      return `Per kelipatan ${multiple} item`;
    }
    case 'PER_ORDER':
      return 'Per pesanan';
    case 'TIERED':
      return 'Bertingkat';
    default:
      return 'Aturan jastip';
  }
}

export function FeePreviewCalculator({
  subtotal,
  qtyIncludeJastip = 1,
  rule,
  overrideFee,
  taxServicePercent = 0,
  taxChargePercent = 0,
  ongkir = 0,
  title = 'Rincian Biaya',
  saved = false,
  className,
}: FeePreviewCalculatorProps) {
  const headingId = React.useId();

  const safeSubtotal = Number.isFinite(subtotal) ? Math.max(0, subtotal) : 0;
  const qty = Number.isFinite(qtyIncludeJastip) ? Math.max(0, qtyIncludeJastip) : 0;
  const safeOngkir = Number.isFinite(ongkir) ? Math.max(0, ongkir) : 0;
  const servicePercent = Number.isFinite(taxServicePercent) ? taxServicePercent : 0;
  const chargePercent = Number.isFinite(taxChargePercent) ? taxChargePercent : 0;

  let calculatedFee = 0;
  let minOrderQty = 1;
  if (rule) {
    const fee = rule.fee ?? 0;
    const multiple = rule.multiple && rule.multiple > 0 ? rule.multiple : 1;
    minOrderQty = rule.minOrderQty ?? 1;

    if (qty >= minOrderQty) {
      switch (rule.type) {
        case 'PER_UNIT':
          calculatedFee = qty * fee;
          break;
        case 'PER_MULTIPLE':
          calculatedFee = Math.ceil(qty / multiple) * fee;
          break;
        case 'PER_ORDER':
          calculatedFee = fee;
          break;
        case 'TIERED':
          calculatedFee = qty * fee;
          break;
        default:
          calculatedFee = 0;
      }
    }
  }
  calculatedFee = Math.round(calculatedFee);

  const hasOverride = overrideFee != null && Number.isFinite(overrideFee);
  const effectiveFee =
    overrideFee != null && Number.isFinite(overrideFee)
      ? Math.round(overrideFee)
      : calculatedFee;
  const delta = effectiveFee - calculatedFee;

  const taxServiceAmount = Math.round((safeSubtotal * servicePercent) / 100);
  const taxChargeAmount = Math.round((safeSubtotal * chargePercent) / 100);
  const grandTotal = safeSubtotal + effectiveFee + taxServiceAmount + taxChargeAmount + safeOngkir;

  const belowMinimum = !!rule && qty < minOrderQty;

  return (
    <section
      aria-labelledby={headingId}
      className={cn(
        'w-full rounded-xl border border-border bg-card p-4 text-card-foreground shadow-warm-sm sm:p-6',
        className
      )}
    >
      <div className="flex items-center gap-2.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Receipt className="h-5 w-5" aria-hidden="true" />
        </span>
        <h2 id={headingId} className="text-base font-semibold tracking-tight text-foreground">
          {title}
        </h2>
      </div>

      <dl className="mt-4 space-y-3 text-sm">
        <div className="flex items-center justify-between gap-4">
          <dt className="text-muted-foreground">Subtotal</dt>
          <dd className="font-mono tabular-nums text-foreground">{formatRupiah(safeSubtotal)}</dd>
        </div>

        <div className="flex items-start justify-between gap-4">
          <dt className="min-w-0">
            <span className="flex flex-wrap items-center gap-2">
              <span className="text-muted-foreground">Biaya Jastip</span>
              {hasOverride && (
                <Badge variant="primary-subtle" size="xs">
                  Override
                </Badge>
              )}
            </span>
            {rule && (
              <span className="mt-0.5 block text-xs text-muted-foreground">
                {describeRule(rule)}
              </span>
            )}
            {belowMinimum && (
              <span className="mt-0.5 block text-xs text-muted-foreground">
                Belum mencapai minimal {minOrderQty} item, biaya jastip Rp 0.
              </span>
            )}
            {!rule && !hasOverride && (
              <span className="mt-0.5 block text-xs text-muted-foreground">
                Belum ada aturan jastip yang berlaku.
              </span>
            )}
            {hasOverride && delta !== 0 && (
              <span
                className={cn(
                  'mt-0.5 block text-xs font-medium',
                  delta < 0 ? 'text-success' : 'text-warning'
                )}
              >
                {delta < 0
                  ? `Hemat ${formatRupiah(-delta)}`
                  : `Tambahan ${formatRupiah(delta)}`}
              </span>
            )}
          </dt>
          <dd className="shrink-0 text-right">
            {hasOverride && calculatedFee !== effectiveFee && (
              <span className="block font-mono text-xs tabular-nums text-muted-foreground line-through">
                {formatRupiah(calculatedFee)}
              </span>
            )}
            <span className="font-mono font-semibold tabular-nums text-foreground">
              {formatRupiah(effectiveFee)}
            </span>
          </dd>
        </div>

        <div className="flex items-center justify-between gap-4">
          <dt className="text-muted-foreground">
            Pajak layanan{servicePercent > 0 ? ` (${servicePercent}%)` : ''}
          </dt>
          <dd className="font-mono tabular-nums text-foreground">
            {formatRupiah(taxServiceAmount)}
          </dd>
        </div>

        <div className="flex items-center justify-between gap-4">
          <dt className="text-muted-foreground">
            Biaya antar{chargePercent > 0 ? ` (${chargePercent}%)` : ''}
          </dt>
          <dd className="font-mono tabular-nums text-foreground">
            {formatRupiah(taxChargeAmount)}
          </dd>
        </div>

        <div className="flex items-center justify-between gap-4">
          <dt className="text-muted-foreground">Ongkir</dt>
          <dd className="font-mono tabular-nums text-foreground">{formatRupiah(safeOngkir)}</dd>
        </div>
      </dl>

      <div className="mt-4 flex items-center justify-between gap-4 border-t border-border pt-4">
        <span className="text-base font-semibold tracking-tight text-foreground">Grand Total</span>
        <span className="font-mono text-lg font-bold tabular-nums text-foreground">
          {formatRupiah(grandTotal)}
        </span>
      </div>

      {saved && (
        <div
          role="status"
          aria-live="polite"
          className="mt-3 flex items-center gap-2 rounded-lg border border-success/20 bg-success/10 px-3 py-2 text-sm text-success"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          Rincian biaya sudah tersimpan.
        </div>
      )}
    </section>
  );
}
