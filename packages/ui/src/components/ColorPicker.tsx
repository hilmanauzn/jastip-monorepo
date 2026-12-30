'use client';

import * as React from 'react';
import { Check, Copy } from 'lucide-react';
import { cn } from '../utils/cn';
import { Button } from './Button';
import { Input } from './Input';

export interface ColorPreset {
  name: string;
  hex: string;
}

export interface ColorPickerProps {
  value: string;
  onChange: (hex: string) => void;
  label?: string;
  helperText?: string;
  error?: string;
  presets?: ColorPreset[];
  disabled?: boolean;
  className?: string;
}

export const DEFAULT_COLOR_PRESETS: ColorPreset[] = [
  { name: 'Teal', hex: '#0d9488' },
  { name: 'Teal gelap', hex: '#0f766e' },
  { name: 'Oranye', hex: '#f97316' },
  { name: 'Krem', hex: '#fefcf7' },
  { name: 'Slate', hex: '#0f172a' },
  { name: 'Hijau', hex: '#15803d' },
  { name: 'Kuning', hex: '#b45309' },
  { name: 'Merah', hex: '#dc2626' },
];

/** Normalisasi input hex (#RGB atau #RRGGBB) menjadi #rrggbb huruf kecil. */
export function normalizeHexColor(input: string): string | null {
  const trimmed = input.trim();
  const match = /^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.exec(trimmed);
  if (!match) return null;
  let digits = match[1].toLowerCase();
  if (digits.length === 3) {
    digits = digits
      .split('')
      .map((char) => char + char)
      .join('');
  }
  return `#${digits}`;
}

const HEX_ERROR = 'Format warna harus #RRGGBB, contoh #0d9488.';

/** ColorPicker — pilihan warna preset, input hex, preview, dan tombol salin. */
export function ColorPicker({
  value,
  onChange,
  label,
  helperText,
  error,
  presets = DEFAULT_COLOR_PRESETS,
  disabled = false,
  className,
}: ColorPickerProps) {
  const labelId = React.useId();
  const inputId = React.useId();
  const [hexInput, setHexInput] = React.useState(value);
  const [touched, setTouched] = React.useState(false);
  const [copied, setCopied] = React.useState(false);
  const [copyError, setCopyError] = React.useState<string | undefined>(undefined);
  const copyTimerRef = React.useRef<number | undefined>(undefined);

  // Sinkronkan input saat nilai dari luar berubah.
  React.useEffect(() => {
    setHexInput(value);
  }, [value]);

  React.useEffect(() => () => clearTimeout(copyTimerRef.current), []);

  const normalizedValue = normalizeHexColor(value);
  const normalizedInput = normalizeHexColor(hexInput);
  const isValidInput = normalizedInput !== null;
  const rawDigits = hexInput.trim().replace(/^#/, '');
  const showInvalid = !isValidInput && (touched || rawDigits.length >= 6);
  const displayError = error ?? (showInvalid ? HEX_ERROR : undefined);
  const previewColor = normalizedValue ?? value;

  const handleHexChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const raw = event.target.value;
    setHexInput(raw);
    setTouched(false);
    const match = /^#?([0-9a-fA-F]{6})$/.exec(raw.trim());
    if (match) {
      const normalized = `#${match[1].toLowerCase()}`;
      if (normalized !== normalizeHexColor(value)) {
        onChange(normalized);
      }
    }
  };

  const handleHexBlur = () => {
    setTouched(true);
    const normalized = normalizeHexColor(hexInput);
    if (normalized) {
      setHexInput(normalized);
      if (normalized !== normalizeHexColor(value)) {
        onChange(normalized);
      }
    }
  };

  const handleSelectPreset = (preset: ColorPreset) => {
    const normalized = normalizeHexColor(preset.hex);
    if (!normalized) return;
    setHexInput(normalized);
    setTouched(false);
    onChange(normalized);
  };

  const handleCopy = async () => {
    setCopyError(undefined);
    try {
      if (typeof navigator === 'undefined' || !navigator.clipboard) {
        throw new Error('Clipboard tidak tersedia');
      }
      await navigator.clipboard.writeText(value);
      setCopied(true);
      clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => {
        setCopied(false);
        copyTimerRef.current = undefined;
      }, 2000);
    } catch {
      setCopyError('Gagal menyalin warna. Salin kodenya manual ya.');
    }
  };

  return (
    <div
      role="group"
      aria-labelledby={label ? labelId : undefined}
      aria-disabled={disabled || undefined}
      className={cn('w-full space-y-3', disabled && 'opacity-60', className)}
    >
      {label && (
        <p id={labelId} className="text-sm font-medium text-foreground">
          {label}
        </p>
      )}

      <div className="flex items-end gap-3">
        <div
          className="h-12 w-12 shrink-0 rounded-xl border border-border shadow-warm-sm"
          style={{ backgroundColor: previewColor }}
          role="img"
          aria-label={`Pratinjau warna ${normalizedValue ?? value}`}
        />
        <div className="min-w-0 flex-1">
          <Input
            id={inputId}
            value={hexInput}
            onChange={handleHexChange}
            onBlur={handleHexBlur}
            disabled={disabled}
            error={displayError}
            helperText={helperText}
            aria-label="Kode warna hex"
            placeholder="#0d9488"
            autoComplete="off"
            spellCheck={false}
            maxLength={7}
            className="font-mono"
          />
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={handleCopy}
          disabled={disabled}
          className="min-h-[48px] shrink-0"
          aria-label={copied ? 'Warna tersalin' : `Salin kode warna ${value}`}
        >
          {copied ? (
            <Check className="h-4 w-4 text-success" aria-hidden="true" />
          ) : (
            <Copy className="h-4 w-4" aria-hidden="true" />
          )}
          <span className="ml-2" aria-live="polite">
            {copied ? 'Tersalin' : 'Salin'}
          </span>
        </Button>
      </div>

      {copyError && (
        <p role="alert" aria-live="polite" className="text-sm text-destructive">
          {copyError}
        </p>
      )}

      <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
        {presets.map((preset) => {
          const normalizedPreset = normalizeHexColor(preset.hex) ?? preset.hex;
          const isSelected = normalizedValue === normalizedPreset;
          return (
            <button
              key={`${preset.name}-${preset.hex}`}
              type="button"
              aria-label={`${preset.name} ${preset.hex}`}
              aria-pressed={isSelected}
              disabled={disabled}
              onClick={() => handleSelectPreset(preset)}
              className={cn(
                'flex min-h-[48px] min-w-[48px] flex-col items-center gap-1 rounded-lg p-1 transition-spring duration-200',
                'hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                'disabled:cursor-not-allowed'
              )}
            >
              <span
                className={cn(
                  'h-9 w-9 rounded-full border border-border shadow-warm-sm transition-shadow',
                  isSelected && 'ring-2 ring-primary ring-offset-2 ring-offset-card'
                )}
                style={{ backgroundColor: normalizedPreset }}
              />
              <span
                className={cn(
                  'max-w-full truncate text-[11px] leading-tight text-muted-foreground',
                  isSelected && 'font-medium text-primary'
                )}
              >
                {preset.name}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
