/**
 * Sitewide-scoped opportunity tools (§8): no required params. Both are
 * bounded to the current opportunity leaderboard on the backend rather
 * than a full historical scan — see intelligenceController.js for why.
 */

import { getCtrOpportunities, getCannibalization } from '../../client.js';

export const getCtrOpportunitiesTool = {
  name: 'get_ctr_opportunities',
  description: 'Pages/queries with a meaningful CTR gap or zero clicks relative to their search position — the "ranking fine, nobody\'s clicking" bucket, pulled from the current opportunity leaderboard.',
  inputSchema: {
    type: 'object',
    properties: { limit: { type: 'number', description: 'Max results (1-50)', default: 20 } },
  },
};
export async function handleGetCtrOpportunities(args) {
  try { return await getCtrOpportunities({ limit: args.limit }); } catch (error) { return { error: error.message }; }
}

export const getCannibalizationTool = {
  name: 'get_cannibalization',
  description: 'Queries where multiple OriginSelect pages have meaningful overlapping search visibility (possible cannibalization), checked against currently-notable queries.',
  inputSchema: { type: 'object', properties: {} },
};
export async function handleGetCannibalization() {
  try { return await getCannibalization(); } catch (error) { return { error: error.message }; }
}
