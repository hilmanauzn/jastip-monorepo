import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from '../lib.mjs';

const REQUIRED_DOCS = [
  'PRD.md',
  'docs/SYSTEM_DESIGN.md',
  'docs/DATA_MODEL.md',
  'docs/API.md',
  'docs/PAGES.md',
];

const CSS_FILES = [
  'apps/dashboard/src/app/globals.css',
  'apps/storefront/src/app/globals.css',
  'packages/ui/src/storybook-globals.css',
];

// WCAG AA normal-text pairs in light mode.
const CSS_PAIRS = [
  ['foreground on background', '--foreground', '--background'],
  ['muted-foreground on background', '--muted-foreground', '--background'],
  ['primary-foreground on primary', '--primary-foreground', '--primary'],
  ['success-foreground on success', '--success-foreground', '--success'],
  ['warning-foreground on warning', '--warning-foreground', '--warning'],
  ['destructive-foreground on destructive', '--destructive-foreground', '--destructive'],
];

const DESIGN_DOCS = {
  root: 'DESIGN.md',
  dashboard: 'apps/dashboard/DESIGN.md',
  storefront: 'apps/storefront/DESIGN.md',
  uiRules: 'packages/ui/UI_RULES.md',
  tokens: 'packages/ui/src/design-system/tokens.ts',
};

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

function hslToHex(h, s, l) {
  const sat = s / 100;
  const lig = l / 100;
  const k = (n) => (n + h / 30) % 12;
  const a = sat * Math.min(lig, 1 - lig);
  const f = (n) => lig - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const toHex = (value) => Math.round(value * 255).toString(16).padStart(2, '0');
  return `#${toHex(f(0))}${toHex(f(8))}${toHex(f(4))}`;
}

function parseRootVars(css) {
  const block = css.match(/:root\s*\{([\s\S]*?)\}/);
  if (!block) return {};
  const vars = {};
  for (const m of block[1].matchAll(/--([a-z0-9-]+)\s*:\s*([0-9.]+)\s+([0-9.]+)%\s+([0-9.]+)%/gi)) {
    vars[`--${m[1]}`] = hslToHex(Number(m[2]), Number(m[3]), Number(m[4]));
  }
  return vars;
}

function checkDocs(reporter) {
  for (const doc of REQUIRED_DOCS) {
    if (existsSync(path.join(ROOT, doc))) reporter.pass(`docs: ${doc} ada`);
    else reporter.fail(`docs: ${doc} ada`, 'missing');
  }
}

function checkCssContrast(reporter) {
  for (const rel of CSS_FILES) {
    const file = path.join(ROOT, rel);
    if (!existsSync(file)) {
      reporter.fail(`css tokens: ${rel} ada`, 'missing');
      continue;
    }
    const vars = parseRootVars(readFileSync(file, 'utf8'));
    let allOk = true;
    for (const [label, fgVar, bgVar] of CSS_PAIRS) {
      const fg = vars[fgVar];
      const bg = vars[bgVar];
      if (!fg || !bg) {
        reporter.fail(`css tokens: ${rel} ${label}`, `${fgVar} atau ${bgVar} tidak bisa diparse`);
        allOk = false;
        continue;
      }
      const ratio = contrast(fg, bg);
      if (ratio < 4.5) {
        reporter.fail(`css tokens: ${rel} ${label}`, `kontras ${ratio.toFixed(2)} < 4.5`);
        allOk = false;
      }
    }
    if (allOk) reporter.pass(`css tokens WCAG AA: ${rel}`, `${CSS_PAIRS.length} pasangan`);
  }
  if (existsSync(path.join(ROOT, 'packages/ui/src/design-system/tokens.ts'))) {
    reporter.pass('tokens: packages/ui/src/design-system/tokens.ts ada');
  } else {
    reporter.fail('tokens: packages/ui/src/design-system/tokens.ts ada', 'missing');
  }
}

function checkDesignSystemIfPresent(reporter) {
  const docKeys = Object.keys(DESIGN_DOCS).filter((key) => key !== 'tokens');
  const presentDocs = docKeys.filter((key) => existsSync(path.join(ROOT, DESIGN_DOCS[key])));
  if (presentDocs.length === 0) {
    reporter.skip('design system baru', 'DESIGN.md / mockup baru belum dibuat designer; dicek setelah merge desain');
    return;
  }
  // Version/date sync across whatever design docs exist.
  const versions = new Map();
  const dates = new Map();
  for (const [key, rel] of Object.entries(DESIGN_DOCS)) {
    const file = path.join(ROOT, rel);
    if (!existsSync(file)) {
      reporter.fail(`design docs: ${rel} ada`, 'missing (design system sebagian sudah ada)');
      continue;
    }
    const src = readFileSync(file, 'utf8');
    const version = src.match(/\*\*Version\*\*:\s*([0-9]+(?:\.[0-9]+)*)/)?.[1];
    const date = src.match(/\*\*Last Updated\*\*:\s*(\d{4}-\d{2}-\d{2})/)?.[1];
    if (version) versions.set(key, version);
    if (date) dates.set(key, date);
  }
  const vSet = new Set(versions.values());
  const dSet = new Set(dates.values());
  reporter.check(vSet.size <= 1 && versions.size > 0, 'design docs: versi seragam', [...versions.entries()].map(([k, v]) => `${k}=${v}`).join(', '));
  reporter.check(dSet.size <= 1 && dates.size > 0, 'design docs: tanggal seragam', [...dates.entries()].map(([k, v]) => `${k}=${v}`).join(', '));

  const mockupDir = path.join(ROOT, 'design/mockups');
  if (existsSync(mockupDir)) {
    const svgs = readdirSync(mockupDir).filter((f) => f.endsWith('.svg'));
    let ok = svgs.length > 0;
    for (const file of svgs) {
      const src = readFileSync(path.join(mockupDir, file), 'utf8');
      if (/<script\b|(?:href|src)\s*=\s*["']https?:|on\w+\s*=/i.test(src)) {
        reporter.fail(`mockup: ${file} SVG statis`, 'mengandung script/event/external href');
        ok = false;
      }
    }
    reporter.check(ok, 'mockup: SVG valid & statis', `${svgs.length} file`);
  } else {
    reporter.skip('mockup baru', 'design/mockups belum ada');
  }
}

export async function runDesign(reporter) {
  checkDocs(reporter);
  checkCssContrast(reporter);
  checkDesignSystemIfPresent(reporter);
}
