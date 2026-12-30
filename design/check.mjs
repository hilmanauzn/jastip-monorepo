import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const root = fileURLToPath(new URL('..', import.meta.url));
const mockupDir = join(root, 'design/mockups');
const failures = [];
const info = [];
const fail = (message) => failures.push(message);
const pass = (message) => info.push(message);

function walk(dir, filter) {
  return readdirSync(dir).flatMap((entry) => {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) return walk(full, filter);
    return filter(full) ? [full] : [];
  });
}

/* ---------- 1. Token contract and contrast ---------- */

const tokensPath = join(root, 'packages/ui/src/design-system/tokens.ts');
const tokensCssPath = join(root, 'packages/ui/src/design-system/tokens.css');
const css = readFileSync(tokensCssPath, 'utf8');

const tokens = await import(pathToFileURL(tokensPath).href);
const { colors, semanticColors, contrastRatio, resolveTenantBrand, statusOrder } = tokens;

const tokenPairs = [
  ['storefront ink-950 on paper-50', colors.ink[950], colors.paper[50]],
  ['storefront ink-600 on paper-50', colors.ink[600], colors.paper[50]],
  ['storefront ink-500 on paper-50', colors.ink[500], colors.paper[50]],
  ['storefront ink-500 on white', colors.ink[500], colors.white],
  ['backoffice ink-950 on background', colors.ink[950], semanticColors.backoffice.background],
  ['backoffice muted on white', semanticColors.backoffice.textMuted, colors.white],
  ['white on daun-700', colors.white, colors.daun[700]],
  ['white on sambal-600', colors.white, colors.sambal[600]],
  ['white on sambal-700', colors.white, colors.sambal[700]],
  ['sambal-700 on sambal-50', colors.sambal[700], colors.sambal[50]],
  ['sidebar text on sidebar bg', semanticColors.backoffice.sidebar.text, semanticColors.backoffice.sidebar.background],
  ['sidebar muted on sidebar bg', semanticColors.backoffice.sidebar.muted, semanticColors.backoffice.sidebar.background],
  ['placeholder on white', semanticColors.storefront.placeholder, colors.white],
];
for (const [name, fg, bg] of tokenPairs) {
  const ratio = contrastRatio(fg, bg);
  if (ratio < 4.5) fail(`tokens.ts contrast ${name}: ${ratio.toFixed(2)}:1 < 4.5:1`);
}

for (const [code, status] of Object.entries(semanticColors.status)) {
  const onSoft = contrastRatio(status.fg, status.bg);
  const onSolid = contrastRatio(colors.white, status.solid);
  if (onSoft < 4.5) fail(`tokens.ts status ${code} fg on bg: ${onSoft.toFixed(2)}:1`);
  if (onSolid < 4.5) fail(`tokens.ts status ${code} white on solid: ${onSolid.toFixed(2)}:1`);
}

if (statusOrder.length !== 7) fail(`tokens.ts statusOrder has ${statusOrder.length} entries, expected 7`);
const expectedLabels = {
  WAITING_PAYMENT: 'Menunggu Pembayaran',
  PAYMENT_VERIFIED: 'Pembayaran Diverifikasi',
  READY_TO_PROCESS: 'Siap Diproses',
  IN_PROCESS: 'Diproses',
  PURCHASE_PROOF_UPLOADED: 'Bukti Pembelian Diunggah',
  COMPLETED: 'Selesai',
  FAILED_EXPIRED: 'Gagal/Kadaluarsa',
};
for (const [code, label] of Object.entries(expectedLabels)) {
  if (semanticColors.status[code]?.label !== label) fail(`tokens.ts label for ${code} is not "${label}"`);
}

for (const input of ['#B93E1C', '#FFFF00', '#FFFFFF', '#000000', '#0F5A43', 'not-a-hex']) {
  const resolved = resolveTenantBrand(input);
  if (contrastRatio('#FFFFFF', resolved.solid) < 4.5) fail(`resolveTenantBrand(${input}) solid fails white text AA: ${resolved.solid}`);
  if (contrastRatio(resolved.ink, colors.paper[50]) < 4.5) fail(`resolveTenantBrand(${input}) ink fails on paper-50: ${resolved.ink}`);
  if (contrastRatio(resolved.ink, resolved.soft) < 4.5) fail(`resolveTenantBrand(${input}) ink fails on soft: ${resolved.ink} on ${resolved.soft}`);
}
pass(`tokens.ts contract checked (${statusOrder.length} statuses, ${tokenPairs.length} pairs, brand resolver)`);

/* CSS custom property resolution mirrors tokens.css for mockup verification. */
const rootVars = Object.fromEntries(
  [...css.match(/^:root\s*\{([\s\S]*?)\n\}/m)?.[1].matchAll(/--([a-z0-9-]+)\s*:\s*([^;]+);/gi) ?? []].map((m) => [
    m[1],
    m[2].trim(),
  ]),
);
const surfaceVars = {
  storefront: Object.fromEntries(
    [...(css.match(/\[data-surface="storefront"\]\s*\{([\s\S]*?)\n\}/m)?.[1] ?? '').matchAll(/--([a-z0-9-]+)\s*:\s*([^;]+);/gi) ?? []].map(
      (m) => [m[1], m[2].trim()],
    ),
  ),
  backoffice: Object.fromEntries(
    [...(css.match(/\[data-surface="backoffice"\]\s*\{([\s\S]*?)\n\}/m)?.[1] ?? '').matchAll(/--([a-z0-9-]+)\s*:\s*([^;]+);/gi) ?? []].map(
      (m) => [m[1], m[2].trim()],
    ),
  ),
};

const resolveCssColor = (value, scope) => {
  let current = value.trim();
  for (let step = 0; step < 12; step += 1) {
    const match = current.match(/^var\((--[a-z0-9-]+)(?:,\s*([^)]+))?\)$/i);
    if (!match) break;
    const key = match[1].slice(2);
    current = (scope[key] ?? match[2] ?? '').trim();
  }
  return current;
};

const cssPairs = [
  ['storefront text-primary on surface-bg', 'storefront', '--text-primary', '--surface-bg', 4.5],
  ['storefront text-secondary on surface-bg', 'storefront', '--text-secondary', '--surface-bg', 4.5],
  ['storefront text-muted on surface-bg', 'storefront', '--text-muted', '--surface-bg', 4.5],
  ['storefront text-muted on surface-card', 'storefront', '--text-muted', '--surface-card', 4.5],
  ['storefront accent-contrast on accent', 'storefront', '--accent-contrast', '--accent', 4.5],
  ['storefront accent-ink on accent-soft', 'storefront', '--accent-ink', '--accent-soft', 4.5],
  ['storefront accent-ink on surface-bg', 'storefront', '--accent-ink', '--surface-bg', 4.5],
  ['storefront control border on surface-bg', 'storefront', '--surface-border-control', '--surface-bg', 3],
  ['storefront control border on surface-card', 'storefront', '--surface-border-control', '--surface-card', 3],
  ['backoffice text-primary on surface-bg', 'backoffice', '--text-primary', '--surface-bg', 4.5],
  ['backoffice text-muted on surface-bg', 'backoffice', '--text-muted', '--surface-bg', 4.5],
  ['backoffice accent-contrast on accent', 'backoffice', '--accent-contrast', '--accent', 4.5],
  ['backoffice accent-ink on accent-soft', 'backoffice', '--accent-ink', '--accent-soft', 4.5],
  ['backoffice control border on surface-bg', 'backoffice', '--surface-border-control', '--surface-bg', 3],
  ['backoffice control border on surface-card', 'backoffice', '--surface-border-control', '--surface-card', 3],
  ['backoffice sidebar-text on sidebar-bg', 'backoffice', '--sidebar-text', '--sidebar-bg', 4.5],
  ['backoffice sidebar-muted on sidebar-bg', 'backoffice', '--sidebar-muted', '--sidebar-bg', 4.5],
];
for (const [name, surface, fgVar, bgVar, min] of cssPairs) {
  const scope = { ...rootVars, ...surfaceVars[surface] };
  const fg = resolveCssColor(scope[fgVar.slice(2)], scope);
  const bg = resolveCssColor(scope[bgVar.slice(2)], scope);
  if (!/^#[0-9a-f]{6}$/i.test(fg) || !/^#[0-9a-f]{6}$/i.test(bg)) {
    fail(`tokens.css ${name}: unresolved colours (${fgVar}=${fg}, ${bgVar}=${bg})`);
    continue;
  }
  const ratio = contrastRatio(fg, bg);
  if (ratio < min) fail(`tokens.css ${name}: ${ratio.toFixed(2)}:1 < ${min}:1`);
}
const statusTokens = ['waiting', 'verified', 'ready', 'processing', 'proof', 'completed', 'failed'];
for (const tone of statusTokens) {
  const fg = resolveCssColor(rootVars[`status-${tone}-fg`], rootVars);
  const bg = resolveCssColor(rootVars[`status-${tone}-bg`], rootVars);
  if (!/^#[0-9a-f]{6}$/i.test(fg) || !/^#[0-9a-f]{6}$/i.test(bg)) {
    fail(`tokens.css status-${tone}: unresolved colours (${fg}, ${bg})`);
    continue;
  }
  const ratio = contrastRatio(fg, bg);
  if (ratio < 4.5) fail(`tokens.css status-${tone} fg on bg: ${ratio.toFixed(2)}:1`);
}
pass(`tokens.css contrast pairs checked (${cssPairs.length + statusTokens.length} pairs)`);

/* ---------- 2. Static HTML hygiene, links, anchors, dimensions ---------- */

const htmlFiles = walk(mockupDir, (file) => extname(file) === '.html').sort();
const htmlById = new Map();
const idsByFile = new Map();
for (const file of htmlFiles) {
  const content = readFileSync(file, 'utf8');
  htmlById.set(file, content);
  const ids = new Set([...content.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
  idsByFile.set(file, ids);
  const label = relative(root, file);
  if (!/^<!doctype html>/i.test(content.trimStart())) fail(`${label}: missing doctype`);
  if (!/<html\s+lang="id"/i.test(content)) fail(`${label}: missing lang="id"`);
  if (!/<title>[^<]+<\/title>/i.test(content)) fail(`${label}: missing title`);
  if (!/<meta\s+name="viewport"/i.test(content)) fail(`${label}: missing viewport meta`);
  if (/user-scalable=no|maximum-scale=1/i.test(content)) fail(`${label}: blocks zoom`);
  if (/<script\b/i.test(content)) fail(`${label}: contains script tag; mockups must stay static`);
  if (!/<h1\b/i.test(content)) fail(`${label}: missing h1`);
  if (/<img\b(?![^>]*\bwidth=)(?![^>]*\bheight=)/i.test(content)) fail(`${label}: img missing width/height`);
  if (/href="(?:https?:)?\/\/(?!wa\.me\/)/i.test(content)) fail(`${label}: unexpected external href`);
}

let linkCount = 0;
for (const file of htmlFiles) {
  const content = htmlById.get(file);
  const label = relative(root, file);
  for (const match of content.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
    const raw = match[1];
    if (!raw || raw.startsWith('data:')) continue;
    if (/^(https?:|mailto:|tel:)/i.test(raw)) continue;
    linkCount += 1;
    const [pathPart, hashPart] = raw.split('#');
    if (pathPart.startsWith('/')) {
      fail(`${label}: root-relative href "${raw}" will not resolve when opened as a file`);
      continue;
    }
    const target = pathPart ? resolve(dirname(file), pathPart) : file;
    if (!existsSync(target)) {
      fail(`${label}: broken local link "${raw}" -> ${relative(root, target)}`);
      continue;
    }
    if (hashPart) {
      const targetIds = idsByFile.get(target);
      if (targetIds && !targetIds.has(hashPart)) {
        fail(`${label}: missing anchor "#${hashPart}" in ${relative(root, target)}`);
      }
    }
  }
}
pass(`${htmlFiles.length} HTML mockups and ${linkCount} local links/anchors checked`);

/* ---------- 3. Forbidden copy character (em dash) in authored artifacts ---------- */

const authored = [
  join(root, 'DESIGN.md'),
  join(root, 'design/README.md'),
  ...walk(join(root, 'design'), (file) => ['.html', '.css', '.mjs', '.md'].includes(extname(file))),
  tokensPath,
  tokensCssPath,
];
for (const file of authored) {
  if (!existsSync(file)) continue;
  if (readFileSync(file, 'utf8').includes('\u2014')) {
    fail(`${relative(root, file)}: contains em dash (R-02)`);
  }
}

/* ---------- 4. Responsive / network / touch checks in Chromium ---------- */

const skipBrowser = process.argv.includes('--no-browser');
if (!skipBrowser) {
  const browser = await chromium.launch();
  const context = await browser.newContext({ deviceScaleFactor: 1 });
  const viewports = [
    { name: 'mobile', width: 390, height: 844 },
    { name: 'desktop', width: 1280, height: 900 },
  ];
  let checked = 0;
  for (const file of htmlFiles) {
    const label = relative(root, file);
    for (const viewport of viewports) {
      const page = await context.newPage();
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      const consoleErrors = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });
      page.on('pageerror', (error) => consoleErrors.push(error.message));
      await page.goto(pathToFileURL(file).href, { waitUntil: 'load' });
      await page.evaluate(() => document.fonts.ready);
      const result = await page.evaluate(() => {
        const doc = document.documentElement;
        const overflowing = [...document.querySelectorAll('body *')]
          .filter((el) => {
            const style = getComputedStyle(el);
            if (style.position === 'fixed' || style.position === 'absolute') return false;
            if (el.closest('.chips, .tabs, .table-wrap')) return false;
            let ancestor = el.parentElement;
            while (ancestor && ancestor !== document.body) {
              const ancestorStyle = getComputedStyle(ancestor);
              if (ancestorStyle.overflowX === 'auto' || ancestorStyle.overflowX === 'scroll') return false;
              ancestor = ancestor.parentElement;
            }
            const rect = el.getBoundingClientRect();
            return rect.width > 0 && rect.right > window.innerWidth + 1;
          })
          .slice(0, 3)
          .map((el) => `${el.tagName.toLowerCase()}.${String(el.className || '').split(' ').slice(0, 2).join('.')}`);
        const brokenImages = [...document.images]
          .filter((img) => !img.complete || img.naturalWidth === 0)
          .map((img) => img.getAttribute('src'));
        const smallControls = [...document.querySelectorAll('button, .btn, .icon-btn, .icon-link, .chip, .tab, .switch, summary')]
          .filter((el) => {
            if (el.matches('input, [type="file"], .sr-only')) return false;
            if (el.disabled || el.getAttribute('aria-disabled') === 'true') return false;
            const style = getComputedStyle(el);
            if (style.display === 'none' || style.visibility === 'hidden') return false;
            const rect = el.getBoundingClientRect();
            if (rect.width === 0 || rect.height === 0) return false;
            if (el.closest('.mobile-more-sheet')) return false;
            return rect.height < 43.5 || rect.width < 43.5;
          })
          .slice(0, 4)
          .map((el) => `${el.tagName.toLowerCase()}.${String(el.className || '').split(' ').slice(0, 2).join('.')} ${Math.round(el.getBoundingClientRect().width)}x${Math.round(el.getBoundingClientRect().height)}`);
        return {
          scrollWidth: Math.max(doc.scrollWidth, document.body.scrollWidth),
          viewportWidth: window.innerWidth,
          overflowing,
          brokenImages,
          smallControls,
        };
      });
      if (result.scrollWidth > result.viewportWidth + 1) {
        fail(`${label} @${viewport.name}: horizontal overflow ${result.scrollWidth}px > ${result.viewportWidth}px (${result.overflowing.join(', ')})`);
      }
      if (result.overflowing.length && result.scrollWidth <= result.viewportWidth + 1) {
        // Elements absolutely inside a clipped surface are not page overflow; report only when they exceed the viewport.
        const real = result.overflowing.filter(Boolean);
        if (real.length) fail(`${label} @${viewport.name}: element crosses viewport edge (${real.join(', ')})`);
      }
      if (result.brokenImages.length) fail(`${label} @${viewport.name}: broken images ${result.brokenImages.join(', ')}`);
      if (viewport.name === 'mobile' && result.smallControls.length) {
        fail(`${label} @mobile: touch target below 44px (${result.smallControls.join('; ')})`);
      }
      if (consoleErrors.length) fail(`${label} @${viewport.name}: console errors (${consoleErrors.slice(0, 2).join(' | ')})`);
      await page.close();
      checked += 1;
    }
  }
  await browser.close();
  pass(`${checked} page/viewport checks at 390px and 1280px (overflow, images, console, touch targets)`);
}

/* ---------- Report ---------- */

for (const line of info) console.log(`PASS ${line}`);
if (failures.length) {
  console.error(`\nFAIL ${failures.length} issue(s):`);
  for (const item of failures) console.error(`- ${item}`);
  process.exit(1);
}
console.log('\nAll design checks passed.');
