/**
 * Query-scoped intelligence tools (§8): take a `query` string.
 */

import { getQueryPerformance, getQueryPages } from '../../client.js';

export const getQueryPerformanceTool = {
  name: 'get_query_performance',
  description: 'Search performance for one query across engines (Google/Bing) and landing pages — clicks/impressions grouped by engine, with the pages ranking for it under each.',
  inputSchema: {
    type: 'object',
    properties: { query: { type: 'string', description: 'The exact search query text' } },
    required: ['query'],
  },
};
export async function handleGetQueryPerformance(args) {
  try { return await getQueryPerformance({ query: args.query }); } catch (error) { return { error: error.message }; }
}

export const getQueryPagesTool = {
  name: 'get_query_pages',
  description: 'Which OriginSelect pages are ranking/competing for one query, with each page\'s clicks/impressions/position.',
  inputSchema: {
    type: 'object',
    properties: { query: { type: 'string', description: 'The exact search query text' } },
    required: ['query'],
  },
};
export async function handleGetQueryPages(args) {
  try { return await getQueryPages({ query: args.query }); } catch (error) { return { error: error.message }; }
}
