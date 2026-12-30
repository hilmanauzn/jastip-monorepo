'use client';

import * as React from 'react';
import { cn } from '../utils/cn';

export interface CategoryTab {
  id: string;
  label: string;
  count?: number;
}

export interface CategoryTabsProps {
  categories: CategoryTab[];
  value: string;
  onChange: (id: string) => void;
  showCounts?: boolean;
  className?: string;
}

export function CategoryTabs({
  categories,
  value,
  onChange,
  showCounts = true,
  className,
}: CategoryTabsProps) {
  const tabRefs = React.useRef<Record<string, HTMLButtonElement | null>>({});

  React.useEffect(() => {
    const activeTab = tabRefs.current[value];
    if (activeTab && typeof activeTab.scrollIntoView === 'function') {
      activeTab.scrollIntoView({ inline: 'center', block: 'nearest' });
    }
  }, [value]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex: number | null = null;

    switch (event.key) {
      case 'ArrowRight':
        nextIndex = (index + 1) % categories.length;
        break;
      case 'ArrowLeft':
        nextIndex = (index - 1 + categories.length) % categories.length;
        break;
      case 'Home':
        nextIndex = 0;
        break;
      case 'End':
        nextIndex = categories.length - 1;
        break;
      default:
        break;
    }

    if (nextIndex === null) return;
    const nextCategory = categories[nextIndex];
    if (!nextCategory) return;

    event.preventDefault();
    onChange(nextCategory.id);
    tabRefs.current[nextCategory.id]?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label="Kategori menu"
      className={cn(
        'flex snap-x gap-2 overflow-x-auto pb-1 scrollbar-friendly [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
        className
      )}
    >
      {categories.map((category, index) => {
        const selected = category.id === value;
        const hasCount = showCounts && typeof category.count === 'number';

        return (
          <button
            key={category.id}
            ref={(node) => {
              tabRefs.current[category.id] = node;
            }}
            type="button"
            role="tab"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(category.id)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={cn(
              'inline-flex min-h-[48px] shrink-0 snap-start items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-spring duration-200',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
              selected
                ? 'border-transparent bg-primary text-primary-foreground shadow-warm-sm'
                : 'border-border bg-card text-foreground hover:bg-accent/40 active:scale-[0.98]'
            )}
          >
            <span className="whitespace-nowrap">{category.label}</span>
            {hasCount && (
              <span
                className={cn(
                  'inline-flex h-6 min-w-[24px] items-center justify-center rounded-full px-1.5 text-xs font-semibold tabular-nums',
                  selected
                    ? 'bg-primary-foreground/20 text-primary-foreground'
                    : 'bg-muted text-muted-foreground'
                )}
              >
                {category.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
