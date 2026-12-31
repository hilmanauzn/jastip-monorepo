'use client';

import * as React from 'react';
import { Check, Search, UserPlus, X } from 'lucide-react';
import { cn } from '../utils/cn';
import { Input } from './Input';
import { Button } from './Button';

export interface CustomerOption {
  id: string;
  name: string;
  phone?: string | null;
  email?: string | null;
}

export interface CustomerSearchSelectProps {
  customers: CustomerOption[];
  value?: CustomerOption | null;
  onChange: (customer: CustomerOption | null) => void;
  onCreate?: (input: {
    name: string;
    phone: string;
  }) => CustomerOption | void | Promise<CustomerOption | void>;
  placeholder?: string;
  label?: string;
  error?: string;
  helperText?: string;
  recentIds?: string[];
  disabled?: boolean;
  className?: string;
}

const PHONE_LIKE_PATTERN = /^[+\d\s().-]+$/;

/** CustomerSearchSelect — combobox pencarian pelanggan dengan lookup nomor HP dan tambah inline. */
export function CustomerSearchSelect({
  customers,
  value,
  onChange,
  onCreate,
  placeholder = 'Cari nama atau nomor HP pelanggan',
  label,
  error,
  helperText,
  recentIds,
  disabled = false,
  className,
}: CustomerSearchSelectProps) {
  const [query, setQuery] = React.useState(value?.name ?? '');
  const [open, setOpen] = React.useState(false);
  const [activeIndex, setActiveIndex] = React.useState(-1);
  const [creating, setCreating] = React.useState(false);
  const [createName, setCreateName] = React.useState('');
  const [createPhone, setCreatePhone] = React.useState('');
  const [createPending, setCreatePending] = React.useState(false);
  const [createError, setCreateError] = React.useState<string | undefined>(undefined);

  const containerRef = React.useRef<HTMLDivElement>(null);
  const createTokenRef = React.useRef(0);
  const listboxId = React.useId();

  // Sinkronkan teks input ketika pilihan dari luar berubah.
  React.useEffect(() => {
    setQuery(value?.name ?? '');
  }, [value?.id, value?.name]);

  // Batalkan hasil create yang masih berjalan saat komponen dilepas.
  React.useEffect(
    () => () => {
      createTokenRef.current += 1;
    },
    []
  );

  // Tutup dropdown saat klik di luar.
  React.useEffect(() => {
    if (!open) return;
    const handlePointer = (event: Event) => {
      const target = event.target as Node | null;
      if (containerRef.current && target && !containerRef.current.contains(target)) {
        setOpen(false);
        setCreating(false);
      }
    };
    document.addEventListener('mousedown', handlePointer);
    document.addEventListener('touchstart', handlePointer);
    return () => {
      document.removeEventListener('mousedown', handlePointer);
      document.removeEventListener('touchstart', handlePointer);
    };
  }, [open]);

  React.useEffect(() => {
    setActiveIndex(-1);
  }, [query, open]);

  const trimmedQuery = query.trim();
  const showingSelectedName = !!value && query === value.name;
  const filterText = showingSelectedName ? '' : trimmedQuery;
  const lowerFilter = filterText.toLowerCase();
  const filterDigits = filterText.replace(/\D/g, '');

  const matchesFilter = (customer: CustomerOption): boolean => {
    if (!filterText) return true;
    const nameMatch = customer.name.toLowerCase().includes(lowerFilter);
    const phone = customer.phone ?? '';
    const phoneMatch =
      phone.toLowerCase().includes(lowerFilter) ||
      (filterDigits.length > 0 && phone.replace(/\D/g, '').includes(filterDigits));
    return nameMatch || phoneMatch;
  };

  const recentCustomers = React.useMemo(() => {
    if (!recentIds || recentIds.length === 0) return [];
    const seen = new Set<string>();
    const result: CustomerOption[] = [];
    for (const id of recentIds) {
      if (seen.has(id)) continue;
      seen.add(id);
      const customer = customers.find((item) => item.id === id);
      if (customer && matchesFilter(customer)) result.push(customer);
    }
    return result;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customers, recentIds, filterText]);

  const recentSet = new Set(recentCustomers.map((customer) => customer.id));
  const otherCustomers = customers.filter(
    (customer) => !recentSet.has(customer.id) && matchesFilter(customer)
  );
  const allOptions = [...recentCustomers, ...otherCustomers];

  const queryLower = trimmedQuery.toLowerCase();
  const queryDigits = trimmedQuery.replace(/\D/g, '');
  const queryIsPhoneLike = queryDigits.length > 0 && PHONE_LIKE_PATTERN.test(trimmedQuery);
  const exactMatch =
    trimmedQuery.length > 0 &&
    customers.some(
      (customer) =>
        customer.name.trim().toLowerCase() === queryLower ||
        (queryIsPhoneLike &&
          (customer.phone ?? '').replace(/\D/g, '') === queryDigits)
    );
  const showCreateAffordance =
    !!onCreate && trimmedQuery.length > 0 && !exactMatch && !showingSelectedName;

  const selectCustomer = (customer: CustomerOption) => {
    onChange(customer);
    setQuery(customer.name);
    setOpen(false);
    setCreating(false);
    setActiveIndex(-1);
    setCreateError(undefined);
  };

  const handleClear = () => {
    createTokenRef.current += 1;
    onChange(null);
    setQuery('');
    setOpen(false);
    setCreating(false);
    setCreateError(undefined);
    setCreatePending(false);
  };

  const startCreate = () => {
    const digits = trimmedQuery.replace(/\D/g, '');
    const phoneLike = digits.length > 0 && PHONE_LIKE_PATTERN.test(trimmedQuery);
    setCreateName(phoneLike ? '' : trimmedQuery);
    setCreatePhone(phoneLike ? trimmedQuery : '');
    setCreateError(undefined);
    setCreating(true);
  };

  const handleCreateSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!onCreate || createPending) return;
    const name = createName.trim();
    const phone = createPhone.trim();
    if (!name) {
      setCreateError('Nama pelanggan belum diisi.');
      return;
    }
    if (!phone) {
      setCreateError('Nomor HP pelanggan belum diisi.');
      return;
    }

    const token = createTokenRef.current + 1;
    createTokenRef.current = token;
    setCreateError(undefined);
    setCreatePending(true);

    try {
      const result = await onCreate({ name, phone });
      if (createTokenRef.current !== token) return;
      if (result) {
        onChange(result);
        setQuery(result.name);
      } else {
        setQuery('');
      }
      setOpen(false);
      setCreating(false);
      setCreateName('');
      setCreatePhone('');
    } catch {
      if (createTokenRef.current !== token) return;
      setCreateError('Gagal menyimpan pelanggan. Coba lagi sebentar ya.');
    } finally {
      if (createTokenRef.current === token) {
        setCreatePending(false);
      }
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (disabled) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false);
      setCreating(false);
      return;
    }
    if (creating) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      if (allOptions.length > 0) {
        setActiveIndex((prev) => (prev + 1) % allOptions.length);
      }
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (open && allOptions.length > 0) {
        setActiveIndex((prev) => (prev <= 0 ? allOptions.length - 1 : prev - 1));
      }
      return;
    }
    if (event.key === 'Enter' && open && activeIndex >= 0) {
      const customer = allOptions[activeIndex];
      if (customer) {
        event.preventDefault();
        selectCustomer(customer);
      }
    }
  };

  const renderOption = (customer: CustomerOption, index: number) => {
    const isSelected = value?.id === customer.id;
    return (
      <button
        key={customer.id}
        id={`${listboxId}-option-${customer.id}`}
        type="button"
        role="option"
        aria-selected={isSelected}
        tabIndex={-1}
        onClick={() => selectCustomer(customer)}
        className={cn(
          'flex min-h-[48px] w-full items-center justify-between gap-3 rounded-md px-3 py-2 text-left transition-colors',
          'hover:bg-accent hover:text-accent-foreground',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          isSelected && 'bg-primary/10 text-primary',
          activeIndex === index && 'bg-accent text-accent-foreground'
        )}
      >
        <span className="min-w-0">
          <span className="block truncate text-sm font-medium">{customer.name}</span>
          {customer.phone && (
            <span className="block truncate text-xs text-muted-foreground">{customer.phone}</span>
          )}
        </span>
        {isSelected && <Check className="h-5 w-5 shrink-0" aria-hidden="true" />}
      </button>
    );
  };

  return (
    <div ref={containerRef} className={cn('relative w-full', className)}>
      <Input
        label={label}
        error={error}
        helperText={helperText}
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
          setCreating(false);
          setCreateError(undefined);
        }}
        onFocus={() => {
          if (!disabled) setOpen(true);
        }}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        disabled={disabled}
        leftIcon={<Search className="h-5 w-5" aria-hidden="true" />}
        rightElement={
          value ? (
            <button
              type="button"
              onClick={handleClear}
              disabled={disabled}
              aria-label="Hapus pilihan pelanggan"
              className="flex h-full w-full items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          ) : undefined
        }
        role="combobox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-autocomplete="list"
        aria-activedescendant={
          activeIndex >= 0 && allOptions[activeIndex]
            ? `${listboxId}-option-${allOptions[activeIndex].id}`
            : undefined
        }
        autoComplete="off"
      />

      {open && !disabled && (
        <div className="absolute left-0 right-0 top-full z-50 mt-1 overflow-hidden rounded-lg border border-border bg-card shadow-warm-md">
          {creating ? (
            <form
              onSubmit={handleCreateSubmit}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  event.preventDefault();
                  setCreating(false);
                  setCreateError(undefined);
                }
              }}
              aria-label="Tambah pelanggan baru"
              className="space-y-3 p-3"
            >
              <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <UserPlus className="h-4 w-4 text-primary" aria-hidden="true" />
                Pelanggan baru
              </p>
              <Input
                label="Nama pelanggan"
                size="md"
                value={createName}
                onChange={(event) => setCreateName(event.target.value)}
                placeholder="Contoh: Siti Aminah"
                disabled={createPending}
                autoComplete="off"
              />
              <Input
                label="No. HP"
                size="md"
                type="tel"
                value={createPhone}
                onChange={(event) => setCreatePhone(event.target.value)}
                placeholder="Contoh: 0812-3456-7890"
                disabled={createPending}
                autoComplete="off"
              />
              <div aria-live="polite" aria-atomic="true">
                {createError && (
                  <p role="alert" className="text-sm text-destructive">
                    {createError}
                  </p>
                )}
              </div>
              <Button type="submit" loading={createPending} className="min-h-[48px] w-full">
                Simpan Pelanggan
              </Button>
            </form>
          ) : (
            <div
              id={listboxId}
              role="listbox"
              aria-label="Daftar pelanggan"
              className="max-h-72 overflow-y-auto p-1"
            >
              {recentCustomers.length > 0 && (
                <>
                  <p className="px-3 pb-1 pt-2 text-xs font-medium text-muted-foreground">
                    Terbaru
                  </p>
                  {recentCustomers.map((customer, index) => renderOption(customer, index))}
                </>
              )}
              {otherCustomers.length > 0 && (
                <>
                  {recentCustomers.length > 0 && (
                    <p className="px-3 pb-1 pt-2 text-xs font-medium text-muted-foreground">
                      Semua pelanggan
                    </p>
                  )}
                  {otherCustomers.map((customer, index) =>
                    renderOption(customer, recentCustomers.length + index)
                  )}
                </>
              )}
              {allOptions.length === 0 && !showCreateAffordance && (
                <p className="px-3 py-3 text-sm text-muted-foreground">
                  {customers.length === 0
                    ? 'Belum ada pelanggan. Tambahkan dulu ya.'
                    : 'Pelanggan tidak ditemukan.'}
                </p>
              )}
              {showCreateAffordance && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={startCreate}
                  className={cn(
                    'flex min-h-[48px] w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm font-medium text-primary transition-colors',
                    'hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
                  )}
                >
                  <UserPlus className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span className="min-w-0 truncate">
                    {`Tambah pelanggan "${trimmedQuery}"`}
                  </span>
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
