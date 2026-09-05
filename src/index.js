#!/usr/bin/env node

/**
 * OriginSelect MCP Server
 * 
 * Model Context Protocol server for AI agent access to OriginSelect's
 * Discovery API. Exposes 6 tools:
 * 
 *   search_products  — Find ethical, origin-verified products
 *   search_brands    — Discover brands by values, country, category
 *   refine_search    — Modify a previous search (add/remove filters)
 *   get_values       — List all supported ethical values
 *   get_categories   — List all supported product categories
 *   get_countries    — List all supported countries of origin
 * 
 * All product/brand queries use structured parameters for
 * fast, efficient search.
 * 
 * Usage:
 *   npx @originselect/mcp-server
 *   API_BASE_URL=https://your-api.com node src/index.js
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema
} from '@modelcontextprotocol/sdk/types.js';

// ─── Tool Imports ───────────────────────────────────────────────────────────

import { searchProductsTool, handleSearchProducts } from './tools/searchProducts.js';
import { searchBrandsTool, handleSearchBrands } from './tools/searchBrands.js';
import { refineSearchTool, handleRefineSearch } from './tools/refineSearch.js';
import {
  getValuesTool, handleGetValues,
  getCategoriesTool, handleGetCategories,
  getCountriesTool, handleGetCountries
} from './tools/staticData.js';

// ─── First-Party Intelligence Layer Tools ──────────────────────────────────
// Proprietary OriginSelect traffic/revenue evidence — see
// originselect-backend/intelligence/ for the backend design (V1.1).

import { getDailyPrioritiesTool, handleGetDailyPriorities } from './tools/intelligence/priorities.js';
import {
  getPagePerformanceTool, handleGetPagePerformance,
  getPageQueriesTool, handleGetPageQueries,
  getChannelPerformanceTool, handleGetChannelPerformance,
  getChangeHistoryTool, handleGetChangeHistory,
  getAiReferralPerformanceTool, handleGetAiReferralPerformance,
  getRankingChangesTool, handleGetRankingChanges
} from './tools/intelligence/pageInsights.js';
import {
  getQueryPerformanceTool, handleGetQueryPerformance,
  getQueryPagesTool, handleGetQueryPages
} from './tools/intelligence/queryInsights.js';
import {
  getCtrOpportunitiesTool, handleGetCtrOpportunities,
  getCannibalizationTool, handleGetCannibalization
} from './tools/intelligence/opportunities.js';
import { getAffiliatePerformanceTool, handleGetAffiliatePerformance } from './tools/intelligence/affiliatePerformance.js';
import { getDataFreshnessTool, handleGetDataFreshness } from './tools/intelligence/freshness.js';

// ─── Server Setup ───────────────────────────────────────────────────────────

function createServer() {
  const server = new Server(
    {
      name: 'originselect-discovery',
      version: '1.0.0'
    },
    {
      capabilities: {
        tools: {}
      }
    }
  );

  // ─── List Tools ─────────────────────────────────────────────────────────────

  server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: [
      searchProductsTool,
      searchBrandsTool,
      refineSearchTool,
      getValuesTool,
      getCategoriesTool,
      getCountriesTool,
      getDailyPrioritiesTool,
      getPagePerformanceTool,
      getQueryPerformanceTool,
      getPageQueriesTool,
      getQueryPagesTool,
      getRankingChangesTool,
      getCtrOpportunitiesTool,
      getCannibalizationTool,
      getChannelPerformanceTool,
      getAffiliatePerformanceTool,
      getAiReferralPerformanceTool,
      getChangeHistoryTool,
      getDataFreshnessTool
    ]
  }));

  // ─── Call Tool ──────────────────────────────────────────────────────────────

  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;

    let result;

    switch (name) {
      case 'search_products':
        result = await handleSearchProducts(args || {});
        break;

      case 'search_brands':
        result = await handleSearchBrands(args || {});
        break;

      case 'refine_search':
        result = await handleRefineSearch(args || {});
        break;

      case 'get_values':
        result = handleGetValues();
        break;

      case 'get_categories':
        result = handleGetCategories();
        break;

      case 'get_countries':
        result = handleGetCountries();
        break;

      case 'get_daily_priorities':
        result = await handleGetDailyPriorities(args || {});
        break;

      case 'get_page_performance':
        result = await handleGetPagePerformance(args || {});
        break;

      case 'get_query_performance':
        result = await handleGetQueryPerformance(args || {});
        break;

      case 'get_page_queries':
        result = await handleGetPageQueries(args || {});
        break;

      case 'get_query_pages':
        result = await handleGetQueryPages(args || {});
        break;

      case 'get_ranking_changes':
        result = await handleGetRankingChanges(args || {});
        break;

      case 'get_ctr_opportunities':
        result = await handleGetCtrOpportunities(args || {});
        break;

      case 'get_cannibalization':
        result = await handleGetCannibalization();
        break;

      case 'get_channel_performance':
        result = await handleGetChannelPerformance(args || {});
        break;

      case 'get_affiliate_performance':
        result = await handleGetAffiliatePerformance(args || {});
        break;

      case 'get_ai_referral_performance':
        result = await handleGetAiReferralPerformance(args || {});
        break;

      case 'get_change_history':
        result = await handleGetChangeHistory(args || {});
        break;

      case 'get_data_freshness':
        result = await handleGetDataFreshness();
        break;

      default:
        return {
          content: [{
            type: 'text',
            text: JSON.stringify({ error: `Unknown tool: ${name}` })
          }],
          isError: true
        };
    }

    return {
      content: [{
        type: 'text',
        text: JSON.stringify(result, null, 2)
      }]
    };
  });

  // ─── Error Handling ──────────────────────────────────────────────────────────

  server.onerror = (error) => {
    console.error('[originselect-mcp] Error:', error);
  };

  return server;
}

// ─── Smithery Sandbox Export ────────────────────────────────────────────────

export function createSandboxServer() {
  return createServer();
}

// ─── Start ──────────────────────────────────────────────────────────────────

async function main() {
  const server = createServer();

  process.on('SIGINT', async () => {
    await server.close();
    process.exit(0);
  });

  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('[originselect-mcp] Server running on stdio');
}

// Only auto-start when run directly (`node src/index.js`, `npx originselect-mcp`,
// Smithery's stdio spawn) — not when imported as a module (e.g. by tests, or by
// createSandboxServer() consumers building their own transport).
const isMain = process.argv[1] && import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  main().catch((error) => {
    console.error('[originselect-mcp] Fatal error:', error);
    process.exit(1);
  });
}
