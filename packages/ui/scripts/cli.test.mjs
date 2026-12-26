// Runs `cyrvane-ui add` in a temporary Angular project, with a package manager that only writes down
// the arguments it receives.
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const bin = path.join(packageRoot, 'bin', 'cyrvane-ui.js');

let root;
let project;

beforeEach(() => {
  root = mkdtempSync(path.join(tmpdir(), 'cyrvane cli '));
  project = path.join(root, 'app');
  const tools = path.join(root, 'tools');
  mkdirSync(path.join(project, 'src'), { recursive: true });
  mkdirSync(tools);
  writeFileSync(path.join(project, 'angular.json'), '{}');
  writeFileSync(path.join(project, 'package.json'), '{}');
  writeFileSync(path.join(project, 'pnpm-lock.yaml'), '');
  writeFileSync(path.join(project, 'tsconfig.json'), '{ "compilerOptions": {} }');
  writeFileSync(path.join(project, 'src', 'styles.css'), "@import 'tailwindcss';\n");
  const record = path.join(tools, 'record.mjs');
  writeFileSync(
    record,
    `import { writeFileSync } from 'node:fs';\nwriteFileSync('installed.json', JSON.stringify(process.argv.slice(2)));\n`,
  );
  writeFileSync(path.join(tools, 'pnpm.cmd'), `@"${process.execPath}" "${record}" %*\r\n`);
  writeFileSync(path.join(tools, 'pnpm'), `#!/bin/sh\nexec "${process.execPath}" "${record}" "$@"\n`);
  chmodSync(path.join(tools, 'pnpm'), 0o755);
});

afterEach(() => rmSync(root, { recursive: true, force: true }));

function cli(...args) {
  const env = { ...process.env };
  const key = Object.keys(env).find((name) => name.toUpperCase() === 'PATH') ?? 'PATH';
  env[key] = `${path.join(root, 'tools')}${path.delimiter}${env[key]}`;
  return spawnSync(process.execPath, [bin, ...args], { cwd: project, env, encoding: 'utf8' });
}

test('add installs the packages of a component with their version range', () => {
  const registry = JSON.parse(readFileSync(path.join(packageRoot, 'src', 'registry.json'), 'utf8'));
  const { packages } = registry.components['pdf-viewer'];
  assert.ok(packages.some((spec) => spec.includes('@^')));
  const result = cli('add', 'pdf-viewer');
  assert.equal(result.status, 0, result.stderr);
  assert.doesNotMatch(result.stderr, /DeprecationWarning/);
  assert.deepEqual(JSON.parse(readFileSync(path.join(project, 'installed.json'), 'utf8')), ['add', ...packages]);
  assert.ok(existsSync(path.join(project, 'src/app/shared/ui/pdf-viewer/pdf-viewer.component.ts')));
});

test('add refuses a name that is not in the registry, also one every object has', () => {
  for (const name of ['nope', 'constructor', 'toString', '__proto__']) {
    const result = cli('add', name);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, new RegExp(`There is no component or block "${name}"`));
  }
});
