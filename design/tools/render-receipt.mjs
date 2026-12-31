import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('../..', import.meta.url));
const htmlPath = join(root, 'design/mockups/receipt-template.html');
const outPath = join(root, 'design/mockups/receipt-sample.png');

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 860, height: 1200 }, deviceScaleFactor: 1 });
await page.goto(`file://${htmlPath}`);
await page.evaluate(() => document.fonts.ready);
const sheet = page.locator('#receipt-sheet');
const box = await sheet.boundingBox();
await sheet.screenshot({ path: outPath });
console.log(`Rendered receipt-sample.png (${Math.round(box?.width ?? 0)}x${Math.round(box?.height ?? 0)} CSS px)`);
await browser.close();
