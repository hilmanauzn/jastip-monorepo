import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'playwright/test';

const here = path.dirname(fileURLToPath(import.meta.url));
const reportRoot = path.resolve(here, '..', 'reports', 'e2e');

export default defineConfig({
  testDir: path.join(here, 'specs'),
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  outputDir: path.join(reportRoot, 'artifacts'),
  reporter: [
    ['list'],
    ['html', { outputFolder: path.join(reportRoot, 'html'), open: 'never' }],
    ['json', { outputFile: path.join(reportRoot, 'results.json') }],
  ],
  use: {
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
    ignoreHTTPSErrors: true,
    locale: 'id-ID',
    timezoneId: 'Asia/Jakarta',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
});
