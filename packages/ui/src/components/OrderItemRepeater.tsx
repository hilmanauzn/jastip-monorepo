'use client';

import * as React from 'react';
import {
  ChevronDown,
  ChevronUp,
  GripVertical,
  Receipt,
  Search,
  Trash2,
} from 'lucide-react';
import { cn } from '../utils/cn';
import { Button } from './Button';
import { QtyControl } from './QtyControl';

export interface RepeaterMenuItem {
  id: string;
  name: string;
  price: number;
  category?: string;
  restaurantId?: string;
  restaurantName?: string;
}

export interface RepeaterOrderItem {
  id: string;
  menuItemId?: string;
  name: string;
  price: number;
  quantity: number;
  restaurantId?: string;
  restaurantName?: string;
  category?: string;
}

export interface OrderItemRepeaterProps {
  value: RepeaterOrderItem[];
  onChange: (items: RepeaterOrderItem[]) => void;
  menuItems?: RepeaterMenuItem[];
  searchPlaceholder?: string;
  disabled?: boolean;
  className?: string;
}

function formatRupiah(amount: number): string {
  return `Rp ${new Intl.NumberFormat('id-ID').format(Math.round(amount))}`;
}

function getGroupKey(item: { restaurantId?: string; restaurantName?: string }): string {
  if (item.restaurantId) return `id:${item.restaurantId}`;
  if (item.restaurantName) return `name:${item.restaurantName}`;
  return '__none__';
}

function getGroupLabel(item: { restaurantName?: string }): string {
  return item.restaurantName && item.restaurantName.trim() !== ''
    ? item.restaurantName
    : 'Tanpa Restoran';
}

interface GroupedItem {
  key: string;
  label: string;
  items: RepeaterOrderItem[];
  quantity: number;
  subtotal: number;
}

export function OrderItemRepeater({
  value,
  onChange,
  menuItems,
  searchPlaceholder = 'Cari menu...',
  disabled = false,
  className,
}: OrderItemRepeaterProps) {
  const [query, setQuery] = React.useState('');
  const [draggingId, setDraggingId] = React.useState<string | null>(null);
  const idCounterRef = React.useRef(0);
  const resultsId = React.useId();

  const hasMenu = Boolean(menuItems && menuItems.length > 0);
  const normalizedQuery = query.trim().toLowerCase();
  const showResults = hasMenu && normalizedQuery.length > 0;

  const groups = React.useMemo<GroupedItem[]>(() => {
    const map = new Map<string, GroupedItem>();

    for (const item of value) {
      const key = getGroupKey(item);
      let group = map.get(key);
      if (!group) {
        group = {
          key,
          label: getGroupLabel(item),
          items: [],
          quantity: 0,
          subtotal: 0,
        };
        map.set(key, group);
      }
      group.items.push(item);
      group.quantity += item.quantity;
      group.subtotal += item.price * item.quantity;
    }

    return Array.from(map.values());
  }, [value]);

  const results = React.useMemo<RepeaterMenuItem[]>(() => {
    if (!menuItems || normalizedQuery === '') return [];

    return menuItems
      .filter((menu) => {
        const haystack = [menu.name, menu.category, menu.restaurantName]
          .filter((part): part is string => Boolean(part))
          .join(' ')
          .toLowerCase();
        return haystack.includes(normalizedQuery);
      })
      .slice(0, 8);
  }, [menuItems, normalizedQuery]);

  const reorderWithinGroup = (dragId: string, targetId: string) => {
    if (dragId === targetId) return;
    const dragItem = value.find((item) => item.id === dragId);
    const targetItem = value.find((item) => item.id === targetId);
    if (!dragItem || !targetItem) return;

    const key = getGroupKey(dragItem);
    if (key !== getGroupKey(targetItem)) return;

    const groupItems = value.filter((item) => getGroupKey(item) === key);
    const fromIndex = groupItems.findIndex((item) => item.id === dragId);
    const toIndex = groupItems.findIndex((item) => item.id === targetId);
    if (fromIndex < 0 || toIndex < 0) return;

    const reordered = [...groupItems];
    const [moved] = reordered.splice(fromIndex, 1);
    if (!moved) return;
    reordered.splice(toIndex, 0, moved);

    let cursor = 0;
    const next = value.map((item) => {
      if (getGroupKey(item) !== key) return item;
      const replacement = reordered[cursor];
      cursor += 1;
      return replacement ?? item;
    });

    onChange(next);
  };

  const moveByOffset = (itemId: string, offset: number) => {
    if (disabled) return;
    const item = value.find((entry) => entry.id === itemId);
    if (!item) return;

    const key = getGroupKey(item);
    const groupItems = value.filter((entry) => getGroupKey(entry) === key);
    const index = groupItems.findIndex((entry) => entry.id === itemId);
    const target = groupItems[index + offset];
    if (!target) return;

    reorderWithinGroup(itemId, target.id);
  };

  const handleQuantityChange = (itemId: string, quantity: number) => {
    onChange(value.map((item) => (item.id === itemId ? { ...item, quantity } : item)));
  };

  const handleRemove = (itemId: string) => {
    onChange(value.filter((item) => item.id !== itemId));
  };

  const handleAddMenu = (menu: RepeaterMenuItem) => {
    if (disabled) return;

    const key = getGroupKey(menu);
    const existingIndex = value.findIndex(
      (item) => item.menuItemId === menu.id && getGroupKey(item) === key
    );

    if (existingIndex >= 0) {
      onChange(
        value.map((item, index) =>
          index === existingIndex ? { ...item, quantity: item.quantity + 1 } : item
        )
      );
    } else {
      idCounterRef.current += 1;
      const newItem: RepeaterOrderItem = {
        id: `${menu.id}-${Date.now()}-${idCounterRef.current}`,
        menuItemId: menu.id,
        name: menu.name,
        price: menu.price,
        quantity: 1,
        restaurantId: menu.restaurantId,
        restaurantName: menu.restaurantName,
        category: menu.category,
      };
      onChange([...value, newItem]);
    }

    setQuery('');
  };

  const handleDragStart = (event: React.DragEvent<HTMLLIElement>, itemId: string) => {
    if (disabled) {
      event.preventDefault();
      return;
    }
    setDraggingId(itemId);
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', itemId);
  };

  const handleDragOver = (event: React.DragEvent<HTMLLIElement>, targetId: string) => {
    if (disabled || !draggingId || draggingId === targetId) return;

    const dragItem = value.find((item) => item.id === draggingId);
    const targetItem = value.find((item) => item.id === targetId);
    if (!dragItem || !targetItem) return;
    if (getGroupKey(dragItem) !== getGroupKey(targetItem)) return;

    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (event: React.DragEvent<HTMLLIElement>, targetId: string) => {
    event.preventDefault();
    if (disabled || !draggingId) return;
    reorderWithinGroup(draggingId, targetId);
    setDraggingId(null);
  };

  const handleDragEnd = () => {
    setDraggingId(null);
  };

  return (
    <div className={cn('flex flex-col gap-4', className)}>
      {hasMenu && (
        <div className="relative">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Escape') setQuery('');
              }}
              placeholder={searchPlaceholder}
              aria-label="Cari menu"
              role="combobox"
              aria-expanded={showResults}
              aria-controls={resultsId}
              aria-autocomplete="list"
              disabled={disabled}
              className="h-12 w-full rounded-md border border-input bg-card pl-10 pr-4 text-base text-foreground placeholder:text-muted-foreground transition-spring duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            />
          </div>

          {showResults && (
            <ul
              id={resultsId}
              role="listbox"
              aria-label="Hasil pencarian menu"
              className="absolute z-20 mt-1 max-h-72 w-full overflow-y-auto rounded-lg border border-border bg-card p-1 shadow-warm-md scrollbar-friendly"
            >
              {results.length > 0 ? (
                results.map((menu) => (
                  <li key={menu.id} role="presentation">
                    <button
                      type="button"
                      role="option"
                      aria-selected={false}
                      onClick={() => handleAddMenu(menu)}
                      disabled={disabled}
                      className="flex min-h-[48px] w-full items-center justify-between gap-3 rounded-md px-3 py-2 text-left transition-spring duration-200 hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-foreground">
                          {menu.name}
                        </span>
                        {(menu.category || menu.restaurantName) && (
                          <span className="block truncate text-xs text-muted-foreground">
                            {[menu.category, menu.restaurantName]
                              .filter(Boolean)
                              .join(' • ')}
                          </span>
                        )}
                      </span>
                      <span className="shrink-0 text-sm font-semibold tabular-nums text-foreground">
                        {formatRupiah(menu.price)}
                      </span>
                    </button>
                  </li>
                ))
              ) : (
                <li className="px-3 py-4 text-center text-sm text-muted-foreground">
                  Menu tidak ditemukan
                </li>
              )}
            </ul>
          )}
        </div>
      )}

      {value.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card px-6 py-10 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <Receipt className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="mt-3 text-sm font-semibold text-foreground">Belum ada item pesanan</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {hasMenu
              ? 'Cari dan pilih menu di atas untuk menambahkan item.'
              : 'Tambahkan item pesanan untuk mulai menyusun daftar.'}
          </p>
        </div>
      ) : (
        groups.map((group) => (
          <div
            key={group.key}
            className="overflow-hidden rounded-xl border border-border bg-card shadow-warm-sm"
          >
            <div className="flex items-center justify-between gap-3 border-b border-border bg-muted/40 px-4 py-3">
              <div className="min-w-0">
                <h3 className="truncate text-sm font-semibold text-foreground">
                  {group.label}
                </h3>
                <p className="text-xs text-muted-foreground">{group.quantity} item</p>
              </div>
              <span className="shrink-0 text-sm font-semibold tabular-nums text-foreground">
                {formatRupiah(group.subtotal)}
              </span>
            </div>

            <ul className="divide-y divide-border/70">
              {group.items.map((item, index) => {
                const isDragging = draggingId === item.id;

                return (
                  <li
                    key={item.id}
                    draggable={!disabled}
                    onDragStart={(event) => handleDragStart(event, item.id)}
                    onDragOver={(event) => handleDragOver(event, item.id)}
                    onDrop={(event) => handleDrop(event, item.id)}
                    onDragEnd={handleDragEnd}
                    className={cn(
                      'transition-spring duration-200',
                      isDragging && 'opacity-50'
                    )}
                  >
                    <div className="flex items-start gap-2 px-3 pt-3">
                      <span
                        className="mt-1 flex h-8 w-6 shrink-0 cursor-grab items-center justify-center text-muted-foreground active:cursor-grabbing"
                        aria-hidden="true"
                      >
                        <GripVertical className="h-5 w-5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="break-words text-sm font-medium text-foreground">
                          {item.name}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                          {formatRupiah(item.price)} / item
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-lg"
                          aria-label={`Naikkan ${item.name}`}
                          onClick={() => moveByOffset(item.id, -1)}
                          disabled={disabled || index === 0}
                        >
                          <ChevronUp className="h-5 w-5" aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-lg"
                          aria-label={`Turunkan ${item.name}`}
                          onClick={() => moveByOffset(item.id, 1)}
                          disabled={disabled || index === group.items.length - 1}
                        >
                          <ChevronDown className="h-5 w-5" aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon-lg"
                          aria-label={`Hapus ${item.name}`}
                          onClick={() => handleRemove(item.id)}
                          disabled={disabled}
                          className="text-muted-foreground hover:border-destructive hover:bg-destructive/10 hover:text-destructive"
                        >
                          <Trash2 className="h-5 w-5" aria-hidden="true" />
                        </Button>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-3 px-3 pb-3 pl-11">
                      <QtyControl
                        value={item.quantity}
                        onChange={(quantity) => handleQuantityChange(item.id, quantity)}
                        disabled={disabled}
                        label={`Jumlah ${item.name}`}
                      />
                      <span className="text-sm font-semibold tabular-nums text-foreground">
                        {formatRupiah(item.price * item.quantity)}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        ))
      )}
    </div>
  );
}
