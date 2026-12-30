'use client';

import * as React from 'react';
import { Check, Circle, Eye, EyeOff, Lock } from 'lucide-react';
import { cn } from '../utils/cn';
import { Input } from './Input';

export interface PasswordInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> {
  label?: string;
  error?: string;
  helperText?: string;
  size?: 'sm' | 'md' | 'lg';
  showStrength?: boolean;
  showRequirements?: boolean;
  requirements?: string[];
}

const DEFAULT_REQUIREMENTS = [
  'Minimal 6 karakter',
  'Huruf besar & kecil',
  'Angka',
  'Simbol',
];

const STRENGTH_LABELS = ['Sangat lemah', 'Lemah', 'Cukup', 'Kuat', 'Sangat kuat'] as const;

interface RequirementChecks {
  length6: boolean;
  caseBoth: boolean;
  digit: boolean;
  symbol: boolean;
}

const STRENGTH_TONES = {
  destructive: { text: 'text-destructive', bar: 'bg-destructive' },
  warning: { text: 'text-warning', bar: 'bg-warning' },
  info: { text: 'text-info', bar: 'bg-info' },
  success: { text: 'text-success', bar: 'bg-success' },
} as const;

function toValueString(input: string | number | readonly string[] | undefined): string {
  if (input == null) return '';
  if (Array.isArray(input)) return input.join(',');
  return String(input);
}

function requirementMet(
  requirement: string,
  checks: RequirementChecks,
  index: number,
  valuePresent: boolean
): boolean {
  const normalized = requirement.toLowerCase();
  if (
    normalized.includes('6') ||
    normalized.includes('karakter') ||
    normalized.includes('panjang') ||
    normalized.includes('length')
  ) {
    return checks.length6;
  }
  if (
    normalized.includes('besar') ||
    normalized.includes('kecil') ||
    normalized.includes('upper') ||
    normalized.includes('lower') ||
    normalized.includes('huruf')
  ) {
    return checks.caseBoth;
  }
  if (
    normalized.includes('angka') ||
    normalized.includes('digit') ||
    normalized.includes('number')
  ) {
    return checks.digit;
  }
  if (
    normalized.includes('simbol') ||
    normalized.includes('symbol') ||
    normalized.includes('khusus')
  ) {
    return checks.symbol;
  }
  const fallback = [checks.length6, checks.caseBoth, checks.digit, checks.symbol];
  return fallback[index] ?? valuePresent;
}

/** PasswordInput — Input dengan tombol tampilkan/sembunyikan, meter kekuatan, dan syarat password. */
export const PasswordInput = React.forwardRef<HTMLInputElement, PasswordInputProps>(
  (
    {
      label,
      error,
      helperText,
      size = 'md',
      showStrength = true,
      showRequirements = true,
      requirements = DEFAULT_REQUIREMENTS,
      value,
      defaultValue,
      onChange,
      disabled = false,
      id,
      ...props
    },
    ref
  ) => {
    const [show, setShow] = React.useState(false);
    const isControlled = value !== undefined;
    const [internalValue, setInternalValue] = React.useState<string>(() =>
      toValueString(defaultValue)
    );

    const currentValue = isControlled ? toValueString(value) : internalValue;
    const hasValue = currentValue.length > 0;

    const hasLower = /[a-z]/.test(currentValue);
    const hasUpper = /[A-Z]/.test(currentValue);
    const hasDigit = /\d/.test(currentValue);
    const hasSymbol = /[^A-Za-z0-9]/.test(currentValue);

    const checks: RequirementChecks = {
      length6: currentValue.length >= 6,
      caseBoth: hasLower && hasUpper,
      digit: hasDigit,
      symbol: hasSymbol,
    };

    const score =
      (currentValue.length >= 8 ? 1 : 0) +
      (checks.caseBoth ? 1 : 0) +
      (checks.digit ? 1 : 0) +
      (checks.symbol ? 1 : 0);

    const tone = score <= 1 ? 'destructive' : score === 2 ? 'warning' : score === 3 ? 'info' : 'success';
    const toneClasses = STRENGTH_TONES[tone];
    const filledSegments = score === 0 ? 1 : score;

    const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
      if (!isControlled) {
        setInternalValue(event.target.value);
      }
      onChange?.(event);
    };

    const toggle = (
      <button
        type="button"
        onClick={() => setShow((previous) => !previous)}
        aria-label={show ? 'Sembunyikan password' : 'Tampilkan password'}
        aria-pressed={show}
        disabled={disabled}
        className={cn(
          'flex items-center justify-center rounded-md text-muted-foreground transition-spring duration-200',
          'hover:bg-accent hover:text-accent-foreground',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
          'disabled:pointer-events-none disabled:opacity-50',
          size === 'sm' ? 'h-10 w-10' : 'h-12 w-12'
        )}
      >
        {show ? (
          <EyeOff className="h-5 w-5" aria-hidden="true" />
        ) : (
          <Eye className="h-5 w-5" aria-hidden="true" />
        )}
      </button>
    );

    return (
      <div className="w-full">
        <Input
          {...props}
          ref={ref}
          id={id}
          type={show ? 'text' : 'password'}
          label={label}
          error={error}
          helperText={helperText}
          size={size}
          disabled={disabled}
          leftIcon={<Lock className="h-4 w-4" aria-hidden="true" />}
          rightElement={toggle}
          value={isControlled ? value : undefined}
          defaultValue={isControlled ? undefined : defaultValue}
          onChange={handleChange}
        />

        {showStrength && hasValue && (
          <div className="mt-2" aria-live="polite" aria-atomic="true">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-muted-foreground">Kekuatan password</span>
              <span className={cn('text-xs font-semibold', toneClasses.text)}>
                {STRENGTH_LABELS[score]}
              </span>
            </div>
            <div className="mt-1.5 flex gap-1.5" aria-hidden="true">
              {[0, 1, 2, 3].map((index) => (
                <span
                  key={index}
                  className={cn(
                    'h-1.5 flex-1 rounded-full transition-spring duration-200',
                    index < filledSegments ? toneClasses.bar : 'bg-muted'
                  )}
                />
              ))}
            </div>
          </div>
        )}

        {showRequirements && (
          <ul className="mt-2 grid gap-1.5 sm:grid-cols-2" aria-label="Syarat password">
            {requirements.map((requirement, index) => {
              const met = requirementMet(requirement, checks, index, hasValue);
              return (
                <li key={`${requirement}-${index}`} className="flex items-start gap-1.5 text-xs">
                  {met ? (
                    <Check
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success"
                      aria-hidden="true"
                    />
                  ) : (
                    <Circle
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                  )}
                  <span className={cn(met ? 'text-success' : 'text-muted-foreground')}>
                    {requirement}
                    <span className="sr-only">
                      {met ? ' (sudah terpenuhi)' : ' (belum terpenuhi)'}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    );
  }
);
PasswordInput.displayName = 'PasswordInput';
