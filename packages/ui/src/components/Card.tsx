'use client';

import * as React from 'react';
import { cn } from '../utils/cn';
import {
  CardPrimitive,
  CardHeaderPrimitive,
  CardTitlePrimitive,
  CardDescriptionPrimitive,
  CardContentPrimitive,
  CardFooterPrimitive,
} from './ui/card';

const Card = CardPrimitive;
const CardHeader = CardHeaderPrimitive;
const CardTitle = CardTitlePrimitive;
const CardDescription = CardDescriptionPrimitive;
const CardContent = CardContentPrimitive;
const CardFooter = CardFooterPrimitive;

// Interactive card with hover lift
const InteractiveCard = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & { asChild?: boolean }
>(({ className, children, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      'rounded-xl border border-border bg-card text-card-foreground shadow-warm-sm',
      'transition-spring duration-200',
      'hover:shadow-warm-md hover:-translate-y-0.5',
      'cursor-pointer',
      className
    )}
    {...props}
  >
    {children}
  </div>
));
InteractiveCard.displayName = 'InteractiveCard';

export { Card, CardHeader, CardFooter, CardTitle, CardDescription, CardContent, InteractiveCard };
