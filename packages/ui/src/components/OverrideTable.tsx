'use client';

import * as React from 'react';
import { Store } from 'lucide-react';
import { cn } from '../utils/cn';
import { Badge } from './Badge';
import { Button } from './Button';

export interface OverrideRow {
  restaurantId: string;
  restaurantName: string;
  defaultFee: number;
  overrideFee: number | null;
}

export interface OverrideTableProps {
  rows: OverrideRow[];
  onChange: (restaurantId: string, fee: number | null) => void;
  disabled?: boolean;
  className?: string;
}

const rupiahFormatter = new Intl.NumberFormat('id-ID');

function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `Rp ${rupiahFormatter.format(safe)}`;
}

export function OverrideTable({
  rows,
  onChange,
  disabled = false,
  className,
}: OverrideTableProps) {
  const baseId = React.useId();

  if (rows.length === 0) {
    return (
      <div
        className={cn(
          'rounded-xl border border-dashed border-border bg-muted/40 px-4 py-8 text-center',
          className
        )}
      >
        <Store className="mx-auto h-8 w-8 text-muted-foreground" aria-hidden="true" />
        <p className="mt-2 text-sm font-medium text-foreground">Belum ada restoran</p>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Tambahkan restoran terlebih dahulu untuk mengatur biaya override.
        </p>
      </div>
    );
  }

  return (
    <div className={cn('grid gap-3 md:grid-cols-2', className)}>
      {rows.map((row, index) => {
        const inputId = `${baseId}-${index}`;
        const defaultId = `${inputId}-default`;
        const effectiveId = `${inputId}-effective`;
        const hasOverride = row.overrideFee != null;
        const effectiveFee = row.overrideFee !== null ? row.overrideFee : row.defaultFee;

        const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
          const raw = event.target.value;
          if (raw.trim() === '') {
            onChange(row.restaurantId, null);
            return;
          }
          const parsed = Number(raw);
          if (!Number.isFinite(parsed)) return;
          onChange(row.restaurantId, Math.max(0, Math.round(parsed)));
        };

        return (
          <article
            key={row.restaurantId}
            className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-warm-sm transition-spring duration-200 hover:shadow-warm-md"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="truncate font-semibold tracking-tight text-foreground">
                  {row.restaurantName}
                </h3>
                <p id={defaultId} className="mt-0.5 text-sm text-muted-foreground">
                  Biaya default{' '}
                  <span className="font-mono tabular-nums">{formatRupiah(row.defaultFee)}</span>
                </p>
              </div>
              {hasOverride && (
                <Badge variant="primary-subtle" size="sm" className="shrink-0">
                  Override
                </Badge>
              )}
            </div>

            <div>
              <label
                htmlFor={inputId}
                className="mb-1 block text-sm font-medium text-foreground"
              >
                Biaya override
              </label>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <span
                    className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-sm text-muted-foreground"
                    aria-hidden="true"
                  >
                    Rp
                  </span>
                  <input
                    id={inputId}
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step={1000}
                    value={row.overrideFee ?? ''}
                    onChange={handleInputChange}
                    placeholder="Pakai default"
                    disabled={disabled}
                    aria-describedby={`${defaultId} ${effectiveId}`}
                    className={cn(
                      'h-12 w-full rounded-md border border-input bg-card pl-10 pr-3 text-sm font-mono tabular-nums text-foreground shadow-warm-sm placeholder:font-sans placeholder:text-muted-foreground',
                      'transition-spring duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                      'disabled:cursor-not-allowed disabled:opacity-50'
                    )}
                  />
                </div>
                {hasOverride && (
                  <Button
                    type="button"
                    variant="outline"
                    size="xl"
                    onClick={() => onChange(row.restaurantId, null)}
                    disabled={disabled}
                    aria-label={`Pakai biaya default untuk ${row.restaurantName}`}
                    className="shrink-0"
                  >
                    Pakai default
                  </Button>
                )}
              </div>
            </div>

            <p
              id={effectiveId}
              className="flex items-center justify-between gap-2 rounded-lg bg-primary/5 px-3 py-2 text-sm text-foreground"
            >
              <span>Biaya berlaku</span>
              <span className="font-mono font-semibold tabular-nums text-primary">
                {formatRupiah(effectiveFee)}
              </span>
            </p>
          </article>
        );
      })}
    </div>
  );
}
