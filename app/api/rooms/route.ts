import {
  bodyFor,
  createRoom,
  playerFor,
  privateHeaders,
  roomFailure,
} from "@/lib/server/rooms";
export const dynamic = "force-dynamic";
export async function POST(request: Request) {
  try {
    const player = await playerFor(request, true);
    const body = await bodyFor(request);
    return Response.json(
      { room: await createRoom(player, body) },
      { headers: privateHeaders },
    );
  } catch (e) {
    return roomFailure(e);
  }
}
