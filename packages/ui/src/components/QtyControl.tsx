'use client';

import * as React from 'react';
import { Minus, Plus } from 'lucide-react';
import { cn } from '../utils/cn';

export interface QtyControlProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  size?: 'md' | 'lg';
  haptic?: boolean;
  label?: string;
  className?: string;
}

const sizeClasses = {
  md: {
    button: 'h-12 w-12',
    input: 'h-12 w-14 text-base',
    icon: 'h-5 w-5',
  },
  lg: {
    button: 'h-14 w-14',
    input: 'h-14 w-16 text-lg',
    icon: 'h-6 w-6',
  },
} as const;

export function QtyControl({
  value,
  onChange,
  min = 1,
  max,
  step = 1,
  disabled = false,
  size = 'md',
  haptic = true,
  label = 'Jumlah',
  className,
}: QtyControlProps) {
  const [draft, setDraft] = React.useState(() => String(value));
  const safeStep = step > 0 ? step : 1;

  React.useEffect(() => {
    setDraft(String(value));
  }, [value]);

  const clamp = React.useCallback(
    (next: number): number => {
      if (next < min) return min;
      if (max !== undefined && next > max) return max;
      return next;
    },
    [min, max]
  );

  const triggerHaptic = () => {
    if (!haptic) return;
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate?.(10);
    }
  };

  const commitDraft = () => {
    const trimmed = draft.trim();

    if (trimmed === '') {
      const next = clamp(min);
      setDraft(String(next));
      if (next !== value) onChange(next);
      return;
    }

    if (!/^-?\d+$/.test(trimmed)) {
      setDraft(String(value));
      return;
    }

    const parsed = Number.parseInt(trimmed, 10);
    const next = clamp(parsed);
    setDraft(String(next));
    if (next !== value) onChange(next);
  };

  const decrease = () => {
    const next = clamp(value - safeStep);
    if (next === value) return;
    triggerHaptic();
    onChange(next);
  };

  const increase = () => {
    const next = clamp(value + safeStep);
    if (next === value) return;
    triggerHaptic();
    onChange(next);
  };

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setDraft(event.target.value.replace(/[^\d]/g, ''));
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      commitDraft();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      setDraft(String(value));
    }
  };

  const decreaseDisabled = disabled || value <= min;
  const increaseDisabled = disabled || (max !== undefined && value >= max);
  const classes = sizeClasses[size];

  return (
    <div
      role="group"
      aria-label={label}
      className={cn('inline-flex items-center gap-1.5', className)}
    >
      <button
        type="button"
        onClick={decrease}
        disabled={decreaseDisabled}
        aria-label="Kurangi jumlah"
        className={cn(
          'inline-flex items-center justify-center rounded-lg border border-border bg-card text-foreground transition-spring duration-200',
          'hover:bg-accent/60 active:scale-95',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
          'disabled:pointer-events-none disabled:opacity-40',
          classes.button
        )}
      >
        <Minus className={classes.icon} aria-hidden="true" />
      </button>
      <input
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        value={draft}
        onChange={handleInputChange}
        onBlur={commitDraft}
        onKeyDown={handleKeyDown}
        onFocus={(event) => event.currentTarget.select()}
        disabled={disabled}
        aria-label={label}
        className={cn(
          'rounded-lg border border-input bg-card text-center font-medium text-foreground tabular-nums transition-spring duration-200',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
          'disabled:cursor-not-allowed disabled:opacity-50',
          classes.input
        )}
      />
      <button
        type="button"
        onClick={increase}
        disabled={increaseDisabled}
        aria-label="Tambah jumlah"
        className={cn(
          'inline-flex items-center justify-center rounded-lg border border-border bg-card text-foreground transition-spring duration-200',
          'hover:bg-accent/60 active:scale-95',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
          'disabled:pointer-events-none disabled:opacity-40',
          classes.button
        )}
      >
        <Plus className={classes.icon} aria-hidden="true" />
      </button>
    </div>
  );
}
