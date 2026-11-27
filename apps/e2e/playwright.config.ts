import { defineConfig, devices } from '@playwright/test';
import path from 'node:path';

const rootDir = __dirname;
const repoRoot = path.resolve(rootDir, '../..');

const PUBLIC_URL = process.env.E2E_PUBLIC_URL ?? 'http://localhost:3000';
const ADMIN_URL = process.env.E2E_ADMIN_URL ?? 'http://localhost:3001';
const PUBLIC_PORT = new URL(PUBLIC_URL).port || '3000';
const ADMIN_PORT = new URL(ADMIN_URL).port || '3001';

export default defineConfig({
  testDir: path.resolve(rootDir, 'tests'),
  globalSetup: path.resolve(rootDir, 'tests/support/global-setup.ts'),
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  timeout: 30_000,
  use: {
    // A trace snapshots every action of every test and was thrown away for each pass — real CPU and
    // memory on a laptop. Kept in CI; locally only on demand: E2E_TRACE=retain-on-failure (2026-11-27).
    trace: (process.env.E2E_TRACE as 'on' | 'off' | 'retain-on-failure' | 'on-first-retry' | undefined)
      ?? (process.env.CI ? 'retain-on-failure' : 'off'),
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'public',
      testDir: path.resolve(rootDir, 'tests/public'),
      use: { ...devices['Desktop Chrome'], baseURL: PUBLIC_URL },
    },
    // Dealer suite: seeds the test dealer once, signs its team in once, then reuses the sessions.
    {
      name: 'dealer-setup',
      testDir: path.resolve(rootDir, 'tests/dealer'),
      testMatch: /dealer\.setup\.ts/,
      use: { ...devices['Desktop Chrome'], baseURL: PUBLIC_URL },
    },
    {
      name: 'dealer',
      testDir: path.resolve(rootDir, 'tests/dealer'),
      testMatch: /\.spec\.ts$/,
      dependencies: ['dealer-setup'],
      // The stand runs `next dev`: a dashboard route's first hit compiles it.
      expect: { timeout: 20_000 },
      use: { ...devices['Desktop Chrome'], baseURL: PUBLIC_URL, navigationTimeout: 60_000 },
    },
    {
      name: 'admin',
      testDir: path.resolve(rootDir, 'tests/admin'),
      use: { ...devices['Desktop Chrome'], baseURL: ADMIN_URL },
    },
    // Real AI moderation (REAL-AI-*, docs/flows/create-listing/CASES.md): paid Gemini/OpenAI calls
    // and not deterministic, so the project exists only when asked for — E2E_AI=1 against a stand
    // whose backend runs with AI_MODERATION_ENABLED=true and the dev keys.
    ...(process.env.E2E_AI === '1'
      ? [{
          name: 'ai',
          testDir: path.resolve(rootDir, 'tests/ai'),
          use: { ...devices['Desktop Chrome'], baseURL: PUBLIC_URL },
        }]
      : []),
  ],
  webServer: [
    {
      // Explicit -p: if the reuse check below finds nothing on PUBLIC_PORT, this must launch
      // on that exact port, never fall back to the app's own default and risk colliding with
      // a real dev server already using it.
      command: `npx next dev -p ${PUBLIC_PORT}`,
      cwd: path.resolve(repoRoot, 'apps/public'),
      url: PUBLIC_URL,
      reuseExistingServer: true,
      timeout: 120_000,
    },
    {
      command: `npx vite --port ${ADMIN_PORT} --strictPort`,
      cwd: path.resolve(repoRoot, 'apps/admin'),
      url: ADMIN_URL,
      reuseExistingServer: true,
      timeout: 120_000,
    },
  ],
});
