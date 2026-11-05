import {
  bodyFor,
  getRoom,
  joinRoom,
  leaveRoom,
  playerFor,
  privateHeaders,
  roomAction,
  roomFailure,
  submitRoom,
} from "@/lib/server/rooms";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ code: string }> };
async function handle(request: Request, context: Context, method: string) {
  try {
    const player = await playerFor(request, method !== "GET"),
      code = (await context.params).code;
    if (method === "DELETE")
      return Response.json(await leaveRoom(code, player), {
        headers: privateHeaders,
      });
    if (method === "PUT")
      return Response.json(
        await submitRoom(code, player, await bodyFor(request)),
        { headers: privateHeaders },
      );
    const room =
      method === "GET"
        ? await getRoom(code, player)
        : method === "POST"
          ? await joinRoom(code, player)
          : await roomAction(code, player, await bodyFor(request));
    return Response.json({ room }, { headers: privateHeaders });
  } catch (error) {
    return roomFailure(error);
  }
}
export const GET = (request: Request, context: Context) =>
  handle(request, context, "GET");
export const POST = (request: Request, context: Context) =>
  handle(request, context, "POST");
export const PUT = (request: Request, context: Context) =>
  handle(request, context, "PUT");
export const PATCH = (request: Request, context: Context) =>
  handle(request, context, "PATCH");
export const DELETE = (request: Request, context: Context) =>
  handle(request, context, "DELETE");
