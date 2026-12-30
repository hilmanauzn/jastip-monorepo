import { createHmac, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { Request } from 'express';
import { AppError, badRequest, tooLarge } from './http';
import { MAX_UPLOAD_BYTES } from '@jastip/shared-types';

export interface UploadedFile {
  field: string;
  fileName: string;
  mimeType: string | null;
  data: Buffer;
}

export interface ParsedUpload {
  fields: Record<string, string>;
  files: UploadedFile[];
}

export function uploadRoot(): string {
  return path.resolve(process.env.UPLOAD_DIR || path.join(process.cwd(), 'uploads'));
}

export function publicDir(): string {
  return path.join(uploadRoot(), 'public');
}

export function privateDir(): string {
  return path.join(uploadRoot(), 'private');
}

export function ensureDirs(): void {
  for (const dir of [publicDir(), privateDir()]) {
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  }
}

function readBody(req: Request, limit: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;
    let failed = false;
    req.on('data', (chunk: Buffer) => {
      if (failed) return;
      total += chunk.length;
      if (total > limit) {
        failed = true;
        reject(tooLarge('Ukuran file melebihi batas 5 MB'));
        req.resume();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!failed) resolve(Buffer.concat(chunks));
    });
    req.on('error', (error) => {
      if (!failed) reject(error);
    });
  });
}

function parseMultipartBuffer(body: Buffer, boundary: string): ParsedUpload {
  const fields: Record<string, string> = {};
  const files: UploadedFile[] = [];
  const delimiter = Buffer.from(`--${boundary}`);
  let position = body.indexOf(delimiter);
  if (position === -1) return { fields, files };

  while (position !== -1) {
    const start = position + delimiter.length;
    // Closing delimiter
    if (body.slice(start, start + 2).toString() === '--') break;
    const next = body.indexOf(delimiter, start);
    if (next === -1) break;
    let part = body.slice(start, next);
    // Strip leading CRLF and trailing CRLF
    if (part.slice(0, 2).toString() === '\r\n') part = part.slice(2);
    if (part.slice(-2).toString() === '\r\n') part = part.slice(0, -2);

    const headerEnd = part.indexOf('\r\n\r\n');
    if (headerEnd !== -1) {
      const headerText = part.slice(0, headerEnd).toString('utf8');
      const data = part.slice(headerEnd + 4);
      const nameMatch = headerText.match(/name="([^"]*)"/);
      const fileMatch = headerText.match(/filename="([^"]*)"/);
      const typeMatch = headerText.match(/content-type:\s*([^\r\n;]+)/i);
      const name = nameMatch?.[1] ?? '';
      const contentType = typeMatch?.[1]?.trim().toLowerCase() ?? null;
      if (fileMatch) {
        files.push({
          field: name,
          fileName: fileMatch[1] || 'upload.bin',
          mimeType: contentType,
          data: data,
        });
      } else {
        fields[name] = data.toString('utf8');
      }
    }
    position = next;
  }
  return { fields, files };
}

/** Parse multipart/form-data upload or JSON fallback `{ fileName, contentType, base64, ...fields }`. */
export async function parseUpload(req: Request): Promise<ParsedUpload> {
  const contentType = req.headers['content-type'] || '';
  if (contentType.toLowerCase().includes('multipart/form-data')) {
    const boundaryMatch = contentType.match(/boundary=(?:"([^"]+)"|([^;]+))/i);
    if (!boundaryMatch) throw badRequest('Boundary multipart tidak valid');
    const boundary = (boundaryMatch[1] || boundaryMatch[2] || '').trim();
    const raw = await readBody(req, MAX_UPLOAD_BYTES + 2 * 1024 * 1024);
    return parseMultipartBuffer(raw, boundary);
  }

  const body = (req.body ?? {}) as Record<string, unknown>;
  const fields: Record<string, string> = {};
  for (const [key, value] of Object.entries(body)) {
    if (typeof value === 'string' && key !== 'base64' && key !== 'fileName' && key !== 'contentType') {
      fields[key] = value;
    } else if (typeof value === 'number') {
      fields[key] = String(value);
    }
  }
  const files: UploadedFile[] = [];
  if (typeof body.base64 === 'string' && body.base64.length > 0) {
    const data = Buffer.from(body.base64, 'base64');
    if (data.length > MAX_UPLOAD_BYTES) throw tooLarge('Ukuran file melebihi batas 5 MB');
    files.push({
      field: 'file',
      fileName: typeof body.fileName === 'string' ? body.fileName : 'upload.bin',
      mimeType: typeof body.contentType === 'string' ? body.contentType : null,
      data,
    });
  }
  return { fields, files };
}

export function detectMime(data: Buffer): string | null {
  if (data.length < 4) return null;
  if (data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) return 'image/jpeg';
  if (data[0] === 0x89 && data[1] === 0x50 && data[2] === 0x4e && data[3] === 0x47) return 'image/png';
  if (
    data.length >= 12 &&
    data.slice(0, 4).toString('ascii') === 'RIFF' &&
    data.slice(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  if (data.slice(0, 4).toString('ascii') === '%PDF') return 'application/pdf';
  return null;
}

const EXT_BY_MIME: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'application/pdf': '.pdf',
};

export function assertAllowedImage(
  file: UploadedFile | undefined,
  opts: { allowPdf?: boolean; label?: string } = {}
): { file: UploadedFile; mimeType: string; ext: string } {
  if (!file || file.data.length === 0) throw badRequest(`${opts.label || 'File'} wajib diunggah`);
  if (file.data.length > MAX_UPLOAD_BYTES) throw tooLarge('Ukuran file melebihi batas 5 MB');
  const detected = detectMime(file.data);
  const allowed = opts.allowPdf
    ? ['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
    : ['image/jpeg', 'image/png', 'image/webp'];
  if (!detected || !allowed.includes(detected)) {
    throw badRequest(`Tipe ${opts.label || 'file'} tidak didukung`, 'UNSUPPORTED_FILE_TYPE');
  }
  return { file, mimeType: detected, ext: EXT_BY_MIME[detected] };
}

export function savePublicFile(data: Buffer, prefix: string, ext: string): { key: string; url: string } {
  ensureDirs();
  const dir = path.join(publicDir(), prefix);
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  const name = `${randomBytes(16).toString('hex')}${ext}`;
  writeFileSync(path.join(dir, name), data);
  const key = `${prefix}/${name}`;
  return { key, url: `/files/public/${key}` };
}

export function savePrivateFile(data: Buffer, prefix: string, ext: string): { key: string; stored: string } {
  ensureDirs();
  const dir = path.join(privateDir(), prefix);
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  const name = `${randomBytes(16).toString('hex')}${ext}`;
  writeFileSync(path.join(dir, name), data);
  const key = `${prefix}/${name}`;
  return { key, stored: `private/${key}` };
}

function signSecret(): string {
  return process.env.JWT_SECRET || 'dev-only-jastip-secret';
}

export function signPrivateKey(stored: string, expiresInSeconds = 900): string {
  const exp = Math.floor(Date.now() / 1000) + expiresInSeconds;
  const sig = createHmac('sha256', signSecret()).update(`${stored}:${exp}`).digest('hex');
  return `/api/files/private/${stored.replace(/^private\//, '')}?exp=${exp}&sig=${sig}`;
}

export function assertPrivateSignature(keyWithoutPrefix: string, expRaw: string | undefined, sig: string | undefined): void {
  const exp = Number(expRaw);
  if (!exp || !sig || !Number.isFinite(exp)) throw new AppError(403, 'FORBIDDEN', 'URL file tidak valid');
  if (exp < Math.floor(Date.now() / 1000)) throw new AppError(403, 'FORBIDDEN', 'URL file sudah kedaluwarsa');
  const expected = createHmac('sha256', signSecret()).update(`private/${keyWithoutPrefix}:${exp}`).digest('hex');
  if (expected.length !== sig.length || !timingSafeEqualHex(expected, sig)) {
    throw new AppError(403, 'FORBIDDEN', 'Tanda tangan file tidak valid');
  }
}

function timingSafeEqualHex(a: string, b: string): boolean {
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export function resolvePrivateFile(keyWithoutPrefix: string): string {
  const resolved = path.resolve(privateDir(), keyWithoutPrefix);
  if (!resolved.startsWith(privateDir() + path.sep)) {
    throw new AppError(403, 'FORBIDDEN', 'Path file tidak valid');
  }
  return resolved;
}

export function extractSingleFile(parsed: ParsedUpload, preferredField: string): UploadedFile | undefined {
  return parsed.files.find((f) => f.field === preferredField) || parsed.files[0];
}
