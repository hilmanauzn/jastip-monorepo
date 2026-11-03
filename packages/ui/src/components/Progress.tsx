'use client';

import * as React from 'react';
import { cn } from '../utils/cn';
import { Separator as SeparatorPrimitive } from './ui/separator';

interface ProgressProps {
  value: number;
  max?: number;
  className?: string;
  color?: 'primary' | 'success' | 'warning' | 'error' | 'emerald' | 'blue';
  showLabel?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const progressColors = {
  primary: 'bg-primary',
  success: 'bg-success',
  warning: 'bg-warning',
  error: 'bg-destructive',
  emerald: 'bg-success',
  blue: 'bg-info',
};

const progressSizes = {
  sm: 'h-1.5',
  md: 'h-2',
  lg: 'h-3',
};

export function Progress({
  value,
  max = 100,
  className,
  color = 'primary',
  showLabel = false,
  size = 'md',
}: ProgressProps) {
  const percentage = Math.min(Math.max((value / max) * 100, 0), 100);

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      {showLabel && (
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-muted-foreground">Progress</span>
          <span className="text-xs font-medium text-foreground">{percentage.toFixed(0)}%</span>
        </div>
      )}
      <div
        role="progressbar"
        aria-valuenow={Math.round(percentage)}
        aria-valuemin={0}
        aria-valuemax={100}
        className={cn('overflow-hidden rounded-full bg-muted', progressSizes[size], className)}
      >
        <div
          className={cn('h-full transition-all duration-500 ease-out', progressColors[color])}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}

interface SeparatorProps {
  orientation?: 'horizontal' | 'vertical';
  className?: string;
}

export function Separator({ orientation = 'horizontal', className }: SeparatorProps) {
  return <SeparatorPrimitive orientation={orientation} className={className} />;
}

interface DividerProps {
  orientation?: 'horizontal' | 'vertical';
  className?: string;
}

export function Divider({ orientation = 'horizontal', className }: DividerProps) {
  return (
    <div
      className={cn(
        'relative flex w-full items-center border-border my-4',
        orientation === 'horizontal' ? 'h-px border-t' : 'w-px border-l h-full',
        className
      )}
    />
  );
}
