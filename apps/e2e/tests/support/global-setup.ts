import { execFileSync } from 'node:child_process';
import path from 'node:path';

/** Generates the deterministic media fixtures once (no-op when up to date) — docs/E2E_STRATEGY.md. */
export default function globalSetup(): void {
  execFileSync('python3', [path.resolve(__dirname, '../../fixtures/make-media-fixtures.py')], { stdio: 'inherit' });
}
