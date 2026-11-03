'use client';

import * as React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@jastip/ui';
import { Button } from '@jastip/ui/components/Button';
import { Input } from '@jastip/ui/components/Input';
import { Textarea } from '@jastip/ui/components/Textarea';
import { Select } from '@jastip/ui/components/Select';
import { Card, CardHeader, CardTitle, CardContent } from '@jastip/ui/components/Card';
import { X, User, Phone, MapPin, CreditCard, Truck, Receipt } from 'lucide-react';

export interface CustomerFormData {
  name: string;
  phone: string;
  address: string;
  deliveryFee: number;
  paymentMethod: 'cash' | 'qris' | 'transfer';
  note: string;
}

export interface CustomerFormProps {
  data: CustomerFormData;
  onChange: (field: keyof CustomerFormData, value: string | number) => void;
  onSubmit?: () => void;
  onClose?: () => void;
  isOpen?: boolean;
  className?: string;
  title?: string;
  submitLabel?: string;
  disabled?: boolean;
}

const PAYMENT_METHODS = [
  { value: 'cash', label: 'Tunai', icon: Receipt },
  { value: 'qris', label: 'QRIS', icon: CreditCard },
  { value: 'transfer', label: 'Transfer', icon: Truck },
] as const;

export function CustomerForm({
  data,
  onChange,
  onSubmit,
  onClose,
  isOpen = true,
  className,
  title = 'Detail Pelanggan',
  submitLabel = 'Simpan',
  disabled = false,
}: CustomerFormProps) {
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') onClose?.();
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) onSubmit?.();
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="customer-form-title"
        onKeyDown={handleKeyDown}
      >
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-slate-900/30 backdrop-blur-sm"
          onClick={onClose}
          aria-hidden="true"
        />

        {/* Modal */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          className={cn(
            'w-full max-w-md rounded-2xl bg-white shadow-warm-lg overflow-hidden',
            className
          )}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-cream-200 bg-cream-50">
            <h2 id="customer-form-title" className="text-lg font-semibold text-slate-900">
              {title}
            </h2>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              aria-label="Tutup form pelanggan"
              className="text-slate-500 hover:text-slate-700"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>

          {/* Content */}
          <div className="p-4 space-y-4 max-h-[70vh] overflow-y-auto">
            {/* Nama */}
            <div>
              <label htmlFor="customer-name" className="block text-sm font-medium text-slate-700 mb-1.5">
                Nama Pelanggan
              </label>
              <Input
                id="customer-name"
                value={data.name}
                onChange={(e) => onChange('name', e.target.value)}
                placeholder="Nama pelanggan"
                leftIcon={<User className="h-4 w-4" />}
                size="lg"
                className="w-full"
                disabled={disabled}
                autoFocus
              />
            </div>

            {/* Telepon */}
            <div>
              <label htmlFor="customer-phone" className="block text-sm font-medium text-slate-700 mb-1.5">
                Nomor HP
              </label>
              <Input
                id="customer-phone"
                type="tel"
                value={data.phone}
                onChange={(e) => onChange('phone', e.target.value)}
                placeholder="08xxxxxxxxxx"
                leftIcon={<Phone className="h-4 w-4" />}
                size="lg"
                className="w-full"
                disabled={disabled}
              />
            </div>

            {/* Alamat */}
            <div>
              <label htmlFor="customer-address" className="block text-sm font-medium text-slate-700 mb-1.5">
                Alamat
              </label>
              <Textarea
                id="customer-address"
                value={data.address}
                onChange={(e) => onChange('address', e.target.value)}
                placeholder="Alamat lengkap untuk pengiriman"
                size="lg"
                className="w-full"
                disabled={disabled}
                rows={2}
              />
            </div>

            {/* Delivery Fee & Payment Method - 2 column on desktop */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="delivery-fee" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Ongkir (Rp)
                </label>
                <Input
                  id="delivery-fee"
                  type="number"
                  min="0"
                  step="1000"
                  value={data.deliveryFee}
                  onChange={(e) => onChange('deliveryFee', parseInt(e.target.value) || 0)}
                  placeholder="0"
                  size="lg"
                  className="w-full tabular-nums"
                  disabled={disabled}
                  inputMode="numeric"
                />
              </div>

              <div>
                <label htmlFor="payment-method" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Metode Bayar
                </label>
                <Select
                  id="payment-method"
                  value={data.paymentMethod}
                  onValueChange={(value) => onChange('paymentMethod', value as CustomerFormData['paymentMethod'])}
                  placeholder="Pilih metode"
                  size="lg"
                  className="w-full"
                  disabled={disabled}
                  options={PAYMENT_METHODS.map(({ value, label }) => ({ value, label }))}
                />
              </div>
            </div>

            {/* Catatan */}
            <div>
              <label htmlFor="customer-note" className="block text-sm font-medium text-slate-700 mb-1.5">
                Catatan (Opsional)
              </label>
              <Textarea
                id="customer-note"
                value={data.note}
                onChange={(e) => onChange('note', e.target.value)}
                placeholder="Catatan khusus untuk pesanan ini..."
                size="lg"
                className="w-full"
                disabled={disabled}
                rows={2}
              />
            </div>
          </div>

          {/* Footer Actions */}
          <div className="p-4 border-t border-cream-200 bg-cream-50 flex gap-3">
            <Button
              variant="outline"
              size="lg"
              className="flex-1 touch-target-comfortable"
              onClick={onClose}
              disabled={disabled}
            >
              Batal
            </Button>
            <Button
              variant="default"
              size="lg"
              className="flex-1 touch-target-comfortable"
              onClick={onSubmit}
              disabled={disabled || !data.name.trim()}
            >
              {submitLabel}
            </Button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

// Inline version for desktop sidebar
export function CustomerFormInline({
  data,
  onChange,
  onSubmit,
  className,
  disabled = false,
}: Omit<CustomerFormProps, 'isOpen' | 'onClose' | 'title' | 'submitLabel'>) {
  return (
    <Card className={cn('sticky top-4', className)}>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <User className="h-5 w-5 text-primary" aria-hidden="true" />
          Detail Pelanggan
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <label htmlFor="customer-name-inline" className="block text-sm font-medium text-slate-700 mb-1.5">
            Nama Pelanggan
          </label>
          <Input
            id="customer-name-inline"
            value={data.name}
            onChange={(e) => onChange('name', e.target.value)}
            placeholder="Nama pelanggan"
            leftIcon={<User className="h-4 w-4" />}
            size="lg"
            className="w-full"
            disabled={disabled}
          />
        </div>

        <div>
          <label htmlFor="customer-phone-inline" className="block text-sm font-medium text-slate-700 mb-1.5">
            Nomor HP
          </label>
          <Input
            id="customer-phone-inline"
            type="tel"
            value={data.phone}
            onChange={(e) => onChange('phone', e.target.value)}
            placeholder="08xxxxxxxxxx"
            leftIcon={<Phone className="h-4 w-4" />}
            size="lg"
            className="w-full"
            disabled={disabled}
          />
        </div>

        <div>
          <label htmlFor="customer-address-inline" className="block text-sm font-medium text-slate-700 mb-1.5">
            Alamat
          </label>
          <Textarea
            id="customer-address-inline"
            value={data.address}
            onChange={(e) => onChange('address', e.target.value)}
            placeholder="Alamat lengkap untuk pengiriman"
            size="lg"
            className="w-full"
            disabled={disabled}
            rows={2}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="delivery-fee-inline" className="block text-sm font-medium text-slate-700 mb-1.5">
              Ongkir (Rp)
            </label>
            <Input
              id="delivery-fee-inline"
              type="number"
              min="0"
              step="1000"
              value={data.deliveryFee}
              onChange={(e) => onChange('deliveryFee', parseInt(e.target.value) || 0)}
              placeholder="0"
              size="lg"
              className="w-full tabular-nums"
              disabled={disabled}
              inputMode="numeric"
            />
          </div>

          <div>
            <label htmlFor="payment-method-inline" className="block text-sm font-medium text-slate-700 mb-1.5">
              Metode Bayar
            </label>
            <Select
              id="payment-method-inline"
              value={data.paymentMethod}
              onValueChange={(value) => onChange('paymentMethod', value as CustomerFormData['paymentMethod'])}
              placeholder="Pilih metode"
              size="lg"
              className="w-full"
              disabled={disabled}
              options={PAYMENT_METHODS.map(({ value, label }) => ({ value, label }))}
            />
          </div>
        </div>

        <div>
          <label htmlFor="customer-note-inline" className="block text-sm font-medium text-slate-700 mb-1.5">
            Catatan (Opsional)
          </label>
          <Textarea
            id="customer-note-inline"
            value={data.note}
            onChange={(e) => onChange('note', e.target.value)}
            placeholder="Catatan khusus untuk pesanan ini..."
            size="lg"
            className="w-full"
            disabled={disabled}
            rows={2}
          />
        </div>

        {onSubmit && (
          <Button
            variant="default"
            size="lg"
            className="w-full touch-target-comfortable mt-2"
            onClick={onSubmit}
            disabled={disabled || !data.name.trim()}
          >
            <div className="flex items-center justify-center gap-2">
              <Receipt className="h-5 w-5" aria-hidden="true" />
              Bayar & Cetak Struk
            </div>
          </Button>
        )}
      </CardContent>
    </Card>
  );
}