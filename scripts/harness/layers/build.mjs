import { existsSync } from 'node:fs';
import path from 'node:path';
import { ROOT, APPS, appDir, binPath, run, firstError } from '../lib.mjs';

const PACKAGES = ['packages/shared-types', 'packages/auth', 'packages/api-client', 'packages/ui'];

/** Build shared packages, typecheck the backend, and run Next production builds. */
export async function runBuild(reporter) {
  const shared = path.join(ROOT, 'packages/shared-types');
  const generated = await run(binPath('prisma', shared), ['generate', '--schema', 'prisma/schema.prisma'], {
    cwd: shared,
    timeout: 90_000,
    env: { DATABASE_URL: 'postgresql://localhost:5432/harness' },
  });
  if (generated.code !== 0) {
    throw new Error(`build: generate Prisma client (packages/shared-types/prisma/schema.prisma) failed (${generated.code}): ${firstError(generated)}`);
  }

  for (const pkg of PACKAGES) {
    const dir = path.join(ROOT, pkg);
    const tsc = binPath('tsc', dir);
    const res = await run(tsc, [], { cwd: dir, timeout: 180_000 });
    const hasOutput = existsSync(path.join(dir, 'dist', 'index.js'));
    reporter.check(
      res.code === 0 && hasOutput,
      `${pkg} builds`,
      res.code !== 0 ? firstError(res) : hasOutput ? '' : 'Missing dist/index.js'
    );
  }

  const backendDir = appDir('backend');
  const backendTsc = binPath('tsc', backendDir);
  const backendRes = await run(backendTsc, ['--noEmit'], { cwd: backendDir, timeout: 180_000 });
  reporter.check(
    backendRes.code === 0,
    'apps/backend typecheck (tsc --noEmit)',
    backendRes.code === 0 ? '' : firstError(backendRes)
  );

  for (const app of APPS) {
    const dir = appDir(app);
    const next = binPath('next', dir);
    const res = await run(next, ['build'], {
      cwd: dir,
      timeout: 300_000,
      env: { NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080' },
    });
    const missing = ['BUILD_ID', 'app-path-routes-manifest.json'].filter((file) => !existsSync(path.join(dir, '.next', file)));
    reporter.check(
      res.code === 0 && !missing.length,
      `apps/${app} builds (next build)`,
      res.code !== 0 ? firstError(res) : missing.length ? `Missing .next files: ${missing.join(', ')}` : ''
    );
  }
}
