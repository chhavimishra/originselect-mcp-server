/**
 * get_data_freshness (§8): connector status for every intelligence source
 * so you know which numbers are current vs. stale/never-configured before
 * relying on them.
 */

import { getDataFreshness } from '../../client.js';

export const getDataFreshnessTool = {
  name: 'get_data_freshness',
  description: 'Status, last-success timestamp, and data-through-date for every OriginSelect intelligence connector (GSC, GA4, Bing, Pinterest, Amazon US/CA/AU, Refersion, internal AI/affiliate events). Check this before treating any other intelligence tool\'s numbers as current.',
  inputSchema: { type: 'object', properties: {} },
};

export async function handleGetDataFreshness() {
  try { return await getDataFreshness(); } catch (error) { return { error: error.message }; }
}
