import { badRequest } from './http';

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

function wibStart(value: string): Date {
  const midnight = new Date(`${value}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(midnight.getTime()) || midnight.toISOString().slice(0, 10) !== value) {
    throw badRequest('Tanggal harus valid dengan format YYYY-MM-DD');
  }
  return new Date(midnight.getTime() - WIB_OFFSET_MS);
}

export function orderDateRange(from?: string, to?: string): { gte?: Date; lt?: Date } {
  const gte = from ? wibStart(from) : undefined;
  const lt = to ? new Date(wibStart(to).getTime() + DAY_MS) : undefined;
  if (gte && lt && gte >= lt) throw badRequest('from tidak boleh setelah to');
  return { ...(gte && { gte }), ...(lt && { lt }) };
}

export function todayWibRange(): { gte: Date; lt: Date } {
  const start = Math.floor((Date.now() + WIB_OFFSET_MS) / DAY_MS) * DAY_MS - WIB_OFFSET_MS;
  return { gte: new Date(start), lt: new Date(start + DAY_MS) };
}
