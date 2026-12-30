import path from 'node:path';
import { ROOT, APPS, appDir, binPath, run, firstError } from '../lib.mjs';

const PACKAGES = ['packages/shared-types', 'packages/auth', 'packages/api-client', 'packages/ui'];

/** Build shared packages, typecheck the backend, and run Next production builds. */
export async function runBuild(reporter) {
  for (const pkg of PACKAGES) {
    const dir = path.join(ROOT, pkg);
    const tsc = binPath('tsc', dir);
    const res = await run(tsc, [], { cwd: dir, timeout: 180_000 });
    reporter.check(res.code === 0, `${pkg} builds`, res.code === 0 ? '' : firstError(res));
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
    reporter.check(res.code === 0, `apps/${app} builds (next build)`, res.code === 0 ? '' : firstError(res));
  }
}
