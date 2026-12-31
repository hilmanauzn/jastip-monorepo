import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT, run } from '../lib.mjs';

const REQUIRED_DOCS = [
  'PRD.md',
  'docs/SYSTEM_DESIGN.md',
  'docs/DATA_MODEL.md',
  'docs/API.md',
  'docs/PAGES.md',
  'DESIGN.md',
  'design/README.md',
];

const REQUIRED_FILES = [
  'packages/ui/src/design-system/tokens.css',
  'packages/ui/src/design-system/tokens.ts',
  'design/check.mjs',
  'design/mockups/admin-reports.html',
  'design/mockups/admin-reports-dark.html',
  'apps/dashboard/src/components/ThemeProvider.tsx',
  'apps/storefront/src/components/ThemeProvider.tsx',
];

function read(rel) {
  return readFileSync(path.join(ROOT, rel), 'utf8');
}

function checkDocsAndVersions(reporter) {
  for (const doc of REQUIRED_DOCS) {
    if (existsSync(path.join(ROOT, doc))) reporter.pass(`docs: ${doc} ada`);
    else reporter.fail(`docs: ${doc} ada`, 'missing');
  }
  for (const file of REQUIRED_FILES) {
    if (existsSync(path.join(ROOT, file))) reporter.pass(`design file: ${file} ada`);
    else reporter.fail(`design file: ${file} ada`, 'missing');
  }

  const designMd = existsSync(path.join(ROOT, 'DESIGN.md')) ? read('DESIGN.md') : '';
  const designVersion = designMd.match(/Sistem Desain NOTA v(\d+\.\d+)/)?.[1] || null;
  const designDate = designMd.match(/\*\*Tanggal\*\*:\s*(\d{4}-\d{2}-\d{2})/)?.[1] || null;
  const tokensCss = existsSync(path.join(ROOT, 'packages/ui/src/design-system/tokens.css'))
    ? read('packages/ui/src/design-system/tokens.css')
    : '';
  const cssDate = tokensCss.match(/Last Updated:\s*(\d{4}-\d{2}-\d{2})/)?.[1] || null;
  const tokensTs = existsSync(path.join(ROOT, 'packages/ui/src/design-system/tokens.ts'))
    ? read('packages/ui/src/design-system/tokens.ts')
    : '';
  const tsVersion = tokensTs.match(/version:\s*'([0-9.]+)'/)?.[1] || null;
  const tsDate = tokensTs.match(/updated:\s*'(\d{4}-\d{2}-\d{2})'/)?.[1] || null;
  const readmeDate = existsSync(path.join(ROOT, 'design/README.md'))
    ? read('design/README.md').match(/\*\*Tanggal\*\*:\s*(\d{4}-\d{2}-\d{2})/)?.[1] || null
    : null;

  const versions = { DESIGN: designVersion, tokensTs: tsVersion };
  const dates = { DESIGN: designDate, tokensCss: cssDate, tokensTs: tsDate, designReadme: readmeDate };
  const versionOk = Boolean(designVersion) && designVersion === tsVersion;
  const dateOk = Object.values(dates).every((value) => Boolean(value) && value === designDate);
  reporter.check(
    versionOk,
    'design docs: versi NOTA sinkron (DESIGN.md vs tokens.ts)',
    versionOk ? `v${designVersion}` : JSON.stringify(versions)
  );
  reporter.check(
    dateOk,
    'design docs: tanggal sinkron (DESIGN.md, tokens.css/ts, design/README.md)',
    dateOk ? String(designDate) : JSON.stringify(dates)
  );
}

function checkAppTokenWiring(reporter) {
  const apps = [
    { name: 'dashboard', layout: 'apps/dashboard/src/app/layout.tsx' },
    { name: 'storefront', layout: 'apps/storefront/src/app/layout.tsx' },
  ];
  for (const app of apps) {
    const layoutPath = path.join(ROOT, app.layout);
    if (!existsSync(layoutPath)) {
      reporter.fail(`${app.name}: layout memuat token NOTA + inisialisasi tema`, 'layout missing');
      continue;
    }
    const src = readFileSync(layoutPath, 'utf8');
    const ok = src.includes('@jastip/ui/tokens.css') && src.includes('data-surface=') && src.includes('THEME_INIT_SCRIPT');
    reporter.check(
      ok,
      `${app.name}: layout memuat token NOTA + inisialisasi tema sebelum paint`,
      ok ? '' : 'harus import @jastip/ui/tokens.css, set data-surface, dan pasang THEME_INIT_SCRIPT'
    );
  }
}

export async function runDesign(reporter) {
  checkDocsAndVersions(reporter);
  checkAppTokenWiring(reporter);

  const checkScript = path.join(ROOT, 'design/check.mjs');
  if (!existsSync(checkScript)) {
    reporter.fail('design/check.mjs dijalankan', 'missing');
    return;
  }
  const result = await run(process.execPath, ['design/check.mjs'], { cwd: ROOT, timeout: 240_000 });
  if (result.code === 0) {
    const passLines = result.stdout
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.startsWith('PASS'));
    reporter.pass('design/check.mjs: kontras token light+dark, sinkronisasi token, mockup, viewport', passLines.join(' | ').slice(0, 300));
  } else {
    const details = `${result.stdout}\n${result.stderr}`
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(-8)
      .join(' | ');
    reporter.fail('design/check.mjs: kontras token light+dark, sinkronisasi token, mockup, viewport', details.slice(0, 500));
  }
}
