// Starts `cyrvane-ui mcp` as a client would and calls every tool over stdin/stdout.
// Needs mcp/docs.json: run `pnpm docs:export` first (the test script does).
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { SUPPORTED_PROTOCOL_VERSIONS } from '@modelcontextprotocol/server';

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const bin = path.join(packageRoot, 'bin', 'cyrvane-ui.js');
// Blocks are exported only while they are public (SHOW_BLOCKS in the landing).
const hasBlocks = (JSON.parse(readFileSync(path.join(packageRoot, 'mcp', 'docs.json'), 'utf8')).blocks ?? []).length > 0;

let child;
let buffer = '';
let nextId = 1;
const pending = new Map();

function request(method, params) {
  const id = nextId++;
  child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`);
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    setTimeout(() => reject(new Error(`${method} timed out`)), 10_000).unref();
  });
}

async function call(name, args) {
  const result = await request('tools/call', { name, arguments: args });
  return { error: result.isError === true, text: result.content.map((item) => item.text).join('\n') };
}

before(async () => {
  child = spawn(process.execPath, [bin, 'mcp'], { stdio: ['pipe', 'pipe', 'inherit'] });
  child.stdout.setEncoding('utf8');
  child.stdout.on('data', (chunk) => {
    buffer += chunk;
    let index;
    while ((index = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, index).trim();
      buffer = buffer.slice(index + 1);
      if (line === '') {
        continue;
      }
      const message = JSON.parse(line);
      const waiting = pending.get(message.id);
      if (waiting !== undefined) {
        pending.delete(message.id);
        if (message.error) {
          waiting.reject(new Error(message.error.message));
        } else {
          waiting.resolve(message.result);
        }
      }
    }
  });
  const init = await request('initialize', {
    protocolVersion: SUPPORTED_PROTOCOL_VERSIONS[0],
    capabilities: {},
    clientInfo: { name: 'test', version: '0.0.0' },
  });
  assert.equal(init.serverInfo.name, 'cyrvane-ui');
  child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' })}\n`);
});

after(() => child.kill());

test('lists the read-only tools', async () => {
  const { tools } = await request('tools/list', {});
  const expected = ['get_component', 'get_example', 'get_install', 'list_components', ...(hasBlocks ? ['get_block', 'list_blocks'] : [])];
  assert.deepEqual(tools.map((tool) => tool.name).sort(), expected.sort());
  for (const tool of tools) {
    assert.equal(tool.inputSchema.type, 'object');
    assert.equal(tool.annotations.readOnlyHint, true);
  }
});

test('list_components filters by category and by text', async () => {
  const ai = await call('list_components', { category: 'ai' });
  assert.match(ai.text, /`prompt-input`/);
  assert.doesNotMatch(ai.text, /`accordion`/);
  const search = await call('list_components', { query: 'upload', lang: 'es' });
  assert.match(search.text, /file-upload/);
});

test('get_component accepts a selector and answers in Spanish', async () => {
  const result = await call('get_component', { component: 'cyr-tool', lang: 'es' });
  assert.equal(result.error, false);
  assert.match(result.text, /^# Tool/);
  assert.match(result.text, /## Inputs/);
  assert.match(result.text, /Lo que se ejecuta/);
  assert.match(result.text, /npx @cyrvane\/ui add tool/);
});

test('get_component suggests names for an unknown component', async () => {
  const result = await call('get_component', { component: 'date' });
  assert.equal(result.error, true);
  assert.match(result.text, /date-?picker/);
});

test('get_example returns a full standalone component', async () => {
  const result = await call('get_example', { component: 'reasoning' });
  assert.equal(result.error, false);
  assert.match(result.text, /@Component\(/);
  assert.match(result.text, /from '@cyrvane\/ui'/);
  const missing = await call('get_example', { component: 'reasoning', example: 'nope' });
  assert.equal(missing.error, true);
});

test('get_install resolves dependencies', async () => {
  const result = await call('get_install', { components: ['tool', 'cyr-button'] });
  assert.equal(result.error, false);
  assert.match(result.text, /npx @cyrvane\/ui add tool button/);
  assert.match(result.text, /Copied folders, dependencies included: .*trace/);
});

test('rejects arguments outside the schema', async () => {
  const result = await request('tools/call', { name: 'get_install', arguments: { components: [] } }).catch((error) => ({
    isError: true,
    content: [{ text: error.message }],
  }));
  assert.equal(result.isError, true);
});

test('list_blocks and get_block return the blocks with their code', { skip: !hasBlocks && 'blocks are not public' }, async () => {
  const list = await call('list_blocks', { lang: 'es' });
  assert.match(list.text, /`data-modeler`/);
  const slugs = (value) => value.match(/^- .*?\(`[a-z0-9-]+`\):/gm)?.length ?? 0;
  assert.match(list.text, new RegExp(`^${slugs(list.text)} blocks\\.`));
  // With a category, the total is the one of that category.
  const category = /^## .*\(([a-z0-9-]+)\)$/m.exec(list.text)[1];
  const filtered = await call('list_blocks', { category });
  assert.ok(slugs(filtered.text) < slugs(list.text));
  assert.match(filtered.text, new RegExp(`^${slugs(filtered.text)} blocks?\\.`));
  const block = await call('get_block', { block: 'Data Modeler' });
  assert.equal(block.error, false);
  assert.match(block.text, /npx @cyrvane\/ui add data-modeler/);
  assert.match(block.text, /### data-modeler\.block\.ts/);
  assert.match(block.text, /from '@ui'/);
  const missing = await call('get_block', { block: 'nope' });
  assert.equal(missing.error, true);
});
