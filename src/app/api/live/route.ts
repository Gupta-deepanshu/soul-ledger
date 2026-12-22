import { getLiveBoard } from "@/lib/deadlock/live";
import type { LiveMatchSnapshot } from "@/lib/deadlock/live-view";
import { settle } from "@/lib/deadlock/settle";

/**
 * Successful responses are cached by Vercel's CDN for 30 s (the same as the
 * server-side cache), then served stale for up to 30 s more while one request
 * refreshes it. So however many tabs poll, this function runs about once per
 * 30 s per URL. Browsers don't cache it (no max-age), and the query string is
 * part of the CDN cache key, so each `?match=` is cached on its own.
 */
const CDN_CACHE = "public, s-maxage=30, stale-while-revalidate=30";

/**
 * Live matches for the browser to poll. Reads the 30 s cache, so polling costs
 * one upstream call per 30 s however many people watch.
 * `?match=<id>` returns just that match (null once it has ended).
 * Errors stay `no-store`, so a failure is never served from the CDN.
 */
export async function GET(request: Request) {
  const result = await settle(getLiveBoard());
  if (!result.ok) {
    const failure = result.failure;
    const status = failure?.kind === "busy" ? 503 : failure?.kind === "timeout" ? 504 : 502;
    const headers: HeadersInit = { "Cache-Control": "no-store" };
    if (failure?.retryAfter) headers["Retry-After"] = String(failure.retryAfter);
    return Response.json({ error: failure?.kind ?? "error" }, { status, headers });
  }

  const board = result.data;
  const matchParam = new URL(request.url).searchParams.get("match");
  if (matchParam != null) {
    const id = Number(matchParam);
    const snapshot: LiveMatchSnapshot = {
      fetchedAt: board.fetchedAt,
      dataAt: board.dataAt,
      match: board.matches.find((m) => m.id === id) ?? null,
      heroes: board.heroes,
    };
    return Response.json(snapshot, { headers: { "Cache-Control": CDN_CACHE } });
  }
  return Response.json(board, { headers: { "Cache-Control": CDN_CACHE } });
}
