#!/usr/bin/env node
import { Reporter } from './lib.mjs';
import { runBuild } from './layers/build.mjs';
import { runLinks } from './layers/links.mjs';
import { runWeb } from './layers/web.mjs';
import { runApi } from './layers/api.mjs';
import { runDesign } from './layers/design.mjs';

const ALL_LAYERS = ['build', 'links', 'web', 'api', 'design'];

const HELP = `Jastip AI harness

Usage:
  pnpm harness [options]

Options:
  --only=build,links,web,api,design   Run only these layers (comma separated)
  --skip-build                 Do not rebuild packages/Next apps (reuse dist + .next)
  --json                       Emit machine-readable JSON on stdout (logs on stderr)
  --keep                       Keep the temporary SQLite DB directory
  -h, --help                   Show this help

Layers:
  build   tsc shared packages, backend typecheck, next build dashboard/storefront
  links   internal links + middleware matchers vs built route manifests
  web     boot built Next apps, probe every page route and linked target
  api     boot backend on a throwaway SQLite copy of the Prisma schema, seed,
          run auth / RBAC / multi-tenant / order / payment / receipt /
          tracking / pool / monitoring assertions
  design  docs wajib, token CSS WCAG AA, dan design system baru bila sudah ada

Exit code 0 only when no check failed.
`;

function parseArgs(argv) {
  const opts = { layers: [...ALL_LAYERS], skipBuild: false, json: false, keep: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') opts.help = true;
    else if (arg === '--skip-build') opts.skipBuild = true;
    else if (arg === '--json') opts.json = true;
    else if (arg === '--keep') opts.keep = true;
    else if (arg.startsWith('--only=')) opts.layers = arg.slice(7).split(',').map((s) => s.trim()).filter(Boolean);
    else if (arg === '--only') opts.layers = (argv[++i] || '').split(',').map((s) => s.trim()).filter(Boolean);
    else throw new Error(`unknown option: ${arg}`);
  }
  const unknown = opts.layers.filter((l) => !ALL_LAYERS.includes(l));
  if (unknown.length) throw new Error(`unknown layer(s): ${unknown.join(', ')} (valid: ${ALL_LAYERS.join(', ')})`);
  if (opts.layers.length === 0) opts.layers = [...ALL_LAYERS];
  if (opts.skipBuild && opts.layers.every((layer) => layer === 'build')) {
    throw new Error('--only=build and --skip-build leave no checks to run');
  }
  return opts;
}

let opts;
try {
  opts = parseArgs(process.argv.slice(2));
} catch (error) {
  process.stderr.write(`${error.message}\n\n${HELP}`);
  process.exit(2);
}
if (opts.help) {
  process.stdout.write(HELP);
  process.exit(0);
}

const reporter = new Reporter({ json: opts.json });
const started = Date.now();

try {
  if (opts.layers.includes('build')) {
    if (opts.skipBuild) reporter.skip('build layer', '--skip-build');
    else {
      reporter.layerStart('build');
      await runBuild(reporter);
    }
  }

  let analysis = {};
  if (opts.layers.includes('links') || opts.layers.includes('web')) {
    reporter.layerStart('links');
    analysis = runLinks(reporter);
  }

  if (opts.layers.includes('web')) {
    reporter.layerStart('web');
    await runWeb(reporter, analysis);
  }

  if (opts.layers.includes('api')) {
    reporter.layerStart('api');
    await runApi(reporter, { keep: opts.keep });
  }

  if (opts.layers.includes('design')) {
    reporter.layerStart('design');
    await runDesign(reporter);
  }
} catch (error) {
  reporter.fail('harness: unexpected error', String(error?.stack || error).slice(0, 1200));
}

const summary = reporter.summary(Date.now() - started);
if (opts.json) {
  process.stdout.write(`${JSON.stringify({ ok: reporter.ok, summary, results: reporter.results }, null, 2)}\n`);
}
process.exitCode = reporter.ok ? 0 : 1;
