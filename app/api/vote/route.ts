/**
 * Vote counter for the badge.
 *
 * Persistent storage: set these two env vars on Vercel (Storage → Upstash Redis / Vercel KV adds
 * them for you) and every vote survives deploys and cold starts:
 *   UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN   (or the older KV_REST_API_URL + KV_REST_API_TOKEN)
 *
 * Without them the count is kept in memory, which is fine for `npm run dev` but resets whenever
 * the server restarts (and isn't shared between serverless instances).
 */
const KEY = "amit:votes";

const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
const persistent = Boolean(url && token);

// fallback store (survives hot reloads in dev through globalThis)
const g = globalThis as unknown as { __amitVotes?: number };
g.__amitVotes ??= 0;

async function redis(command: string[]): Promise<unknown> {
  const res = await fetch(url!, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(command),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`redis ${res.status}`);
  return ((await res.json()) as { result: unknown }).result;
}

const reply = (votes: number) =>
  Response.json({ votes, persistent }, { headers: { "Cache-Control": "no-store" } });

export async function GET() {
  try {
    if (!persistent) return reply(g.__amitVotes!);
    const raw = await redis(["GET", KEY]);
    return reply(Number(raw ?? 0) || 0);
  } catch {
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
}

export async function POST() {
  try {
    if (!persistent) return reply(++g.__amitVotes!);
    return reply(Number(await redis(["INCR", KEY])));
  } catch {
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
}
