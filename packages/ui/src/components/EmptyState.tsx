'use client';

import * as React from 'react';
import { motion } from 'framer-motion';
import { cn } from '../utils/cn';
import { Button } from './Button';

export interface EmptyStateProps {
  title?: string;
  description?: string;
  action?: React.ReactNode;
  secondaryAction?: React.ReactNode;
  illustration?: 'box' | 'menu' | 'order' | 'customer' | 'tenant' | 'analytics' | 'search' | 'generic';
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'full';
}

const illustrations = {
  box: (
    <svg viewBox="0 0 120 120" className="w-24 h-24 text-primary/60" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 60 L60 30 L100 60 L60 90 Z" strokeDasharray="4 2"/>
      <path d="M60 30 L60 90" strokeDasharray="4 2"/>
      <path d="M20 60 L100 60" strokeDasharray="4 2"/>
      <path d="M60 15 L60 30" strokeWidth="2"/>
      <path d="M60 90 L60 105" strokeWidth="2"/>
      <circle cx="60" cy="60" r="8" strokeWidth="2"/>
    </svg>
  ),
  menu: (
    <svg viewBox="0 0 120 120" className="w-24 h-24 text-primary/60" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="15" y="25" width="90" height="70" rx="8" strokeDasharray="4 2"/>
      <path d="M25 40 L95 40" strokeDasharray="4 2"/>
      <path d="M25 55 L85 55" strokeDasharray="4 2"/>
      <path d="M25 70 L75 70" strokeDasharray="4 2"/>
      <circle cx="100" cy="75" r="12" strokeWidth="2"/>
      <path d="M95 75 L105 75" strokeWidth="2"/>
      <path d="M100 70 L100 80" strokeWidth="2"/>
    </svg>
  ),
  order: (
    <svg viewBox="0 0 120 120" className="w-24 h-24 text-primary/60" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 90 L30 50 L90 50 L100 90" strokeDasharray="4 2"/>
      <path d="M30 50 L40 90" strokeDasharray="4 2"/>
      <path d="M90 50 L80 90" strokeDasharray="4 2"/>
      <circle cx="45" cy="95" r="8" strokeWidth="2"/>
      <circle cx="95" cy="95" r="8" strokeWidth="2"/>
      <path d="M60 20 L60 50" strokeWidth="2" strokeDasharray="2 2"/>
      <path d="M50 30 L70 30" strokeWidth="2" strokeDasharray="2 2"/>
    </svg>
  ),
  customer: (
    <svg viewBox="0 0 120 120" className="w-24 h-24 text-primary/60" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="60" cy="40" r="22" strokeDasharray="4 2"/>
      <path d="M15 100 Q60 70 105 100" strokeDasharray="4 2"/>
      <circle cx="45" cy="35" r="3" fill="currentColor"/>
      <circle cx="75" cy="35" r="3" fill="currentColor"/>
      <path d="M45 50 Q60 58 75 50" strokeWidth="2"/>
    </svg>
  ),
  tenant: (
    <svg viewBox="0 0 120 120" className="w-24 h-24 text-primary/60" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 80 L30 30 L90 30 L100 80" strokeDasharray="4 2"/>
      <path d="M35 30 L35 80" strokeDasharray="4 2"/>
      <path d="M65 30 L65 80" strokeDasharray="4 2"/>
      <rect x="38" y="40" width="12" height="12" rx="2" strokeDasharray="4 2"/>
      <rect x="68" y="40" width="12" height="12" rx="2" strokeDasharray="4 2"/>
      <rect x="53" y="55" width="14" height="14" rx="2" strokeDasharray="4 2"/>
      <path d="M60 62 L60 69" strokeWidth="2"/>
    </svg>
  ),
  analytics: (
    <svg viewBox="0 0 120 120" className="w-24 h-24 text-primary/60" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 95 L20 20 L100 20" strokeDasharray="4 2"/>
      <path d="M30 85 L45 55 L60 70 L75 40 L90 30" strokeWidth="2" strokeDasharray="6 3"/>
      <circle cx="30" cy="85" r="4" fill="currentColor"/>
      <circle cx="45" cy="55" r="4" fill="currentColor"/>
      <circle cx="60" cy="70" r="4" fill="currentColor"/>
      <circle cx="75" cy="40" r="4" fill="currentColor"/>
      <circle cx="90" cy="30" r="4" fill="currentColor"/>
    </svg>
  ),
  search: (
    <svg viewBox="0 0 120 120" className="w-24 h-24 text-primary/60" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="48" cy="48" r="28" strokeDasharray="4 2"/>
      <path d="M70 70 L95 95" strokeDasharray="4 2"/>
      <path d="M48 20 L48 40" strokeWidth="2" strokeDasharray="2 2"/>
      <path d="M28 48 L44 48" strokeWidth="2" strokeDasharray="2 2"/>
    </svg>
  ),
  generic: (
    <svg viewBox="0 0 120 120" className="w-24 h-24 text-primary/60" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="60" cy="60" r="40" strokeDasharray="4 2"/>
      <path d="M60 35 L60 55" strokeWidth="3" strokeLinecap="round"/>
      <circle cx="60" cy="80" r="3" fill="currentColor"/>
    </svg>
  ),
};

const encouragingCopy: Record<string, { titles: string[]; descriptions: string[] }> = {
  box: {
    titles: ['Belum ada paket', 'Kotak kosong', 'Siap dikemas'],
    descriptions: ['Yuk buat paket pertama Anda', 'Mulai pengemasan dari sini', 'Pelanggan menunggu pesanan'],
  },
  menu: {
    titles: ['Menu masih kosong', 'Belum ada hidangan', 'Dapur siap beraksi'],
    descriptions: ['Tambah menu favorit pelanggan', 'Mulai dengan menu andalan', 'Pelanggan lapar menunggu'],
  },
  order: {
    titles: ['Belum ada pesanan', 'Antrian kosong', 'Siap menerima order'],
    descriptions: ['Pesanan pertama akan segera datang', 'Mulai layani pelanggan hari ini', 'Dapur siap memasak'],
  },
  customer: {
    titles: ['Belum ada pelanggan', 'Daftar kosong', 'Siap menyambut'],
    descriptions: ['Tambah pelanggan pertama Anda', 'Mulai bangun basis pelanggan', 'Mereka menunggu dilayani'],
  },
  tenant: {
    titles: ['Belum ada tenant', 'Belum ada toko', 'Platform siap'],
    descriptions: ['Tambah toko pertama Anda', 'Mulai onboarding merchant', 'Ekosistem menunggu berkembang'],
  },
  analytics: {
    titles: ['Belum ada data', 'Grafik kosong', 'Siap merekam'],
    descriptions: ['Data akan muncul saat ada aktivitas', 'Mulai transaksi untuk melihat analitik', 'Wawasan akan hadir segera'],
  },
  search: {
    titles: ['Tidak ditemukan', 'Hasil kosong', 'Coba kata kunci lain'],
    descriptions: ['Periksa ejaan atau filter', 'Gunakan kata kunci lebih umum', 'Reset filter untuk melihat semua'],
  },
  generic: {
    titles: ['Belum ada data', 'Masih kosong', 'Siap diisi'],
    descriptions: ['Mulai dengan menambah data pertama', 'Klik tombol di bawah untuk memulai', 'Kami siap membantu Anda'],
  },
};

export function EmptyState({
  title,
  description,
  action,
  secondaryAction,
  illustration = 'generic',
  className,
  size = 'md',
}: EmptyStateProps) {
  const illus = illustrations[illustration];
  const copy = encouragingCopy[illustration] || encouragingCopy.generic;
  const displayTitle = title || copy.titles[0];
  const displayDescription = description || copy.descriptions[0];

  const sizeStyles = {
    sm: 'py-6 px-4',
    md: 'py-12 px-6',
    lg: 'py-16 px-8',
    full: 'py-20 px-8',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        'flex flex-col items-center text-center bg-card border border-border rounded-2xl',
        sizeStyles[size],
        className
      )}
    >
      {illus}
      <h3 className="mt-6 text-lg font-semibold text-foreground">{displayTitle}</h3>
      <p className="mt-2 text-sm text-muted-foreground max-w-sm">{displayDescription}</p>
      {(action || secondaryAction) && (
        <div className="mt-6 flex items-center justify-center gap-3 flex-wrap">
          {action}
          {secondaryAction && (
            <Button variant="ghost" size="sm">
              {secondaryAction}
            </Button>
          )}
        </div>
      )}
    </motion.div>
  );
}

export const EmptyStates = {
  noBoxes: (action?: React.ReactNode) => (
    <EmptyState illustration="box" action={action} />
  ),
  noMenu: (action?: React.ReactNode) => (
    <EmptyState illustration="menu" action={action} />
  ),
  noOrders: (action?: React.ReactNode) => (
    <EmptyState illustration="order" action={action} />
  ),
  noCustomers: (action?: React.ReactNode) => (
    <EmptyState illustration="customer" action={action} />
  ),
  noTenants: (action?: React.ReactNode) => (
    <EmptyState illustration="tenant" action={action} />
  ),
  noAnalytics: (action?: React.ReactNode) => (
    <EmptyState illustration="analytics" action={action} />
  ),
  noResults: (action?: React.ReactNode) => (
    <EmptyState illustration="search" action={action} />
  ),
  generic: (action?: React.ReactNode) => (
    <EmptyState illustration="generic" action={action} />
  ),
};

export { EmptyState as default };