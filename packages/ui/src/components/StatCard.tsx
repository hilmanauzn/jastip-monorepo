'use client';

import * as React from 'react';
import { cn } from '../utils/cn';

export interface StatCardProps {
  title: string;
  value: string | number;
  change?: string;
  changeType?: 'positive' | 'negative' | 'neutral';
  icon?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
  trendIcon?: React.ReactNode;
  accentColor?: 'primary' | 'success' | 'warning' | 'info' | 'none';
}

export const StatCard = React.forwardRef<HTMLDivElement, StatCardProps>(
  ({
    title,
    value,
    change,
    changeType = 'neutral',
    icon,
    className,
    children,
    trendIcon,
    accentColor = 'none',
    ...props
  }, ref) => {
    const accentClasses = {
      primary: 'border-t-4 border-primary',
      success: 'border-t-4 border-success',
      warning: 'border-t-4 border-warning',
      info: 'border-t-4 border-info',
      none: '',
    };

    return (
      <div
        ref={ref}
        className={cn(
          'rounded-xl bg-card border border-border shadow-warm-sm',
          'transition-spring duration-200',
          'hover:shadow-warm-md hover:-translate-y-0.5',
          'p-6',
          'min-w-0',
          accentClasses[accentColor],
          className
        )}
        {...props}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <p className="text-sm text-muted-foreground truncate">{title}</p>
            <p className="mt-1 text-2xl sm:text-3xl font-bold font-mono tabular-nums text-foreground truncate">
              {value}
            </p>
            {children && <div className="mt-2 min-w-0">{children}</div>}
          </div>
          {icon && (
            <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
              {icon}
            </div>
          )}
        </div>
        {(change || trendIcon) && (
          <div className="mt-4 flex items-center gap-1.5 flex-wrap min-w-0">
            {trendIcon}
            {change && (
              <span
                className={cn(
                  'text-xs font-semibold',
                  changeType === 'positive' && 'text-success',
                  changeType === 'negative' && 'text-destructive',
                  changeType === 'neutral' && 'text-muted-foreground'
                )}
              >
                {change}
              </span>
            )}
            {change && <span className="text-xs text-muted-foreground hidden sm:inline">vs bulan lalu</span>}
            {change && <span className="text-xs text-muted-foreground sm:hidden">vs bln lalu</span>}
          </div>
        )}
      </div>
    );
  }
);

StatCard.displayName = 'StatCard';