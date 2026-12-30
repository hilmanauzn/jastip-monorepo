import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ROOT, binPath, run, firstError } from '../lib.mjs';

const UI_DIR = path.join(ROOT, 'packages/ui');
const COMPONENTS_DIR = path.join(UI_DIR, 'src', 'components');
const TOKENS_FILE = path.join(UI_DIR, 'src', 'design-system', 'tokens.ts');
const UI_RULES_FILE = path.join(UI_DIR, 'UI_RULES.md');
const INDEX_FILE = path.join(UI_DIR, 'src', 'index.ts');

const DOC_FILES = {
  root: 'DESIGN.md',
  dashboard: 'apps/dashboard/DESIGN.md',
  pos: 'apps/pos/DESIGN.md',
  uiRules: 'packages/ui/UI_RULES.md',
};

const MOCKUPS = [
  'pos-new-order.svg',
  'dashboard-overview.svg',
  'dashboard-tenants.svg',
  'login.svg',
];

const NEW_COMPONENTS = [
  'CurrencyInput',
  'TagsInput',
  'DateRangePicker',
  'PeriodSelector',
  'RuleTypeSelector',
  'TierEditor',
  'FeePreviewCalculator',
  'CategoryTabs',
  'QtyControl',
  'OrderPreview',
  'CustomerSearchSelect',
  'StatusTransitionSelect',
  'PrintReceipt',
  'OverrideTable',
  'OrderItemRepeater',
  'SettingsLayout',
  'ColorPicker',
  'FileUpload',
  'PasswordInput',
  'PrinterTest',
];

const REQUIRED_TOKEN_GROUPS = [
  'colors',
  'borderRadius',
  'spacing',
  'shadows',
  'transitions',
  'typography',
  'breakpoints',
  'touchTargets',
  'semanticColors',
  'componentDefaults',
];

// WCAG AA normal-text pairs drawn strictly from palette tokens.
const CONTRAST_PAIRS = [
  ['slate-900 on cream-50 (body text)', (c) => c.slate[900], (c) => c.cream[50]],
  ['slate-500 on cream-50 (muted text)', (c) => c.slate[500], (c) => c.cream[50]],
  ['white on primary-700 (primary button)', () => '#ffffff', (c) => c.primary[700]],
  ['white on primary-800 (primary hover)', () => '#ffffff', (c) => c.primary[800]],
  ['white on accent-700 (accent action)', () => '#ffffff', (c) => c.accent[700]],
  ['white on accent-800 (accent hover)', () => '#ffffff', (c) => c.accent[800]],
  ['white on success-700', () => '#ffffff', (c) => c.success[700]],
  ['white on warning-700', () => '#ffffff', (c) => c.warning[700]],
  ['white on error-600', () => '#ffffff', (c) => c.error[600]],
  ['white on info-600', () => '#ffffff', (c) => c.info[600]],
];

// CSS custom property pairs checked in every app stylesheet (:root light block).
const CSS_PAIRS = [
  ['foreground on background', '--foreground', '--background'],
  ['muted-foreground on background', '--muted-foreground', '--background'],
  ['primary-foreground on primary', '--primary-foreground', '--primary'],
  ['success-foreground on success', '--success-foreground', '--success'],
  ['warning-foreground on warning', '--warning-foreground', '--warning'],
  ['destructive-foreground on destructive', '--destructive-foreground', '--destructive'],
];

const CSS_FILES = [
  'apps/dashboard/src/app/globals.css',
  'apps/pos/src/app/globals.css',
  'packages/ui/src/storybook-globals.css',
];

const read = (rel) => readFileSync(path.join(ROOT, rel), 'utf8');

/** Relative luminance of a hex colour. */
function luminance(hex) {
  const clean = hex.replace('#', '');
  const channels = [0, 2, 4].map((i) => parseInt(clean.slice(i, i + 2), 16) / 255);
  const linear = channels.map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrast(a, b) {
  const l1 = luminance(a);
  const l2 = luminance(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

/** Convert HSL triple (degrees, percent, percent) to a hex string. */
function hslToHex(h, s, l) {
  const sat = s / 100;
  const lig = l / 100;
  const k = (n) => (n + h / 30) % 12;
  const a = sat * Math.min(lig, 1 - lig);
  const f = (n) => lig - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const toHex = (value) => Math.round(value * 255).toString(16).padStart(2, '0');
  return `#${toHex(f(0))}${toHex(f(8))}${toHex(f(4))}`;
}

/** Parse light-mode CSS custom properties from the first :root block. */
function parseRootVars(css) {
  const block = css.match(/:root\s*\{([\s\S]*?)\}/);
  if (!block) return {};
  const vars = {};
  for (const m of block[1].matchAll(/--([a-z0-9-]+)\s*:\s*([0-9.]+)\s+([0-9.]+)%\s+([0-9.]+)%/gi)) {
    vars[`--${m[1]}`] = hslToHex(Number(m[2]), Number(m[3]), Number(m[4]));
  }
  return vars;
}

function checkDocsAndVersions(reporter) {
  const versions = {};
  const dates = {};
  let ok = true;

  for (const [key, rel] of Object.entries(DOC_FILES)) {
    if (!existsSync(path.join(ROOT, rel))) {
      reporter.fail(`design docs: ${rel} exists`, 'missing');
      ok = false;
      continue;
    }
    const src = read(rel);
    const version = src.match(/\*\*Version\*\*:\s*([0-9]+(?:\.[0-9]+)*)/)?.[1];
    const date = src.match(/\*\*Last Updated\*\*:\s*(\d{4}-\d{2}-\d{2})/)?.[1];
    if (!version) {
      reporter.fail(`design docs: ${rel} declares **Version**`, 'not found');
      ok = false;
    } else versions[key] = version;
    if (!date) {
      reporter.fail(`design docs: ${rel} declares **Last Updated**`, 'not found');
      ok = false;
    } else dates[key] = date;

    if (key === 'dashboard' || key === 'pos') {
      const baseVersion = src.match(/root DESIGN\.md v([0-9]+(?:\.[0-9]+)*)/)?.[1];
      if (!baseVersion) {
        reporter.fail(`design docs: ${rel} references root DESIGN.md version`, 'not found');
        ok = false;
      } else if (baseVersion !== version) {
        reporter.fail(
          `design docs: ${rel} version matches root reference`,
          `Version ${version} vs "root DESIGN.md v${baseVersion}"`
        );
        ok = false;
      }
    }
  }

  if (existsSync(TOKENS_FILE)) {
    const tokensSrc = readFileSync(TOKENS_FILE, 'utf8');
    const tokenVersion = tokensSrc.match(/Design System Tokens v([0-9]+(?:\.[0-9]+)*)/)?.[1];
    const tokenDate = tokensSrc.match(/Last Updated:\s*(\d{4}-\d{2}-\d{2})/)?.[1];
    if (!tokenVersion) {
      reporter.fail('design docs: tokens.ts declares version', 'header "Tokens vX.Y" not found');
      ok = false;
    } else versions.tokens = tokenVersion;
    if (!tokenDate) {
      reporter.fail('design docs: tokens.ts declares Last Updated', 'not found');
      ok = false;
    } else dates.tokens = tokenDate;
  } else {
    reporter.fail('design docs: tokens.ts exists', TOKENS_FILE);
    ok = false;
  }

  const uniqueVersions = [...new Set(Object.values(versions))];
  const uniqueDates = [...new Set(Object.values(dates))];
  if (uniqueVersions.length > 1) {
    reporter.fail('design docs: versions consistent', JSON.stringify(versions));
    ok = false;
  } else if (ok && uniqueVersions.length === 1) {
    reporter.pass('design docs: versions consistent', `v${uniqueVersions[0]} across ${Object.keys(versions).length} files`);
  }
  if (uniqueDates.length > 1) {
    reporter.fail('design docs: Last Updated dates consistent', JSON.stringify(dates));
    ok = false;
  } else if (ok && uniqueDates.length === 1) {
    reporter.pass('design docs: Last Updated dates consistent', uniqueDates[0]);
  }
}

function checkMockups(reporter) {
  const designReadme = path.join(ROOT, 'design/README.md');
  if (!existsSync(designReadme)) {
    reporter.fail('design: design/README.md exists', 'missing');
  } else {
    const readme = read('design/README.md');
    const unlisted = MOCKUPS.filter((m) => !readme.includes(`mockups/${m}`));
    reporter.check(
      unlisted.length === 0,
      'design: README indexes every mockup',
      unlisted.length ? `not referenced: ${unlisted.join(', ')}` : `${MOCKUPS.length} mockups`
    );
  }

  const rootDoc = existsSync(path.join(ROOT, DOC_FILES.root)) ? read(DOC_FILES.root) : '';
  const unlinked = MOCKUPS.filter((m) => !rootDoc.includes(`design/mockups/${m}`));
  reporter.check(
    unlinked.length === 0,
    'design: root DESIGN.md links every mockup',
    unlinked.length ? `missing link: ${unlinked.join(', ')}` : ''
  );

  for (const mockup of MOCKUPS) {
    const rel = `design/mockups/${mockup}`;
    const file = path.join(ROOT, rel);
    if (!existsSync(file)) {
      reporter.fail(`design mockup: ${mockup}`, 'file missing');
      continue;
    }
    const svg = readFileSync(file, 'utf8');
    const errors = [];
    if (!/^\s*(?:<\?xml[\s\S]*?\?>\s*)?(?:<!--[\s\S]*?-->\s*)*<svg\b/i.test(svg)) errors.push('does not start with <svg>');
    if (!/<\/svg>\s*$/i.test(svg)) errors.push('does not end with </svg>');
    if (!/viewBox\s*=\s*"0 0 1440 900"/.test(svg)) errors.push('missing viewBox="0 0 1440 900"');
    if (/<script\b/i.test(svg)) errors.push('contains <script>');
    if (/\b(?:xlink:)?href\s*=\s*["']https?:/i.test(svg)) errors.push('references external asset');
    if (statSync(file).size < 1000) errors.push('suspiciously small');
    reporter.check(errors.length === 0, `design mockup: ${mockup} valid static SVG`, errors.join('; '));
  }
}

function listComponentFiles() {
  return readdirSync(COMPONENTS_DIR)
    .filter((name) => {
      if (!name.endsWith('.tsx') || name.endsWith('.stories.tsx')) return false;
      return statSync(path.join(COMPONENTS_DIR, name)).isFile();
    })
    .map((name) => name.replace(/\.tsx$/, ''))
    .sort();
}

function checkInventory(reporter) {
  if (!existsSync(UI_RULES_FILE)) {
    reporter.fail('design inventory: UI_RULES.md exists', 'missing');
    return;
  }
  const rules = read(DOC_FILES.uiRules);
  const section = rules.match(/### 3\.1[\s\S]*?(?=### 3\.2|## 4\.)/);
  if (!section) {
    reporter.fail('design inventory: section 3.1 present', 'heading "### 3.1" not found');
    return;
  }

  const documented = new Map();
  for (const line of section[0].split('\n')) {
    const m = line.match(/^\|\s*`([A-Za-z0-9]+)`\s*\|\s*`([A-Za-z0-9]+\.tsx)`\s*\|\s*([^|]*)\|\s*([^|]*)\|/);
    if (m) documented.set(m[1], { file: m[2], story: m[3].trim(), status: m[4].trim() });
  }

  const actual = listComponentFiles();
  const missingDocs = actual.filter((name) => !documented.has(name));
  const missingFiles = [...documented.entries()]
    .filter(([name, meta]) => {
      if (meta.file !== `${name}.tsx`) return true;
      return !existsSync(path.join(COMPONENTS_DIR, meta.file));
    })
    .map(([name, meta]) => `${name} → ${meta.file}`);

  reporter.check(
    missingDocs.length === 0 && missingFiles.length === 0,
    'design inventory: UI_RULES table matches component files',
    [
      missingDocs.length ? `not documented: ${missingDocs.join(', ')}` : '',
      missingFiles.length ? `listed but invalid/missing: ${missingFiles.join(', ')}` : '',
    ]
      .filter(Boolean)
      .join('; ') || `${actual.length} components`
  );

  const storyMismatch = [];
  for (const [name, meta] of documented) {
    const hasStory = existsSync(path.join(COMPONENTS_DIR, `${name}.stories.tsx`));
    const marked = /✓/.test(meta.story);
    if (hasStory && !marked) storyMismatch.push(`${name}: story exists but not marked ✓`);
    if (!hasStory && marked) storyMismatch.push(`${name}: marked ✓ but story file missing`);
  }
  reporter.check(
    storyMismatch.length === 0,
    'design inventory: Storybook column matches story files',
    storyMismatch.join('; ')
  );

  const indexSrc = existsSync(INDEX_FILE) ? readFileSync(INDEX_FILE, 'utf8') : '';
  const notExported = actual.filter(
    (name) => !new RegExp(`export\\s+\\*\\s+from\\s+['"]\\./components/${name}['"]`).test(indexSrc)
  );
  reporter.check(
    notExported.length === 0,
    'design inventory: every component is exported from index.ts',
    notExported.length ? `not exported: ${notExported.join(', ')}` : `${actual.length} exports`
  );

  const missingNew = NEW_COMPONENTS.filter((name) => !actual.includes(name));
  const missingNewStories = NEW_COMPONENTS.filter(
    (name) => !existsSync(path.join(COMPONENTS_DIR, `${name}.stories.tsx`))
  );
  reporter.check(
    missingNew.length === 0 && missingNewStories.length === 0,
    'design inventory: all 20 High/Medium PRD components implemented with stories',
    [
      missingNew.length ? `missing component: ${missingNew.join(', ')}` : '',
      missingNewStories.length ? `missing story: ${missingNewStories.join(', ')}` : '',
    ]
      .filter(Boolean)
      .join('; ') || `${NEW_COMPONENTS.length}/${NEW_COMPONENTS.length}`
  );
}

async function checkTokens(reporter) {
  let tsx;
  try {
    tsx = binPath('tsx', path.join(ROOT, 'packages/shared-types'), path.join(ROOT, 'apps/backend'), UI_DIR);
  } catch (error) {
    reporter.skip('design tokens: probe', error.message);
    return;
  }

  const probe = await run(tsx, ['scripts/harness/tokens-probe.ts'], { cwd: ROOT, timeout: 60_000 });
  if (probe.code !== 0) {
    reporter.fail('design tokens: probe loads tokens.ts', firstError(probe));
    return;
  }

  let data;
  try {
    data = JSON.parse(probe.stdout);
  } catch {
    reporter.fail('design tokens: probe returns JSON', `${probe.stdout.slice(0, 160)} ${probe.stderr.slice(0, 160)}`.trim());
    return;
  }

  const missingGroups = REQUIRED_TOKEN_GROUPS.filter((group) => !data[group]);
  reporter.check(
    missingGroups.length === 0,
    'design tokens: required token groups present',
    missingGroups.length ? `missing: ${missingGroups.join(', ')}` : REQUIRED_TOKEN_GROUPS.length + ' groups'
  );

  const { colors } = data;
  const contrastFailures = [];
  for (const [label, fg, bg] of CONTRAST_PAIRS) {
    let fgHex;
    let bgHex;
    try {
      fgHex = fg(colors);
      bgHex = bg(colors);
    } catch {
      contrastFailures.push(`${label}: token missing`);
      continue;
    }
    if (!/^#[0-9a-f]{6}$/i.test(fgHex || '') || !/^#[0-9a-f]{6}$/i.test(bgHex || '')) {
      contrastFailures.push(`${label}: invalid hex (${fgHex} on ${bgHex})`);
      continue;
    }
    const ratio = contrast(fgHex, bgHex);
    if (ratio < 4.5) contrastFailures.push(`${label}: ${ratio.toFixed(2)}:1 (< 4.5)`);
  }
  reporter.check(
    contrastFailures.length === 0,
    'design tokens: WCAG AA contrast pairs',
    contrastFailures.join('; ') || `${CONTRAST_PAIRS.length} pairs >= 4.5:1`
  );

  const semantic = data.semanticColors || {};
  const semanticExpectations = {
    'btn-primary-bg': 'colors.primary[700]',
    'btn-primary-hover': 'colors.primary[800]',
    'btn-accent-bg': 'colors.accent[700]',
    'btn-accent-hover': 'colors.accent[800]',
    'text-muted': 'colors.slate[500]',
  };
  const semanticErrors = Object.entries(semanticExpectations)
    .filter(([key, expected]) => semantic[key] !== expected)
    .map(([key, expected]) => `${key}=${semantic[key] ?? 'missing'} (expected ${expected})`);
  reporter.check(
    semanticErrors.length === 0,
    'design tokens: semantic action/text mapping uses AA steps',
    semanticErrors.join('; ')
  );
}

function checkCssVars(reporter) {
  for (const rel of CSS_FILES) {
    if (!existsSync(path.join(ROOT, rel))) {
      reporter.fail(`design css: ${rel} exists`, 'missing');
      continue;
    }
    const vars = parseRootVars(read(rel));
    const failures = [];
    for (const [label, fgVar, bgVar] of CSS_PAIRS) {
      const fg = vars[fgVar];
      const bg = vars[bgVar];
      if (!fg || !bg) {
        failures.push(`${label}: missing ${!fg ? fgVar : bgVar}`);
        continue;
      }
      const ratio = contrast(fg, bg);
      if (ratio < 4.5) failures.push(`${label}: ${ratio.toFixed(2)}:1 (${fg} on ${bg})`);
    }
    reporter.check(
      failures.length === 0,
      `design css: ${rel} light-mode AA pairs`,
      failures.join('; ') || `${CSS_PAIRS.length} pairs`
    );
  }
}

async function checkStorybook(reporter) {
  let storybook;
  try {
    storybook = binPath('storybook', UI_DIR);
  } catch (error) {
    reporter.skip('design Storybook: build', error.message);
    return;
  }
  if (!existsSync(path.join(UI_DIR, '.storybook', 'main.ts'))) {
    reporter.skip('design Storybook: build', 'packages/ui/.storybook/main.ts missing');
    return;
  }

  const outDir = mkdtempSync(path.join(os.tmpdir(), 'jastip-storybook-'));
  try {
    const res = await run(
      storybook,
      [
        'build',
        '--config-dir',
        path.join(UI_DIR, '.storybook'),
        '--output-dir',
        outDir,
        '--disable-telemetry',
        '--loglevel',
        'warn',
      ],
      { cwd: ROOT, timeout: 240_000 }
    );
    const built = existsSync(path.join(outDir, 'index.html'));
    reporter.check(
      res.code === 0 && built,
      'design Storybook: @jastip/ui builds (stories compile)',
      res.code === 0 && built ? 'storybook-static generated' : firstError(res)
    );
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
}

/** Visual design artifacts, docs/version sync, component inventory, tokens, contrast, Storybook. */
export async function runDesign(reporter) {
  checkDocsAndVersions(reporter);
  checkMockups(reporter);
  checkInventory(reporter);
  await checkTokens(reporter);
  checkCssVars(reporter);
  await checkStorybook(reporter);
}
