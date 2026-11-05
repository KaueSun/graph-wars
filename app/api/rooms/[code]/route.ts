import {
  bodyFor,
  findRoom,
  joinRoom,
  playerFor,
  privateHeaders,
  roomFailure,
  roomView,
  submitRoom,
} from "@/lib/server/rooms";
import { database } from "@/lib/server/session";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ code: string }> };
export async function GET(request: Request, { params }: Context) {
  try {
    return Response.json(
      {
        room: roomView(
          await findRoom((await params).code),
          await playerFor(request),
        ),
      },
      { headers: privateHeaders },
    );
  } catch (e) {
    return roomFailure(e);
  }
}
export async function POST(request: Request, { params }: Context) {
  try {
    return Response.json(
      {
        room: await joinRoom(
          (await params).code,
          await playerFor(request, true),
        ),
      },
      { headers: privateHeaders },
    );
  } catch (e) {
    return roomFailure(e);
  }
}
export async function PUT(request: Request, { params }: Context) {
  try {
    const player = await playerFor(request, true);
    return Response.json(
      await submitRoom((await params).code, player, await bodyFor(request)),
      { headers: privateHeaders },
    );
  } catch (e) {
    return roomFailure(e);
  }
}
export async function DELETE(request: Request, { params }: Context) {
  try {
    const player = await playerFor(request, true);
    const room = await findRoom((await params).code);
    roomView(room, player);
    await database()
      .prepare(
        "UPDATE rooms SET status='cancelled',finished_at=? WHERE code=? AND status IN ('waiting','playing')",
      )
      .bind(Date.now(),room.code)
      .run();
    return Response.json(
      { room: roomView(await findRoom(room.code), player) },
      { headers: privateHeaders },
    );
  } catch (e) {
    return roomFailure(e);
  }
}
