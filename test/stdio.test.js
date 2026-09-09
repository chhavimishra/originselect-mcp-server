import test from 'node:test';
import assert from 'node:assert/strict';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

test('existing stdio process still initializes and exposes its 19 original tools', async () => {
  const client = new Client({ name: 'stdio-regression-test', version: '1' });
  try {
    await client.connect(new StdioClientTransport({ command: process.execPath,
      args: [new URL('../src/index.js', import.meta.url).pathname], stderr: 'pipe' }));
    const tools = (await client.listTools()).tools;
    assert.equal(tools.length, 19);
    assert.ok(tools.some(t => t.name === 'search_products'));
    assert.ok(tools.some(t => t.name === 'get_data_freshness'));
  } finally { await client.close(); }
});
