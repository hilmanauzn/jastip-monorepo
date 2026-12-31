import type { NextFunction, Request, Response } from 'express';
import { ZodError, type ZodTypeAny, z } from 'zod';

export const newPassword = z.string().min(6).refine(value => Buffer.byteLength(value, 'utf8') <= 72, {
  message: 'Password maksimal 72 byte UTF-8',
});

export class AppError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const badRequest = (message: string, code = 'VALIDATION_ERROR', details?: unknown) =>
  new AppError(400, code, message, details);
export const unauthorized = (message = 'Belum login atau token tidak valid', code = 'UNAUTHORIZED') =>
  new AppError(401, code, message);
export const forbidden = (message = 'Akses ditolak', code = 'FORBIDDEN') => new AppError(403, code, message);
export const notFound = (message = 'Data tidak ditemukan', code = 'NOT_FOUND') => new AppError(404, code, message);
export const conflict = (message: string, code = 'CONFLICT') => new AppError(409, code, message);
export const tooLarge = (message = 'File terlalu besar', code = 'FILE_TOO_LARGE') =>
  new AppError(413, code, message);
export const rateLimited = (message = 'Terlalu banyak percobaan. Coba lagi beberapa saat.', code = 'RATE_LIMITED') =>
  new AppError(429, code, message);
export const notImplemented = (message: string, code = 'NOT_IMPLEMENTED') =>
  new AppError(501, code, message);

export function ok<T>(res: Response, data: T, status = 200, meta?: Record<string, unknown>): void {
  res.status(status).json({ success: true, data, ...(meta ? { meta } : {}) });
}

export function fail(res: Response, status: number, code: string, message: string, details?: unknown): void {
  res.status(status).json({ success: false, error: { code, message, ...(details !== undefined ? { details } : {}) } });
}

export function parse<T extends ZodTypeAny>(schema: T, input: unknown): z.infer<T> {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Validasi input gagal', result.error.flatten());
  }
  return result.data;
}

/** Wrap async Express 4 handler so rejections never crash the process. */
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void | Response>
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (res.headersSent) return;

  if (err instanceof AppError) {
    fail(res, err.status, err.code, err.message, err.details);
    return;
  }
  if (err instanceof ZodError) {
    fail(res, 400, 'VALIDATION_ERROR', 'Validasi input gagal', err.flatten());
    return;
  }
  const e = err as { code?: string; name?: string; type?: string };
  if (e?.type === 'entity.parse.failed') {
    fail(res, 400, 'VALIDATION_ERROR', 'Body harus berupa objek atau array JSON yang valid');
    return;
  }
  if (e?.name === 'PrismaClientKnownRequestError') {
    if (e.code === 'P2034' || e.code === 'P2028' || e.code === 'P1008') {
      fail(res, 409, 'TRANSACTION_CONFLICT', 'Transaksi bersamaan. Muat ulang dan coba lagi.');
      return;
    }
    if (e.code === 'P2004') {
      fail(res, 400, 'VALIDATION_ERROR', 'Data tidak memenuhi aturan database');
      return;
    }
    if (e.code === 'P2002') {
      fail(res, 409, 'DUPLICATE', 'Data unik sudah terdaftar');
      return;
    }
    if (e.code === 'P2025') {
      fail(res, 404, 'NOT_FOUND', 'Data tidak ditemukan');
      return;
    }
  }
  console.error('Unhandled API error');
  fail(res, 500, 'INTERNAL_ERROR', 'Terjadi kesalahan server');
}

export function pageParams(query: Record<string, unknown>, defaultLimit = 20): { page: number; limit: number; skip: number } {
  const rawPage = Number(query.page ?? 1);
  const rawLimit = Number(query.limit ?? defaultLimit);
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
  const limit = Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.min(Math.floor(rawLimit), 100) : defaultLimit;
  return { page, limit, skip: (page - 1) * limit };
}

export function qStr(value: unknown): string | undefined {
  if (typeof value === 'string' && value.trim()) return value.trim();
  return undefined;
}
