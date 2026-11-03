'use client';

import * as React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@jastip/ui';
import { Button } from '@jastip/ui/components/Button';
import { Input } from '@jastip/ui/components/Input';
import { Textarea } from '@jastip/ui/components/Textarea';
import { Card } from '@jastip/ui/components/Card';
import { Badge } from '@jastip/ui/components/Badge';
import { X, CreditCard, Receipt, Calculator, CheckCircle, AlertCircle } from 'lucide-react';

export interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (payment: PaymentData) => void;
  total: number;
  paymentMethod: 'cash' | 'qris' | 'transfer';
  onPaymentMethodChange: (method: 'cash' | 'qris' | 'transfer') => void;
  className?: string;
  title?: string;
  tenantName?: string;
  orderNumber?: string;
  disabled?: boolean;
}

export interface PaymentData {
  method: 'cash' | 'qris' | 'transfer';
  cashReceived?: number;
  changeAmount?: number;
  reference?: string;
  note?: string;
}

const PAYMENT_METHODS = [
  { value: 'cash', label: 'Tunai', icon: Receipt, description: 'Bayar langsung di kasir' },
  { value: 'qris', label: 'QRIS', icon: CreditCard, description: 'Scan QR code untuk bayar' },
  { value: 'transfer', label: 'Transfer', icon: Calculator, description: 'Transfer bank / e-wallet' },
] as const;

function formatPrice(amount: number) {
  return `Rp ${amount.toLocaleString('id-ID')}`;
}

export function PaymentModal({
  isOpen,
  onClose,
  onConfirm,
  total,
  paymentMethod,
  onPaymentMethodChange,
  className,
  title = 'Proses Pembayaran',
  tenantName,
  orderNumber,
  disabled = false,
}: PaymentModalProps) {
  const [cashReceived, setCashReceived] = React.useState('');
  const [reference, setReference] = React.useState('');
  const [note, setNote] = React.useState('');

  const changeAmount = paymentMethod === 'cash' && cashReceived
    ? Math.max(0, parseInt(cashReceived) - total)
    : 0;

  const isValid = React.useMemo(() => {
    if (paymentMethod === 'cash') {
      const received = parseInt(cashReceived) || 0;
      return received >= total;
    }
    if (paymentMethod === 'transfer') {
      return reference.trim().length > 0;
    }
    return true; // QRIS just needs confirmation
  }, [paymentMethod, cashReceived, reference, total]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') onClose();
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && isValid) {
      handleConfirm();
    }
  };

  const handleConfirm = () => {
    const paymentData: PaymentData = { method: paymentMethod };
    if (paymentMethod === 'cash') {
      paymentData.cashReceived = parseInt(cashReceived) || 0;
      paymentData.changeAmount = changeAmount;
    }
    if (paymentMethod === 'transfer') {
      paymentData.reference = reference;
    }
    if (note.trim()) {
      paymentData.note = note;
    }
    onConfirm(paymentData);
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
        aria-labelledby="payment-modal-title"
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
            <div>
              <h2 id="payment-modal-title" className="text-lg font-semibold text-slate-900">
                {title}
              </h2>
              {(tenantName || orderNumber) && (
                <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
                  {tenantName && <span>{tenantName}</span>}
                  {tenantName && orderNumber && <span>•</span>}
                  {orderNumber && <span className="font-mono">{orderNumber}</span>}
                </p>
              )}
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              aria-label="Tutup pembayaran"
              className="text-slate-500 hover:text-slate-700"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>

          {/* Content */}
          <div className="p-4 space-y-4 max-h-[75vh] overflow-y-auto">
            {/* Total Amount - Prominent */}
            <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 text-center">
              <p className="text-xs text-primary font-medium uppercase tracking-wider mb-1">
                Total yang Harus Dibayar
              </p>
              <p className="text-3xl font-bold tabular-nums text-primary">
                {formatPrice(total)}
              </p>
            </div>

            {/* Payment Method Selector */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Metode Pembayaran
              </label>
              <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Pilih metode pembayaran">
                {PAYMENT_METHODS.map(({ value, label, icon: Icon, description }) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => onPaymentMethodChange(value)}
                    role="radio"
                    aria-checked={paymentMethod === value}
                    disabled={disabled}
                    className={cn(
                      'relative p-3 rounded-xl border-2 transition-spring duration-200',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
                      paymentMethod === value
                        ? 'border-primary bg-primary/5 shadow-warm-sm'
                        : 'border-cream-200 hover:border-cream-300 hover:bg-cream-50'
                    )}
                  >
                    <div className="flex flex-col items-center gap-2 text-center">
                      <div className={cn(
                        'w-10 h-10 rounded-lg flex items-center justify-center',
                        paymentMethod === value ? 'bg-primary text-white' : 'bg-cream-100 text-slate-500'
                      )}>
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <span className={cn(
                        'text-sm font-medium',
                        paymentMethod === value ? 'text-primary' : 'text-slate-700'
                      )}>
                        {label}
                      </span>
                      <span className="text-xs text-slate-400">{description}</span>
                    </div>
                    {paymentMethod === value && (
                      <div className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-primary flex items-center justify-center">
                        <CheckCircle className="h-3 w-3 text-white" aria-hidden="true" />
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Method-specific fields */}
            <AnimatePresence mode="wait">
              {paymentMethod === 'cash' && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 200, ease: [0.34, 1.56, 0.64, 1] }}
                  className="space-y-3"
                >
                  <div>
                    <label htmlFor="cash-received" className="block text-sm font-medium text-slate-700 mb-1.5">
                      Uang Diterima
                    </label>
                    <Input
                      id="cash-received"
                      type="number"
                      min={total}
                      step={1000}
                      value={cashReceived}
                      onChange={(e) => setCashReceived(e.target.value.replace(/\D/g, ''))}
                      placeholder={formatPrice(total)}
                      size="lg"
                      className="w-full tabular-nums text-xl font-semibold text-center"
                      disabled={disabled}
                      inputMode="numeric"
                      autoFocus
                    />
                    <p className="text-xs text-slate-500 mt-1 text-center">
                      Minimum {formatPrice(total)}
                    </p>
                  </div>

                  {cashReceived && (
                    <div className={cn(
                      'rounded-xl p-3 text-center',
                      changeAmount > 0 ? 'bg-success/10 border border-success/20' : 'bg-warning/10 border border-warning/20'
                    )}>
                      <div className="flex items-center justify-center gap-2 mb-1">
                        {changeAmount > 0 ? (
                          <CheckCircle className="h-5 w-5 text-success" />
                        ) : (
                          <AlertCircle className="h-5 w-5 text-warning" />
                        )}
                        <span className="text-sm font-medium text-slate-700">
                          {changeAmount > 0 ? 'Kembalian' : 'Kurang'}
                        </span>
                      </div>
                      <p className={cn(
                        'text-2xl font-bold tabular-nums',
                        changeAmount > 0 ? 'text-success' : 'text-warning'
                      )}>
                        {formatPrice(changeAmount)}
                      </p>
                    </div>
                  )}

                  {/* Quick amount buttons */}
                  <div className="grid grid-cols-3 gap-2">
                    {[10000, 20000, 50000, 100000].map((amount) => (
                      <button
                        key={amount}
                        type="button"
                        onClick={() => setCashReceived(String(amount))}
                        disabled={disabled}
                        className="py-2 px-3 rounded-lg border border-cream-200 bg-cream-50 text-sm font-medium text-slate-700 hover:bg-cream-100 hover:border-cream-300 transition-colors touch-target"
                      >
                        {formatPrice(amount)}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setCashReceived(String(Math.ceil(total / 1000) * 1000))}
                      disabled={disabled}
                      className="py-2 px-3 rounded-lg border border-primary/30 bg-primary/5 text-sm font-medium text-primary hover:bg-primary/10 transition-colors touch-target"
                    >
                      Pas
                    </button>
                  </div>
                </motion.div>
              )}

              {paymentMethod === 'transfer' && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 200, ease: [0.34, 1.56, 0.64, 1] }}
                  className="space-y-3"
                >
                  <div>
                    <label htmlFor="transfer-ref" className="block text-sm font-medium text-slate-700 mb-1.5">
                      Nomor Referensi / Bukti Transfer
                    </label>
                    <Input
                      id="transfer-ref"
                      value={reference}
                      onChange={(e) => setReference(e.target.value)}
                      placeholder="Contoh: TRX123456789"
                      leftIcon={<Calculator className="h-4 w-4" />}
                      size="lg"
                      className="w-full font-mono"
                      disabled={disabled}
                    />
                  </div>
                  <div className="rounded-lg bg-cream-50 border border-cream-200 p-3 text-sm text-slate-600">
                    <p className="font-medium text-slate-700 mb-1">Informasi Rekening:</p>
                    <ul className="space-y-1 text-xs">
                      <li>• BCA: 1234567890 a.n. {tenantName || 'Toko'}</li>
                      <li>• Dana/GoPay/OVO: 081234567890</li>
                    </ul>
                  </div>
                </motion.div>
              )}

              {paymentMethod === 'qris' && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 200, ease: [0.34, 1.56, 0.64, 1] }}
                  className="space-y-3 text-center"
                >
                  <div className="aspect-square rounded-xl bg-cream-100 border border-cream-200 flex items-center justify-center relative overflow-hidden">
                    <div className="w-48 h-48 bg-white rounded-lg p-2">
                      {/* QR Code placeholder - in real app, use a QR code library */}
                      <div className="w-full h-full bg-slate-900 rounded flex items-center justify-center">
                        <span className="text-white text-xs font-mono">QR CODE</span>
                      </div>
                    </div>
                    <div className="absolute bottom-2 right-2 bg-white/90 backdrop-blur px-2 py-1 rounded text-xs text-slate-500">
                      QRIS Static
                    </div>
                  </div>
                  <p className="text-sm text-slate-500">
                    Pelanggan scan QR code untuk pembayaran
                  </p>
                  <div className="rounded-lg bg-primary/5 border border-primary/20 p-3 text-sm text-primary">
                    <p className="font-medium">Menunggu pembayaran...</p>
                    <p className="text-xs mt-1">Sistem akan mendeteksi otomatis</p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Catatan */}
            <div>
              <label htmlFor="payment-note" className="block text-sm font-medium text-slate-700 mb-1.5">
                Catatan (Opsional)
              </label>
              <Textarea
                id="payment-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Catatan untuk pembayaran ini..."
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
              onClick={handleConfirm}
              disabled={disabled || !isValid}
            >
              <div className="flex items-center justify-center gap-2">
                <CreditCard className="h-5 w-5" aria-hidden="true" />
                {paymentMethod === 'cash' ? `Bayar ${formatPrice(total)}` : 'Konfirmasi Bayar'}
              </div>
            </Button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

// Quick cash calculator helper
export function CashCalculator({ amount, onSelect }: { amount: number; onSelect: (value: number) => void }) {
  const suggestions = [
    Math.ceil(amount / 1000) * 1000,
    Math.ceil(amount / 5000) * 5000,
    Math.ceil(amount / 10000) * 10000,
    Math.ceil(amount / 20000) * 20000,
    Math.ceil(amount / 50000) * 50000,
    Math.ceil(amount / 100000) * 100000,
  ].filter((v, i, arr) => arr.indexOf(v) === i && v >= amount);

  return (
    <div className="grid grid-cols-3 gap-2">
      {suggestions.slice(0, 5).map((value) => (
        <button
          key={value}
          type="button"
          onClick={() => onSelect(value)}
          className="py-2 px-3 rounded-lg border border-cream-200 bg-cream-50 text-sm font-medium text-slate-700 hover:bg-cream-100 hover:border-cream-300 transition-colors touch-target"
        >
          {formatPrice(value)}
        </button>
      ))}
    </div>
  );
}