'use client';

import * as React from 'react';
import { motion } from 'framer-motion';
import { cn } from '../utils/cn';
import { Button } from './Button';

export interface PageHeaderProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  breadcrumb?: React.ReactNode;
  className?: string;
}

export function PageHeader({
  title,
  subtitle,
  actions,
  breadcrumb,
  className,
}: PageHeaderProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.34, 1.56, 0.64, 1] }}
      className={cn('flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6 sm:mb-8', className)}
    >
      <div className="flex-1 min-w-0">
        {breadcrumb && (
          <nav className="mb-2 flex items-center gap-1.5 text-sm text-muted-foreground" aria-label="Breadcrumb">
            {breadcrumb}
          </nav>
        )}
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground truncate">{title}</h1>
        {subtitle && (
          <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
        )}
      </div>
      {actions && (
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 w-full sm:w-auto">
          {actions}
        </div>
      )}
    </motion.div>
  );
}

export interface BreadcrumbItem {
  label: string;
  href?: string;
  current?: boolean;
}

export function Breadcrumb({ items, separator = '/' }: { items: BreadcrumbItem[]; separator?: string }) {
  return (
    <ol className="flex items-center gap-1.5" aria-label="Breadcrumb">
      {items.map((item, index) => (
        <li key={item.label} className="flex items-center gap-1.5">
          {index > 0 && (
            <span className="text-muted-foreground" aria-hidden="true">{separator}</span>
          )}
          {item.href && !item.current ? (
            <a
              href={item.href}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              {item.label}
            </a>
          ) : (
            <span
              className={cn(
                'text-sm',
                item.current ? 'font-medium text-foreground' : 'text-muted-foreground'
              )}
              aria-current={item.current ? 'page' : undefined}
            >
              {item.label}
            </span>
          )}
        </li>
      ))}
    </ol>
  );
}