'use client';

import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../utils/cn';

const badgeVariants = cva(
  [
    'inline-flex items-center rounded-full font-semibold',
    'transition-spring duration-200',
    'focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
  ].join(' '),
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary/90 shadow-warm-sm px-2.5 py-0.5',
        secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80 px-2.5 py-0.5',
        destructive: 'bg-destructive text-destructive-foreground hover:bg-destructive/90 shadow-warm-sm px-2.5 py-0.5',
        outline: 'border border-input bg-transparent text-foreground hover:bg-accent hover:border-ring px-2.5 py-0.5',
        success: 'bg-success text-success-foreground hover:bg-success/90 shadow-warm-sm px-2.5 py-0.5',
        warning: 'bg-warning text-warning-foreground hover:bg-warning/90 shadow-warm-sm px-2.5 py-0.5',
        info: 'bg-info text-info-foreground hover:bg-info/90 shadow-warm-sm px-2.5 py-0.5',
        // Subtle variants for status badges (tint + dark text)
        'success-subtle': 'bg-success/10 text-success border border-success/20 px-2.5 py-0.5',
        'warning-subtle': 'bg-warning/10 text-warning border border-warning/20 px-2.5 py-0.5',
        'error-subtle': 'bg-destructive/10 text-destructive border border-destructive/20 px-2.5 py-0.5',
        'info-subtle': 'bg-info/10 text-info border border-info/20 px-2.5 py-0.5',
        'primary-subtle': 'bg-primary/10 text-primary border border-primary/20 px-2.5 py-0.5',
        // Neutral for secondary info
        neutral: 'bg-muted text-muted-foreground hover:bg-accent hover:text-accent-foreground px-2.5 py-0.5',
        text: 'bg-transparent text-muted-foreground px-0',
        dropdown: 'bg-card text-foreground border border-border shadow-warm-sm px-2.5 py-0.5',
      },
      size: {
        xs: 'px-2 py-0.5 text-[10px] leading-none',
        sm: 'px-2.5 py-0.5 text-xs leading-none',
        md: 'px-3 py-1 text-sm leading-none',
        lg: 'px-4 py-1.5 text-base leading-none',
      },
      new: {
        true: 'relative after:absolute after:top-0 after:right-0 after:w-2 after:h-2 after:rounded-full after:bg-primary after:ring-2 after:ring-card animate-pulse',
        false: '',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'sm',
      new: false,
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, size, new: isNew, children, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant, size, new: isNew }), className)} {...props}>
      {children}
    </span>
  );
}

Badge.displayName = 'Badge';

export { Badge, badgeVariants };
