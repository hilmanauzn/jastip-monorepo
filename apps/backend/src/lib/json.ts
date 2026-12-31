import type { Prisma } from '@prisma/client';

/**
 * Prisma schema stores JSON payloads as `Json` (PostgreSQL jsonb). The harness
 * generates a SQLite copy where those columns are `String` (SQLite connector in
 * Prisma 5 has no Json type), so writes/reads adapt at runtime based on the
 * connection URL while the API contract stays identical.
 */
export function isSqliteRuntime(): boolean {
  return (process.env.DATABASE_URL || '').startsWith('file:');
}

export function toJsonField(value: unknown): Prisma.InputJsonValue {
  const payload = isSqliteRuntime() ? JSON.stringify(value) : value;
  return payload as Prisma.InputJsonValue;
}

export function fromJsonField(value: unknown): unknown {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string') {
    try {
      return JSON.parse(value) as unknown;
    } catch {
      return value;
    }
  }
  return value;
}
