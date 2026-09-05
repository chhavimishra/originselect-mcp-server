/**
 * HTTP Client for OriginSelect Discovery API.
 * Sends requests to the backend with structured intent (zero LLM cost path).
 */

const API_BASE = process.env.API_BASE_URL || 'https://api.originselect.com';

// Intelligence endpoints carry proprietary traffic/revenue evidence (unlike
// the public product-search API above) and require this key server-side —
// see originselect-backend/intelligence/config/gatewayAuth.js. Without it,
// every intelligence_* tool call returns a clear "not configured" error
// rather than silently failing.
const INTELLIGENCE_API_KEY = process.env.INTELLIGENCE_API_KEY || null;

/**
 * Call POST /api/ai/discover with structured intent bypass.
 * Passes structuredIntent directly — the backend skips the LLM intent parser.
 */
export async function discoverProducts(params) {
  const {
    query, country, category, values, brand, keywords,
    priceMax, priceMin, market, limit, brandsLimit, collectionsLimit,
    classification, intentType
  } = params;

  const body = {
    // If query is provided, include it (useful for NL fallback).
    // The structuredIntent takes precedence and skips LLM.
    query: query || buildQueryLabel(params),
    market: market || 'all',
    limit: limit || 12,
    brandsLimit: brandsLimit ?? 5,
    collectionsLimit: collectionsLimit ?? 3,

    // ── Structured intent bypass (zero LLM cost) ──
    structuredIntent: {
      intentType: intentType || 'product',
      country: country || null,
      category: category || null,
      values: values || [],
      keywords: keywords || [],
      brand: brand || null,
      priceMin: priceMin || null,
      priceMax: priceMax || null,
      classification: classification || null,
      excludes: [],
      subcategory: null,
      sourceBrand: null,
      sourceProduct: null,
      industry: null
    }
  };

  const headers = {
    'Content-Type': 'application/json',
    'User-Agent': 'OriginSelect-MCP/1.0'
  };

  const response = await fetch(`${API_BASE}/api/ai/discover`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000)
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => 'Unknown error');
    throw new Error(`API returned ${response.status}: ${errorText}`);
  }

  return response.json();
}

/**
 * Call POST /api/ai/refine with intent modifications.
 * No LLM call — pure in-memory transformation on the backend.
 */
export async function refineSearch(params) {
  const { intent, modifications, market, limit, brandsLimit, collectionsLimit } = params;

  const body = {
    intent,
    modifications,
    market: market || intent.market || 'all',
    limit: limit || 12,
    brandsLimit: brandsLimit ?? 5,
    collectionsLimit: collectionsLimit ?? 3
  };

  const headers = {
    'Content-Type': 'application/json',
    'User-Agent': 'OriginSelect-MCP/1.0'
  };

  const response = await fetch(`${API_BASE}/api/ai/refine`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000)
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => 'Unknown error');
    throw new Error(`API returned ${response.status}: ${errorText}`);
  }

  return response.json();
}

/**
 * Shared GET helper for every /api/intelligence/* endpoint. Strips
 * undefined query params, sends the gateway API key, and never throws a
 * raw fetch/network error string that might echo request details — tool
 * handlers turn this into a compact { error } payload.
 */
async function intelligenceGet(path, params = {}) {
  if (!INTELLIGENCE_API_KEY) {
    throw new Error('INTELLIGENCE_API_KEY is not configured for this MCP server — intelligence tools are unavailable until it is set.');
  }

  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') qs.set(key, String(value));
  }
  const query = qs.toString();
  const url = `${API_BASE}/api/intelligence/${path}${query ? `?${query}` : ''}`;

  const response = await fetch(url, {
    headers: {
      'x-api-key': INTELLIGENCE_API_KEY,
      'User-Agent': 'OriginSelect-MCP/1.0',
    },
    signal: AbortSignal.timeout(15000),
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || `Intelligence API returned HTTP ${response.status}`);
  }
  return response.json();
}

export function getDailyPriorities(params) { return intelligenceGet('daily-priorities', params); }
export function getPagePerformance(params) { return intelligenceGet('page-performance', params); }
export function getQueryPerformance(params) { return intelligenceGet('query-performance', params); }
export function getPageQueries(params) { return intelligenceGet('page-queries', params); }
export function getQueryPages(params) { return intelligenceGet('query-pages', params); }
export function getRankingChanges(params) { return intelligenceGet('ranking-changes', params); }
export function getCtrOpportunities(params) { return intelligenceGet('ctr-opportunities', params); }
export function getCannibalization(params) { return intelligenceGet('cannibalization', params); }
export function getChannelPerformance(params) { return intelligenceGet('channel-performance', params); }
export function getAffiliatePerformance(params) { return intelligenceGet('affiliate-performance', params); }
export function getAiReferralPerformance(params) { return intelligenceGet('ai-referral-performance', params); }
export function getChangeHistory(params) { return intelligenceGet('change-history', params); }
export function getDataFreshness(params) { return intelligenceGet('data-freshness', params); }

/**
 * Build a human-readable label from structured params.
 * Used as the `query` field for logging/session purposes.
 */
function buildQueryLabel(params) {
  const parts = [];
  if (params.values?.length) parts.push(params.values.join(', '));
  if (params.category) parts.push(params.category);
  if (params.keywords?.length) parts.push(params.keywords.join(' '));
  if (params.brand) parts.push(`by ${params.brand}`);
  if (params.country) parts.push(`from ${params.country}`);
  if (params.priceMax) parts.push(`under $${params.priceMax}`);
  return parts.join(' ') || 'product search';
}
