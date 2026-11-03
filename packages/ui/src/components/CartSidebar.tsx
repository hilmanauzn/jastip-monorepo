'use client';

import * as React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../utils/cn';
import { Button } from './Button';
import { Input } from './Input';
import { Select } from './Select';
import { Badge } from './Badge';
import { Card, CardHeader, CardTitle, CardContent } from './Card';
import { Plus, Minus, Trash2, X, CreditCard, Truck, Receipt, Clock } from 'lucide-react';

export interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  jastipFee?: number;
  image?: string;
  note?: string;
}

export interface CartSidebarProps {
  items: CartItem[];
  onQuantityChange: (id: string, delta: number) => void;
  onRemove: (id: string) => void;
  onClear: () => void;
  onRestaurantChange?: (restaurantId: string) => void;
  restaurants?: { id: string; name: string }[];
  selectedRestaurant?: string;
  customerName?: string;
  customerPhone?: string;
  customerAddress?: string;
  onCustomerChange?: (field: 'name' | 'phone' | 'address', value: string) => void;
  deliveryFee?: number;
  onDeliveryFeeChange?: (fee: number) => void;
  paymentMethod?: 'cash' | 'qris' | 'transfer';
  onPaymentMethodChange?: (method: string) => void;
  note?: string;
  onNoteChange?: (note: string) => void;
  isOpen?: boolean;
  onClose?: () => void;
  className?: string;
}

function formatPrice(amount: number) {
  return `Rp ${amount.toLocaleString('id-ID')}`;
}

interface CartSidebarContentProps {
  items: CartItem[];
  subtotal: number;
  totalJastipFee: number;
  deliveryFee: number;
  total: number;
  onQuantityChange: (id: string, delta: number) => void;
  onRemove: (id: string) => void;
  onClear: () => void;
  onRestaurantChange?: (restaurantId: string) => void;
  restaurants?: { id: string; name: string }[];
  selectedRestaurant?: string;
  customerName?: string;
  customerPhone?: string;
  customerAddress?: string;
  onCustomerChange?: (field: 'name' | 'phone' | 'address', value: string) => void;
  onDeliveryFeeChange?: (fee: number) => void;
  paymentMethod?: 'cash' | 'qris' | 'transfer';
  onPaymentMethodChange?: (method: string) => void;
  note?: string;
  onNoteChange?: (note: string) => void;
}

function CartSidebarContent({
  items,
  subtotal,
  totalJastipFee,
  deliveryFee,
  total,
  onQuantityChange,
  onRemove,
  onClear,
  onRestaurantChange,
  restaurants = [],
  selectedRestaurant,
  customerName = '',
  customerPhone = '',
  customerAddress = '',
  onCustomerChange,
  onDeliveryFeeChange,
  paymentMethod = 'cash',
  onPaymentMethodChange,
  note = '',
  onNoteChange,
}: CartSidebarContentProps) {
  return (
    <div className="flex flex-col h-full lg:flex lg:h-full">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border bg-background p-4 lg:p-6">
        <h2 className="text-lg font-semibold text-foreground">Keranjang</h2>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-xs">{items.length} item</Badge>
          <Button variant="ghost" size="icon" onClick={onClear} disabled={items.length === 0} aria-label="Kosongkan keranjang">
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        </div>
      </div>

      {/* Restaurant Selector */}
      {restaurants.length > 0 && (
        <div className="p-4 lg:p-6 border-b border-border">
          <Select
            value={selectedRestaurant || ''}
            onValueChange={(v) => onRestaurantChange?.(v)}
            placeholder="Pilih restoran"
            options={restaurants.map((r) => ({ value: r.id, label: r.name }))}
            size="md"
            className="w-full"
            label="Restoran"
          />
        </div>
      )}

      {/* Items List */}
      <div className="flex-1 overflow-y-auto p-4 lg:p-6 space-y-3">
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground">
            <Truck className="h-12 w-12 mb-3 opacity-50" />
            <p className="text-sm">Keranjang kosong</p>
            <p className="text-xs">Tambah menu dari daftar</p>
          </div>
        ) : (
          items.map((item) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="flex items-start gap-3 p-3 rounded-xl bg-card border border-border"
            >
              {item.image && (
                <div className="w-16 h-16 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                  <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h4 className="font-medium text-foreground truncate">{item.name}</h4>
                    {item.note && (
                      <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{item.note}</p>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => onRemove(item.id)}
                    aria-label={`Hapus ${item.name}`}
                    className="opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <div className="flex items-center gap-1 border border-border rounded-lg">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => onQuantityChange(item.id, -1)}
                      disabled={item.quantity <= 1}
                      aria-label="Kurangi"
                    >
                      <Minus className="h-4 w-4" />
                    </Button>
                    <span className="w-8 text-center text-sm font-medium tabular-nums text-foreground">
                      {item.quantity}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => onQuantityChange(item.id, 1)}
                      aria-label="Tambah"
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                  <span className="text-sm font-semibold text-primary ml-auto">
                    {formatPrice(item.price * item.quantity)}
                  </span>
                </div>
                {(item.jastipFee && item.jastipFee > 0) && (
                  <Badge variant="outline" className="text-xs mt-1 bg-warning/10 text-warning border-warning/20">
                    Fee +{formatPrice(item.jastipFee * item.quantity)}
                  </Badge>
                )}
              </div>
            </motion.div>
          ))
        )}
      </div>

      {/* Customer Info */}
      <div className="border-t border-border p-4 lg:p-6 space-y-3">
        <h3 className="text-sm font-medium text-foreground">Data Pelanggan</h3>
        <Input
          label="Nama"
          placeholder="Nama pelanggan"
          value={customerName}
          onChange={(e) => onCustomerChange?.('name', e.target.value)}
          size="sm"
        />
        <Input
          label="Telepon"
          placeholder="No. telepon"
          type="tel"
          value={customerPhone}
          onChange={(e) => onCustomerChange?.('phone', e.target.value)}
          size="sm"
        />
        <Input
          label="Alamat"
          placeholder="Alamat pengiriman"
          value={customerAddress}
          onChange={(e) => onCustomerChange?.('address', e.target.value)}
          size="sm"
        />
      </div>

      {/* Delivery Fee */}
      <div className="border-t border-border p-4 lg:p-6 space-y-3">
        <h3 className="text-sm font-medium text-foreground">Ongkir</h3>
        <Input
          label="Biaya pengiriman"
          type="number"
          min={0}
          step={1000}
          value={deliveryFee}
          onChange={(e) => onDeliveryFeeChange?.(Number(e.target.value))}
          size="sm"
        />
      </div>

      {/* Payment Method */}
      <div className="border-t border-border p-4 lg:p-6 space-y-3">
        <h3 className="text-sm font-medium text-foreground">Metode Bayar</h3>
        <div className="flex items-center gap-4">
          {(['cash', 'qris', 'transfer'] as const).map((method) => (
            <label key={method} className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="paymentMethod"
                value={method}
                checked={paymentMethod === method}
                onChange={() => onPaymentMethodChange?.(method)}
                className="h-4 w-4 text-primary border-input focus:ring-ring"
              />
              <span className="text-sm capitalize text-foreground">{method}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Note */}
      <div className="border-t border-border p-4 lg:p-6 space-y-3">
        <h3 className="text-sm font-medium text-foreground">Catatan</h3>
        <Input
          placeholder="Catatan pesanan (opsional)"
          value={note}
          onChange={(e) => onNoteChange?.(e.target.value)}
          size="sm"
        />
      </div>

      {/* Summary */}
      <div className="border-t border-border bg-muted/30 p-4 lg:p-6 space-y-3">
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Subtotal</span>
          <span className="font-medium text-foreground">{formatPrice(subtotal)}</span>
        </div>
        {totalJastipFee > 0 && (
          <div className="flex justify-between text-sm text-warning">
            <span>Fee Jastip</span>
            <span>{formatPrice(totalJastipFee)}</span>
          </div>
        )}
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Ongkir</span>
          <span className="font-medium text-foreground">{formatPrice(deliveryFee)}</span>
        </div>
        <div className="flex justify-between text-lg font-bold text-foreground pt-2 border-t border-border">
          <span>Total</span>
          <span>{formatPrice(total)}</span>
        </div>
        <Button
          size="lg"
          className="w-full"
          disabled={items.length === 0}
          onClick={() => {}}
        >
          <CreditCard className="h-4 w-4 mr-2" />
          Bayar {formatPrice(total)}
        </Button>
      </div>
    </div>
  );
}

export function CartSidebar({
  items,
  onQuantityChange,
  onRemove,
  onClear,
  onRestaurantChange,
  restaurants = [],
  selectedRestaurant,
  customerName = '',
  customerPhone = '',
  customerAddress = '',
  onCustomerChange,
  deliveryFee = 0,
  onDeliveryFeeChange,
  paymentMethod = 'cash',
  onPaymentMethodChange,
  note = '',
  onNoteChange,
  isOpen = true,
  onClose,
  className,
}: CartSidebarProps) {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const totalJastipFee = items.reduce((sum, item) => sum + (item.jastipFee || 0) * item.quantity, 0);
  const total = subtotal + totalJastipFee + deliveryFee;

  const isMobile = typeof window !== 'undefined' && window.innerWidth < 1024;

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === 'F1') {
        e.preventDefault();
        const searchInput = document.querySelector('input[placeholder*="Cari"], input[placeholder*="Search"]') as HTMLInputElement;
        searchInput?.focus();
      }
      if (e.key === 'F2') {
        e.preventDefault();
        const nameInput = document.querySelector('input[placeholder*="Nama"], input[placeholder*="Name"]') as HTMLInputElement;
        nameInput?.focus();
      }
      if (e.key === 'F3' && isMobile) {
        e.preventDefault();
        onClose?.();
      }
      if (e.key === 'Escape') {
        onClose?.();
      }
      if (e.ctrlKey && e.key === 'Enter') {
        e.preventDefault();
        const payButton = document.querySelector('button:has(svg.lucide-credit-card), button:has-text("Bayar")') as HTMLButtonElement;
        payButton?.click();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isMobile, onClose]);

  if (!isMobile) {
    return (
      <aside className={cn('lg:flex hidden h-full flex-col border-l border-border bg-card', className)}>
        <CartSidebarContent
          items={items}
          subtotal={subtotal}
          totalJastipFee={totalJastipFee}
          deliveryFee={deliveryFee}
          total={total}
          onQuantityChange={onQuantityChange}
          onRemove={onRemove}
          onClear={onClear}
          onRestaurantChange={onRestaurantChange}
          restaurants={restaurants}
          selectedRestaurant={selectedRestaurant}
          customerName={customerName}
          customerPhone={customerPhone}
          customerAddress={customerAddress}
          onCustomerChange={onCustomerChange}
          onDeliveryFeeChange={onDeliveryFeeChange}
          paymentMethod={paymentMethod}
          onPaymentMethodChange={onPaymentMethodChange}
          note={note}
          onNoteChange={onNoteChange}
        />
      </aside>
    );
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-slate-900/30 backdrop-blur-sm lg:hidden"
            onClick={onClose}
            aria-hidden="true"
          />
          <motion.div
            initial={{ opacity: 0, y: '100%' }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed bottom-0 left-0 right-0 z-50 max-h-[85vh] bg-card border-t border-border rounded-t-2xl lg:hidden flex flex-col"
            role="dialog"
            aria-modal="true"
            aria-label="Keranjang belanja"
          >
            <div className="flex items-center justify-between p-4 border-b border-border sticky top-0 bg-card z-10">
              <h2 className="text-lg font-semibold text-foreground">Keranjang</h2>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-xs">{items.length} item</Badge>
                <Button variant="ghost" size="icon" onClick={onClose} aria-label="Tutup keranjang">
                  <X className="h-5 w-5" />
                </Button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto">
              <CartSidebarContent
                items={items}
                subtotal={subtotal}
                totalJastipFee={totalJastipFee}
                deliveryFee={deliveryFee}
                total={total}
                onQuantityChange={onQuantityChange}
                onRemove={onRemove}
                onClear={onClear}
                onRestaurantChange={onRestaurantChange}
                restaurants={restaurants}
                selectedRestaurant={selectedRestaurant}
                customerName={customerName}
                customerPhone={customerPhone}
                customerAddress={customerAddress}
                onCustomerChange={onCustomerChange}
                onDeliveryFeeChange={onDeliveryFeeChange}
                paymentMethod={paymentMethod}
                onPaymentMethodChange={onPaymentMethodChange}
                note={note}
                onNoteChange={onNoteChange}
              />
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

export { CartSidebar as default };