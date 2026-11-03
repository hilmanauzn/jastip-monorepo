import type { Meta, StoryObj } from '@storybook/react';
import React from 'react';
import { 
  Button, 
  Card, 
  CardHeader, 
  CardTitle, 
  CardContent, 
  Badge, 
  Table, 
  TableHeader, 
  TableBody, 
  TableRow, 
  TableHead, 
  TableCell,
  StatCard,
  Input,
  Select,
  Avatar,
} from '@jastip/ui';
import { 
  Users, 
  CreditCard, 
  DollarSign, 
  TrendingUp, 
  TrendingDown,
  Menu,
  LogOut,
  User,
  Settings,
  ChevronDown,
  Home,
  BarChart3,
  List,
  Settings as SettingsIcon,
  Plus,
} from 'lucide-react';

const meta: Meta = {
  title: 'Dashboard/Layout',
  parameters: {
    layout: 'fullscreen',
  },
  decorators: [
    (Story) => React.createElement('div', { className: "min-h-screen bg-cream-50" },
      React.createElement(Story)
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof meta>;

// Responsive Stats Grid with mobile-first layout
export const StatsGrid: Story = {
  render: () => React.createElement('div', { className: "p-4 sm:p-6 lg:p-8" },
    React.createElement('div', { className: "grid gap-4 sm:gap-6" +
      " grid-cols-1" +
      " sm:grid-cols-2" +
      " lg:grid-cols-4" +
      " max-w-full mx-auto" +
      " [&>*]:min-w-0" +
      " lg:[&>*:nth-child(-n+4)]:min-w-[280px]" }, // Allow shrink on mobile, min-width on desktop
      React.createElement(StatCard, { 
        title: "Total Pesanan", 
        value: "1,234", 
        change: "+12%", 
        changeType: "positive",
        icon: React.createElement(Users, { className: "h-6 w-6" })
      }),
      React.createElement(StatCard, { 
        title: "Pendapatan", 
        value: "Rp 312.500.000", 
        change: "+18%", 
        changeType: "positive",
        icon: React.createElement(DollarSign, { className: "h-6 w-6" })
      }),
      React.createElement(StatCard, { 
        title: "Pelanggan Baru", 
        value: "89", 
        change: "+5%", 
        changeType: "positive",
        icon: React.createElement(User, { className: "h-6 w-6" })
      }),
      React.createElement(StatCard, { 
        title: "Jastip Fee", 
        value: "Rp 31.250.000", 
        change: "-2%", 
        changeType: "negative",
        icon: React.createElement(CreditCard, { className: "h-6 w-6" })
      }),
    )
  ),
};

// Mobile-first responsive table with card fallback
export const OrdersTable: Story = {
  render: () => React.createElement('div', { className: "p-4 sm:p-6 lg:p-8" },
    React.createElement(Card, { className: "overflow-hidden" },
      React.createElement(CardHeader, { className: "flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-6" },
        React.createElement(CardTitle, { className: "text-xl sm:text-2xl" }, "Pesanan Terbaru"),
        React.createElement('div', { className: "flex items-center gap-2" },
          React.createElement(Input, { 
            placeholder: "Cari pesanan...", 
            className: "w-full sm:w-64",
            size: "sm"
          }),
          React.createElement(Select, { 
            className: "w-full sm:w-40", 
            size: "sm",
            options: [
              { value: "all", label: "Semua" },
              { value: "pending", label: "Pending" },
              { value: "preparing", label: "Preparing" },
              { value: "ready", label: "Ready" },
              { value: "delivered", label: "Delivered" },
            ],
            placeholder: "Status"
          }),
        )
      ),
      React.createElement('div', { className: "overflow-x-auto" },
        React.createElement(Table, null,
          React.createElement(TableHeader, { className: "bg-cream-100" },
            React.createElement(TableRow, null,
              React.createElement(TableHead, { className: "px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider" }, "No. Pesanan"),
              React.createElement(TableHead, { className: "px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider hidden sm:table-cell" }, "Pelanggan"),
              React.createElement(TableHead, { className: "px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider hidden md:table-cell" }, "Restoran"),
              React.createElement(TableHead, { className: "px-4 py-3 text-right text-xs font-medium text-slate-500 uppercase tracking-wider hidden lg:table-cell" }, "Total"),
              React.createElement(TableHead, { className: "px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider" }, "Status"),
              React.createElement(TableHead, { className: "px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider" }, "Pembayaran"),
              React.createElement(TableHead, { className: "px-4 py-3 text-right text-xs font-medium text-slate-500 uppercase tracking-wider" }, "Aksi"),
            )
          ),
          React.createElement(TableBody, null,
            ordersData.map((order, i) => React.createElement(TableRow, { key: i, className: "card-hover border-t border-cream-200 transition-colors hover:bg-cream-50" },
              React.createElement(TableCell, { className: "px-4 py-3 font-mono tabular-nums font-medium text-sm" }, order.id),
              React.createElement(TableCell, { className: "px-4 py-3 hidden sm:table-cell" }, order.customer),
              React.createElement(TableCell, { className: "px-4 py-3 hidden md:table-cell" }, order.restaurant),
              React.createElement(TableCell, { className: "px-4 py-3 text-right font-mono tabular-nums font-medium hidden lg:table-cell" }, order.total),
              React.createElement(TableCell, { className: "px-4 py-3" }, React.createElement(OrderStatusBadge, { status: order.status })),
              React.createElement(TableCell, { className: "px-4 py-3" }, React.createElement(PaymentStatusBadge, { status: order.payment })),
              React.createElement(TableCell, { className: "px-4 py-3 text-right" },
                React.createElement(Button, { variant: "ghost", size: "sm", className: "h-8 w-8 p-0" },
                  React.createElement(Menu, { className: "h-4 w-4" })
                )
              ),
            ))
          )
        )
      ),
      // Mobile card view
      React.createElement('div', { className: "sm:hidden p-4 space-y-3 border-t border-cream-200" },
        ordersData.map((order, i) => React.createElement(Card, { key: i, className: "p-4 card-hover border-cream-200" },
          React.createElement('div', { className: "flex items-start justify-between gap-2" },
            React.createElement('div', { className: "flex-1 min-w-0" },
              React.createElement('p', { className: "font-mono tabular-nums font-medium text-sm truncate" }, order.id),
              React.createElement('p', { className: "text-sm text-slate-600 truncate" }, order.customer),
              React.createElement('p', { className: "text-xs text-slate-500 truncate" }, order.restaurant),
            ),
            React.createElement('div', { className: "flex items-center gap-2 text-right" },
              React.createElement('span', { className: "font-mono tabular-nums font-medium text-sm text-slate-900" }, order.total),
              React.createElement(OrderStatusBadge, { status: order.status }),
              React.createElement(PaymentStatusBadge, { status: order.payment }),
            )
          )
        ))
      )
    )
  ),
};

// Responsive Dashboard Layout with Sidebar
export const DashboardLayout: Story = {
  render: () => React.createElement('div', { className: "min-h-screen bg-cream-50 flex" },
    // Sidebar
    React.createElement('aside', { className: "fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-cream-200 transform transition-spring duration-300 lg:relative lg:translate-x-0 lg:fixed lg:inset-y-0 lg:left-0 lg:z-auto flex flex-col" },
      React.createElement('div', { className: "p-4 border-b border-cream-200" },
        React.createElement('h1', { className: "text-xl font-bold text-primary flex items-center gap-2" },
          React.createElement(Home, { className: "h-6 w-6" }),
          "Jastip"
        )
      ),
      React.createElement('nav', { className: "flex-1 p-4 space-y-1 overflow-y-auto" },
        navItems.map(item => React.createElement('button', { 
          key: item.label,
          className: `w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-spring duration-200 
            ${item.active 
              ? 'bg-primary text-primary-foreground shadow-warm-sm' 
              : 'text-slate-600 hover:bg-cream-100 hover:text-slate-900'
            }`
        },
          React.createElement(item.icon, { className: "h-5 w-5 flex-shrink-0" }),
          item.label
        ))
      ),
      React.createElement('div', { className: "p-4 border-t border-cream-200" },
        React.createElement('button', { className: "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-cream-100 hover:text-slate-900 transition-spring duration-200" },
          React.createElement(LogOut, { className: "h-5 w-5 flex-shrink-0" }),
          "Keluar"
        )
      )
    ),
    // Main content
    React.createElement('div', { className: "flex-1 lg:ml-64 min-h-screen flex flex-col" },
      // Top bar
      React.createElement('header', { className: "sticky top-0 z-40 bg-white/80 backdrop-blur-sm border-b border-cream-200 lg:hidden" },
        React.createElement('div', { className: "flex items-center justify-between p-4" },
          React.createElement('h1', { className: "text-lg font-bold text-slate-900" }, "Dashboard"),
          React.createElement(Button, { variant: "ghost", size: "icon", className: "touch-target-comfortable" },
            React.createElement(Menu, { className: "h-6 w-6" })
          )
        )
      ),
      // Content
      React.createElement('main', { className: "flex-1 p-4 sm:p-6 lg:p-8" },
        React.createElement('div', { className: "mb-6 sm:mb-8" },
          React.createElement('h2', { className: "text-2xl sm:text-3xl font-bold text-slate-900" }, "Ringkasan"),
          React.createElement('p', { className: "mt-1 text-slate-500" }, "Ikuti performa toko Anda hari ini")
        ),
        React.createElement('div', { className: "grid gap-4 sm:gap-6" +
          " grid-cols-1" +
          " sm:grid-cols-2" +
          " lg:grid-cols-4" +
          " [&>*]:min-w-0" +
          " lg:[&>*:nth-child(-n+4)]:min-w-[280px]" },
          React.createElement(StatCard, { 
            title: "Total Pesanan", 
            value: "1,234", 
            change: "+12%", 
            changeType: "positive",
            icon: React.createElement(Users, { className: "h-6 w-6" })
          }),
          React.createElement(StatCard, { 
            title: "Pendapatan", 
            value: "Rp 312.500.000", 
            change: "+18%", 
            changeType: "positive",
            icon: React.createElement(DollarSign, { className: "h-6 w-6" })
          }),
          React.createElement(StatCard, { 
            title: "Pelanggan Baru", 
            value: "89", 
            change: "+5%", 
            changeType: "positive",
            icon: React.createElement(User, { className: "h-6 w-6" })
          }),
          React.createElement(StatCard, { 
            title: "Jastip Fee", 
            value: "Rp 31.250.000", 
            change: "-2%", 
            changeType: "negative",
            icon: React.createElement(CreditCard, { className: "h-6 w-6" })
          }),
        ),
        React.createElement('div', { className: "mt-6 sm:mt-8 grid gap-6 lg:grid-cols-3" },
          React.createElement(Card, { className: "lg:col-span-2 overflow-hidden" },
            React.createElement(CardHeader, { className: "p-6" },
              React.createElement(CardTitle, { className: "text-lg font-semibold" }, "Grafik Pesanan")
            ),
            React.createElement(CardContent, { className: "p-6 pt-0 h-80" },
              React.createElement('div', { className: "h-full flex items-center justify-center text-slate-400" }, "Chart Area")
            )
          ),
          React.createElement(Card, { className: "p-6" },
            React.createElement(CardHeader, { className: "mb-4" },
              React.createElement(CardTitle, { className: "text-lg font-semibold" }, "Quick Actions")
            ),
            React.createElement('div', { className: "grid gap-3 sm:grid-cols-2" },
              React.createElement(Button, { className: "h-20 flex flex-col items-center justify-center gap-2 text-left p-4 rounded-xl border border-cream-200 hover:border-primary/50 transition-spring" },
                React.createElement(Plus, { className: "h-6 w-6 text-primary" }),
                React.createElement('span', { className: "text-sm font-medium" }, "Pesanan Baru"),
                React.createElement('span', { className: "text-xs text-slate-500" }, "Buat pesanan manual")
              ),
              React.createElement(Button, { variant: "outline", className: "h-20 flex flex-col items-center justify-center gap-2 text-left p-4 rounded-xl transition-spring" },
                React.createElement(Users, { className: "h-6 w-6 text-slate-600" }),
                React.createElement('span', { className: "text-sm font-medium" }, "Pelanggan"),
                React.createElement('span', { className: "text-xs text-slate-500" }, "Kelola pelanggan")
              ),
              React.createElement(Button, { variant: "outline", className: "h-20 flex flex-col items-center justify-center gap-2 text-left p-4 rounded-xl transition-spring" },
                React.createElement(BarChart3, { className: "h-6 w-6 text-slate-600" }),
                React.createElement('span', { className: "text-sm font-medium" }, "Laporan"),
                React.createElement('span', { className: "text-xs text-slate-500" }, "Lihat laporan")
              ),
              React.createElement(Button, { variant: "outline", className: "h-20 flex flex-col items-center justify-center gap-2 text-left p-4 rounded-xl transition-spring" },
                React.createElement(SettingsIcon, { className: "h-6 w-6 text-slate-600" }),
                React.createElement('span', { className: "text-sm font-medium" }, "Pengaturan"),
                React.createElement('span', { className: "text-xs text-slate-500" }, "Atur toko")
              ),
            )
          )
        )
      )
    )
  ),
};

export const MobileFirstCards: Story = {
  render: () => React.createElement('div', { className: "p-4 sm:p-6 lg:p-8" },
    React.createElement('div', { className: "space-y-4 sm:space-y-6" },
      // Single column on mobile, multi-column on larger screens
      React.createElement('div', { className: "grid gap-4" +
        " grid-cols-1" +
        " sm:grid-cols-2" +
        " lg:grid-cols-3" +
        " xl:grid-cols-4" },
        Array.from({ length: 8 }).map((_, i) => React.createElement(Card, { key: i, className: "p-6 card-hover transition-spring" },
          React.createElement('div', { className: "w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary mb-4" },
            React.createElement(BarChart3, { className: "h-6 w-6" })
          ),
          React.createElement('h3', { className: "font-semibold text-slate-900 mb-1" }, `Card ${i + 1}`),
          React.createElement('p', { className: "text-sm text-slate-500" }, "Responsive card that adapts to screen size")
        ))
      ),
      React.createElement('div', { className: "grid gap-4" +
        " grid-cols-1" +
        " md:grid-cols-2" +
        " lg:grid-cols-3" },
        Array.from({ length: 6 }).map((_, i) => React.createElement(Card, { key: `wide-${i}`, className: "p-6 card-hover transition-spring" },
          React.createElement('div', { className: "flex items-center justify-between mb-4" },
            React.createElement('h3', { className: "font-semibold text-slate-900" }, `Wide Card ${i + 1}`),
            React.createElement(Badge, { variant: "outline", className: "bg-primary/10 text-primary" }, "Active")
          ),
          React.createElement('p', { className: "text-slate-600 mb-4" }, "Content that reflows nicely on mobile and desktop"),
          React.createElement('div', { className: "flex items-center gap-2" },
            React.createElement(Button, { size: "sm" }, "Action"),
            React.createElement(Button, { variant: "outline", size: "sm" }, "Detail"),
          )
        ))
      ),
    )
  ),
};

export const ResponsiveForms: Story = {
  render: () => React.createElement('div', { className: "p-4 sm:p-6 lg:p-8 max-w-3xl mx-auto" },
    React.createElement(Card, { className: "p-6" },
      React.createElement(CardHeader, null,
        React.createElement(CardTitle, null, "Form Responsif"),
        React.createElement('p', { className: "text-sm text-slate-500 mt-1" }, "Form fields stack on mobile, inline on desktop")
      ),
      React.createElement(CardContent, { className: "space-y-4 sm:space-y-6" },
        React.createElement('div', { className: "grid gap-4 sm:grid-cols-2" },
          React.createElement('div', { className: "space-y-1.5" },
            React.createElement('label', { className: "text-sm font-medium text-slate-700" }, "Nama Lengkap"),
            React.createElement(Input, { placeholder: "Masukkan nama", className: "w-full" })
          ),
          React.createElement('div', { className: "space-y-1.5" },
            React.createElement('label', { className: "text-sm font-medium text-slate-700" }, "Email"),
            React.createElement(Input, { type: "email", placeholder: "email@contoh.com", className: "w-full" })
          ),
        ),
        React.createElement('div', { className: "grid gap-4 sm:grid-cols-3" },
          React.createElement('div', { className: "space-y-1.5" },
            React.createElement('label', { className: "text-sm font-medium text-slate-700" }, "Telepon"),
            React.createElement(Input, { placeholder: "08xx-xxxx-xxxx", className: "w-full" })
          ),
          React.createElement('div', { className: "space-y-1.5 sm:col-span-2" },
            React.createElement('label', { className: "text-sm font-medium text-slate-700" }, "Alamat"),
            React.createElement(Input, { placeholder: "Jl. Contoh No. 123", className: "w-full" })
          ),
        ),
        React.createElement('div', { className: "grid gap-4 sm:grid-cols-2" },
          React.createElement('div', { className: "space-y-1.5" },
            React.createElement('label', { className: "text-sm font-medium text-slate-700" }, "Kota"),
            React.createElement(Select, { className: "w-full",
              options: [
                { value: "jakarta", label: "Jakarta" },
                { value: "bandung", label: "Bandung" },
                { value: "surabaya", label: "Surabaya" },
              ],
              placeholder: "Pilih kota"
            })
          ),
          React.createElement('div', { className: "space-y-1.5" },
            React.createElement('label', { className: "text-sm font-medium text-slate-700" }, "Provinsi"),
            React.createElement(Select, { className: "w-full",
              options: [
                { value: "dkijakarta", label: "DKI Jakarta" },
                { value: "jabar", label: "Jawa Barat" },
                { value: "jatim", label: "Jawa Timur" },
              ],
              placeholder: "Pilih provinsi"
            })
          ),
        ),
        React.createElement('div', { className: "flex flex-col sm:flex-row gap-3 pt-4 border-t border-cream-200" },
          React.createElement(Button, { variant: "outline", className: "flex-1" }, "Batal"),
          React.createElement(Button, { className: "flex-1" }, "Simpan"),
        )
      )
    )
  ),
};

function OrderStatusBadge({ status }: { status: string }) {
  const variants: Record<string, string> = {
    pending: 'bg-warning/10 text-warning border-warning/20',
    preparing: 'bg-info/10 text-info border-info/20',
    ready: 'bg-success/10 text-success border-success/20',
    delivered: 'bg-primary/10 text-primary border-primary/20',
    cancelled: 'bg-error/10 text-error border-error/20',
  };
  return React.createElement(Badge, { variant: "outline", className: `${variants[status] || variants.pending} px-2.5 py-1 text-xs` }, status);
}

function PaymentStatusBadge({ status }: { status: string }) {
  const variants: Record<string, string> = {
    paid: 'bg-success/10 text-success border-success/20',
    unpaid: 'bg-warning/10 text-warning border-warning/20',
    refunded: 'bg-info/10 text-info border-info/20',
  };
  return React.createElement(Badge, { variant: "outline", className: `${variants[status] || variants.unpaid} px-2.5 py-1 text-xs` }, status);
}

const navItems = [
  { label: 'Dashboard', icon: Home, active: true },
  { label: 'Pesanan', icon: List, active: false },
  { label: 'Menu', icon: CreditCard, active: false },
  { label: 'Analitik', icon: BarChart3, active: false },
  { label: 'Pengaturan', icon: SettingsIcon, active: false },
];

const ordersData = [
  { id: 'ORD-20250115-A1B2', customer: 'Budi Santoso', restaurant: 'Warung Bu Siti', total: 'Rp 45.000', status: 'ready', payment: 'paid' },
  { id: 'ORD-20250115-C3D4', customer: 'Siti Rahayu', restaurant: 'RM Padang', total: 'Rp 78.000', status: 'preparing', payment: 'unpaid' },
  { id: 'ORD-20250115-E5F6', customer: 'Ahmad Wijaya', restaurant: 'Bakso Pak Joko', total: 'Rp 32.000', status: 'delivered', payment: 'paid' },
  { id: 'ORD-20250115-G7H8', customer: 'Dewi Lestari', restaurant: 'Sate Bang Udin', total: 'Rp 95.000', status: 'pending', payment: 'unpaid' },
];