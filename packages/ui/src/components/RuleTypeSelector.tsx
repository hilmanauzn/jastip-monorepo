'use client';

import * as React from 'react';
import { Check, Layers, Package, ShoppingBag, TrendingUp } from 'lucide-react';
import { cn } from '../utils/cn';

export type JastipRuleType = 'PER_UNIT' | 'PER_MULTIPLE' | 'PER_ORDER' | 'TIERED';

export interface RuleTypeOption {
  value: JastipRuleType;
  title: string;
  description: string;
  icon?: React.ReactNode;
}

export interface RuleTypeSelectorProps {
  value: JastipRuleType;
  onChange: (value: JastipRuleType) => void;
  options?: RuleTypeOption[];
  label?: string;
  error?: string;
  disabled?: boolean;
  className?: string;
}

const DEFAULT_OPTIONS: RuleTypeOption[] = [
  {
    value: 'PER_UNIT',
    title: 'Per unit',
    description: 'Biaya jastip untuk setiap item yang dititipkan.',
    icon: <Package className="h-5 w-5" aria-hidden="true" />,
  },
  {
    value: 'PER_MULTIPLE',
    title: 'Per kelipatan',
    description: 'Setiap kelipatan N item dihitung satu biaya jastip.',
    icon: <Layers className="h-5 w-5" aria-hidden="true" />,
  },
  {
    value: 'PER_ORDER',
    title: 'Per pesanan',
    description: 'Satu biaya jastip untuk seluruh pesanan.',
    icon: <ShoppingBag className="h-5 w-5" aria-hidden="true" />,
  },
  {
    value: 'TIERED',
    title: 'Bertingkat',
    description: 'Biaya menyesuaikan jumlah item yang dititipkan.',
    icon: <TrendingUp className="h-5 w-5" aria-hidden="true" />,
  },
];

export function RuleTypeSelector({
  value,
  onChange,
  options = DEFAULT_OPTIONS,
  label = 'Jenis aturan jastip',
  error,
  disabled = false,
  className,
}: RuleTypeSelectorProps) {
  const baseId = React.useId();
  const labelId = `${baseId}-label`;
  const errorId = `${baseId}-error`;
  const optionRefs = React.useRef<Array<HTMLButtonElement | null>>([]);

  const hasSelection = options.some((option) => option.value === value);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (disabled || options.length === 0) return;

    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = (index + 1) % options.length;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex = (index - 1 + options.length) % options.length;
    }

    if (nextIndex === null) return;

    event.preventDefault();
    const nextOption = options[nextIndex];
    if (!nextOption) return;
    onChange(nextOption.value);
    optionRefs.current[nextIndex]?.focus();
  };

  return (
    <div className={cn('w-full', className)}>
      <p id={labelId} className="mb-2 block text-sm font-medium text-foreground">
        {label}
      </p>
      <div
        role="radiogroup"
        aria-labelledby={labelId}
        aria-describedby={error ? errorId : undefined}
        className="grid gap-3 sm:grid-cols-2"
      >
        {options.map((option, index) => {
          const selected = option.value === value;
          const tabbable = selected || (!hasSelection && index === 0);

          return (
            <button
              key={option.value}
              ref={(node) => {
                optionRefs.current[index] = node;
              }}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={disabled}
              tabIndex={tabbable ? 0 : -1}
              onClick={() => onChange(option.value)}
              onKeyDown={(event) => handleKeyDown(event, index)}
              className={cn(
                'group flex min-h-[48px] w-full items-start gap-3 rounded-xl border border-border bg-card p-4 text-left',
                'transition-spring duration-200',
                'hover:-translate-y-0.5 hover:shadow-warm-md',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                'disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:shadow-none',
                selected && 'border-primary bg-primary/5 ring-2 ring-primary/20'
              )}
            >
              {option.icon && (
                <span
                  className={cn(
                    'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition-spring duration-200',
                    selected
                      ? 'bg-primary/10 text-primary'
                      : 'bg-muted text-muted-foreground group-hover:text-foreground'
                  )}
                >
                  {option.icon}
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block text-base font-semibold tracking-tight text-foreground">
                  {option.title}
                </span>
                <span className="mt-0.5 block text-sm leading-relaxed text-muted-foreground">
                  {option.description}
                </span>
              </span>
              <span
                aria-hidden="true"
                className={cn(
                  'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-spring duration-200',
                  selected
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-input bg-card'
                )}
              >
                {selected && <Check className="h-3 w-3" strokeWidth={3} />}
              </span>
            </button>
          );
        })}
      </div>
      {error && (
        <p id={errorId} role="alert" className="mt-2 text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

