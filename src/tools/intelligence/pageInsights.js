/**
 * Page-scoped intelligence tools (§8): every one of these takes a
 * `url` (any OriginSelect URL — the backend canonicalizes it, so
 * www/trailing-slash/tracking-param variants all resolve to the same page).
 */

import {
  getPagePerformance, getPageQueries, getChannelPerformance,
  getChangeHistory, getAiReferralPerformance, getRankingChanges,
} from '../../client.js';

const URL_PROPERTY = { url: { type: 'string', description: 'Any OriginSelect page URL (normalized automatically)' } };

export const getPagePerformanceTool = {
  name: 'get_page_performance',
  description: 'Cross-channel performance for one OriginSelect page: search metadata, per-channel session/click/impression totals, and its top search queries.',
  inputSchema: { type: 'object', properties: URL_PROPERTY, required: ['url'] },
};
export async function handleGetPagePerformance(args) {
  try { return await getPagePerformance({ url: args.url }); } catch (error) { return { error: error.message }; }
}

export const getPageQueriesTool = {
  name: 'get_page_queries',
  description: 'Search queries driving impressions/clicks to one OriginSelect page, with per-query click/impression/position/CTR.',
  inputSchema: { type: 'object', properties: URL_PROPERTY, required: ['url'] },
};
export async function handleGetPageQueries(args) {
  try { return await getPageQueries({ url: args.url }); } catch (error) { return { error: error.message }; }
}

export const getChannelPerformanceTool = {
  name: 'get_channel_performance',
  description: 'Google/Bing/Pinterest/AI-referral channel summary for one page over an optional date range — sessions, clicks, impressions, outbound clicks, engagement per channel.',
  inputSchema: {
    type: 'object',
    properties: { ...URL_PROPERTY, fromDate: { type: 'string', description: 'YYYY-MM-DD' }, toDate: { type: 'string', description: 'YYYY-MM-DD' } },
    required: ['url'],
  },
};
export async function handleGetChannelPerformance(args) {
  try { return await getChannelPerformance({ url: args.url, fromDate: args.fromDate, toDate: args.toDate }); } catch (error) { return { error: error.message }; }
}

export const getChangeHistoryTool = {
  name: 'get_change_history',
  description: 'Logged build/content changes for one page. Use alongside get_page_performance to check for correlation between a change and a performance move — the backend never claims causality from correlation alone.',
  inputSchema: { type: 'object', properties: URL_PROPERTY, required: ['url'] },
};
export async function handleGetChangeHistory(args) {
  try { return await getChangeHistory({ url: args.url }); } catch (error) { return { error: error.message }; }
}

export const getAiReferralPerformanceTool = {
  name: 'get_ai_referral_performance',
  description: 'AI referral/click behavior (ChatGPT, Perplexity, Claude, Gemini, etc.) for one OriginSelect page over an optional date range.',
  inputSchema: {
    type: 'object',
    properties: { ...URL_PROPERTY, fromDate: { type: 'string', description: 'YYYY-MM-DD' }, toDate: { type: 'string', description: 'YYYY-MM-DD' } },
    required: ['url'],
  },
};
export async function handleGetAiReferralPerformance(args) {
  try { return await getAiReferralPerformance({ url: args.url, fromDate: args.fromDate, toDate: args.toDate }); } catch (error) { return { error: error.message }; }
}

export const getRankingChangesTool = {
  name: 'get_ranking_changes',
  description: 'Meaningful search-ranking gains/losses for one page\'s queries over time: new visibility, gainers, decliners, lost visibility. Tiny impression counts are filtered out as noise.',
  inputSchema: { type: 'object', properties: URL_PROPERTY, required: ['url'] },
};
export async function handleGetRankingChanges(args) {
  try { return await getRankingChanges({ url: args.url }); } catch (error) { return { error: error.message }; }
}
