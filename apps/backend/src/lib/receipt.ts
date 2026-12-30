import { deflateSync } from 'node:zlib';
import { badRequest } from './http';

export const MAX_ORDER_LINES = 100;
export const MAX_RECEIPT_ITEMS = 200;
export const MAX_SENDER_LENGTH = 120;
const MAX_RECEIPT_HEIGHT = 12000;
const MAX_FIELD_LENGTH = 1024;
const width = 720;
const padding = 32;

/**
 * Receipt generator: server-side HTML template + pure Node PNG rasterizer.
 * No browser / native dependency so it runs deterministically on Render.
 */

export interface ReceiptItem {
  menuName: string;
  storeName?: string | null;
  quantity: number;
  menuPrice: number;
  jastipFeePerItem: number;
  lineTotal: number;
}

export interface ReceiptData {
  tenantName: string;
  tenantContact?: string | null;
  receiptNumber: string;
  orderNumber: string;
  resiNumber: string;
  generatedAt: string;
  customerName: string;
  customerPhone: string;
  senderName: string | null;
  paymentMethod: string;
  items: ReceiptItem[];
  subtotal: number;
  jastipTotal: number;
  grandTotal: number;
}

export function formatRupiah(value: number): string {
  return `Rp ${Math.round(value).toLocaleString('id-ID')}`;
}

export function formatWib(date: Date): string {
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date) + ' WIB';
}

/** HTML template kept for preview/email use and as the canonical receipt layout. */
export function renderReceiptHtml(data: ReceiptData): string {
  const rows = data.items
    .map(
      (item) => `<tr>
        <td>${escapeHtml(item.menuName)}${item.storeName ? `<br/><small>${escapeHtml(item.storeName)}</small>` : ''}</td>
        <td style="text-align:right">${item.quantity} x ${formatRupiah(item.menuPrice)}<br/><small>fee ${formatRupiah(item.jastipFeePerItem)}/item</small></td>
        <td style="text-align:right">${formatRupiah(item.lineTotal)}</td>
      </tr>`
    )
    .join('');
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>${escapeHtml(data.receiptNumber)}</title></head>
<body style="font-family:sans-serif;max-width:720px;margin:0 auto;padding:24px">
  <h1>${escapeHtml(data.tenantName)}</h1>
  <p>${escapeHtml(data.receiptNumber)} · ${escapeHtml(data.generatedAt)}</p>
  <p>Order ${escapeHtml(data.orderNumber)} · Resi ${escapeHtml(data.resiNumber)}</p>
  <p>Customer: ${escapeHtml(data.customerName)} (${escapeHtml(data.customerPhone)})</p>
  <table style="width:100%;border-collapse:collapse">${rows}</table>
  <p>Subtotal menu: ${formatRupiah(data.subtotal)}<br/>Total fee jastip: ${formatRupiah(data.jastipTotal)}<br/><strong>Grand total: ${formatRupiah(data.grandTotal)}</strong></p>
  <p>PEMBAYARAN DIVERIFIKASI · ${escapeHtml(data.paymentMethod)}</p>
</body></html>`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Compact 3x5 bitmap font for deterministic PNG rendering.
const GLYPHS: Record<string, string[]> = {
  A: ['010', '101', '111', '101', '101'],
  B: ['110', '101', '110', '101', '110'],
  C: ['011', '100', '100', '100', '011'],
  D: ['110', '101', '101', '101', '110'],
  E: ['111', '100', '110', '100', '111'],
  F: ['111', '100', '110', '100', '100'],
  G: ['011', '100', '101', '101', '011'],
  H: ['101', '101', '111', '101', '101'],
  I: ['111', '010', '010', '010', '111'],
  J: ['001', '001', '001', '101', '010'],
  K: ['101', '101', '110', '101', '101'],
  L: ['100', '100', '100', '100', '111'],
  M: ['101', '111', '111', '101', '101'],
  N: ['110', '101', '101', '101', '101'],
  O: ['010', '101', '101', '101', '010'],
  P: ['110', '101', '110', '100', '100'],
  Q: ['010', '101', '101', '111', '011'],
  R: ['110', '101', '110', '101', '101'],
  S: ['011', '100', '010', '001', '110'],
  T: ['111', '010', '010', '010', '010'],
  U: ['101', '101', '101', '101', '111'],
  V: ['101', '101', '101', '101', '010'],
  W: ['101', '101', '111', '111', '101'],
  X: ['101', '101', '010', '101', '101'],
  Y: ['101', '101', '010', '010', '010'],
  Z: ['111', '001', '010', '100', '111'],
  '0': ['111', '101', '101', '101', '111'],
  '1': ['010', '110', '010', '010', '111'],
  '2': ['111', '001', '111', '100', '111'],
  '3': ['111', '001', '111', '001', '111'],
  '4': ['101', '101', '111', '001', '001'],
  '5': ['111', '100', '111', '001', '111'],
  '6': ['111', '100', '111', '101', '111'],
  '7': ['111', '001', '010', '010', '010'],
  '8': ['111', '101', '111', '101', '111'],
  '9': ['111', '101', '111', '001', '111'],
  '-': ['000', '000', '111', '000', '000'],
  '.': ['000', '000', '000', '000', '010'],
  ':': ['000', '010', '000', '010', '000'],
  '/': ['001', '001', '010', '100', '100'],
  '(': ['010', '100', '100', '100', '010'],
  ')': ['010', '001', '001', '001', '010'],
  '+': ['000', '010', '111', '010', '000'],
  '=': ['000', '111', '000', '111', '000'],
  '_': ['000', '000', '000', '000', '111'],
  '&': ['010', '101', '010', '101', '011'],
  "'": ['010', '010', '000', '000', '000'],
  '?': ['110', '001', '010', '000', '010'],
  '%': ['101', '001', '010', '100', '101'],
  ',': ['000', '000', '000', '010', '100'],
  ' ': ['000', '000', '000', '000', '000'],
};

type RGB = [number, number, number];

class Canvas {
  width: number;
  height: number;
  pixels: Buffer;

  constructor(width: number, height: number, background: RGB) {
    this.width = width;
    this.height = height;
    this.pixels = Buffer.alloc(width * height * 3);
    for (let i = 0; i < width * height; i++) {
      this.pixels[i * 3] = background[0];
      this.pixels[i * 3 + 1] = background[1];
      this.pixels[i * 3 + 2] = background[2];
    }
  }

  fillRect(x: number, y: number, w: number, h: number, color: RGB): void {
    for (let yy = Math.max(0, y); yy < Math.min(this.height, y + h); yy++) {
      for (let xx = Math.max(0, x); xx < Math.min(this.width, x + w); xx++) {
        const idx = (yy * this.width + xx) * 3;
        this.pixels[idx] = color[0];
        this.pixels[idx + 1] = color[1];
        this.pixels[idx + 2] = color[2];
      }
    }
  }

  drawText(text: string, x: number, y: number, color: RGB, scale: number): void {
    let cursor = x;
    for (const ch of text) {
      const glyph = GLYPHS[ch] || GLYPHS['?'];
      for (let row = 0; row < 5; row++) {
        for (let col = 0; col < 3; col++) {
          if (glyph[row][col] === '1') {
            this.fillRect(cursor + col * scale, y + row * scale, scale, scale, color);
          }
        }
      }
      cursor += 4 * scale;
    }
  }
}

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(width: number, height: number, rgb: Buffer): Buffer {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const raw = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (width * 3 + 1);
    raw[rowStart] = 0; // filter none
    rgb.copy(raw, rowStart + 1, y * width * 3, (y + 1) * width * 3);
  }
  const idat = deflateSync(raw, { level: 6 });
  return Buffer.concat([
    signature,
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function* wrapText(text: string, scale: number): Generator<string> {
  const maxChars = Math.floor((width - padding * 2) / (4 * scale));
  const upper = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
  if (upper.length <= maxChars) {
    yield upper;
    return;
  }
  let current = '';
  for (const word of upper.trim().split(/\s+/)) {
    if (current && current.length + 1 + word.length <= maxChars) {
      current += ` ${word}`;
      continue;
    }
    if (current) yield current;
    const chars = Array.from(word);
    let offset = 0;
    while (chars.length - offset > maxChars) {
      yield chars.slice(offset, offset + maxChars).join('');
      offset += maxChars;
    }
    current = chars.slice(offset).join('');
  }
  if (current) yield current;
}

const ink: RGB = [15, 23, 42];
const muted: RGB = [100, 116, 139];
const accent: RGB = [15, 118, 110];
const rule: RGB = [226, 232, 240];
const white: RGB = [255, 255, 255];

function receiptTooLong() {
  return badRequest('Receipt terlalu panjang', 'RECEIPT_TOO_LONG');
}

function layoutReceipt(data: ReceiptData, mode: 'regular' | 'tight' | 'small') {
  if (data.items.length > MAX_RECEIPT_ITEMS) throw receiptTooLong();
  const fields = [
    data.tenantName, data.tenantContact, data.receiptNumber, data.orderNumber, data.resiNumber,
    data.generatedAt, data.customerName, data.customerPhone, data.senderName, data.paymentMethod,
  ];
  if (fields.some(field => field && field.length > MAX_FIELD_LENGTH)) throw receiptTooLong();
  const lines: Array<{ text: string; color: RGB; scale: number; y: number }> = [];
  let height = padding * 2;
  function add(text: string, color: RGB = ink, scale = 2, gap = 8) {
    for (const row of wrapText(text, scale)) {
      lines.push({ text: row, color, scale, y: height - padding });
      height += 5 * scale + gap;
    }
  }
  const divider = () => add('----------------------------------------', rule);
  add(data.tenantName, accent, 3, 12);
  if (data.tenantContact) add(data.tenantContact, muted);
  add('RECEIPT PEMBAYARAN');
  divider();
  add(`No Receipt: ${data.receiptNumber}`);
  add(`No Order: ${data.orderNumber}`);
  add(`No Resi: ${data.resiNumber}`);
  add(`Tanggal: ${data.generatedAt}`);
  add(`Customer: ${data.customerName} (${data.customerPhone})`);
  if (data.senderName) add(`Pengirim: ${data.senderName}`);
  divider();
  for (const item of data.items) {
    if (item.menuName.length > MAX_FIELD_LENGTH || (item.storeName?.length ?? 0) > MAX_FIELD_LENGTH) {
      throw receiptTooLong();
    }
    const gap = mode === 'regular' ? 8 : 4;
    add(`${item.menuName}${item.storeName ? ` - ${item.storeName}` : ''}`, ink, mode === 'small' ? 1 : 2, gap);
    add(
      `${item.quantity} x ${formatRupiah(item.menuPrice)} + fee ${formatRupiah(item.jastipFeePerItem)} = ${formatRupiah(item.lineTotal)}`,
      muted, 2, gap
    );
    if (height > MAX_RECEIPT_HEIGHT) return null;
  }
  divider();
  add(`Subtotal Menu     : ${formatRupiah(data.subtotal)}`);
  add(`Total Fee Jastip  : ${formatRupiah(data.jastipTotal)}`);
  add(`Grand Total       : ${formatRupiah(data.grandTotal)}`, accent, 3);
  divider();
  add('PEMBAYARAN DIVERIFIKASI', accent);
  add(`Metode: ${data.paymentMethod}`, muted);
  add('Terima kasih telah berjastip.', muted);
  return height <= MAX_RECEIPT_HEIGHT ? { lines, height } : null;
}

export function preflightReceipt(
  data: Omit<ReceiptData, 'receiptNumber' | 'resiNumber' | 'generatedAt' | 'senderName' | 'paymentMethod'>
): void {
  const layout = layoutReceipt({
    ...data,
    receiptNumber: `RCP${data.orderNumber.slice(3)}`,
    resiNumber: `JST${data.orderNumber.slice(3)}`,
    generatedAt: formatWib(new Date()),
    senderName: 'A'.repeat(MAX_SENDER_LENGTH),
    paymentMethod: 'QRIS_STATIC',
  }, 'regular');
  if (!layout) throw badRequest('Receipt terlalu panjang. Kurangi jumlah baris pesanan.', 'RECEIPT_TOO_LONG');
}

export function renderReceiptPng(data: ReceiptData): Buffer {
  const layout = (data.items.length <= MAX_ORDER_LINES && layoutReceipt(data, 'regular'))
    || layoutReceipt(data, 'tight')
    || layoutReceipt(data, 'small');
  if (!layout) throw receiptTooLong();
  const { height, lines } = layout;
  const canvas = new Canvas(width, height, white);
  for (const line of lines) {
    canvas.drawText(line.text, padding, line.y, line.color, line.scale);
  }
  // Border frame
  canvas.fillRect(0, 0, width, 4, accent);
  canvas.fillRect(0, height - 4, width, 4, accent);
  return encodePng(width, height, canvas.pixels);
}
