import { deflateSync } from 'node:zlib';
import { badRequest } from './http';

export const MAX_ORDER_LINES = 100;
const MAX_RECEIPT_HEIGHT = 12000;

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

  drawText(text: string, x: number, y: number, color: RGB, scale = 2): number {
    const upper = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
    let cursor = x;
    for (const ch of upper) {
      const glyph = GLYPHS[ch] || GLYPHS[' '];
      for (let row = 0; row < 5; row++) {
        for (let col = 0; col < 3; col++) {
          if (glyph[row][col] === '1') {
            this.fillRect(cursor + col * scale, y + row * scale, scale, scale, color);
          }
        }
      }
      cursor += 4 * scale;
    }
    return cursor;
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

function wrapText(text: string, maxChars: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    if (!current) current = word;
    else if (`${current} ${word}`.length <= maxChars) current = `${current} ${word}`;
    else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function renderReceiptPng(data: ReceiptData): Buffer {
  const width = 720;
  const padding = 32;
  const scale = 2;
  if (data.items.length > MAX_ORDER_LINES) throw badRequest('Jumlah item melebihi batas receipt');
  const maxChars = Math.floor((width - padding * 2) / (4 * scale));
  const ink: RGB = [15, 23, 42];
  const muted: RGB = [100, 116, 139];
  const accent: RGB = [15, 118, 110];
  const rule: RGB = [226, 232, 240];
  const white: RGB = [255, 255, 255];

  // Compute lines upfront so canvas height fits.
  type Line = { text: string; color: RGB; scale?: number; gapAfter?: number };
  const lines: Line[] = [];
  lines.push({ text: data.tenantName, color: accent, scale: 3, gapAfter: 4 });
  if (data.tenantContact) lines.push({ text: data.tenantContact, color: muted });
  lines.push({ text: 'RECEIPT PEMBAYARAN', color: ink, scale: 2 });
  lines.push({ text: '----------------------------------------', color: rule });
  for (const l of wrapText(`No Receipt: ${data.receiptNumber}`, maxChars)) lines.push({ text: l, color: ink });
  for (const l of wrapText(`No Order: ${data.orderNumber}`, maxChars)) lines.push({ text: l, color: ink });
  for (const l of wrapText(`No Resi: ${data.resiNumber}`, maxChars)) lines.push({ text: l, color: ink });
  for (const l of wrapText(`Tanggal: ${data.generatedAt}`, maxChars)) lines.push({ text: l, color: ink });
  for (const l of wrapText(`Customer: ${data.customerName} (${data.customerPhone})`, maxChars)) lines.push({ text: l, color: ink });
  if (data.senderName) for (const l of wrapText(`Pengirim: ${data.senderName}`, maxChars)) lines.push({ text: l, color: ink });
  lines.push({ text: '----------------------------------------', color: rule });
  for (const item of data.items) {
    for (const l of wrapText(`${item.menuName}${item.storeName ? ` - ${item.storeName}` : ''}`, maxChars)) {
      lines.push({ text: l, color: ink });
    }
    lines.push({
      text: `  ${item.quantity} x ${formatRupiah(item.menuPrice)} + fee ${formatRupiah(item.jastipFeePerItem)} = ${formatRupiah(item.lineTotal)}`,
      color: muted,
    });
  }
  lines.push({ text: '----------------------------------------', color: rule });
  lines.push({ text: `Subtotal Menu     : ${formatRupiah(data.subtotal)}`, color: ink });
  lines.push({ text: `Total Fee Jastip  : ${formatRupiah(data.jastipTotal)}`, color: ink });
  lines.push({ text: `Grand Total       : ${formatRupiah(data.grandTotal)}`, color: accent, scale: 3 });
  lines.push({ text: '----------------------------------------', color: rule });
  lines.push({ text: 'PEMBAYARAN DIVERIFIKASI', color: accent });
  lines.push({ text: `Metode: ${data.paymentMethod}`, color: muted });
  lines.push({ text: 'Terima kasih telah berjastip.', color: muted });

  let height = padding * 2;
  for (const line of lines) {
    const s = line.scale ?? scale;
    height += 5 * s + 8 + (line.gapAfter ?? 0);
    if (height > MAX_RECEIPT_HEIGHT) throw badRequest('Receipt terlalu panjang');
  }

  const canvas = new Canvas(width, height, white);
  let y = padding;
  for (const line of lines) {
    const s = line.scale ?? scale;
    canvas.drawText(line.text, padding, y, line.color, s);
    y += 5 * s + 8 + (line.gapAfter ?? 0);
  }
  // Border frame
  canvas.fillRect(0, 0, width, 4, accent);
  canvas.fillRect(0, height - 4, width, 4, accent);
  return encodePng(width, height, canvas.pixels);
}
