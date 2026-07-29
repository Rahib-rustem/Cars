import { defineConfig, devices } from '@playwright/test';
import path from 'node:path';

const rootDir = __dirname;
const repoRoot = path.resolve(rootDir, '../..');

const PUBLIC_URL = process.env.E2E_PUBLIC_URL ?? 'http://localhost:3000';
const ADMIN_URL = process.env.E2E_ADMIN_URL ?? 'http://localhost:3001';

export default defineConfig({
  testDir: path.resolve(rootDir, 'tests'),
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  timeout: 30_000,
  use: {
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'public',
      testDir: path.resolve(rootDir, 'tests/public'),
      use: { ...devices['Desktop Chrome'], baseURL: PUBLIC_URL },
    },
    {
      name: 'admin',
      testDir: path.resolve(rootDir, 'tests/admin'),
      use: { ...devices['Desktop Chrome'], baseURL: ADMIN_URL },
    },
  ],
  webServer: [
    {
      command: 'npm run dev --workspace=@cars/public',
      cwd: repoRoot,
      url: PUBLIC_URL,
      reuseExistingServer: true,
      timeout: 120_000,
      env: { PORT: '3000' },
    },
    {
      command: 'npm run dev --workspace=@cars/admin',
      cwd: repoRoot,
      url: ADMIN_URL,
      reuseExistingServer: true,
      timeout: 120_000,
    },
  ],
});
