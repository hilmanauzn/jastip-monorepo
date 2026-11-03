'use client';

import * as React from 'react';
import { cn } from '../../utils/cn';

export type InputPrimitiveProps = React.InputHTMLAttributes<HTMLInputElement>;

const InputPrimitive = React.forwardRef<HTMLInputElement, InputPrimitiveProps>(
  ({ className, type, ...props }, ref) => (
    <input
      ref={ref}
      type={type}
      className={cn(
        'flex w-full rounded-md border border-input bg-card text-foreground shadow-warm-sm',
        'placeholder:text-muted-foreground',
        'transition-colors duration-150',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/20 focus-visible:border-ring',
        'disabled:cursor-not-allowed disabled:opacity-50',
        'aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive/20',
        'file:border-0 file:bg-transparent file:text-sm file:font-medium',
        className
      )}
      {...props}
    />
  )
);
InputPrimitive.displayName = 'InputPrimitive';

export { InputPrimitive };
