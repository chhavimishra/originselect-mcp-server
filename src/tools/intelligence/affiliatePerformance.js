/**
 * get_affiliate_performance (§8): affiliate clicks/conversions/revenue/
 * commission by program+market. Amazon US/CA/AU are separate markets —
 * always call this once per market, never assume one call covers all three.
 */

import { getAffiliatePerformance } from '../../client.js';

export const getAffiliatePerformanceTool = {
  name: 'get_affiliate_performance',
  description: 'Affiliate clicks/conversions/orders/revenue/commission for one program+market (e.g. program="amazon", market="CA"), with per-row tracking ID/SubID/SKU and attribution_method (deterministic/aggregate/inferred) so you know how much to trust each number. Amazon is tracked as three separate markets (US/CA/AU) — call once per market. HydroFLOW is program="refersion", market="US". MowBeetle is program="mowbeetle", market="CA" (manual order ledger: paymentStatus reserved/completed/paid/refunded; reservations carry no revenue; clicks are in GA4, not here).',
  inputSchema: {
    type: 'object',
    properties: {
      program: { type: 'string', description: 'e.g. "amazon", "refersion", or a direct-affiliate program name' },
      market: { type: 'string', description: 'e.g. "US", "CA", "AU"' },
      fromDate: { type: 'string', description: 'YYYY-MM-DD' },
      toDate: { type: 'string', description: 'YYYY-MM-DD' },
    },
    required: ['program', 'market'],
  },
};

export async function handleGetAffiliatePerformance(args) {
  try {
    return await getAffiliatePerformance({ program: args.program, market: args.market, fromDate: args.fromDate, toDate: args.toDate });
  } catch (error) {
    return { error: error.message };
  }
}
