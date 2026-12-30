'use client';

import * as React from 'react';
import { cn } from '../utils/cn';

export interface DateRange {
  /** Tanggal mulai dalam format YYYY-MM-DD, atau string kosong. */
  start: string;
  /** Tanggal akhir dalam format YYYY-MM-DD, atau string kosong. */
  end: string;
}

export interface DateRangePickerProps {
  value: DateRange;
  onChange: (range: DateRange) => void;
  presets?: { label: string; days: number }[];
  label?: string;
  helperText?: string;
  error?: string;
  disabled?: boolean;
  className?: string;
}

const DEFAULT_PRESETS: { label: string; days: number }[] = [
  { label: '7 hari', days: 7 },
  { label: '30 hari', days: 30 },
  { label: '90 hari', days: 90 },
];

/** Format tanggal lokal (bukan UTC) menjadi YYYY-MM-DD. */
function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Rentang preset yang berakhir hari ini (waktu lokal), inklusif sejumlah `days` hari. */
function getPresetRange(days: number): DateRange {
  const end = new Date();
  const start = new Date(end.getFullYear(), end.getMonth(), end.getDate());
  start.setDate(start.getDate() - Math.max(days - 1, 0));
  return {
    start: formatLocalDate(start),
    end: formatLocalDate(end),
  };
}

/** DateRangePicker — pilih rentang tanggal lewat preset pill atau dua input tanggal native. */
export function DateRangePicker({
  value,
  onChange,
  presets = DEFAULT_PRESETS,
  label,
  helperText,
  error,
  disabled = false,
  className,
}: DateRangePickerProps) {
  const baseId = React.useId();
  const startId = `${baseId}-start`;
  const endId = `${baseId}-end`;
  const errorId = `${baseId}-error`;
  const helperId = `${baseId}-helper`;

  const orderError =
    value.start && value.end && value.start > value.end
      ? 'Tanggal akhir harus setelah tanggal mulai'
      : undefined;
  const shownError = orderError ?? error;
  const describedBy = shownError ? errorId : helperText ? helperId : undefined;

  const handleStartChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    onChange({ ...value, start: event.target.value });
  };

  const handleEndChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    onChange({ ...value, end: event.target.value });
  };

  const dateInputClass = cn(
    'h-12 w-full rounded-md border border-input bg-card px-4 text-base text-foreground shadow-warm-sm transition-colors',
    'focus-visible:outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20',
    'disabled:cursor-not-allowed disabled:opacity-50',
    'aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive/20',
    shownError && 'border-destructive'
  );

  return (
    <div className={cn('w-full', className)}>
      <fieldset
        className="m-0 min-w-0 border-0 p-0"
        aria-label={label ? undefined : 'Pilih rentang tanggal'}
      >
        {label && (
          <legend className="mb-1.5 block p-0 text-sm font-medium text-foreground">{label}</legend>
        )}

        {presets.length > 0 && (
          <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Pilihan periode cepat">
            {presets.map((preset) => {
              const presetRange = getPresetRange(preset.days);
              const active =
                value.start === presetRange.start && value.end === presetRange.end;
              return (
                <button
                  key={`${preset.label}-${preset.days}`}
                  type="button"
                  disabled={disabled}
                  aria-pressed={active}
                  onClick={() => onChange(getPresetRange(preset.days))}
                  className={cn(
                    'inline-flex h-12 items-center justify-center rounded-full border px-5 text-sm font-medium transition-spring duration-150',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                    'disabled:cursor-not-allowed disabled:opacity-50',
                    active
                      ? 'border-primary bg-primary text-primary-foreground shadow-warm-sm'
                      : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:bg-accent hover:text-accent-foreground'
                  )}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor={startId}
              className="mb-1.5 block text-sm font-medium text-foreground"
            >
              Dari tanggal
            </label>
            <input
              id={startId}
              type="date"
              value={value.start}
              onChange={handleStartChange}
              disabled={disabled}
              aria-invalid={shownError ? 'true' : undefined}
              aria-describedby={describedBy}
              className={dateInputClass}
            />
          </div>

          <div>
            <label
              htmlFor={endId}
              className="mb-1.5 block text-sm font-medium text-foreground"
            >
              Sampai tanggal
            </label>
            <input
              id={endId}
              type="date"
              value={value.end}
              onChange={handleEndChange}
              disabled={disabled}
              aria-invalid={shownError ? 'true' : undefined}
              aria-describedby={describedBy}
              className={dateInputClass}
            />
          </div>
        </div>
      </fieldset>

      {shownError && (
        <p id={errorId} className="mt-1.5 text-sm text-destructive" role="alert" aria-live="polite">
          {shownError}
        </p>
      )}
      {helperText && !shownError && (
        <p id={helperId} className="mt-1.5 text-sm text-muted-foreground">
          {helperText}
        </p>
      )}
    </div>
  );
}
