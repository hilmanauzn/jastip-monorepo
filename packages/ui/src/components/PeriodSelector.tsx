'use client';

import * as React from 'react';
import { cn } from '../utils/cn';

export interface PeriodOption {
  value: string;
  label: string;
  description?: string;
}

export interface PeriodSelectorProps {
  options: PeriodOption[];
  value: string;
  onChange: (value: string) => void;
  label?: string;
  size?: 'sm' | 'md';
  disabled?: boolean;
  className?: string;
}

/** PeriodSelector — segmented pill control untuk memilih satu periode dari beberapa opsi. */
export function PeriodSelector({
  options,
  value,
  onChange,
  label,
  size = 'md',
  disabled = false,
  className,
}: PeriodSelectorProps) {
  const labelId = React.useId();
  const buttonRefs = React.useRef<(HTMLButtonElement | null)[]>([]);

  const activeIndex = options.findIndex((option) => option.value === value);
  const focusableIndex = activeIndex >= 0 ? activeIndex : 0;

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (disabled || options.length === 0) return;

    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = (index + 1) % options.length;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex = (index - 1 + options.length) % options.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = options.length - 1;
    }

    if (nextIndex === null) return;
    event.preventDefault();
    const nextOption = options[nextIndex];
    if (!nextOption) return;
    onChange(nextOption.value);
    buttonRefs.current[nextIndex]?.focus();
  };

  return (
    <div className={cn('w-full', className)}>
      {label && (
        <span id={labelId} className="mb-1.5 block text-sm font-medium text-foreground">
          {label}
        </span>
      )}

      <div
        role="radiogroup"
        aria-labelledby={label ? labelId : undefined}
        aria-label={label ? undefined : 'Pilih periode'}
        className={cn(
          'flex w-full gap-1 overflow-x-auto rounded-full border border-border bg-muted p-1 shadow-warm-sm'
        )}
      >
        {options.map((option, index) => {
          const active = option.value === value;
          return (
            <button
              key={option.value}
              ref={(element) => {
                buttonRefs.current[index] = element;
              }}
              type="button"
              role="radio"
              aria-checked={active}
              tabIndex={disabled ? -1 : focusableIndex === index ? 0 : -1}
              disabled={disabled}
              onClick={() => {
                if (!disabled) onChange(option.value);
              }}
              onKeyDown={(event) => handleKeyDown(event, index)}
              className={cn(
                'inline-flex shrink-0 items-center justify-center rounded-full px-4 text-left transition-spring duration-150',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                'disabled:cursor-not-allowed disabled:opacity-50',
                size === 'sm' ? 'min-h-[40px] py-1.5 text-sm' : 'min-h-[48px] py-2 text-base',
                active
                  ? 'bg-primary text-primary-foreground shadow-warm-sm'
                  : 'bg-transparent text-muted-foreground hover:bg-accent hover:text-accent-foreground'
              )}
            >
              <span className="flex flex-col items-start">
                <span className="font-medium leading-snug">{option.label}</span>
                {option.description && (
                  <span
                    className={cn(
                      'text-xs leading-snug',
                      active ? 'text-primary-foreground/80' : 'text-muted-foreground'
                    )}
                  >
                    {option.description}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
