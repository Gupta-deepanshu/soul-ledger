import type { MetadataRoute } from "next";

/** AI training/answer crawlers: blocked everywhere (they add server load, not visitors). */
const AI_CRAWLERS = [
  "GPTBot",
  "ChatGPT-User",
  "CCBot",
  "ClaudeBot",
  "anthropic-ai",
  "Google-Extended",
  "PerplexityBot",
  "Bytespider",
  "Amazonbot",
];

/**
 * Search engines may crawl the public pages (Meta, Live, Players search box), but not:
 * - /api/ (polling and search endpoints),
 * - /players/<id> and /matches/<id>: every one renders on the server per request, and
 *   they link to each other, so a crawler could walk millions of them,
 * - any URL with a query string (filters such as ?rank= and searches render per request).
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: AI_CRAWLERS, disallow: "/" },
      { userAgent: "*", allow: "/", disallow: ["/api/", "/players/", "/matches/", "/*?"] },
    ],
  };
}
