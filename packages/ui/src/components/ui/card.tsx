'use client';

import * as React from 'react';
import { cn } from '../../utils/cn';

const CardPrimitive = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        'rounded-xl border border-border bg-card text-card-foreground shadow-warm-sm',
        'transition-spring duration-200',
        className
      )}
      {...props}
    />
  )
);
CardPrimitive.displayName = 'CardPrimitive';

const CardHeaderPrimitive = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('flex flex-col space-y-1.5 p-6', className)} {...props} />
  )
);
CardHeaderPrimitive.displayName = 'CardHeaderPrimitive';

const CardTitlePrimitive = React.forwardRef<HTMLHeadingElement, React.HTMLAttributes<HTMLHeadingElement>>(
  ({ className, ...props }, ref) => (
    <h3
      ref={ref}
      className={cn('text-lg font-semibold leading-tight tracking-tight text-card-foreground', className)}
      {...props}
    />
  )
);
CardTitlePrimitive.displayName = 'CardTitlePrimitive';

const CardDescriptionPrimitive = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLParagraphElement>>(
  ({ className, ...props }, ref) => (
    <p ref={ref} className={cn('text-sm text-muted-foreground', className)} {...props} />
  )
);
CardDescriptionPrimitive.displayName = 'CardDescriptionPrimitive';

const CardContentPrimitive = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => <div ref={ref} className={cn('p-6 pt-0', className)} {...props} />
);
CardContentPrimitive.displayName = 'CardContentPrimitive';

const CardFooterPrimitive = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('flex items-center p-6 pt-0', className)} {...props} />
  )
);
CardFooterPrimitive.displayName = 'CardFooterPrimitive';

export {
  CardPrimitive,
  CardHeaderPrimitive,
  CardTitlePrimitive,
  CardDescriptionPrimitive,
  CardContentPrimitive,
  CardFooterPrimitive,
};
