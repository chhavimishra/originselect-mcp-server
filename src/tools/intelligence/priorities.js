/**
 * get_daily_priorities — the core "what should we work on next" tool (§8).
 * Reads a precomputed leaderboard from the backend; no scoring happens here.
 */

import { getDailyPriorities } from '../../client.js';

export const getDailyPrioritiesTool = {
  name: 'get_daily_priorities',
  description: 'Top OriginSelect content/traffic/revenue opportunities ranked by evidence and business value, with reason codes and score components so you can explain why one outranks another. This is first-party OriginSelect evidence only — pair it with your own live research (SERPs, competitors) for a full recommendation.',
  inputSchema: {
    type: 'object',
    properties: {
      limit: { type: 'number', description: 'Max opportunities to return (1-50)', default: 5 },
    },
  },
};

export async function handleGetDailyPriorities(args) {
  try {
    return await getDailyPriorities({ limit: args.limit });
  } catch (error) {
    return { error: error.message };
  }
}
