// Runs `ng build` or `ng serve` with the key of Google Fonts, taken from GOOGLE_FONTS_API_KEY or from a .env file,
// next to this app or at the root of the repository.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const app = join(dirname(fileURLToPath(import.meta.url)), '..');
for (const env of [join(app, '.env'), join(app, '../../.env')]) {
  if (existsSync(env)) {
    process.loadEnvFile(env);
  }
}
const key = (process.env.GOOGLE_FONTS_API_KEY ?? '').trim();
if (key === '') {
  console.warn('GOOGLE_FONTS_API_KEY is not set: the theme editor will not list any font.');
} else if (!/^[\w-]+$/.test(key)) {
  console.error('GOOGLE_FONTS_API_KEY has characters that a key does not have.');
  process.exit(1);
}
const ng = join(dirname(createRequire(join(app, 'package.json')).resolve('@angular/cli/package.json')), 'bin/ng.js');
const [command = 'build', ...options] = process.argv.slice(2);
const { status } = spawnSync(
  process.execPath,
  [ng, command, ...(key === '' ? [] : ['--define', `GOOGLE_FONTS_API_KEY="${key}"`]), ...options],
  { cwd: app, stdio: 'inherit' },
);
process.exit(status ?? 1);
