import { spawn } from 'node:child_process';
import { createHmac, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { Request } from 'express';
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import type { Prisma } from '@prisma/client';
import { MAX_UPLOAD_BYTES } from '@jastip/shared-types';
import { AppError, badRequest, rateLimited, tooLarge } from './http';
import { prisma } from './prisma';
import { detectMime } from './upload-format';

export { detectMime };

export type StorageDriver = 'local' | 's3';

export function storageDriver(): StorageDriver {
  const raw = (process.env.STORAGE_DRIVER || 'local').trim().toLowerCase();
  if (raw === 'local') return 'local';
  if (raw === 's3' || raw === 'r2') return 's3';
  throw new AppError(500, 'STORAGE_CONFIG', `STORAGE_DRIVER tidak dikenal: ${raw} (pakai local|s3|r2)`);
}

interface S3Config {
  endpoint: string;
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
  publicBaseUrl: string;
  forcePathStyle: boolean;
}

function requiredEnv(name: string): string {
  const value = (process.env[name] || '').trim();
  if (!value) throw new AppError(500, 'STORAGE_CONFIG', `Env ${name} wajib untuk STORAGE_DRIVER=s3/r2`);
  return value;
}

function s3Config(): S3Config {
  return {
    endpoint: requiredEnv('S3_ENDPOINT').replace(/\/$/, ''),
    region: (process.env.S3_REGION || 'auto').trim() || 'auto',
    bucket: requiredEnv('S3_BUCKET'),
    accessKeyId: requiredEnv('S3_ACCESS_KEY_ID'),
    secretAccessKey: requiredEnv('S3_SECRET_ACCESS_KEY'),
    publicBaseUrl: requiredEnv('S3_PUBLIC_BASE_URL').replace(/\/$/, ''),
    forcePathStyle: (process.env.S3_FORCE_PATH_STYLE || 'true').toLowerCase() !== 'false',
  };
}

/** Validate storage configuration at startup so misconfiguration fails fast. */
export function assertStorageConfig(): void {
  if (storageDriver() === 's3') s3Config();
}

let cachedS3: { signature: string; client: S3Client } | null = null;

function getS3Client(config: S3Config): S3Client {
  const signature = `${config.endpoint}|${config.region}|${config.accessKeyId}|${config.forcePathStyle}`;
  if (cachedS3 && cachedS3.signature === signature) return cachedS3.client;
  const client = new S3Client({
    endpoint: config.endpoint,
    region: config.region,
    forcePathStyle: config.forcePathStyle,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
    requestChecksumCalculation: 'WHEN_REQUIRED',
    responseChecksumValidation: 'WHEN_REQUIRED',
  });
  cachedS3 = { signature, client };
  return client;
}

function contentTypeForExt(ext: string): string {
  switch (ext.toLowerCase()) {
    case '.png':
      return 'image/png';
    case '.jpg':
    case '.jpeg':
      return 'image/jpeg';
    case '.webp':
      return 'image/webp';
    case '.pdf':
      return 'application/pdf';
    default:
      return 'application/octet-stream';
  }
}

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
      const typeMatch = headerText.match(/^content-type:[ \t]*([^\r\n;]+)/im);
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

const EXT_BY_MIME: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'application/pdf': '.pdf',
};

let decodingProof = false;

async function validateProof(data: Buffer, mime: string, label = 'bukti') {
  if (decodingProof) throw rateLimited('Validasi bukti sedang sibuk. Coba lagi.', 'PROOF_BUSY');
  decodingProof = true;
  try {
    const child = spawn(process.execPath, [
      '--max-old-space-size=96', path.resolve(__dirname, '../../proof-decoder.mjs'), mime,
    ], { env: {}, stdio: ['pipe', 'ignore', 'ignore'], timeout: 5000, killSignal: 'SIGKILL' });
    const monitor = process.platform === 'linux' && child.pid ? setInterval(() => {
      try {
        const status = readFileSync(`/proc/${child.pid}/status`, 'utf8');
        const rss = Number(/^VmRSS:\s+(\d+)/m.exec(status)?.[1]);
        if (rss > 256 * 1024) child.kill('SIGKILL');
      } catch {
        child.kill('SIGKILL');
      }
    }, 50) : undefined;
    try {
      const valid = await new Promise<boolean>((resolve, reject) => {
        child.once('error', reject);
        child.once('close', code => resolve(code === 0));
        child.stdin.on('error', () => child.kill('SIGKILL'));
        child.stdin.end(data);
      });
      if (!valid) throw badRequest(`Isi ${label} tidak dapat dibaca atau melebihi batas`, 'INVALID_PROOF');
    } finally {
      clearInterval(monitor);
    }
  } finally {
    decodingProof = false;
  }
}

export async function assertProof(file: UploadedFile | undefined, label: string) {
  const proof = assertAllowedImage(file, { allowPdf: true, label });
  await validateProof(proof.file.data, proof.mimeType);
  return proof;
}

export async function assertQris(file: UploadedFile | undefined) {
  const qris = assertAllowedImage(file, { label: 'Gambar QRIS' });
  if (qris.mimeType !== 'image/jpeg' && qris.mimeType !== 'image/png') {
    throw badRequest('Gunakan gambar QRIS dalam format JPEG atau PNG', 'UNSUPPORTED_FILE_TYPE');
  }
  await validateProof(qris.file.data, qris.mimeType, 'QRIS');
  return qris;
}

export function assertAllowedImage(
  file: UploadedFile | undefined,
  opts: { allowPdf?: boolean; label?: string } = {}
): { file: UploadedFile; mimeType: string; ext: string } {
  if (!file || file.data.length === 0) throw badRequest(`${opts.label || 'File'} wajib diunggah`);
  if (file.data.length > MAX_UPLOAD_BYTES) throw tooLarge('Ukuran file melebihi batas 5 MB');
  const declared = file.mimeType?.split(';', 1)[0].trim().toLowerCase();
  const detected = detectMime(file.data);
  if (!detected || declared !== detected || (detected === 'application/pdf' && !opts.allowPdf)) {
    throw badRequest(`Tipe ${opts.label || 'file'} tidak didukung`, 'UNSUPPORTED_FILE_TYPE');
  }
  return { file, mimeType: detected, ext: EXT_BY_MIME[detected] };
}

export async function savePublicFile(data: Buffer, prefix: string, ext: string): Promise<{ key: string; url: string }> {
  const name = `${randomBytes(16).toString('hex')}${ext}`;
  const key = `${prefix}/${name}`;
  if (storageDriver() === 's3') {
    const config = s3Config();
    const objectKey = `public/${key}`;
    try {
      await getS3Client(config).send(
        new PutObjectCommand({
          Bucket: config.bucket,
          Key: objectKey,
          Body: data,
          ContentType: contentTypeForExt(ext),
        })
      );
    } catch {
      console.error('S3 putPublicFile error');
      throw new AppError(500, 'STORAGE_ERROR', 'Gagal menyimpan file ke object storage');
    }
    return { key, url: `${config.publicBaseUrl}/${objectKey}` };
  }

  ensureDirs();
  const dir = path.join(publicDir(), prefix);
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, name), data);
  return { key, url: `/files/public/${key}` };
}

async function putPrivateFile(stored: string, data: Buffer, ext: string): Promise<void> {
  if (storageDriver() === 's3') {
    const config = s3Config();
    try {
      await getS3Client(config).send(
        new PutObjectCommand({
          Bucket: config.bucket,
          Key: stored,
          Body: data,
          ContentType: contentTypeForExt(ext),
        })
      );
    } catch {
      console.error('S3 putPrivateFile error');
      throw new AppError(500, 'STORAGE_ERROR', 'Gagal menyimpan file ke object storage');
    }
    return;
  }

  const filePath = resolvePrivateFile(stored.slice('private/'.length));
  mkdirSync(path.dirname(filePath), { recursive: true });
  writeFileSync(filePath, data);
}

async function deleteUnreferencedFile(tenantId: string, orderId: string, stored: string): Promise<void> {
  const reference = await prisma.order.findFirst({
    where: {
      id: orderId,
      tenantId,
      OR: [
        { payments: { some: { tenantId, proofUrl: stored } } },
        { receipt: { is: { tenantId, fileUrl: stored } } },
        { proofs: { some: { tenantId, fileUrl: stored } } },
      ],
    },
    select: { id: true },
  });
  if (reference) return;
  if (storageDriver() === 's3') {
    const config = s3Config();
    await getS3Client(config).send(new DeleteObjectCommand({ Bucket: config.bucket, Key: stored }));
  } else {
    unlinkSync(resolvePrivateFile(stored.slice('private/'.length)));
  }
}

export async function withPrivateFile<T>(
  tenantId: string,
  orderId: string,
  prefix: 'payments' | 'receipts' | 'proofs',
  write: (tx: Prisma.TransactionClient, save: (data: Buffer, ext: string) => Promise<string>) => Promise<T>
): Promise<T> {
  let stored: string | undefined;
  try {
    return await prisma.$transaction(async (tx) => write(tx, async (data, ext) => {
      stored = `private/${prefix}/${randomBytes(16).toString('hex')}${ext}`;
      await putPrivateFile(stored, data, ext);
      return stored;
    }), { timeout: 15000 });
  } catch (error) {
    if (stored) {
      await deleteUnreferencedFile(tenantId, orderId, stored).catch(() => {
        console.error('Private file cleanup failed');
      });
    }
    throw error;
  }
}

/** Read a stored private object (`private/...`) from local disk or S3-compatible storage. */
export async function readPrivateFile(stored: string): Promise<Buffer> {
  if (storageDriver() === 's3') {
    const config = s3Config();
    try {
      const result = await getS3Client(config).send(
        new GetObjectCommand({ Bucket: config.bucket, Key: stored })
      );
      if (!result.Body) throw new Error('empty body');
      const bytes = await result.Body.transformToByteArray();
      return Buffer.from(bytes);
    } catch {
      console.error('S3 readPrivateFile error');
      throw new AppError(404, 'FILE_NOT_FOUND', 'File tidak ditemukan');
    }
  }
  const filePath = resolvePrivateFile(stored.replace(/^private\//, ''));
  if (!existsSync(filePath)) throw new AppError(404, 'FILE_NOT_FOUND', 'File tidak ditemukan');
  return readFileSync(filePath);
}

function signSecret(): string {
  return process.env.JWT_SECRET || 'dev-only-jastip-secret';
}

export async function signPrivateKey(stored: string, expiresInSeconds = 900): Promise<string> {
  if (storageDriver() === 's3') {
    const config = s3Config();
    try {
      return await getSignedUrl(
        getS3Client(config),
        new GetObjectCommand({ Bucket: config.bucket, Key: stored }),
        { expiresIn: expiresInSeconds }
      );
    } catch {
      console.error('S3 signPrivateKey error');
      throw new AppError(500, 'STORAGE_ERROR', 'Gagal membuat signed URL');
    }
  }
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
