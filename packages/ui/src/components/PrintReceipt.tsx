'use client';

import * as React from 'react';
import { Printer } from 'lucide-react';
import { cn, formatCurrency, formatDateTime } from '../utils/cn';
import { Button } from './Button';

export interface ReceiptItem {
  name: string;
  quantity: number;
  price: number;
  note?: string | null;
}

export interface PrintReceiptProps {
  shopName: string;
  tagline?: string;
  orderNumber: string;
  date?: Date | string;
  customerName?: string;
  customerPhone?: string;
  destination?: string;
  items: ReceiptItem[];
  subtotal?: number;
  jastipFee?: number;
  taxService?: number;
  taxCharge?: number;
  ongkir?: number;
  grandTotal?: number;
  paymentMethod?: string;
  paymentStatus?: string;
  notes?: string;
  qrDataUrl?: string;
  footer?: string;
  paperWidth?: '58mm' | '80mm';
  showPrintButton?: boolean;
  onPrint?: () => void;
  className?: string;
}

const PAPER_WIDTH_PX: Record<'58mm' | '80mm', number> = {
  '58mm': 220,
  '80mm': 302,
};

function ReceiptDivider(): React.ReactElement {
  return <div className="my-2 border-t border-dashed border-current" role="separator" />;
}

/** PrintReceipt — pratinjau struk thermal monospace dengan gaya cetak 58mm / 80mm. */
export function PrintReceipt({
  shopName,
  tagline,
  orderNumber,
  date,
  customerName,
  customerPhone,
  destination,
  items,
  subtotal,
  jastipFee,
  taxService,
  taxCharge,
  ongkir,
  grandTotal,
  paymentMethod,
  paymentStatus,
  notes,
  qrDataUrl,
  footer = 'Terima kasih sudah belanja!',
  paperWidth = '58mm',
  showPrintButton = false,
  onPrint,
  className,
}: PrintReceiptProps) {
  const itemsSubtotal = items.reduce((total, item) => total + item.quantity * item.price, 0);
  const computedSubtotal = subtotal ?? itemsSubtotal;
  const fee = jastipFee ?? 0;
  const tax = (taxService ?? 0) + (taxCharge ?? 0);
  const shipping = ongkir ?? 0;
  const computedGrandTotal = grandTotal ?? computedSubtotal + fee + tax + shipping;

  const showJastip = jastipFee != null;
  const showTax = taxService != null || taxCharge != null;
  const showOngkir = ongkir != null;

  const formattedDate = date ? formatDateTime(date) : null;
  const paperPx = PAPER_WIDTH_PX[paperWidth];

  const handlePrint = () => {
    if (onPrint) {
      onPrint();
      return;
    }
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  const printStyles = `
@media print {
  @page {
    size: ${paperWidth} auto;
    margin: 0;
  }
  .no-print,
  .jastip-receipt-print-btn {
    display: none !important;
  }
  .jastip-receipt {
    width: ${paperWidth} !important;
    max-width: ${paperWidth} !important;
    margin: 0 auto !important;
    padding: 4mm !important;
    border: none !important;
    border-radius: 0 !important;
    background: white !important;
    color: black !important;
    box-shadow: none !important;
    font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace !important;
    font-size: 11px !important;
    line-height: 1.4 !important;
  }
  .jastip-receipt * {
    color: black !important;
    background: transparent !important;
    box-shadow: none !important;
  }
}
`;

  return (
    <div className={cn('flex w-fit max-w-full flex-col items-center gap-3', className)}>
      <style>{printStyles}</style>
      <article
        className="jastip-receipt mx-auto rounded-md border border-border bg-white p-4 font-mono text-[11px] leading-relaxed text-black shadow-warm-sm"
        style={{ width: `${paperPx}px`, maxWidth: '100%' }}
        aria-label={`Struk pesanan ${orderNumber}`}
      >
        <header className="text-center">
          <p className="text-sm font-bold leading-tight">{shopName}</p>
          {tagline && <p className="mt-0.5 text-[10px] opacity-80">{tagline}</p>}
        </header>

        <ReceiptDivider />

        <div className="space-y-0.5">
          <div className="flex justify-between gap-2">
            <span>No. Pesanan</span>
            <span className="font-semibold tabular-nums">{orderNumber}</span>
          </div>
          {formattedDate && (
            <div className="flex justify-between gap-2">
              <span>Tanggal</span>
              <span className="text-right tabular-nums">{formattedDate}</span>
            </div>
          )}
          {customerName && (
            <div className="flex justify-between gap-2">
              <span>Pelanggan</span>
              <span className="text-right">{customerName}</span>
            </div>
          )}
          {customerPhone && (
            <div className="flex justify-between gap-2">
              <span>Telepon</span>
              <span className="text-right tabular-nums">{customerPhone}</span>
            </div>
          )}
          {destination && (
            <div className="flex justify-between gap-2">
              <span>Tujuan</span>
              <span className="text-right">{destination}</span>
            </div>
          )}
        </div>

        <ReceiptDivider />

        <div>
          {items.map((item, index) => (
            <div key={`${item.name}-${index}`} className="mb-1 last:mb-0">
              <div className="flex items-start justify-between gap-2">
                <span className="break-words">
                  {item.quantity}x {item.name}
                </span>
                <span className="whitespace-nowrap tabular-nums">
                  {formatCurrency(item.quantity * item.price)}
                </span>
              </div>
              {item.note && (
                <p className="break-words pl-3 text-[10px] opacity-80">Catatan: {item.note}</p>
              )}
            </div>
          ))}
          {items.length === 0 && <p className="text-center opacity-70">Belum ada item</p>}
        </div>

        {notes && (
          <>
            <ReceiptDivider />
            <p className="break-words">Catatan: {notes}</p>
          </>
        )}

        <ReceiptDivider />

        <div className="space-y-0.5">
          <div className="flex justify-between gap-2">
            <span>Subtotal</span>
            <span className="tabular-nums">{formatCurrency(computedSubtotal)}</span>
          </div>
          {showJastip && (
            <div className="flex justify-between gap-2">
              <span>Jastip</span>
              <span className="tabular-nums">{formatCurrency(fee)}</span>
            </div>
          )}
          {showTax && (
            <div className="flex justify-between gap-2">
              <span>Pajak</span>
              <span className="tabular-nums">{formatCurrency(tax)}</span>
            </div>
          )}
          {showOngkir && (
            <div className="flex justify-between gap-2">
              <span>Ongkir</span>
              <span className="tabular-nums">{formatCurrency(shipping)}</span>
            </div>
          )}
        </div>

        <ReceiptDivider />

        <div className="flex justify-between gap-2 text-[13px] font-bold">
          <span>Grand Total</span>
          <span className="tabular-nums">{formatCurrency(computedGrandTotal)}</span>
        </div>

        {(paymentMethod || paymentStatus) && (
          <>
            <ReceiptDivider />
            <div className="space-y-0.5">
              {paymentMethod && (
                <div className="flex justify-between gap-2">
                  <span>Pembayaran</span>
                  <span className="text-right">{paymentMethod}</span>
                </div>
              )}
              {paymentStatus && (
                <div className="flex justify-between gap-2">
                  <span>Status</span>
                  <span className="text-right font-semibold">{paymentStatus}</span>
                </div>
              )}
            </div>
          </>
        )}

        {qrDataUrl && (
          <div className="my-2 flex justify-center">
            <img src={qrDataUrl} alt="Kode QR struk" className="h-24 w-24" />
          </div>
        )}

        {footer && (
          <>
            <ReceiptDivider />
            <p className="text-center text-[10px]">{footer}</p>
          </>
        )}
      </article>

      {showPrintButton && (
        <Button
          type="button"
          size="xl"
          fullWidth
          className="no-print jastip-receipt-print-btn"
          onClick={handlePrint}
          style={{ width: `${paperPx}px`, maxWidth: '100%' }}
        >
          <Printer className="mr-2 h-4 w-4" aria-hidden="true" />
          Cetak Struk
        </Button>
      )}
    </div>
  );
}
