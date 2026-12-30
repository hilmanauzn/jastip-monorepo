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
const REVISION = `${KEY}_revision`;

function markCartChanged() {
  const revision = crypto.getRandomValues(new Uint32Array(4)).join('-');
  localStorage.setItem(REVISION, revision);
  return revision;
}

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
  markCartChanged();
  localStorage.setItem(KEY, JSON.stringify(items));
  window.dispatchEvent(new Event('jastip-cart-updated'));
}

export function clearCart() {
  if (typeof window === 'undefined') return null;
  const revision = markCartChanged();
  localStorage.removeItem(KEY);
  window.dispatchEvent(new Event('jastip-cart-updated'));
  return revision;
}

export interface CartSnapshot {
  revision: string | null;
  items: CartItem[];
}

export function cartSnapshot(): CartSnapshot {
  return { revision: localStorage.getItem(REVISION), items: readCart() };
}

export function takeCart(snapshot: CartSnapshot) {
  if (snapshot.revision !== localStorage.getItem(REVISION) || JSON.stringify(snapshot.items) !== JSON.stringify(readCart())) {
    return null;
  }
  return clearCart();
}

export function restoreCart(revision: string, items: CartItem[]) {
  if (localStorage.getItem(REVISION) !== revision || localStorage.getItem(KEY) !== null) return false;
  writeCart(items);
  return true;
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
