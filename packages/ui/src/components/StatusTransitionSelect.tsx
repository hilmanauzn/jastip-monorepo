'use client';

import * as React from 'react';
import { cn } from '../utils/cn';
import { Badge, type BadgeProps } from './Badge';
import { Button } from './Button';
import { Modal } from './Modal';
import { Select } from './Select';

export type OrderStatus =
  | 'DRAFT'
  | 'CONFIRMED'
  | 'PREPARING'
  | 'READY'
  | 'DELIVERED'
  | 'CANCELLED';

export interface StatusTransitionSelectProps {
  value: OrderStatus;
  onChange: (next: OrderStatus) => void;
  disabled?: boolean;
  label?: string;
  className?: string;
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  DRAFT: 'Draft',
  CONFIRMED: 'Dikonfirmasi',
  PREPARING: 'Sedang disiapkan',
  READY: 'Siap diantar',
  DELIVERED: 'Sudah diantar',
  CANCELLED: 'Dibatalkan',
};

export const ORDER_STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  DRAFT: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['PREPARING', 'CANCELLED'],
  PREPARING: ['READY', 'CANCELLED'],
  READY: ['DELIVERED', 'CANCELLED'],
  DELIVERED: [],
  CANCELLED: [],
};

const STATUS_BADGE_VARIANT: Record<OrderStatus, BadgeProps['variant']> = {
  DRAFT: 'outline',
  CONFIRMED: 'info-subtle',
  PREPARING: 'warning-subtle',
  READY: 'primary-subtle',
  DELIVERED: 'success-subtle',
  CANCELLED: 'error-subtle',
};

/** StatusTransitionSelect — hanya menampilkan transisi status pesanan yang valid. */
export function StatusTransitionSelect({
  value,
  onChange,
  disabled = false,
  label,
  className,
}: StatusTransitionSelectProps) {
  const [confirmCancelOpen, setConfirmCancelOpen] = React.useState(false);
  const nextStatuses = ORDER_STATUS_TRANSITIONS[value];
  const currentLabel = ORDER_STATUS_LABELS[value];

  const handleNextChange = (nextValue: string) => {
    if (!nextValue) return;
    const next = nextValue as OrderStatus;
    if (next === 'CANCELLED') {
      setConfirmCancelOpen(true);
      return;
    }
    onChange(next);
  };

  const handleConfirmCancel = () => {
    setConfirmCancelOpen(false);
    onChange('CANCELLED');
  };

  return (
    <div className={cn('w-full space-y-2', className)}>
      {label && (
        <p className="text-sm font-medium text-foreground">{label}</p>
      )}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Status saat ini:</span>
          <Badge variant={STATUS_BADGE_VARIANT[value]} size="md">
            {currentLabel}
          </Badge>
        </div>
        {nextStatuses.length > 0 ? (
          <div className="w-full sm:w-64">
            <Select
              value=""
              onValueChange={handleNextChange}
              disabled={disabled}
              placeholder="Pilih status berikutnya"
              aria-label={`Status berikutnya untuk pesanan berstatus ${currentLabel}`}
              options={nextStatuses.map((status) => ({
                value: status,
                label: ORDER_STATUS_LABELS[status],
              }))}
              size="md"
            />
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            {value === 'CANCELLED'
              ? 'Pesanan sudah dibatalkan, tidak ada langkah berikutnya.'
              : 'Pesanan sudah selesai, tidak ada langkah berikutnya.'}
          </p>
        )}
      </div>

      <Modal
        open={confirmCancelOpen}
        onOpenChange={(open) => {
          if (!open) setConfirmCancelOpen(false);
        }}
        title="Batalkan pesanan?"
        size="sm"
      >
        <p className="text-base text-muted-foreground">
          Batalkan pesanan ini? Pelanggan akan melihat status dibatalkan.
        </p>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="secondary"
            onClick={() => setConfirmCancelOpen(false)}
            className="min-h-[48px]"
          >
            Kembali
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleConfirmCancel}
            className="min-h-[48px]"
          >
            Ya, batalkan pesanan
          </Button>
        </div>
      </Modal>
    </div>
  );
}
