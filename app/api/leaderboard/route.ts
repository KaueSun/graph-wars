import { database } from "@/lib/server/session";
import { dailySeed, weeklyKey } from "@/lib/graph";
import { LEADERBOARD_SQL } from "@/lib/leaderboard";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const scope =
    new URL(request.url).searchParams.get("scope") === "season"
      ? "season"
      : "weekly";
  const today = dailySeed().slice(6);
  const start = scope === "weekly" ? weeklyKey() : `${today.slice(0, 7)}-01`;
  try {
    const result = await database()
      .prepare(LEADERBOARD_SQL)
      .bind(new Date(`${start}T00:00:00-03:00`).getTime())
      .all<{ displayName: string; score: number; wins: number }>();
    return Response.json(
      { scope, start, season: today.slice(0, 7), players: result.results },
      { headers: { "Cache-Control": "public, max-age=5" } },
    );
  } catch {
    return Response.json(
      { error: "Não foi possível carregar o ranking de duelos." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
