'use client';

import * as React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@jastip/ui';
import { Button } from '@jastip/ui/components/Button';
import { Badge } from '@jastip/ui/components/Badge';
import { ChevronDown, Filter, X } from 'lucide-react';

export interface Category {
  id: string;
  name: string;
  count?: number;
  icon?: React.ReactNode;
}

export interface CategoryFilterProps {
  categories: Category[];
  selectedCategory: string | null;
  onSelect: (categoryId: string | null) => void;
  className?: string;
  variant?: 'chips' | 'dropdown' | 'tabs';
  showAll?: boolean;
  allLabel?: string;
  maxVisible?: number;
}

export function CategoryFilter({
  categories,
  selectedCategory,
  onSelect,
  className,
  variant = 'chips',
  showAll = true,
  allLabel = 'Semua',
  maxVisible = 8,
}: CategoryFilterProps) {
  const [isDropdownOpen, setIsDropdownOpen] = React.useState(false);
  const dropdownRef = React.useRef<HTMLDivElement>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);

  // Close dropdown on outside click
  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        isDropdownOpen &&
        triggerRef.current && !triggerRef.current.contains(event.target as Node) &&
        dropdownRef.current && !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    };

    if (isDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isDropdownOpen]);

  const visibleCategories = categories.slice(0, maxVisible);
  const hasMore = categories.length > maxVisible;
  const remainingCount = categories.length - maxVisible;

  const handleSelect = (categoryId: string | null) => {
    onSelect(categoryId);
    if (variant === 'dropdown') setIsDropdownOpen(false);
  };

  // Chips variant - horizontal scrollable chips
  if (variant === 'chips') {
    return (
      <div className={cn('flex items-center gap-2 overflow-x-auto pb-2 -mb-2 scrollbar-friendly', className)}>
        {showAll && (
          <Button
            variant={selectedCategory === null ? 'default' : 'outline'}
            size="sm"
            className={cn(
              'whitespace-nowrap flex-shrink-0 gap-1.5',
              selectedCategory === null && 'shadow-warm-sm'
            )}
            onClick={() => handleSelect(null)}
            aria-pressed={selectedCategory === null}
          >
            {allLabel}
            {categories.length > 0 && (
              <Badge variant="neutral" size="xs" className="bg-cream-200 text-slate-600">
                {categories.reduce((sum, c) => sum + (c.count || 0), 0)}
              </Badge>
            )}
          </Button>
        )}

        {visibleCategories.map((category) => (
          <Button
            key={category.id}
            variant={selectedCategory === category.id ? 'default' : 'outline'}
            size="sm"
            className={cn(
              'whitespace-nowrap flex-shrink-0 gap-1.5',
              selectedCategory === category.id && 'shadow-warm-sm'
            )}
            onClick={() => handleSelect(category.id)}
            aria-pressed={selectedCategory === category.id}
          >
            {category.icon && <span className="flex-shrink-0">{category.icon}</span>}
            {category.name}
            {category.count !== undefined && category.count > 0 && (
              <Badge
                variant={selectedCategory === category.id ? 'default' : 'neutral'}
                size="xs"
                className={cn(
                  selectedCategory === category.id ? 'bg-primary-foreground text-primary' : 'bg-cream-200 text-slate-600'
                )}
              >
                {category.count}
              </Badge>
            )}
          </Button>
        ))}

        {hasMore && (
          <Button
            variant="ghost"
            size="sm"
            className="whitespace-nowrap flex-shrink-0 text-slate-500 hover:text-slate-700"
            onClick={() => { /* Could expand to show all */ }}
            aria-label={`${remainingCount} kategori lain`}
          >
            <span className="flex items-center gap-1">
              +{remainingCount}
              <ChevronDown className="h-3 w-3" aria-hidden="true" />
            </span>
          </Button>
        )}
      </div>
    );
  }

  // Dropdown variant
  if (variant === 'dropdown') {
    return (
      <div className={cn('relative', className)}>
        <Button
          ref={triggerRef}
          variant="outline"
          size="sm"
          className={cn('w-full sm:w-auto justify-between gap-2', className)}
          onClick={() => setIsDropdownOpen(!isDropdownOpen)}
          aria-expanded={isDropdownOpen}
          aria-haspopup="listbox"
          aria-label={`Kategori: ${selectedCategory ? categories.find(c => c.id === selectedCategory)?.name || 'Dipilih' : allLabel}`}
        >
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-slate-500" aria-hidden="true" />
            <span className="font-medium text-slate-900 truncate">
              {selectedCategory
                ? categories.find(c => c.id === selectedCategory)?.name
                : allLabel}
            </span>
          </div>
          <ChevronDown
            className={cn(
              'h-4 w-4 text-slate-400 transition-transform flex-shrink-0',
              isDropdownOpen && 'rotate-180'
            )}
            aria-hidden="true"
          />
        </Button>

        <AnimatePresence>
          {isDropdownOpen && (
            <motion.div
              ref={dropdownRef}
              initial={{ opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="absolute right-0 top-full z-50 mt-2 w-56 sm:w-64 rounded-xl border border-cream-200 bg-white shadow-warm-lg overflow-hidden"
              role="listbox"
            >
              {showAll && (
                <button
                  onClick={() => handleSelect(null)}
                  role="option"
                  aria-selected={selectedCategory === null}
                  className={cn(
                    'w-full px-4 py-3 flex items-center gap-3 text-left',
                    'hover:bg-cream-50 transition-colors',
                    selectedCategory === null && 'bg-primary/5 font-medium text-primary'
                  )}
                >
                  <span className="flex-1">{allLabel}</span>
                  {categories.length > 0 && (
                    <Badge variant="neutral" size="xs" className="bg-cream-200 text-slate-600">
                      {categories.reduce((sum, c) => sum + (c.count || 0), 0)}
                    </Badge>
                  )}
                </button>
              )}

              <div className="divide-y divide-cream-100 max-h-64 overflow-y-auto">
                {visibleCategories.map((category) => (
                  <button
                    key={category.id}
                    onClick={() => handleSelect(category.id)}
                    role="option"
                    aria-selected={selectedCategory === category.id}
                    className={cn(
                      'w-full px-4 py-3 flex items-center gap-3 text-left',
                      'hover:bg-cream-50 transition-colors',
                      selectedCategory === category.id && 'bg-primary/5 font-medium text-primary'
                    )}
                  >
                    {category.icon && <span className="flex-shrink-0">{category.icon}</span>}
                    <span className="flex-1 truncate">{category.name}</span>
                    {category.count !== undefined && category.count > 0 && (
                      <Badge
                        variant={selectedCategory === category.id ? 'default' : 'neutral'}
                        size="xs"
                        className={cn(
                          selectedCategory === category.id ? 'bg-primary-foreground text-primary' : 'bg-cream-200 text-slate-600'
                        )}
                      >
                        {category.count}
                      </Badge>
                    )}
                  </button>
                ))}
              </div>

              {hasMore && (
                <div className="p-3 border-t border-cream-200 bg-cream-50 text-center text-sm text-slate-500">
                  +{remainingCount} kategori lainnya
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  // Tabs variant
  return (
    <div className={cn('border-b border-cream-200', className)}>
      <nav className="flex gap-1 overflow-x-auto scrollbar-friendly pb-1 -mb-1" aria-label="Filter kategori">
        {showAll && (
          <button
            onClick={() => handleSelect(null)}
            role="tab"
            aria-selected={selectedCategory === null}
            className={cn(
              'px-4 py-2.5 whitespace-nowrap text-sm font-medium rounded-lg transition-spring duration-200 flex-shrink-0',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
              selectedCategory === null
                ? 'bg-primary text-primary-foreground shadow-warm-sm'
                : 'text-slate-500 hover:text-slate-700 hover:bg-cream-100'
            )}
          >
            {allLabel}
          </button>
        )}

        {visibleCategories.map((category) => (
          <button
            key={category.id}
            onClick={() => handleSelect(category.id)}
            role="tab"
            aria-selected={selectedCategory === category.id}
            className={cn(
              'px-4 py-2.5 whitespace-nowrap text-sm font-medium rounded-lg transition-spring duration-200 flex-shrink-0',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
              selectedCategory === category.id
                ? 'bg-primary text-primary-foreground shadow-warm-sm'
                : 'text-slate-500 hover:text-slate-700 hover:bg-cream-100'
            )}
          >
            <span className="flex items-center gap-1.5">
              {category.icon && <span>{category.icon}</span>}
              {category.name}
              {category.count !== undefined && category.count > 0 && (
                <Badge
                  variant={selectedCategory === category.id ? 'default' : 'neutral'}
                  size="xs"
                  className={cn(
                    selectedCategory === category.id ? 'bg-primary-foreground text-primary' : 'bg-cream-200 text-slate-600'
                  )}
                >
                  {category.count}
                </Badge>
              )}
            </span>
          </button>
        ))}

        {hasMore && (
          <div className="px-3 py-2.5 whitespace-nowrap text-sm text-slate-400 flex-shrink-0 flex items-center">
            +{remainingCount} lainnya
          </div>
        )}
      </nav>
    </div>
  );
}

// Search + Category combined for POS header
export interface SearchAndCategoryProps {
  searchValue: string;
  onSearchChange: (value: string) => void;
  categories: Category[];
  selectedCategory: string | null;
  onCategorySelect: (categoryId: string | null) => void;
  placeholder?: string;
  className?: string;
}

export function SearchAndCategory({
  searchValue,
  onSearchChange,
  categories,
  selectedCategory,
  onCategorySelect,
  placeholder = 'Cari menu...',
  className,
}: SearchAndCategoryProps) {
  return (
    <div className={cn('flex flex-col sm:flex-row gap-3', className)}>
      <div className="flex-1 min-w-0">
        <label htmlFor="pos-search" className="sr-only">
          Cari menu
        </label>
        <input
          id="pos-search"
          type="search"
          value={searchValue}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={placeholder}
          className={cn(
            'w-full h-12 pl-10 pr-4 rounded-xl border border-cream-200 bg-white',
            'text-slate-900 placeholder:text-slate-400',
            'focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:border-transparent',
            'transition-spring duration-200'
          )}
          autoComplete="off"
        />
      </div>

      <CategoryFilter
        categories={categories}
        selectedCategory={selectedCategory}
        onSelect={onCategorySelect}
        variant="dropdown"
        showAll
        allLabel="Semua"
      />
    </div>
  );
}