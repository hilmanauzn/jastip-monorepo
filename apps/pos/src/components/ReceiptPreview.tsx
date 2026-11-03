'use client';

import * as React from 'react';
import { motion } from 'framer-motion';
import { cn } from '@jastip/ui';
import { Button } from '@jastip/ui/components/Button';
import { Card } from '@jastip/ui/components/Card';
import { Badge } from '@jastip/ui/components/Badge';
import { X, Printer, CheckCircle, CreditCard, Truck, Receipt } from 'lucide-react';

export interface ReceiptItem {
  name: string;
  quantity: number;
  price: number;
  jastipFee?: number;
  note?: string;
}

export interface ReceiptData {
  orderId: string;
  orderNumber: string;
  tenantName: string;
  tenantSlug: string;
  tenantPhone?: string;
  tenantAddress?: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  items: ReceiptItem[];
  subtotal: number;
  totalJastipFee: number;
  deliveryFee: number;
  total: number;
  paymentMethod: 'cash' | 'qris' | 'transfer';
  paymentStatus: 'paid' | 'pending' | 'failed';
  note?: string;
  createdAt: Date;
  cashReceived?: number;
  changeAmount?: number;
}

function formatPrice(amount: number) {
  return `Rp ${amount.toLocaleString('id-ID')}`;
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

interface ReceiptPreviewProps {
  data: ReceiptData;
  onPrint?: () => void;
  onClose?: () => void;
  className?: string;
  showActions?: boolean;
}

export function ReceiptPreview({
  data,
  onPrint,
  onClose,
  className,
  showActions = true,
}: ReceiptPreviewProps) {
  const [isPrinting, setIsPrinting] = React.useState(false);

  const handlePrint = () => {
    setIsPrinting(true);
    onPrint?.();
    // Give time for print dialog
    setTimeout(() => setIsPrinting(false), 1000);
  };

  const paymentMethodLabels = {
    cash: 'Tunai',
    qris: 'QRIS',
    transfer: 'Transfer',
  };

  const paymentStatusConfig = {
    paid: { variant: 'success-subtle' as const, label: 'Lunas', icon: CheckCircle },
    pending: { variant: 'warning-subtle' as const, label: 'Pending', icon: CreditCard },
    failed: { variant: 'destructive' as const, label: 'Gagal', icon: CreditCard },
  };

  const statusConfig = paymentStatusConfig[data.paymentStatus];

  return (
    <div className={cn('w-full max-w-[320px] mx-auto', className)}>
      {/* Screen Preview */}
      <Card className="overflow-hidden bg-white" role="region" aria-label="Pratinjau struk">
        <div className="p-4 print:receipt-container">
          {/* Header */}
          <div className="text-center mb-4 border-b border-cream-200 pb-4">
            <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-2">
              <Receipt className="h-6 w-6 text-primary" aria-hidden="true" />
            </div>
            <h3 className="font-bold text-slate-900 text-lg">{data.tenantName}</h3>
            {data.tenantPhone && (
              <p className="text-xs text-slate-500 mt-0.5">{data.tenantPhone}</p>
            )}
            {data.tenantAddress && (
              <p className="text-xs text-slate-500 line-clamp-1">{data.tenantAddress}</p>
            )}
            <p className="text-xs text-slate-400 mt-1">{data.tenantSlug}.jastip.com</p>
          </div>

          {/* Order Info */}
          <div className="mb-4 space-y-1 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">No. Pesanan</span>
              <span className="font-mono font-semibold text-slate-900">{data.orderNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Tanggal</span>
              <span className="font-mono text-slate-900">{formatDate(data.createdAt)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Pelanggan</span>
              <span className="font-medium text-slate-900 truncate pr-2">{data.customerName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Metode</span>
              <span className="font-medium text-slate-900 capitalize">{paymentMethodLabels[data.paymentMethod]}</span>
            </div>
          </div>

          {/* Status Badge */}
          <div className="mb-4 flex justify-center">
            <Badge variant={statusConfig.variant} className="gap-1">
              <statusConfig.icon className="h-3 w-3" aria-hidden="true" />
              {statusConfig.label}
            </Badge>
          </div>

          {/* Items */}
          <div className="mb-4 border-t border-cream-200 pt-3 space-y-3">
            {data.items.map((item, index) => (
              <div key={index} className="space-y-1">
                <div className="flex justify-between">
                  <span className="font-medium text-slate-900 truncate pr-2">{item.name}</span>
                  <span className="font-mono text-slate-900 whitespace-nowrap">{formatPrice(item.price)}</span>
                </div>
                <div className="flex justify-between text-xs text-slate-500">
                  <span>x{item.quantity}</span>
                  <span className="font-mono">{formatPrice(item.price * item.quantity)}</span>
                </div>
                {item.jastipFee && item.jastipFee > 0 && (
                  <div className="flex justify-between text-xs text-orange-600">
                    <span>Fee Jastip</span>
                    <span className="font-mono">{formatPrice(item.jastipFee * item.quantity)}</span>
                  </div>
                )}
                {item.note && (
                  <p className="text-xs text-slate-400 italic pl-2">Catatan: {item.note}</p>
                )}
              </div>
            ))}
          </div>

          {/* Totals */}
          <div className="border-t border-cream-200 pt-3 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Subtotal</span>
              <span className="font-mono tabular-nums text-slate-900">{formatPrice(data.subtotal)}</span>
            </div>
            {data.totalJastipFee > 0 && (
              <div className="flex justify-between text-orange-600">
                <span>Fee Jastip</span>
                <span className="font-mono tabular-nums">{formatPrice(data.totalJastipFee)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-slate-500">Ongkir</span>
              <span className="font-mono tabular-nums text-slate-900">{formatPrice(data.deliveryFee)}</span>
            </div>
            <div className="h-px bg-cream-200 my-1" />
            <div className="flex justify-between text-base font-bold">
              <span>TOTAL</span>
              <span className="tabular-nums text-primary">{formatPrice(data.total)}</span>
            </div>

            {/* Cash/Change for cash payments */}
            {data.paymentMethod === 'cash' && data.cashReceived !== undefined && (
              <>
                <div className="flex justify-between text-slate-500">
                  <span>Dibayar</span>
                  <span className="font-mono tabular-nums">{formatPrice(data.cashReceived)}</span>
                </div>
                <div className="flex justify-between text-success font-bold">
                  <span>Kembalian</span>
                  <span className="tabular-nums">{formatPrice((data.changeAmount || 0))}</span>
                </div>
              </>
            )}
          </div>

          {/* Footer */}
          <div className="mt-4 pt-3 border-t border-cream-200 text-center">
            {data.note && (
              <p className="text-xs text-slate-500 mb-2 italic">"{data.note}"</p>
            )}
            <p className="text-xs text-slate-400">Terima kasih telah berbelanja!</p>
            <p className="text-xs text-slate-400 mt-1">Struk ini sebagai bukti pembayaran</p>
          </div>

          {/* Cut line */}
          <div className="receipt-cut my-2 border-t border-dashed border-cream-300" aria-hidden="true" />
        </div>

        {/* Actions - not printed */}
        {showActions && (
          <div className="no-print p-4 border-t border-cream-200 bg-cream-50 flex gap-3">
            {onClose && (
              <Button
                variant="ghost"
                size="sm"
                className="flex-1 touch-target"
                onClick={onClose}
              >
                Tutup
              </Button>
            )}
            <Button
              variant="default"
              size="sm"
              className="flex-1 touch-target"
              onClick={handlePrint}
              disabled={isPrinting}
            >
              <Printer className="h-4 w-4 mr-1.5" aria-hidden="true" />
              {isPrinting ? 'Mencetak...' : 'Cetak Struk'}
            </Button>
          </div>
        )}
      </Card>

      {/* Print-only full width version */}
      <div className="no-print hidden print:block w-full max-w-none mx-0 p-0">
        <div className="receipt-container p-4 font-mono text-[12px] leading-[1.4]">
          <div className="text-center mb-3">
            <h3 className="font-bold text-lg">{data.tenantName}</h3>
            {data.tenantPhone && <p>{data.tenantPhone}</p>}
            {data.tenantAddress && <p>{data.tenantAddress}</p>}
            <p>{data.tenantSlug}.jastip.com</p>
          </div>
          <div className="border-t border-dashed my-2" />
          <div className="mb-3 text-left">
            <div>No. Pesanan: {data.orderNumber}</div>
            <div>Tanggal: {formatDate(data.createdAt)}</div>
            <div>Pelanggan: {data.customerName}</div>
            <div>Metode: {paymentMethodLabels[data.paymentMethod]}</div>
          </div>
          <div className="border-t border-dashed my-2" />
          {data.items.map((item, index) => (
            <div key={index} className="mb-2">
              <div>{item.name}</div>
              <div className="text-left">
                <span className="inline-block w-1/3">x{item.quantity}</span>
                <span className="inline-block w-1/3 text-right">{formatPrice(item.price)}</span>
                <span className="inline-block w-1/3 text-right">{formatPrice(item.price * item.quantity)}</span>
              </div>
              {item.jastipFee && item.jastipFee > 0 && (
                <div className="text-right text-xs">Fee: {formatPrice(item.jastipFee * item.quantity)}</div>
              )}
            </div>
          ))}
          <div className="border-t border-dashed my-2" />
          <div className="mb-1 flex justify-between"><span>Subtotal</span><span>{formatPrice(data.subtotal)}</span></div>
          {data.totalJastipFee > 0 && <div className="mb-1 flex justify-between"><span>Fee Jastip</span><span>{formatPrice(data.totalJastipFee)}</span></div>}
          <div className="mb-1 flex justify-between"><span>Ongkir</span><span>{formatPrice(data.deliveryFee)}</span></div>
          <div className="border-t border-dashed my-1" />
          <div className="mb-2 flex justify-between font-bold"><span>TOTAL</span><span>{formatPrice(data.total)}</span></div>
          {data.paymentMethod === 'cash' && data.cashReceived !== undefined && (
            <>
              <div className="mb-1 flex justify-between"><span>Dibayar</span><span>{formatPrice(data.cashReceived)}</span></div>
              <div className="mb-2 flex justify-between font-bold"><span>Kembalian</span><span>{formatPrice(data.changeAmount || 0)}</span></div>
            </>
          )}
          <div className="border-t border-dashed my-2" />
          {data.note && <div className="mb-2 text-center italic">"{data.note}"</div>}
          <div className="text-center">Terima kasih telah berbelanja!</div>
          <div className="text-center">Struk ini sebagai bukti pembayaran</div>
        </div>
      </div>
    </div>
  );
}

// Full-screen modal version for mobile
export function ReceiptPreviewModal({
  data,
  onPrint,
  onClose,
  isOpen = true,
  className,
}: ReceiptPreviewProps & { isOpen: boolean }) {
  if (!isOpen) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/30 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Pratinjau struk pembayaran"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className={cn(
          'w-full max-w-[360px] rounded-2xl bg-white shadow-warm-lg overflow-hidden',
          className
        )}
      >
        <div className="p-3 flex items-center justify-between border-b border-cream-200 bg-cream-50">
          <h3 className="font-semibold text-slate-900">Pratinjau Struk</h3>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Tutup">
            <X className="h-5 w-5" />
          </Button>
        </div>
        <div className="p-4 max-h-[70vh] overflow-y-auto">
          <ReceiptPreview data={data} onPrint={onPrint} onClose={onClose} showActions={false} />
        </div>
        <div className="p-3 border-t border-cream-200 bg-cream-50 flex gap-3">
          <Button variant="outline" size="sm" className="flex-1 touch-target" onClick={onClose}>
            Tutup
          </Button>
          <Button variant="default" size="sm" className="flex-1 touch-target" onClick={onPrint}>
            <Printer className="h-4 w-4 mr-1.5" />
            Cetak
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}