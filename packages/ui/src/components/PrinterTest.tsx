'use client';

import * as React from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, Check, Printer } from 'lucide-react';
import { cn } from '../utils/cn';
import { Button } from './Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './Card';
import { Modal } from './Modal';
import { PrintReceipt, type ReceiptItem } from './PrintReceipt';

export interface PrinterTestProps {
  onTest?: () => void | Promise<void>;
  shopName?: string;
  className?: string;
}

type TestStatus = 'idle' | 'loading' | 'success' | 'error';

const SAMPLE_ITEMS: ReceiptItem[] = [
  { name: 'Nasi Goreng Spesial', quantity: 2, price: 25000 },
  { name: 'Es Teh Manis', quantity: 2, price: 8000 },
];

const ERROR_MESSAGE = 'Gagal mencetak. Periksa koneksi printer lalu coba lagi.';

/** PrinterTest — kartu tes cetak printer dengan modal pratinjau struk. */
export function PrinterTest({
  onTest,
  shopName = 'Toko Makmur',
  className,
}: PrinterTestProps) {
  const [open, setOpen] = React.useState(false);
  const [status, setStatus] = React.useState<TestStatus>('idle');
  const [receiptDate, setReceiptDate] = React.useState<Date>(() => new Date());
  const mountedRef = React.useRef(true);

  React.useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const loading = status === 'loading';
  const error = status === 'error' ? ERROR_MESSAGE : null;

  const handleOpen = () => {
    setReceiptDate(new Date());
    setStatus((previous) => (previous === 'error' ? 'idle' : previous));
    setOpen(true);
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && loading) return;
    setOpen(nextOpen);
  };

  const handlePrint = async () => {
    setStatus('loading');
    try {
      if (onTest) {
        await onTest();
      } else if (typeof window !== 'undefined') {
        window.print();
      }
      if (!mountedRef.current) return;
      setStatus('success');
      setOpen(false);
    } catch {
      if (!mountedRef.current) return;
      setStatus('error');
    }
  };

  return (
    <Card className={cn('w-full max-w-md', className)}>
      <CardHeader>
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <CardTitle>Tes Printer</CardTitle>
            <CardDescription>
              Pastikan printer siap sebelum mulai melayani pesanan.
            </CardDescription>
          </div>
          <span
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"
            aria-hidden="true"
          >
            <Printer className="h-6 w-6" />
          </span>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {status === 'success' ? (
          <div className="flex flex-col items-center gap-3 py-2 text-center">
            <motion.span
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 320, damping: 20 }}
              className="flex h-14 w-14 items-center justify-center rounded-full bg-success/10 text-success"
              aria-hidden="true"
            >
              <Check className="h-7 w-7" />
            </motion.span>
            <p
              className="text-base font-semibold text-foreground"
              role="status"
              aria-live="polite"
            >
              Printer siap dipakai!
            </p>
            <Button
              type="button"
              variant="outline"
              size="xl"
              fullWidth
              onClick={handleOpen}
            >
              Tes Lagi
            </Button>
          </div>
        ) : (
          <>
            {error && !open && (
              <p
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </p>
            )}
            <Button type="button" size="xl" fullWidth onClick={handleOpen}>
              <Printer className="mr-2 h-5 w-5" aria-hidden="true" />
              Tes Cetak Printer
            </Button>
          </>
        )}
      </CardContent>

      <Modal
        open={open}
        onOpenChange={handleOpenChange}
        title="Pratinjau Struk Tes"
        description="Periksa struk tes sebelum mencetak ke printer."
        size="lg"
      >
        <div className="space-y-4">
          <div className="flex max-h-[55vh] justify-center overflow-y-auto rounded-xl bg-muted p-4">
            <PrintReceipt
              shopName={shopName}
              tagline="Belanja mudah, harga bersahabat"
              orderNumber="TEST-PRINTER"
              date={receiptDate}
              items={SAMPLE_ITEMS}
              subtotal={66000}
              jastipFee={5000}
              ongkir={10000}
              grandTotal={81000}
              paymentMethod="Tunai"
              paymentStatus="Lunas"
              footer="Struk tes printer"
            />
          </div>
          {error && (
            <p
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </p>
          )}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="secondary"
              size="xl"
              onClick={() => handleOpenChange(false)}
              disabled={loading}
            >
              Batal
            </Button>
            <Button
              type="button"
              size="xl"
              onClick={handlePrint}
              loading={loading}
              loadingText="Mencetak..."
            >
              Cetak Sekarang
            </Button>
          </div>
        </div>
      </Modal>
    </Card>
  );
}
