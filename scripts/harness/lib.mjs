import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const APPS = ['dashboard', 'storefront'];

export const appDir = (app) => path.join(ROOT, 'apps', app);

/** Locate a package binary in any of the given package dirs (or the repo root). */
export function binPath(name, ...dirs) {
  const exe = process.platform === 'win32' ? `${name}.cmd` : name;
  for (const dir of [...dirs, ROOT]) {
    const p = path.join(dir, 'node_modules', '.bin', exe);
    if (existsSync(p)) return p;
  }
  throw new Error(`binary not found: ${name} (searched: ${[...dirs, ROOT].join(', ')})`);
}

/** Run a command to completion, never throws on non-zero exit. */
export function run(cmd, args, { cwd = ROOT, env = {}, timeout = 180_000 } = {}) {
  return new Promise((resolve) => {
    const started = Date.now();
    let stdout = '';
    let stderr = '';
    let child;
    try {
      child = spawn(cmd, args, {
        cwd,
        env: { ...process.env, ...env },
        stdio: ['ignore', 'pipe', 'pipe'],
      });
    } catch (error) {
      resolve({ code: -1, stdout, stderr: String(error), durationMs: 0 });
      return;
    }
    const timer = setTimeout(() => {
      try {
        child.kill('SIGKILL');
      } catch {}
    }, timeout);
    child.stdout.on('data', (d) => {
      stdout = (stdout + d).slice(-20_000);
    });
    child.stderr.on('data', (d) => {
      stderr = (stderr + d).slice(-20_000);
    });
    child.on('error', (error) => {
      stderr += `\n${error}`;
    });
    child.on('close', (code, signal) => {
      clearTimeout(timer);
      resolve({
        code: code ?? (signal ? 128 : -1),
        stdout,
        stderr,
        durationMs: Date.now() - started,
      });
    });
  });
}

/** First useful error line from a failed command. */
export function firstError(result) {
  const text = `${result.stdout}\n${result.stderr}`;
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const errors = lines.filter((l) => /error TS\d+|Error:|error:|ERR_|ELIFECYCLE|Failed|Cannot find/i.test(l));
  const picked = errors.length ? errors.slice(0, 3) : lines.slice(-3);
  return picked.join(' | ').slice(0, 500);
}

export function delay(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

export function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.once('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const port = srv.address().port;
      srv.close(() => resolve(port));
    });
  });
}

/** Small fetch wrapper: returns { status, json, text } and never throws. */
export async function http(url, { method = 'GET', token, body, timeout = 5000, redirect = 'manual' } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  try {
    const res = await fetch(url, {
      method,
      headers,
      body: payload,
      redirect,
      signal: AbortSignal.timeout(timeout),
    });
    const text = await res.text();
    let json;
    try {
      json = text ? JSON.parse(text) : undefined;
    } catch {
      json = undefined;
    }
    return { status: res.status, json, text };
  } catch (error) {
    return { status: 0, json: undefined, text: '', error: error?.message || String(error) };
  }
}

/** Poll a URL until the server responds (any HTTP status), or timeout. */
export async function waitForHttp(url, timeoutMs = 30_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const res = await http(url, { timeout: 1500 });
    if (res.status > 0 && res.status < 600) return true;
    await delay(250);
  }
  return false;
}

/** Kill a detached child and its children. */
export function killTree(child, signal = 'SIGTERM') {
  if (!child || child.exitCode !== null) return;
  try {
    if (process.platform !== 'win32' && child.pid) process.kill(-child.pid, signal);
    else child.kill(signal);
  } catch {
    try {
      child.kill(signal);
    } catch {}
  }
}

export async function stopChild(child, timeoutMs = 3000) {
  if (!child || child.exitCode !== null) return;
  const exited = new Promise((resolve) => child.once('exit', resolve));
  killTree(child, 'SIGTERM');
  const timeout = delay(timeoutMs).then(() => 'timeout');
  const winner = await Promise.race([exited, timeout]);
  if (winner === 'timeout') {
    killTree(child, 'SIGKILL');
  }
}

export class Reporter {
  constructor({ json = false } = {}) {
    this.json = json;
    this.results = [];
    this.layer = 'harness';
  }

  write(line = '') {
    if (this.json) process.stderr.write(`${line}\n`);
    else process.stdout.write(`${line}\n`);
  }

  layerStart(name) {
    this.layer = name;
    this.write(`\n── ${name} ──`);
  }

  pass(name, detail = '') {
    this.results.push({ layer: this.layer, name, status: 'pass', detail });
    this.write(`  ✓ ${name}${detail ? ` — ${detail}` : ''}`);
  }

  fail(name, detail = '') {
    this.results.push({ layer: this.layer, name, status: 'fail', detail });
    this.write(`  ✗ ${name}${detail ? ` — ${detail}` : ''}`);
  }

  skip(name, detail = '') {
    this.results.push({ layer: this.layer, name, status: 'skip', detail });
    this.write(`  - ${name}${detail ? ` — ${detail}` : ''}`);
  }

  check(ok, name, detail = '') {
    if (ok) this.pass(name, detail);
    else this.fail(name, detail);
  }

  get ok() {
    return !this.results.some((r) => r.status === 'fail');
  }

  summary(elapsedMs) {
    const count = (s) => this.results.filter((r) => r.status === s).length;
    const passed = count('pass');
    const failed = count('fail');
    const skipped = count('skip');
    const seconds = (elapsedMs / 1000).toFixed(1);
    const summary = { passed, failed, skipped, elapsedMs, ok: this.ok };
    if (this.json) return summary;

    this.write('\n── summary ──');
    this.write(`${passed} passed, ${failed} failed, ${skipped} skipped (${seconds}s)`);
    if (failed) {
      this.write('Failures:');
      for (const r of this.results.filter((x) => x.status === 'fail')) {
        this.write(`  [${r.layer}] ${r.name}${r.detail ? ` — ${r.detail}` : ''}`);
      }
    }
    return summary;
  }
}
