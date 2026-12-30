'use client';

import * as React from 'react';
import { AlertTriangle, Plus, Trash2, TrendingUp } from 'lucide-react';
import { cn } from '../utils/cn';
import { Button } from './Button';

export interface JastipTier {
  id: string;
  minQty: number;
  maxQty: number | null;
  fee: number;
}

export interface TierEditorProps {
  value: JastipTier[];
  onChange: (tiers: JastipTier[]) => void;
  disabled?: boolean;
  label?: string;
  helperText?: string;
  error?: string;
  className?: string;
}

interface TierRowErrors {
  minQty?: string;
  maxQty?: string;
  fee?: string;
  overlap?: string;
}

const fieldLabelClass = 'mb-1 block text-xs font-medium text-muted-foreground';
const fieldErrorClass = 'mt-1 text-xs text-destructive';

function validateTier(tier: JastipTier, previous: JastipTier | undefined): TierRowErrors {
  const errors: TierRowErrors = {};

  if (!Number.isFinite(tier.minQty) || tier.minQty < 1) {
    errors.minQty = 'Minimal 1 item.';
  }

  if (
    tier.maxQty !== null &&
    (!Number.isFinite(tier.maxQty) || tier.maxQty <= tier.minQty)
  ) {
    errors.maxQty = 'Harus lebih besar dari minimal.';
  }

  if (!Number.isFinite(tier.fee) || tier.fee < 0) {
    errors.fee = 'Biaya tidak boleh negatif.';
  }

  if (previous && (previous.maxQty === null || previous.maxQty >= tier.minQty)) {
    errors.overlap = 'Rentang tumpang tindih dengan tier sebelumnya.';
  }

  return errors;
}

function parseNumberInput(raw: string): number {
  if (raw.trim() === '') return 0;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function TierEditor({
  value,
  onChange,
  disabled = false,
  label = 'Tier biaya',
  helperText,
  error,
  className,
}: TierEditorProps) {
  const baseId = React.useId();
  const labelId = `${baseId}-label`;
  const helperId = `${baseId}-helper`;
  const errorId = `${baseId}-error`;
  const nextIdRef = React.useRef(0);

  const updateTier = (index: number, patch: Partial<JastipTier>) => {
    onChange(value.map((tier, i) => (i === index ? { ...tier, ...patch } : tier)));
  };

  const removeTier = (index: number) => {
    onChange(value.filter((_, i) => i !== index));
  };

  const handleAdd = () => {
    const last = value[value.length - 1];
    const nextMinQty = last
      ? last.maxQty !== null
        ? last.maxQty + 1
        : last.minQty + 1
      : 1;
    const nextTier: JastipTier = {
      id: `tier-${Date.now()}-${nextIdRef.current++}`,
      minQty: nextMinQty,
      maxQty: null,
      fee: last ? last.fee : 0,
    };
    onChange([...value, nextTier]);
  };

  return (
    <div role="group" aria-labelledby={labelId} className={cn('w-full', className)}>
      <p id={labelId} className="mb-1 block text-sm font-medium text-foreground">
        {label}
      </p>
      {helperText && !error && (
        <p id={helperId} className="mb-3 text-sm text-muted-foreground">
          {helperText}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="mb-3 text-sm text-destructive">
          {error}
        </p>
      )}

      {value.length === 0 ? (
        <div className="flex flex-col items-center gap-1.5 rounded-xl border border-dashed border-border bg-muted/40 px-4 py-8 text-center">
          <TrendingUp className="h-8 w-8 text-muted-foreground" aria-hidden="true" />
          <p className="text-sm font-medium text-foreground">Belum ada tier biaya</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            Tambahkan tier untuk mengatur biaya jastip bertingkat sesuai jumlah item.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {value.map((tier, index) => {
            const errors = validateTier(tier, index > 0 ? value[index - 1] : undefined);
            const minId = `${baseId}-${index}-min`;
            const minErrorId = `${minId}-error`;
            const maxId = `${baseId}-${index}-max`;
            const maxErrorId = `${maxId}-error`;
            const feeId = `${baseId}-${index}-fee`;
            const feeErrorId = `${feeId}-error`;
            const overlapId = `${baseId}-${index}-overlap`;

            const minDescribedBy = errors.minQty ? minErrorId : undefined;
            const maxDescribedBy = errors.maxQty ? maxErrorId : undefined;
            const feeDescribedBy = errors.fee ? feeErrorId : undefined;

            return (
              <div
                key={tier.id}
                className="rounded-xl border border-border bg-card p-3 shadow-warm-sm sm:p-4"
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.2fr)_auto] sm:items-start">
                  <div>
                    <label htmlFor={minId} className={fieldLabelClass}>
                      Minimal (item)
                    </label>
                    <input
                      id={minId}
                      type="number"
                      inputMode="numeric"
                      min={1}
                      step={1}
                      value={tier.minQty === 0 ? '' : tier.minQty}
                      onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                        updateTier(index, { minQty: parseNumberInput(event.target.value) })
                      }
                      placeholder="1"
                      disabled={disabled}
                      aria-invalid={errors.minQty ? 'true' : 'false'}
                      aria-describedby={minDescribedBy}
                      className={cn(
                        'h-12 w-full rounded-md border border-input bg-card px-3 text-sm font-mono tabular-nums text-foreground shadow-warm-sm placeholder:text-muted-foreground',
                        'transition-spring duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                        'disabled:cursor-not-allowed disabled:opacity-50',
                        errors.minQty && 'border-destructive'
                      )}
                    />
                    {errors.minQty && (
                      <p id={minErrorId} className={fieldErrorClass}>
                        {errors.minQty}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor={maxId} className={fieldLabelClass}>
                      Maksimal (item)
                    </label>
                    <input
                      id={maxId}
                      type="number"
                      inputMode="numeric"
                      min={1}
                      step={1}
                      value={tier.maxQty === null ? '' : tier.maxQty}
                      onChange={(event: React.ChangeEvent<HTMLInputElement>) => {
                        const raw = event.target.value;
                        updateTier(index, {
                          maxQty: raw.trim() === '' ? null : parseNumberInput(raw),
                        });
                      }}
                      placeholder="Tanpa batas"
                      disabled={disabled}
                      aria-invalid={errors.maxQty ? 'true' : 'false'}
                      aria-describedby={maxDescribedBy}
                      className={cn(
                        'h-12 w-full rounded-md border border-input bg-card px-3 text-sm font-mono tabular-nums text-foreground shadow-warm-sm placeholder:font-sans placeholder:text-muted-foreground',
                        'transition-spring duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                        'disabled:cursor-not-allowed disabled:opacity-50',
                        errors.maxQty && 'border-destructive'
                      )}
                    />
                    {errors.maxQty && (
                      <p id={maxErrorId} className={fieldErrorClass}>
                        {errors.maxQty}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor={feeId} className={fieldLabelClass}>
                      Biaya jastip
                    </label>
                    <div className="relative">
                      <span
                        className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-sm text-muted-foreground"
                        aria-hidden="true"
                      >
                        Rp
                      </span>
                      <input
                        id={feeId}
                        type="number"
                        inputMode="numeric"
                        min={0}
                        step={500}
                        value={tier.fee === 0 ? '' : tier.fee}
                        onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                          updateTier(index, { fee: parseNumberInput(event.target.value) })
                        }
                        placeholder="0"
                        disabled={disabled}
                        aria-invalid={errors.fee ? 'true' : 'false'}
                        aria-describedby={feeDescribedBy}
                        className={cn(
                          'h-12 w-full rounded-md border border-input bg-card pl-10 pr-3 text-sm font-mono tabular-nums text-foreground shadow-warm-sm placeholder:text-muted-foreground',
                          'transition-spring duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                          'disabled:cursor-not-allowed disabled:opacity-50',
                          errors.fee && 'border-destructive'
                        )}
                      />
                    </div>
                    {errors.fee && (
                      <p id={feeErrorId} className={fieldErrorClass}>
                        {errors.fee}
                      </p>
                    )}
                  </div>

                  <div className="flex sm:pt-5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-lg"
                      onClick={() => removeTier(index)}
                      disabled={disabled}
                      aria-label={`Hapus tier ${index + 1}`}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-5 w-5" aria-hidden="true" />
                    </Button>
                  </div>
                </div>

                {errors.overlap && (
                  <p
                    id={overlapId}
                    role="status"
                    className="mt-2 flex items-start gap-1.5 text-sm text-warning"
                  >
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{errors.overlap}</span>
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Button
        type="button"
        variant="outline"
        size="xl"
        onClick={handleAdd}
        disabled={disabled}
        className="mt-3"
      >
        <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
        Tambah tier
      </Button>
    </div>
  );
}
