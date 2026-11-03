'use client';

import * as React from 'react';
import { cn } from '../utils/cn';
import { formatCurrency } from '../utils/cn';

interface ChartDataPoint {
  date: string;
  value: number;
  label?: string;
}

interface SalesChartProps {
  data: ChartDataPoint[];
  height?: number;
  showGrid?: boolean;
  color?: string;
  className?: string;
}

export function SalesChart({
  data,
  height = 200,
  showGrid = true,
  color = 'currentColor',
  className,
}: SalesChartProps) {
  if (!data || data.length === 0) return null;

  const values = data.map((d) => d.value);
  const maxValue = Math.max(...values);
  const minValue = Math.min(...values);
  const range = maxValue - minValue || 1;
  const width = 100;
  const chartHeight = height - 40;
  const padding = { top: 20, right: 20, bottom: 20, left: 20 };
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = chartHeight - padding.top - padding.bottom;

  const points = data.map((d, i) => {
    const x = padding.left + (i / (data.length - 1)) * plotWidth;
    const y = padding.top + plotHeight - ((d.value - minValue) / range) * plotHeight;
    return `${x},${y}`;
  }).join(' ');

  const areaPath = `M${padding.left},${padding.top + plotHeight} L${points} L${padding.left + plotWidth},${padding.top + plotHeight} Z`;

  const gridLines = showGrid
    ? [0.25, 0.5, 0.75].map((ratio) => {
        const y = padding.top + plotHeight - ratio * plotHeight;
        return (
          <line
            key={ratio}
            x1={padding.left}
            y1={y}
            x2={padding.left + plotWidth}
            y2={y}
            stroke="currentColor"
            strokeOpacity={0.1}
            strokeWidth={1}
          />
        );
      })
    : null;

  const firstLabel = data[0].label || data[0].date;
  const lastLabel = data[data.length - 1].label || data[data.length - 1].date;

  return (
    <div className={cn('w-full h-full', className)}>
      <svg
        width={width}
        height={chartHeight}
        viewBox={`0 0 ${width} ${chartHeight}`}
        className="w-full h-full"
        role="img"
        aria-label="Sales trend chart"
        style={{ color }}
      >
        <defs>
          <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="currentColor" stopOpacity={0.3} />
            <stop offset="100%" stopColor="currentColor" stopOpacity={0} />
          </linearGradient>
        </defs>

        {gridLines}

        <path d={areaPath} fill="url(#chartGradient)" />
        <path
          d={`M${points}`}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {data.map((d, i) => {
          const x = padding.left + (i / (data.length - 1)) * plotWidth;
          const y = padding.top + plotHeight - ((d.value - minValue) / range) * plotHeight;
          return (
            <circle
              key={i}
              cx={x}
              cy={y}
              r={3}
              fill="currentColor"
              className="transition-all duration-200 hover:r-4 hover:stroke-white hover:stroke-2"
            />
          );
        })}
      </svg>

      <div className="flex justify-between mt-2 text-xs text-muted-foreground">
        <span>{firstLabel}</span>
        <span>{lastLabel}</span>
      </div>

      <div className="flex justify-between mt-1 text-xs font-medium text-foreground">
        <span>{formatCurrency(maxValue)}</span>
        <span>{formatCurrency(minValue)}</span>
      </div>
    </div>
  );
}

interface MiniChartProps {
  data: number[];
  height?: number;
  color?: string;
  className?: string;
}

export function MiniChart({ data, height = 60, color = 'text-primary', className }: MiniChartProps) {
  if (!data || data.length === 0) return null;

  const maxValue = Math.max(...data);
  const minValue = Math.min(...data);
  const range = maxValue - minValue || 1;
  const width = 100;
  const chartHeight = height - 10;
  const padding = { top: 5, right: 5, bottom: 5, left: 5 };
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = chartHeight - padding.top - padding.bottom;

  const points = data.map((d, i) => {
    const x = padding.left + (i / (data.length - 1)) * plotWidth;
    const y = padding.top + plotHeight - ((d - minValue) / range) * plotHeight;
    return `${x},${y}`;
  }).join(' ');

  return (
    <div className={cn('w-full h-full', className)}>
      <svg
        width={width}
        height={chartHeight}
        viewBox={`0 0 ${width} ${chartHeight}`}
        className={cn('w-full h-full', color)}
        style={{ color }}
      >
        <path
          d={`M${points}`}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

interface BarChartProps {
  data: Array<{ label: string; value: number; color?: string }>;
  height?: number;
  className?: string;
}

export function BarChart({ data, height = 200, className }: BarChartProps) {
  if (!data || data.length === 0) return null;

  const maxValue = Math.max(...data.map((d) => d.value));
  const barWidth = 100 / data.length * 0.6;
  const gap = 100 / data.length * 0.4;

  return (
    <div className={cn('w-full h-full flex items-end justify-center gap-2', className)} style={{ height }}>
      {data.map((d, i) => {
        const barHeight = maxValue > 0 ? (d.value / maxValue) * (height - 40) : 0;
        return (
          <div
            key={i}
            className="flex flex-col items-center w-full"
            style={{ width: `${barWidth}%`, flexShrink: 0 }}
          >
            <div
              className={cn(
                'rounded-t transition-all duration-500 ease-out bg-current',
                d.color || 'bg-primary'
              )}
              style={{ height: `${barHeight}px`, width: '100%' }}
              role="img"
              aria-label={`${d.label}: ${formatCurrency(d.value)}`}
            />
            <span className="mt-2 text-xs text-muted-foreground text-center truncate w-[60px]">
              {d.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}