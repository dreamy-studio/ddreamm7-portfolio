import { defineConfig, devices } from '@playwright/test'

const PORT = 4173
const CI = !!process.env.CI

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: CI,
  retries: CI ? 2 : 0,
  reporter: CI
    ? [['github'], ['html', { open: 'never' }]]
    : [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    colorScheme: 'dark',
    locale: 'en-US',
    reducedMotion: 'reduce',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: `pnpm preview --port ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !CI,
    timeout: 120_000,
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
    { name: 'mobile', use: { ...devices['iPhone 13'], browserName: 'chromium' } },
    // WebKit's bundled libs are Ubuntu-24.04-linked (libicu74, libjxl0.8);
    // Arch ships icu 78 / jxl 0.13, so it cannot launch on this machine.
    // CI's ubuntu image has the right set, so the engine that matters for
    // iPhones is covered where it can actually run (D2).
    ...(CI
      ? [{ name: 'mobile-webkit', testMatch: /scroll\.spec\.ts$/, use: { ...devices['iPhone 13'] } }]
      : []),
  ],
})
