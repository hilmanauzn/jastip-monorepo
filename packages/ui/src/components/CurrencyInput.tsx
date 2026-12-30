'use client';

import * as React from 'react';
import { X } from 'lucide-react';
import { cn } from '../utils/cn';
import { Input } from './Input';

export interface CurrencyInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type' | 'size'> {
  value?: number | null;
  onChange?: (value: number | null) => void;
  label?: string;
  error?: string;
  helperText?: string;
  size?: 'sm' | 'md' | 'lg';
  /** Prefix mata uang di kiri input. Default: 'Rp'. */
  prefix?: string;
  /** Tampilkan tombol hapus saat ada nilai. Default: true. */
  allowClear?: boolean;
}

function formatRawValue(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '';
  return String(Math.trunc(value));
}

function formatLocalizedValue(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '';
  return new Intl.NumberFormat('id-ID').format(Math.trunc(value));
}

function parseDigits(raw: string): number | null {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return null;
  const parsed = Number.parseInt(digits, 10);
  return Number.isFinite(parsed) ? parsed : null;
}

/** CurrencyInput — input nominal rupiah dengan prefix, format ribuan saat blur, dan tombol hapus. */
export const CurrencyInput = React.forwardRef<HTMLInputElement, CurrencyInputProps>(
  (
    {
      value = null,
      onChange,
      label,
      error,
      helperText,
      size = 'md',
      prefix = 'Rp',
      allowClear = true,
      className,
      disabled,
      readOnly,
      onFocus,
      onBlur,
      id,
      'aria-label': ariaLabel,
      ...props
    },
    ref
  ) => {
    const [display, setDisplay] = React.useState<string>(() => formatLocalizedValue(value));
    const [isFocused, setIsFocused] = React.useState(false);
    const lastEmittedRef = React.useRef<number | null | undefined>(undefined);
    const prevValueRef = React.useRef<number | null>(value);

    React.useEffect(() => {
      if (value === prevValueRef.current) return;
      prevValueRef.current = value;
      // Nilai yang sama dengan hasil ketikan kita sendiri sudah tampil di input.
      if (value === lastEmittedRef.current) return;
      setDisplay(isFocused ? formatRawValue(value) : formatLocalizedValue(value));
    }, [value, isFocused]);

    const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
      const digits = event.target.value.replace(/\D/g, '');
      const parsed = parseDigits(digits);
      lastEmittedRef.current = parsed;
      setDisplay(digits);
      onChange?.(parsed);
    };

    const handleFocus = (event: React.FocusEvent<HTMLInputElement>) => {
      setIsFocused(true);
      setDisplay((prev) => prev.replace(/\D/g, ''));
      onFocus?.(event);
    };

    const handleBlur = (event: React.FocusEvent<HTMLInputElement>) => {
      setIsFocused(false);
      const parsed = parseDigits(display);
      setDisplay(parsed === null ? '' : formatLocalizedValue(parsed));
      onBlur?.(event);
    };

    const handleClear = (event: React.MouseEvent<HTMLButtonElement>) => {
      event.preventDefault();
      event.stopPropagation();
      lastEmittedRef.current = null;
      setDisplay('');
      onChange?.(null);
    };

    const hasValue = display.length > 0 || (value !== null && value !== undefined);
    const showClear = allowClear && hasValue && !disabled && !readOnly;

    const prefixElement = prefix ? (
      <span
        aria-hidden="true"
        className={cn(
          'font-medium text-muted-foreground',
          size === 'sm' ? 'text-xs' : 'text-sm'
        )}
      >
        {prefix}
      </span>
    ) : undefined;

    const clearButton = showClear ? (
      <button
        type="button"
        aria-label="Hapus nominal"
        onClick={handleClear}
        onMouseDown={(event) => event.preventDefault()}
        className={cn(
          'flex items-center justify-center rounded-md text-muted-foreground transition-colors',
          'hover:bg-accent hover:text-accent-foreground',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
          size === 'sm' ? 'h-10 w-10' : 'h-12 w-12'
        )}
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    ) : undefined;

    return (
      <Input
        ref={ref}
        id={id}
        type="text"
        inputMode="numeric"
        label={label}
        error={error}
        helperText={helperText}
        size={size}
        disabled={disabled}
        readOnly={readOnly}
        value={display}
        onChange={handleChange}
        onFocus={handleFocus}
        onBlur={handleBlur}
        leftElement={prefixElement}
        rightElement={clearButton}
        aria-label={ariaLabel ?? label ?? 'Nominal'}
        className={cn('font-mono tabular-nums', className)}
        {...props}
      />
    );
  }
);
CurrencyInput.displayName = 'CurrencyInput';
