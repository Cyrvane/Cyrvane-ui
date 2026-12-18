// Runs after ng-packagr: copies the README and drops the exports that only serve the workspace.
// In the repository, `./locales/*` points at the TypeScript sources so the docs site resolves them;
// the published package lists each locale on its own, built by ng-packagr.
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';

copyFileSync('../../README.md', 'dist/README.md');

const manifestPath = 'dist/package.json';
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
delete manifest.exports['./locales/*'];
writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
