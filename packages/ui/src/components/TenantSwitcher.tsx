'use client';

import * as React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../utils/cn';
import { Button } from './Button';
import { Input } from './Input';
import { Avatar } from './Avatar';
import { Badge } from './Badge';
import { Check, Search, Building2, X, ChevronDown, Plus } from 'lucide-react';

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  status: 'active' | 'inactive' | 'pending';
  logo?: string;
  plan?: string;
  orderCount?: number;
}

export interface TenantSwitcherProps {
  currentTenant: Tenant | null;
  tenants: Tenant[];
  onSelect: (tenant: Tenant) => void;
  onCreate?: () => void;
  loading?: boolean;
  className?: string;
  triggerClassName?: string;
  dropdownClassName?: string;
}

export function TenantSwitcher({
  currentTenant,
  tenants,
  onSelect,
  onCreate,
  loading = false,
  className,
  triggerClassName,
  dropdownClassName,
}: TenantSwitcherProps) {
  const [isOpen, setIsOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState('');
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const dropdownRef = React.useRef<HTMLDivElement>(null);

  const filteredTenants = tenants.filter((tenant) =>
    tenant.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    tenant.slug.toLowerCase().includes(searchQuery.toLowerCase())
  );

  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        triggerRef.current && !triggerRef.current.contains(event.target as Node) &&
        dropdownRef.current && !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  React.useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
    }
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen]);

  const handleSelect = (tenant: Tenant) => {
    onSelect(tenant);
    setIsOpen(false);
    setSearchQuery('');
  };

  const getStatusBadge = (status: Tenant['status']) => {
    const variants: Record<Tenant['status'], 'success-subtle' | 'warning-subtle' | 'neutral'> = {
      active: 'success-subtle',
      inactive: 'neutral',
      pending: 'warning-subtle',
    };
    const labels: Record<Tenant['status'], string> = {
      active: 'Aktif',
      inactive: 'Nonaktif',
      pending: 'Pending',
    };
    return (
      <Badge variant={variants[status]} size="xs">
        {labels[status]}
      </Badge>
    );
  };

  return (
    <div className={cn('relative', className)}>
      <Button
        ref={triggerRef}
        variant="ghost"
        size="sm"
        className={cn('gap-2 w-full sm:w-auto justify-start', triggerClassName)}
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-label={currentTenant ? `Tenant aktif: ${currentTenant.name}` : 'Pilih tenant'}
        disabled={loading}
      >
        <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
          {currentTenant?.logo ? (
            <img src={currentTenant.logo} alt="" className="w-6 h-6 rounded" />
          ) : (
            <Building2 className="h-5 w-5 text-primary" />
          )}
        </div>
        <div className="flex-1 min-w-0 text-left hidden sm:block">
          <p className="text-sm font-medium text-foreground truncate">
            {currentTenant?.name || 'Pilih Tenant'}
          </p>
          <p className="text-xs text-muted-foreground truncate">
            {currentTenant?.slug ? `${currentTenant.slug}.jastip.com` : 'Belum ada tenant dipilih'}
          </p>
        </div>
        <ChevronDown
          className={cn(
            'h-4 w-4 text-muted-foreground transition-transform',
            isOpen && 'rotate-180'
          )}
          aria-hidden="true"
        />
      </Button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.15, ease: [0.34, 1.56, 0.64, 1] }}
            ref={dropdownRef}
            className={cn(
              'absolute right-0 top-full mt-2 z-50 w-72 sm:w-80 lg:w-96 origin-top-right',
              'rounded-xl border border-border bg-card shadow-warm-lg',
              dropdownClassName
            )}
            role="listbox"
            aria-label="Daftar tenant"
          >
            <div className="p-3 border-b border-border">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-semibold text-foreground">Pilih Tenant</h3>
                {onCreate && (
                  <Button variant="ghost" size="icon-sm" onClick={onCreate} aria-label="Buat tenant baru">
                    <Plus className="h-4 w-4" />
                  </Button>
                )}
              </div>
              <Input
                placeholder="Cari tenant..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                size="sm"
                leftIcon={<Search className="h-4 w-4" />}
              />
            </div>

            <div className="max-h-80 overflow-y-auto">
              {filteredTenants.length === 0 ? (
                <div className="p-6 text-center text-sm text-muted-foreground">
                  {searchQuery ? 'Tenant tidak ditemukan' : 'Belum ada tenant'}
                </div>
              ) : (
                <ul role="listbox" aria-label="Daftar tenant">
                  {filteredTenants.map((tenant) => (
                    <li
                      key={tenant.id}
                      role="option"
                      aria-selected={currentTenant?.id === tenant.id}
                      onClick={() => handleSelect(tenant)}
                      className={cn(
                        'flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer transition-colors',
                        'hover:bg-accent',
                        currentTenant?.id === tenant.id && 'bg-primary/5'
                      )}
                    >
                      <Avatar
                        src={tenant.logo}
                        alt={tenant.name}
                        size="sm"
                        fallback={tenant.name.charAt(0).toUpperCase()}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{tenant.name}</p>
                        <p className="text-xs text-muted-foreground truncate">
                          {tenant.slug}.jastip.com
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {getStatusBadge(tenant.status)}
                        {currentTenant?.id === tenant.id && (
                          <Check className="h-4 w-4 text-primary" aria-hidden="true" />
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {onCreate && (
              <div className="p-3 border-t border-border">
                <Button variant="outline" className="w-full justify-start gap-2" onClick={onCreate}>
                  <Plus className="h-4 w-4" />
                  Buat Tenant Baru
                </Button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export { TenantSwitcher as default };