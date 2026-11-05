import {
  MODE_IDS,
  parseSolution,
  evaluateDuel,
  type RoomState,
} from "@/lib/duel";
import type { Difficulty, Mode } from "@/lib/graph";
import { isSameOriginMutation } from "@/lib/profile";
import { database, getPlayer } from "./session";

type Player = { id: string; displayName: string };
type Room = {
  code: string;
  host_id: string;
  host_name: string;
  guest_id: string | null;
  guest_name: string | null;
  mode: Mode;
  difficulty: Difficulty;
  seed: string;
  status: RoomState["status"];
  starts_at: number | null;
  expires_at: number;
  winner_id: string | null;
  winner_score: number | null;
  finished_at: number | null;
  host_mistakes: number;
  guest_mistakes: number;
};
export class RoomError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
export const privateHeaders = {
  "Cache-Control": "private, no-store",
  Vary: "Cookie",
};
export async function playerFor(
  request: Request,
  mutation = false,
): Promise<Player> {
  if (mutation && !isSameOriginMutation(request))
    throw new RoomError("Origem da solicitação inválida.", 403);
  const player = await getPlayer(request);
  if (!player)
    throw new RoomError(
      "Escolha jogar como convidado ou entre na conta para participar.",
      401,
    );
  return player;
}
export async function bodyFor(
  request: Request,
): Promise<Record<string, unknown>> {
  const raw = await request.text();
  if (raw.length > 12000) throw new RoomError("Solução muito grande.", 413);
  try {
    const data = JSON.parse(raw);
    if (!data || typeof data !== "object" || Array.isArray(data))
      throw new Error();
    return data;
  } catch {
    throw new RoomError("Dados inválidos.");
  }
}
export async function findRoom(code: string): Promise<Room> {
  if (!/^[A-Z2-9]{8}$/.test(code))
    throw new RoomError("Sala não encontrada.", 404);
  const room = await database()
    .prepare("SELECT * FROM rooms WHERE code = ?")
    .bind(code)
    .first<Room>();
  if (!room)
    throw new RoomError("Sala não encontrada ou convite inválido.", 404);
  return room;
}
export function roomView(room: Room, player: Player): RoomState {
  if (room.host_id !== player.id && room.guest_id !== player.id)
    throw new RoomError("Entre na sala para acompanhar esta partida.", 403);
  const now = Date.now();
  return {
    code: room.code,
    mode: room.mode,
    difficulty: room.difficulty,
    seed: room.seed,
    status:
      room.expires_at < now && room.status !== "finished"
        ? "expired"
        : room.status,
    hostName: room.host_name,
    guestName: room.guest_name,
    seat: room.host_id === player.id ? "host" : "guest",
    startsAt: room.starts_at,
    expiresAt: room.expires_at,
    serverTime: now,
    winner: room.winner_id
      ? room.winner_id === room.host_id
        ? "host"
        : "guest"
      : null,
    winnerScore: room.winner_score,
    finishedAt: room.finished_at,
    mistakes:
      room.host_id === player.id ? room.host_mistakes : room.guest_mistakes,
  };
}
export async function createRoom(
  player: Player,
  input: Record<string, unknown>,
) {
  if (
    !MODE_IDS.includes(input.mode as Mode) ||
    !["beginner", "intermediate", "advanced"].includes(
      input.difficulty as string,
    )
  )
    throw new RoomError("Escolha um modo e uma dificuldade válidos.");
  const pending = await database()
    .prepare(
      "SELECT COUNT(*) AS count FROM rooms WHERE host_id = ? AND status IN ('waiting','playing') AND expires_at > ?",
    )
    .bind(player.id, Date.now())
    .first<{ count: number }>();
  if ((pending?.count || 0) >= 3)
    throw new RoomError(
      "Você já tem três salas abertas. Finalize ou aguarde uma delas.",
      429,
    );
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  for (let attempt = 0; attempt < 3; attempt++) {
    const code = [...crypto.getRandomValues(new Uint8Array(8))]
      .map((x) => chars[x % chars.length])
      .join("");
    const now = Date.now();
    const result = await database()
      .prepare(
        "INSERT OR IGNORE INTO rooms (code,host_id,host_name,mode,difficulty,seed,status,created_at,expires_at) VALUES (?,?,?,?,?,?,?,?,?)",
      )
      .bind(
        code,
        player.id,
        player.displayName,
        input.mode as Mode,
        input.difficulty as Difficulty,
        `duel-v3-${crypto.randomUUID()}`,
        "waiting",
        now,
        now + 10 * 60 * 1000,
      )
      .run();
    if (result.meta.changes) return roomView(await findRoom(code), player);
  }
  throw new RoomError("Não foi possível criar a sala. Tente novamente.", 503);
}
export async function joinRoom(code: string, player: Player) {
  let room = await findRoom(code);
  if (room.expires_at < Date.now())
    throw new RoomError("Este convite expirou. Peça uma nova sala.", 410);
  if (room.host_id === player.id || room.guest_id === player.id)
    return roomView(room, player);
  if (room.status !== "waiting" || room.guest_id)
    throw new RoomError("Esta sala já tem dois jogadores.", 409);
  const now = Date.now();
  await database()
    .prepare(
      "UPDATE rooms SET guest_id=?,guest_name=?,status='playing',starts_at=? WHERE code=? AND status='waiting' AND guest_id IS NULL AND expires_at>?",
    )
    .bind(player.id, player.displayName, now + 3000, code, now)
    .run();
  room = await findRoom(code);
  if (room.guest_id !== player.id)
    throw new RoomError("Outro jogador entrou nesta sala primeiro.", 409);
  return roomView(room, player);
}
export async function submitRoom(
  code: string,
  player: Player,
  input: Record<string, unknown>,
) {
  let room = await findRoom(code);
  roomView(room, player);
  const now = Date.now();
  if (room.status !== "playing" || room.expires_at < now)
    throw new RoomError("A partida já terminou ou expirou.", 409);
  if (!room.starts_at || now < room.starts_at)
    throw new RoomError("Aguarde a contagem de início.", 425);
  const host = room.host_id === player.id;
  const update = host
    ? "UPDATE rooms SET host_last_submit=? WHERE code=? AND host_last_submit<?"
    : "UPDATE rooms SET guest_last_submit=? WHERE code=? AND guest_last_submit<?";
  if (
    !(
      await database()
        .prepare(update)
        .bind(now, code, now - 400)
        .run()
    ).meta.changes
  )
    throw new RoomError("Aguarde um instante antes de enviar novamente.", 429);
  let solution;
  try {
    solution = parseSolution(input);
  } catch (e) {
    throw new RoomError((e as Error).message);
  }
  const result = evaluateDuel(
    room.mode,
    room.difficulty,
    room.seed,
    solution,
    room.starts_at,
    now,
    host ? room.host_mistakes : room.guest_mistakes,
  );
  if (!result.valid) {
    await database()
      .prepare(
        host
          ? "UPDATE rooms SET host_mistakes=host_mistakes+1 WHERE code=?"
          : "UPDATE rooms SET guest_mistakes=guest_mistakes+1 WHERE code=?",
      )
      .bind(code)
      .run();
    return {
      valid: false,
      message: result.message,
      room: roomView(await findRoom(code), player),
    };
  }
  // The conditional write makes a single winner authoritative, even across Workers.
  const win = await database()
    .prepare(
      "UPDATE rooms SET status='finished',winner_id=?,winner_score=?,finished_at=? WHERE code=? AND status='playing' AND expires_at>?",
    )
    .bind(player.id, result.score, now, code, now)
    .run();
  room = await findRoom(code);
  return {
    valid: true,
    won: !!win.meta.changes,
    message: win.meta.changes
      ? "Sua solução chegou primeiro. Vitória!"
      : "Seu adversário concluiu o desafio primeiro.",
    room: roomView(room, player),
  };
}
export function roomFailure(error: unknown) {
  return Response.json(
    {
      error:
        error instanceof RoomError
          ? error.message
          : "A conexão com a arena falhou. Tente novamente.",
    },
    {
      status: error instanceof RoomError ? error.status : 503,
      headers: privateHeaders,
    },
  );
}
