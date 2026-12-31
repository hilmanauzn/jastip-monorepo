import { spawn } from 'node:child_process';
import { APPS, appDir, binPath, freePort, http, waitForHttp, stopChild } from '../lib.mjs';
import { getRouteManifest } from './links.mjs';

function samplePath(route) {
  return route.replace(/\[[^\]]+\]/g, 'harness-id');
}

async function startNext(app, port) {
  const dir = appDir(app);
  const next = binPath('next', dir);
  const child = spawn(next, ['start', '-p', String(port)], {
    cwd: dir,
    env: { ...process.env, NODE_ENV: 'production' },
    stdio: ['ignore', 'pipe', 'pipe'],
    detached: process.platform !== 'win32',
  });
  let logs = '';
  child.stdout.on('data', (d) => {
    logs = (logs + d).slice(-4000);
  });
  child.stderr.on('data', (d) => {
    logs = (logs + d).slice(-4000);
  });
  return { child, logs: () => logs };
}

/** Boot built Next apps and probe every route plus every linked target. */
export async function runWeb(reporter, analysis = {}) {
  for (const app of APPS) {
    const routes = getRouteManifest(app);
    if (!routes) {
      reporter.fail(`${app}: web smoke`, 'Missing or invalid .next/app-path-routes-manifest.json. Run the build layer first.');
      continue;
    }

    const port = await freePort();
    const base = `http://127.0.0.1:${port}`;
    const server = await startNext(app, port);
    try {
      const ready = await waitForHttp(`${base}/login`, 30_000);
      if (!ready) {
        const tail = server.logs().trim().split('\n').slice(-3).join(' | ');
        reporter.fail(`${app}: next start`, tail || 'server did not respond');
        continue;
      }

      const routesToProbe = [...new Set(routes.map(samplePath))];
      const badRoutes = [];
      for (const route of routesToProbe) {
        const res = await http(base + route, { timeout: 15_000 });
        if (res.status === 0 || res.status >= 500 || res.status === 404) {
          badRoutes.push(`${route} → ${res.status || 'no response'}`);
        }
      }
      if (badRoutes.length === 0) {
        reporter.pass(`${app}: all built page routes respond`, `${routesToProbe.length} routes`);
      } else {
        for (const bad of badRoutes) reporter.fail(`${app}: page route fails`, bad);
      }

      const links = analysis[app]?.links;
      if (!links?.length) {
        reporter.fail(`${app}: linked routes`, 'No links from source analysis. Run the links layer first.');
        continue;
      }
      const targets = [...new Set(links.filter((l) => !l.isTemplate).map((l) => l.target))];
      const badLinks = [];
      for (const target of targets) {
        const res = await http(base + target, { timeout: 15_000 });
        if (res.status === 404 || res.status === 0 || res.status >= 500) {
          const src = links.find((l) => l.target === target);
          badLinks.push(`${target} → ${res.status || 'no response'} (linked from ${src?.file}:${src?.line})`);
        }
      }
      if (badLinks.length === 0) {
        reporter.pass(`${app}: linked routes respond`, `${targets.length} link targets probed`);
      } else {
        for (const bad of badLinks) reporter.fail(`${app}: link target fails`, bad);
      }
    } finally {
      await stopChild(server.child);
    }
  }
}
