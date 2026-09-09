import test from 'node:test';
import assert from 'node:assert/strict';
import { createIntelligenceServer, intelligenceTools } from '../src/intelligenceServer.js';

test('remote inventory is exactly 13 authenticated reads; stdio descriptors are not modified', async () => {
  assert.equal(intelligenceTools.length, 13);
  assert.equal(new Set(intelligenceTools.map(t => t.name)).size, 13);
  for (const t of intelligenceTools) {
    assert.equal(t.annotations.readOnlyHint, true);
    assert.equal(t.annotations.destructiveHint, false);
    assert.equal(t.securitySchemes[0].type, 'oauth2');
    assert.equal(t.inputSchema.additionalProperties, false);
    assert.match(t.name, /^get_/);
  }
  const { getPagePerformanceTool } = await import('../src/tools/intelligence/pageInsights.js');
  assert.equal(getPagePerformanceTool.inputSchema.properties.view, undefined);
});

test('authentication, tool allowlist, input validation and generic errors precede dispatch', async () => {
  let authorized = false; const calls = [];
  const server = createIntelligenceServer({ authorize: async () => authorized, challenge: 'Bearer test',
    invoke: async (name, args) => { calls.push({ name, args }); return { clicks: 54 }; } });
  const call = server._requestHandlers.get('tools/call');
  const request = (name, args) => call({ method: 'tools/call', params: { name, arguments: args } });
  assert.equal((await request('get_data_freshness', {}))._meta['mcp/www_authenticate'][0], 'Bearer test');
  authorized = true;
  for (const [name, args] of [['publish', {}], ['search_products', {}], ['get_page_performance', {}],
    ['get_daily_priorities', { limit: 999 }], ['get_data_freshness', { apiKey: 'DO_NOT_RETURN' }],
    ['get_page_queries', { url: 'https://originselect.com', device: 'OTHER' }]]) {
    assert.equal((await request(name, args)).isError, true);
  }
  assert.equal(calls.length, 0);
  const valid = await request('get_daily_priorities', { limit: 5 });
  assert.deepEqual(valid.structuredContent, { clicks: 54 });
  await server.close();
});
