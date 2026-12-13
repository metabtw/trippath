const { defineConfig } = require('@playwright/test')

module.exports = defineConfig({
  testDir: './tests',
  testMatch: '**/*.e2e.cjs',
  fullyParallel: false,
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 12_000 },
  use: {
    baseURL: process.env.TRIPPATH_SITE_URL ?? 'http://localhost:3000',
    browserName: 'chromium',
    launchOptions: process.env.TRIPPATH_CHROMIUM_PATH ? { executablePath: process.env.TRIPPATH_CHROMIUM_PATH } : undefined,
    trace: 'retain-on-failure',
  },
})
