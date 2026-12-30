export interface CartItem {
  menuId: string;
  name: string;
  storeName: string | null;
  price: number;
  jastipFeePerItem: number;
  quantity: number;
  notes: string;
}

const KEY = 'jastip_storefront_cart_v1';

export function readCart(): CartItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is CartItem =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as CartItem).menuId === 'string' &&
        typeof (item as CartItem).quantity === 'number'
    );
  } catch {
    return [];
  }
}

export function writeCart(items: CartItem[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(KEY, JSON.stringify(items));
  window.dispatchEvent(new Event('jastip-cart-updated'));
}

export function clearCart(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(KEY);
  window.dispatchEvent(new Event('jastip-cart-updated'));
}

export function cartTotals(items: CartItem[]): { subtotal: number; jastipTotal: number; grandTotal: number; count: number } {
  let subtotal = 0;
  let jastipTotal = 0;
  let count = 0;
  for (const item of items) {
    subtotal += item.price * item.quantity;
    jastipTotal += item.jastipFeePerItem * item.quantity;
    count += item.quantity;
  }
  return { subtotal, jastipTotal, grandTotal: subtotal + jastipTotal, count };
}

export function formatRupiah(value: number): string {
  return `Rp ${Math.round(value).toLocaleString('id-ID')}`;
}
