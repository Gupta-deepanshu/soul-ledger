import { searchPlayers } from "@/lib/deadlock/search";
import { settle } from "@/lib/deadlock/settle";

const MAX_QUERY = 200;

/**
 * Results are the same for everyone and already cached for 5 min on the server,
 * so Vercel's CDN may serve them for 60 s (+4 min stale while refreshing):
 * repeated or popular searches don't run this function. Kept shorter than the
 * server cache because a result can be missing ranks when the rank API is busy.
 */
const CDN_CACHE = "public, s-maxage=60, stale-while-revalidate=240";

/** Player search for the /players page. The browser calls this; only the server calls the API. */
export async function GET(request: Request) {
  const q = (new URL(request.url).searchParams.get("q") ?? "").slice(0, MAX_QUERY);

  const result = await settle(searchPlayers(q));
  if (!result.ok) {
    const failure = result.failure;
    const status = failure?.kind === "busy" ? 503 : failure?.kind === "timeout" ? 504 : 502;
    const headers: HeadersInit = { "Cache-Control": "no-store" };
    if (failure?.retryAfter) headers["Retry-After"] = String(failure.retryAfter);
    return Response.json({ error: failure?.kind ?? "error" }, { status, headers });
  }
  return Response.json(result.data, { headers: { "Cache-Control": CDN_CACHE } });
}
