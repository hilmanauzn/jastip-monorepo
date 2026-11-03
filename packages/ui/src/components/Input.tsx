'use client';

import * as React from 'react';
import { cn } from '../utils/cn';
import { InputPrimitive } from './ui/input';

export interface InputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  leftElement?: React.ReactNode;
  rightElement?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
}

const sizeClasses = {
  sm: 'h-10 px-3 text-sm',
  md: 'h-12 px-4 text-base',
  lg: 'h-14 px-4 text-lg',
};

const labelSizeClasses = {
  sm: 'text-xs',
  md: 'text-sm',
  lg: 'text-sm',
};

const iconBoxClasses = {
  sm: 'w-10',
  md: 'w-12',
  lg: 'w-12',
};

/** Input — shadcn primitive + label/error/helper/icons wrapper. */
const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      label,
      error,
      helperText,
      id,
      leftIcon,
      rightIcon,
      leftElement,
      rightElement,
      size = 'md',
      required,
      ...props
    },
    ref
  ) => {
    const inputId = id || React.useId();
    const errorId = `${inputId}-error`;
    const helperId = `${inputId}-helper`;
    const hasLeft = !!leftIcon || !!leftElement;
    const hasRight = !!rightIcon || !!rightElement;
    const describedBy =
      [error && errorId, helperText && !error && helperId].filter(Boolean).join(' ') || undefined;

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={inputId}
            className={cn('block font-medium text-foreground mb-1.5', labelSizeClasses[size])}
          >
            {label}
            {required && (
              <span className="text-destructive ml-0.5" aria-hidden="true">
                *
              </span>
            )}
          </label>
        )}
        <div className="relative">
          {hasLeft && (
            <div
              className={cn(
                'absolute inset-y-0 left-0 flex items-center justify-center text-muted-foreground',
                leftElement ? 'pointer-events-auto' : 'pointer-events-none',
                iconBoxClasses[size]
              )}
              aria-hidden={leftElement ? undefined : 'true'}
            >
              {leftElement || leftIcon}
            </div>
          )}
          <InputPrimitive
            id={inputId}
            ref={ref}
            aria-invalid={error ? 'true' : 'false'}
            aria-describedby={describedBy}
            aria-required={required}
            className={cn(
              sizeClasses[size],
              hasLeft && (size === 'sm' ? 'pl-10' : 'pl-12'),
              hasRight && (size === 'sm' ? 'pr-10' : 'pr-12'),
              error && 'border-destructive focus-visible:ring-destructive/20',
              className
            )}
            {...props}
          />
          {hasRight && (
            <div
              className={cn(
                'absolute inset-y-0 right-0 flex items-center justify-center text-muted-foreground',
                rightElement ? 'pointer-events-auto' : 'pointer-events-none',
                iconBoxClasses[size]
              )}
              aria-hidden={rightElement ? undefined : 'true'}
            >
              {rightElement || rightIcon}
            </div>
          )}
        </div>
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
      </div>
    );
  }
);
Input.displayName = 'Input';

export { Input };
