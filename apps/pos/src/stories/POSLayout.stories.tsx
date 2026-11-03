import type { Meta, StoryObj } from '@storybook/react';
import React from 'react';
import { 
  Button, 
  Card, 
  CardHeader, 
  CardTitle, 
  CardContent, 
  Badge, 
  Input, 
  Select, 
  Table, 
  TableHeader, 
  TableBody, 
  TableRow, 
  TableHead, 
  TableCell,
  StatCard,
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
  Search,
  ChevronLeft,
  ChevronRight,
  X,
  Plus as PlusIcon,
  Minus,
  Trash2,
  Receipt,
  Truck,
  Clock,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';

const meta: Meta = {
  title: 'POS/Layout',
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

// Responsive POS Layout - Mobile first with drawer sidebar
export const POSLayout: Story = {
  render: () => {
    const [sidebarOpen, setSidebarOpen] = React.useState(false);
    const [activeTab, setActiveTab] = React.useState<'menu' | 'cart'>('menu');
    
    return React.createElement('div', { className: "min-h-screen bg-cream-50 flex" },
      // Mobile drawer overlay
      sidebarOpen && React.createElement('div', { 
        className: "fixed inset-0 z-40 bg-black/50 lg:hidden",
        onClick: () => setSidebarOpen(false),
        "aria-hidden": "true"
      }),
      
      // Sidebar / Cart Drawer
      React.createElement('aside', { 
        className: `fixed inset-y-0 left-0 z-50 w-72 sm:w-80 bg-white border-r border-cream-200 transform transition-spring duration-300 lg:relative lg:translate-x-0 lg:z-auto flex flex-col ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`
      },
        React.createElement('div', { className: "p-4 border-b border-cream-200 flex items-center justify-between" },
          React.createElement('div', { className: "flex items-center gap-2 flex-1 min-w-0" },
            React.createElement('svg', { className: "h-8 w-8 text-primary flex-shrink-0", fill: "none", stroke: "currentColor", viewBox: "0 0 24 24" },
              React.createElement('path', { strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 2, d: "M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" })
            ),
            React.createElement('span', { className: "text-xl font-bold text-slate-900 truncate" }, "Jastip POS")
          ),
          React.createElement('button', { 
            className: "lg:hidden p-2 rounded-lg hover:bg-cream-100 transition-colors",
            onClick: () => setSidebarOpen(false),
            "aria-label": "Tutup sidebar"
          },
            React.createElement(X, { className: "h-5 w-5 text-slate-600" })
          )
        ),
        React.createElement('p', { className: "px-4 py-2 text-sm text-slate-500 border-b border-cream-200 truncate" }, "toko-demo.jastip.com"),

        // Mobile tab navigation
        React.createElement('div', { className: "lg:hidden border-b border-cream-200" },
          React.createElement('div', { className: "flex" },
            React.createElement('button', {
              className: `flex-1 py-3 px-4 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'menu' ? 'border-primary text-primary' : 'border-transparent text-slate-500'
              }`,
              onClick: () => setActiveTab('menu')
            }, "Menu"),
            React.createElement('button', {
              className: `flex-1 py-3 px-4 text-sm font-medium border-b-2 transition-colors relative ${
                activeTab === 'cart' ? 'border-primary text-primary' : 'border-transparent text-slate-500'
              }`,
              onClick: () => setActiveTab('cart')
            },
              "Keranjang",
              React.createElement('span', { className: "ml-2 px-1.5 py-0.5 text-xs bg-primary text-primary-foreground rounded-full" }, "3")
            ),
          )
        ),

        React.createElement('nav', { className: `flex-1 p-4 space-y-4 overflow-y-auto lg:block ${activeTab === 'cart' && 'lg:hidden' ? 'hidden' : ''}` },
          React.createElement('div', null,
            React.createElement('label', { className: "block text-sm font-medium text-slate-700 mb-1" }, "Pilih Restoran"),
            React.createElement(Select, {
              placeholder: "Pilih restoran",
              options: [
                { value: '', label: 'Semua Restoran' },
                { value: '1', label: 'Warung Bu Siti' },
                { value: '2', label: 'RM Padang' },
                { value: '3', label: 'Bakso Pak Joko' },
              ]
            })
          ),
        ),

        // Cart content (shown in sidebar on desktop, in drawer on mobile)
        React.createElement('div', { className: `pt-4 border-t lg:block ${activeTab === 'menu' && 'lg:hidden' ? 'hidden' : ''}` },
          React.createElement('div', { className: "flex items-center justify-between mb-4" },
            React.createElement('h3', { className: "text-sm font-semibold text-slate-500 uppercase tracking-wider" }, "Keranjang (3)"),
          ),
          React.createElement('div', { className: "space-y-2 max-h-[300px] overflow-y-auto pr-1" },
            React.createElement(CartItem, { name: "Nasi Goreng Spesial", price: 25000, quantity: 2 }),
            React.createElement(CartItem, { name: "Es Teh Manis", price: 5000, quantity: 1 }),
            React.createElement(CartItem, { name: "Ayam Goreng", price: 18000, quantity: 1 }),
          ),
          React.createElement('div', { className: "mt-4 pt-4 border-t space-y-2" },
            React.createElement('div', { className: "flex justify-between text-sm" },
              React.createElement('span', { className: "text-slate-500" }, "Subtotal"),
              React.createElement('span', { className: "font-medium tabular-nums" }, "Rp 73.000")
            ),
            React.createElement('div', { className: "flex justify-between text-sm" },
              React.createElement('span', { className: "text-slate-500" }, "Ongkir"),
              React.createElement('span', { className: "font-medium tabular-nums" }, "Rp 5.000")
            ),
            React.createElement('div', { className: "flex justify-between text-lg font-bold" },
              React.createElement('span', null, "Total"),
              React.createElement('span', { className: "tabular-nums text-primary" }, "Rp 78.000")
            ),
          )
        )
      ),

      // Main Content
      React.createElement('div', { className: "flex-1 lg:ml-0 min-h-screen flex flex-col" },
        // Top bar - Mobile header with menu button
        React.createElement('header', { className: "sticky top-0 z-30 bg-white/80 backdrop-blur-sm border-b border-cream-200" },
          React.createElement('div', { className: "flex items-center justify-between p-4 lg:p-6" },
            React.createElement('div', { className: "flex items-center gap-3" },
              React.createElement('button', { 
                className: "lg:hidden p-2 rounded-lg hover:bg-cream-100 transition-colors touch-target-comfortable",
                onClick: () => setSidebarOpen(true),
                "aria-label": "Buka sidebar"
              },
                React.createElement(Menu, { className: "h-6 w-6 text-slate-600" })
              ),
              React.createElement('h1', { className: "text-lg sm:text-xl font-semibold text-slate-900" }, "Buat Pesanan Baru"),
            ),
            React.createElement('div', { className: "flex items-center gap-3 lg:gap-4" },
              React.createElement('div', { className: "hidden sm:flex items-center gap-2 px-3 py-1.5 bg-cream-100 rounded-full" },
                React.createElement(User, { className: "h-4 w-4 text-slate-600" }),
                React.createElement('span', { className: "text-sm text-slate-700" }, "Kasir Demo"),
              ),
              React.createElement(Badge, { variant: "default", className: "hidden sm:inline-flex" }, "STAFF"),
            )
          )
        ),

        // Main content area
        React.createElement('main', { className: "flex-1 p-4 lg:p-6 overflow-auto" },
          // Mobile-only tab bar
          React.createElement('div', { className: "lg:hidden mb-4" },
            React.createElement('div', { className: "flex bg-cream-100 rounded-xl p-1" },
              React.createElement('button', {
                className: `flex-1 py-2.5 px-3 text-sm font-medium rounded-lg transition-colors ${
                  activeTab === 'menu' ? 'bg-white text-primary shadow-warm-sm' : 'text-slate-500'
                }`,
                onClick: () => setActiveTab('menu')
              }, "Menu"),
              React.createElement('button', {
                className: `flex-1 py-2.5 px-3 text-sm font-medium rounded-lg transition-colors relative ${
                  activeTab === 'cart' ? 'bg-white text-primary shadow-warm-sm' : 'text-slate-500'
                }`,
                onClick: () => setActiveTab('cart')
              },
                React.createElement('span', { className: "flex items-center justify-center gap-1" },
                  "Keranjang",
                  React.createElement('span', { className: "px-1.5 py-0.5 text-xs bg-primary text-primary-foreground rounded-full" }, "3")
                )
              ),
            )
          ),

          // Menu Panel
          React.createElement('div', { className: `space-y-6 ${activeTab === 'cart' && 'lg:hidden' ? 'hidden' : ''}` },
            React.createElement('div', { className: "flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4" },
              React.createElement('h2', { className: "text-lg font-semibold" }, "Menu Makanan"),
              React.createElement('div', { className: "flex flex-col sm:flex-row gap-2 w-full sm:w-auto" },
                React.createElement(Input, { 
                  placeholder: "Cari menu...", 
                  className: "w-full sm:w-64",
                  leftIcon: React.createElement(Search, { className: "h-4 w-4 text-slate-400" }),
                  size: "sm"
                }),
                React.createElement(Select, { 
                  className: "w-full sm:w-40", 
                  size: "sm",
                  options: [
                    { value: "", label: "Semua" },
                    { value: "makanan", label: "Makanan" },
                    { value: "minuman", label: "Minuman" },
                    { value: "snack", label: "Snack" },
                  ],
                  placeholder: "Kategori"
                })
              )
            ),

            React.createElement(MenuCategory, { title: "Makanan Berat", children: [
              React.createElement(MenuCard, { name: "Nasi Goreng Spesial", description: "Nasi goreng + telur + ayam", price: 25000, category: "makanan", jastipFee: 2500 }),
              React.createElement(MenuCard, { name: "Ayam Goreng", description: "Ayam goreng kriuk + nasi", price: 18000, category: "makanan", jastipFee: 1800 }),
              React.createElement(MenuCard, { name: "Bakso Malang", description: "Bakso + mie + pangsit", price: 22000, category: "makanan", jastipFee: 2200 }),
            ] }),

            React.createElement(MenuCategory, { title: "Minuman", children: [
              React.createElement(MenuCard, { name: "Es Teh Manis", description: "Teh manis segar", price: 5000, category: "minuman", jastipFee: 500 }),
              React.createElement(MenuCard, { name: "Es Jeruk Peras", description: "Jeruk peras segar", price: 8000, category: "minuman", jastipFee: 800 }),
              React.createElement(MenuCard, { name: "Kopi Hitam", description: "Kopi tubruk manis", price: 7000, category: "minuman", jastipFee: 700 }),
            ] }),
          ),

          // Order Panel (Right side on desktop, below on mobile)
          React.createElement('div', { className: `space-y-4 lg:mt-0 ${activeTab === 'menu' && 'lg:hidden' ? 'hidden' : ''}` },
            React.createElement(Card, null,
              React.createElement(CardHeader, null,
                React.createElement('div', { className: "flex items-center justify-between" },
                  React.createElement(CardTitle, null, "Detail Pelanggan"),
                )
              ),
              React.createElement(CardContent, { className: "space-y-3 sm:space-y-4" },
                React.createElement('div', { className: "space-y-1.5" },
                  React.createElement('label', { className: "text-sm font-medium text-slate-700" }, "Nama pelanggan"),
                  React.createElement(Input, { placeholder: "Masukkan nama", value: "Budi Santoso", className: "w-full" })
                ),
                React.createElement('div', { className: "space-y-1.5" },
                  React.createElement('label', { className: "text-sm font-medium text-slate-700" }, "No. WhatsApp"),
                  React.createElement(Input, { placeholder: "08xx-xxxx-xxxx", value: "0812-3456-7890", className: "w-full" })
                ),
                React.createElement('div', { className: "space-y-1.5" },
                  React.createElement('label', { className: "text-sm font-medium text-slate-700" }, "Alamat pengiriman"),
                  React.createElement(Input, { placeholder: "Jl. Contoh No. 123", value: "Jl. Sudirman No. 123, Jakarta", className: "w-full" })
                ),
                React.createElement('div', { className: "grid gap-3 sm:grid-cols-2" },
                  React.createElement('div', { className: "space-y-1.5" },
                    React.createElement('label', { className: "text-sm font-medium text-slate-700" }, "Ongkir (Rp)"),
                    React.createElement(Input, { type: "number", placeholder: "0", value: "5000", className: "w-full" })
                  ),
                  React.createElement('div', { className: "space-y-1.5" },
                    React.createElement('label', { className: "text-sm font-medium text-slate-700" }, "Jenis Pembayaran"),
                    React.createElement(Select, { 
                      className: "w-full",
                      options: [
                        { value: "cash", label: "Tunai" },
                        { value: "qris", label: "QRIS" },
                        { value: "transfer", label: "Transfer Bank" },
                      ],
                      placeholder: "Pilih pembayaran"
                    })
                  ),
                ),
                React.createElement('div', { className: "space-y-1.5" },
                  React.createElement('label', { className: "text-sm font-medium text-slate-700" }, "Catatan pesanan"),
                  React.createElement('textarea', { className: "w-full p-3 border border-cream-300 rounded-xl focus:border-primary focus:ring-2 focus:ring-primary/20 resize-none", placeholder: "Catatan tambahan...", rows: 2 })
                ),
              )
            ),

            React.createElement(Card, null,
              React.createElement(CardHeader, null,
                React.createElement(CardTitle, null, "Ringkasan Pesanan")
              ),
              React.createElement(CardContent, { className: "space-y-3" },
                React.createElement(OrderSummaryRow, { label: "Subtotal", value: "Rp 73.000" }),
                React.createElement(OrderSummaryRow, { label: "Jastip Fee", value: "Rp 7.300", type: "fee" }),
                React.createElement(OrderSummaryRow, { label: "Ongkir", value: "Rp 5.000" }),
                React.createElement('hr', { className: "border-cream-200" }),
                React.createElement(OrderSummaryRow, { label: "Total Bayar", value: "Rp 85.300", isTotal: true }),
                React.createElement(Button, { variant: "default", size: "lg", className: "w-full mt-2 touch-target-comfortable" }, "Bayar & Cetak Struk"),
              )
            ),
          )
        )
      )
    );
  },
};

// Responsive Receipt Preview with print styles
export const ReceiptPreview: Story = {
  render: () => React.createElement('div', { className: "p-4 sm:p-8 max-w-[320px] mx-auto" },
    React.createElement('div', { className: "mb-4 sm:mb-6 print:hidden flex gap-2 justify-center" },
      React.createElement(Button, { variant: "outline", size: "sm", className: "touch-target-comfortable" }, "Cetak"),
      React.createElement(Button, { variant: "secondary", size: "sm", className: "touch-target-comfortable" }, "Simpan PDF")
    ),
    React.createElement(Card, { className: "bg-white shadow-warm-lg" },
      React.createElement('div', { className: "p-4 print:p-0 font-mono text-sm leading-relaxed" },
        // Header
        React.createElement('div', { className: "text-center mb-4 print:mb-3" },
          React.createElement('div', { className: "font-bold text-base sm:text-lg" }, "JASTIP POS"),
          React.createElement('div', { className: "text-xs text-slate-500" }, "toko-demo.jastip.com"),
          React.createElement('div', { className: "text-xs text-slate-500" }, "Jl. Contoh No. 123, Jakarta"),
          React.createElement('div', { className: "text-xs text-slate-500" }, "Telp: 021-1234567"),
        ),
        React.createElement('hr', { className: "border-dashed border-cream-300 my-3 print:my-2" }),
        // Transaction info
        React.createElement('div', { className: "space-y-1 mb-3 print:mb-2 text-xs" },
          React.createElement('div', { className: "flex justify-between" },
            React.createElement('span', null, "No. Struk:"),
            React.createElement('span', { className: "font-medium" }, "TRX-20250115-A1B2")
          ),
          React.createElement('div', { className: "flex justify-between" },
            React.createElement('span', null, "Tanggal:"),
            React.createElement('span', null, "15 Jan 2025 14:30")
          ),
          React.createElement('div', { className: "flex justify-between" },
            React.createElement('span', null, "Kasir:"),
            React.createElement('span', null, "Kasir Demo")
          ),
          React.createElement('div', { className: "flex justify-between" },
            React.createElement('span', null, "Pelanggan:"),
            React.createElement('span', null, "Budi Santoso")
          ),
        ),
        React.createElement('hr', { className: "border-dashed border-cream-300 my-3 print:my-2" }),
        // Items
        React.createElement('div', { className: "space-y-2 mb-3 print:mb-2" },
          React.createElement(ReceiptItem, { name: "Nasi Goreng Spesial", qty: 2, price: 25000, total: 50000 }),
          React.createElement(ReceiptItem, { name: "Es Teh Manis", qty: 1, price: 5000, total: 5000 }),
          React.createElement(ReceiptItem, { name: "Ayam Goreng", qty: 1, price: 18000, total: 18000 }),
        ),
        React.createElement('hr', { className: "border-dashed border-cream-300 my-3 print:my-2" }),
        // Totals
        React.createElement('div', { className: "space-y-1 mb-3 print:mb-2 text-xs" },
          React.createElement('div', { className: "flex justify-between" },
            React.createElement('span', null, "Subtotal"),
            React.createElement('span', null, "Rp 73.000")
          ),
          React.createElement('div', { className: "flex justify-between text-orange-600" },
            React.createElement('span', null, "Jastip Fee (10%)"),
            React.createElement('span', { className: "font-medium" }, "Rp 7.300")
          ),
          React.createElement('div', { className: "flex justify-between" },
            React.createElement('span', null, "Ongkir"),
            React.createElement('span', null, "Rp 5.000")
          ),
        ),
        React.createElement('hr', { className: "border-cream-300 my-3 print:my-2" }),
        React.createElement('div', { className: "flex justify-between text-base sm:text-lg font-bold mb-3 print:mb-2" },
          React.createElement('span', null, "TOTAL"),
          React.createElement('span', { className: "text-primary" }, "Rp 85.300")
        ),
        React.createElement('hr', { className: "border-cream-300 my-3 print:my-2" }),
        React.createElement('div', { className: "space-y-1 mb-3 print:mb-2 text-xs" },
          React.createElement('div', { className: "flex justify-between" },
            React.createElement('span', null, "Bayar (Tunai)"),
            React.createElement('span', null, "Rp 100.000")
          ),
          React.createElement('div', { className: "flex justify-between" },
            React.createElement('span', null, "Kembalian"),
            React.createElement('span', { className: "font-medium" }, "Rp 14.700")
          ),
        ),
        React.createElement('hr', { className: "border-dashed border-cream-300 my-3 print:my-2" }),
        // Footer
        React.createElement('div', { className: "text-center text-xs text-slate-500 space-y-1" },
          React.createElement('p', null, "Terima kasih telah berbelanja!"),
          React.createElement('p', null, "Simpan struk ini sebagai bukti pembayaran"),
          React.createElement('p', null, "Keluhan: 0800-123-4567"),
        ),
        React.createElement('div', { className: "text-center mt-4 print:mt-3" },
          React.createElement('svg', { className: "mx-auto h-12 w-12 sm:h-16 sm:w-16", viewBox: "0 0 100 100" },
            React.createElement('g', { fill: "none", stroke: "#000", strokeWidth: "2" },
              React.createElement('rect', { x: "10", y: "10", width: "80", height: "80", rx: "10" }),
              React.createElement('path', { d: "M25 50 L45 70 L75 30" })
            )
          )
        ),
      )
    )
  ),
};

// Responsive Menu Grid
export const MenuGrid: Story = {
  render: () => React.createElement('div', { className: "p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto" },
    React.createElement('div', { className: "mb-4 sm:mb-6" },
      React.createElement('h2', { className: "text-xl sm:text-2xl font-semibold mb-2" }, "Menu Grid Layout"),
      React.createElement('p', { className: "text-slate-500" }, "Responsive: 1 kolom mobile, 2 tablet, 3 desktop, 4 XL")
    ),
    React.createElement('div', { className: "grid gap-3 sm:gap-4" +
      " grid-cols-1" +
      " sm:grid-cols-2" +
      " lg:grid-cols-3" +
      " xl:grid-cols-4" },
      menuItems.map(item => React.createElement(MenuCard, { key: item.name, ...item }))
    )
  ),
};

// Responsive Cart Sidebar
export const CartSidebar: Story = {
  render: () => React.createElement('div', { className: "p-4 sm:p-6 lg:p-8 max-w-sm mx-auto" },
    React.createElement('div', { className: "bg-white rounded-2xl border border-cream-200 shadow-warm-md overflow-hidden h-[500px] sm:h-[600px] flex flex-col" },
      React.createElement('div', { className: "p-4 border-b border-cream-200 flex items-center justify-between" },
        React.createElement(CardTitle, { className: "text-lg" }, "Keranjang"),
        React.createElement(Badge, { variant: "default" }, "3 items")
      ),
      React.createElement('div', { className: "flex-1 overflow-y-auto p-4 space-y-3" },
        React.createElement(CartItem, { name: "Nasi Goreng Spesial", price: 25000, quantity: 2, onQuantityChange: () => {}, onRemove: () => {} }),
        React.createElement(CartItem, { name: "Es Teh Manis", price: 5000, quantity: 1, onQuantityChange: () => {}, onRemove: () => {} }),
        React.createElement(CartItem, { name: "Ayam Goreng", price: 18000, quantity: 1, onQuantityChange: () => {}, onRemove: () => {} }),
      ),
      React.createElement('div', { className: "border-t border-cream-200 p-4 space-y-2" },
        React.createElement('div', { className: "flex justify-between text-sm" },
          React.createElement('span', { className: "text-slate-500" }, "Subtotal"),
          React.createElement('span', { className: "font-medium tabular-nums" }, "Rp 73.000")
        ),
        React.createElement('div', { className: "flex justify-between text-sm" },
          React.createElement('span', { className: "text-slate-500" }, "Jastip Fee (10%)"),
          React.createElement('span', { className: "font-medium tabular-nums text-orange-600" }, "Rp 7.300")
        ),
        React.createElement('div', { className: "flex justify-between text-sm" },
          React.createElement('span', { className: "text-slate-500" }, "Ongkir"),
          React.createElement('span', { className: "font-medium tabular-nums" }, "Rp 5.000")
        ),
        React.createElement('hr', { className: "border-cream-200" }),
        React.createElement('div', { className: "flex justify-between text-lg font-bold" },
          React.createElement('span', null, "Total"),
          React.createElement('span', { className: "tabular-nums text-primary" }, "Rp 85.300")
        ),
        React.createElement(Button, { variant: "default", size: "lg", className: "w-full mt-4 touch-target-comfortable" }, "Lanjut ke Pembayaran")
      )
    )
  ),
};

// Responsive Stats Grid for POS
export const POSStatsGrid: Story = {
  render: () => React.createElement('div', { className: "p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto" },
    React.createElement('div', { className: "grid gap-3 sm:gap-4" +
      " grid-cols-2" +
      " lg:grid-cols-4" +
      " [&>*]:min-w-0" +
      " lg:[&>*:nth-child(-n+4)]:min-w-[280px]" },
      React.createElement(StatCard, { 
        title: "Pesanan Hari Ini", 
        value: "24", 
        change: "+3", 
        changeType: "positive",
        icon: React.createElement(Receipt, { className: "h-6 w-6" })
      }),
      React.createElement(StatCard, { 
        title: "Pendapatan", 
        value: "Rp 2.450.000", 
        change: "+12%", 
        changeType: "positive",
        icon: React.createElement(DollarSign, { className: "h-6 w-6" })
      }),
      React.createElement(StatCard, { 
        title: "Pelanggan", 
        value: "18", 
        change: "+2", 
        changeType: "positive",
        icon: React.createElement(Users, { className: "h-6 w-6" })
      }),
      React.createElement(StatCard, { 
        title: "Jastip Fee", 
        value: "Rp 245.000", 
        change: "+10%", 
        changeType: "positive",
        icon: React.createElement(CreditCard, { className: "h-6 w-6" })
      }),
    )
  ),
};

// Helper components
function CartItem({ name, price, quantity, onQuantityChange, onRemove }: { name: string; price: number; quantity: number; onQuantityChange?: (delta: number) => void; onRemove?: () => void }) {
  return React.createElement('div', { className: "flex items-center gap-3 p-3 bg-cream-50 rounded-xl" },
    React.createElement('div', { className: "w-14 h-14 rounded-lg bg-cream-100 flex items-center justify-center flex-shrink-0" },
      React.createElement('svg', { className: "h-7 w-7 text-cream-400", fill: "none", stroke: "currentColor", viewBox: "0 0 24 24" },
        React.createElement('path', { strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 1.5, d: "M12 6v6m0 0v6m0-6h6m-6 0H6" })
      )
    ),
    React.createElement('div', { className: "flex-1 min-w-0" },
      React.createElement('p', { className: "text-sm font-medium truncate" }, name),
      React.createElement('p', { className: "text-xs text-slate-500" }, `Rp ${price.toLocaleString('id-ID')} x ${quantity}`)
    ),
    React.createElement('div', { className: "flex items-center gap-1.5" },
      onQuantityChange && React.createElement(Button, { variant: "outline", size: "icon", className: "h-8 w-8 touch-target-comfortable", onClick: () => onQuantityChange(-1) },
        React.createElement(Minus, { className: "h-4 w-4" })
      ),
      React.createElement('span', { className: "text-sm font-medium w-8 text-center" }, quantity),
      onQuantityChange && React.createElement(Button, { variant: "outline", size: "icon", className: "h-8 w-8 touch-target-comfortable", onClick: () => onQuantityChange(1) },
        React.createElement(PlusIcon, { className: "h-4 w-4" })
      ),
      onRemove && React.createElement(Button, { variant: "ghost", size: "icon", className: "h-8 w-8 touch-target-comfortable text-error hover:text-error", onClick: onRemove },
        React.createElement(Trash2, { className: "h-4 w-4" })
      ),
    )
  );
}

function MenuCategory({ title, children }: { title: string; children: React.ReactNode }) {
  return React.createElement(Card, { className: "overflow-hidden" },
    React.createElement(CardHeader, { className: "pb-2 px-4 py-3" },
      React.createElement(CardTitle, { className: "text-lg font-semibold" }, title)
    ),
    React.createElement(CardContent, { className: "p-0" },
      React.createElement('div', { className: "divide-y divide-cream-100" }, children)
    )
  );
}

function MenuCard({ name, description, price, category, jastipFee }: { name: string; description: string; price: number; category: string; jastipFee: number }) {
  return React.createElement('button', { className: "p-4 text-left hover:bg-cream-50 transition-spring duration-200 group w-full border-0 active:scale-[0.98]", type: "button" },
    React.createElement('div', { className: "flex items-start justify-between gap-3" },
      React.createElement('div', { className: "flex-1 min-w-0" },
        React.createElement('h4', { className: "font-medium text-slate-900 group-hover:text-primary transition-colors truncate" }, name),
        React.createElement('p', { className: "text-xs text-slate-500 mt-1 line-clamp-1" }, description),
        React.createElement('div', { className: "mt-2.5 flex items-center gap-2" },
          React.createElement('span', { className: "text-sm font-semibold tabular-nums text-primary" }, `Rp ${price.toLocaleString('id-ID')}`),
          React.createElement(Badge, { variant: "outline", className: "text-xs bg-orange-50 text-orange-700 px-2 py-0.5" }, `+Rp ${jastipFee.toLocaleString('id-ID')}`)
        )
      ),
      React.createElement('div', { className: "w-16 h-16 rounded-xl bg-cream-100 flex items-center justify-center flex-shrink-0 group-hover:bg-primary/10 transition-colors" },
        React.createElement('svg', { className: "h-8 w-8 text-cream-400 group-hover:text-primary transition-colors", fill: "none", stroke: "currentColor", viewBox: "0 0 24 24" },
          React.createElement('path', { strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 1.5, d: "M12 6v6m0 0v6m0-6h6m-6 0H6" })
        )
      )
    )
  );
}

function OrderSummaryRow({ label, value, type, isTotal }: { label: string; value: string; type?: 'fee'; isTotal?: boolean }) {
  return React.createElement('div', { className: `flex justify-between ${isTotal ? 'text-lg font-bold' : 'text-sm'} ${type === 'fee' ? 'text-orange-600' : ''}` },
    React.createElement('span', null, label),
    React.createElement('span', { className: "tabular-nums font-medium" }, value)
  );
}

function ReceiptItem({ name, qty, price, total }: { name: string; qty: number; price: number; total: number }) {
  return React.createElement('div', { className: "text-xs" },
    React.createElement('div', { className: "flex justify-between" },
      React.createElement('span', { className: "truncate pr-2" }, name),
      React.createElement('span', { className: "font-medium whitespace-nowrap" }, `Rp ${total.toLocaleString('id-ID')}`)
    ),
    React.createElement('div', { className: "text-slate-500 flex justify-between" },
      React.createElement('span', null, `${qty} x Rp ${price.toLocaleString('id-ID')}`),
      React.createElement('span', null, "")
    )
  );
}

const menuItems = [
  { name: "Nasi Goreng Spesial", description: "Nasi goreng + telur + ayam", price: 25000, category: "makanan", jastipFee: 2500 },
  { name: "Ayam Goreng", description: "Ayam goreng kriuk + nasi", price: 18000, category: "makanan", jastipFee: 1800 },
  { name: "Bakso Malang", description: "Bakso + mie + pangsit", price: 22000, category: "makanan", jastipFee: 2200 },
  { name: "Es Teh Manis", description: "Teh manis segar", price: 5000, category: "minuman", jastipFee: 500 },
  { name: "Es Jeruk Peras", description: "Jeruk peras segar", price: 8000, category: "minuman", jastipFee: 800 },
  { name: "Kopi Hitam", description: "Kopi tubruk manis", price: 7000, category: "minuman", jastipFee: 700 },
  { name: "Gado-Gado", description: "Sayur + telur + kacang", price: 15000, category: "makanan", jastipFee: 1500 },
  { name: "Soto Ayam", description: "Soto + nasi + kerupuk", price: 20000, category: "makanan", jastipFee: 2000 },
];