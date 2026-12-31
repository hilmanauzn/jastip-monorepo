'use client';

import * as React from 'react';
import { X } from 'lucide-react';
import { cn } from '../utils/cn';

export interface TagsInputProps {
  value: string[];
  onChange: (tags: string[]) => void;
  label?: string;
  placeholder?: string;
  helperText?: string;
  error?: string;
  maxTags?: number;
  suggestions?: string[];
  validate?: (tag: string) => string | undefined;
  disabled?: boolean;
  id?: string;
  className?: string;
}

/** TagsInput — input multi-tag berbentuk pill, bisa dihapus, dengan validasi dan saran. */
export function TagsInput({
  value,
  onChange,
  label,
  placeholder = 'Ketik lalu tekan Enter',
  helperText,
  error,
  maxTags,
  suggestions,
  validate,
  disabled = false,
  id,
  className,
}: TagsInputProps) {
  const generatedId = React.useId();
  const inputId = id ?? generatedId;
  const errorId = `${inputId}-error`;
  const helperId = `${inputId}-helper`;
  const messageId = `${inputId}-message`;

  const inputRef = React.useRef<HTMLInputElement>(null);
  const [input, setInput] = React.useState('');
  const [message, setMessage] = React.useState<string | undefined>(undefined);

  const describedBy =
    [error ? errorId : null, !error && helperText ? helperId : null, message ? messageId : null]
      .filter(Boolean)
      .join(' ') || undefined;

  const addTag = (raw: string) => {
    if (disabled) return;
    const tag = raw.trim();
    if (!tag) return;
    if (maxTags !== undefined && value.length >= maxTags) {
      setMessage(`Maksimal ${maxTags} tag`);
      return;
    }
    if (value.includes(tag)) {
      setMessage(`Tag "${tag}" sudah ditambahkan`);
      return;
    }
    if (validate) {
      const validationMessage = validate(tag);
      if (validationMessage) {
        setMessage(validationMessage);
        return;
      }
    }
    onChange([...value, tag]);
    setInput('');
    setMessage(undefined);
  };

  const removeTag = (tag: string) => {
    if (disabled) return;
    onChange(value.filter((item) => item !== tag));
    setMessage(undefined);
  };

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setInput(event.target.value);
    if (message) setMessage(undefined);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (disabled) return;
    if (event.nativeEvent.isComposing) return;

    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      addTag(input);
      return;
    }

    if (event.key === 'Backspace' && input === '' && value.length > 0) {
      event.preventDefault();
      const lastTag = value[value.length - 1];
      if (lastTag !== undefined) removeTag(lastTag);
    }
  };

  const showMessage = Boolean(message);

  return (
    <div className={cn('w-full', className)}>
      {label && (
        <label
          htmlFor={inputId}
          className="mb-1.5 block text-sm font-medium text-foreground"
        >
          {label}
        </label>
      )}

      <div
        onClick={() => inputRef.current?.focus()}
        className={cn(
          'flex min-h-[48px] w-full flex-wrap items-center gap-2 rounded-md border border-input bg-card px-3 py-1.5 shadow-warm-sm',
          'transition-colors focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20',
          error && 'border-destructive focus-within:ring-destructive/20',
          disabled && 'cursor-not-allowed opacity-50'
        )}
      >
        {value.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 rounded-full bg-accent px-3 py-1 text-sm font-medium text-accent-foreground"
          >
            <span className="max-w-[12rem] truncate">{tag}</span>
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                removeTag(tag);
              }}
              disabled={disabled}
              aria-label={`Hapus tag ${tag}`}
              className={cn(
                'inline-flex h-6 w-6 items-center justify-center rounded-full text-muted-foreground transition-colors',
                'hover:bg-background hover:text-foreground',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                'disabled:cursor-not-allowed disabled:opacity-50'
              )}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </span>
        ))}

        <input
          ref={inputRef}
          id={inputId}
          type="text"
          value={input}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          placeholder={placeholder}
          aria-label={label ? undefined : 'Tambah tag'}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy}
          className={cn(
            'h-12 min-w-[8rem] flex-1 border-0 bg-transparent px-1 text-base text-foreground',
            'placeholder:text-muted-foreground',
            'focus-visible:outline-none focus-visible:ring-0 focus-visible:ring-offset-0',
            'disabled:cursor-not-allowed'
          )}
        />
      </div>

      {suggestions && suggestions.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground">Saran:</span>
          {suggestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              disabled={disabled}
              onClick={() => addTag(suggestion)}
              aria-label={`Tambah tag ${suggestion}`}
              className={cn(
                'inline-flex min-h-[32px] items-center rounded-full border border-border bg-background px-3 text-sm text-foreground transition-colors',
                'hover:bg-accent hover:text-accent-foreground',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                'disabled:cursor-not-allowed disabled:opacity-50'
              )}
            >
              + {suggestion}
            </button>
          ))}
        </div>
      )}

      {error && (
        <p id={errorId} className="mt-1.5 text-sm text-destructive" role="alert" aria-live="polite">
          {error}
        </p>
      )}
      {helperText && !error && (
        <p id={helperId} className="mt-1.5 text-sm text-muted-foreground">
          {helperText}
        </p>
      )}
      <p
        id={messageId}
        role="status"
        aria-live="polite"
        className={cn(showMessage ? 'mt-1.5 text-sm text-warning' : 'sr-only')}
      >
        {message ?? ''}
      </p>
    </div>
  );
}
