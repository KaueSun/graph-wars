import type { Transaction, InValue } from "@libsql/client";
import { databaseClient } from "@/db/client";
import { parseSolution, evaluateDuel, type RoomState } from "@/lib/duel";
import {
  parseSettings,
  decideWinner,
  chatText,
  type RoundEntry,
} from "@/lib/room-rules";
import { isSameOriginMutation } from "@/lib/profile";
import { getPlayer } from "./session";
import {
  calculateScore,
  shortestPath,
  type Mode,
  type Difficulty,
} from "@/lib/graph";
import { generateChallenge } from "@/lib/challenges";
type Player = { id: string; displayName: string };
type Lobby = {
  code: string;
  host_id: string;
  mode: Mode;
  difficulty: Difficulty;
  max_players: number;
  round_seconds: number;
  revision: number;
  round_number: number;
  current_round: string | null;
  expires_at: number;
};
type Round = {
  id: string;
  number: number;
  mode: Mode;
  difficulty: Difficulty;
  seed: string;
  status: "playing" | "finished";
  starts_at: number;
  deadline: number;
  finished_at: number | null;
  winner_id: string | null;
  winner_score: number | null;
};
type Entry = {
  player_id: string;
  display_name: string;
  status: RoundEntry["status"];
  score: number;
  elapsed_ms: number | null;
  route_cost: number | null;
  finished_at: number | null;
  mistakes: number;
  last_submit: number;
};
type Member = { player_id: string; display_name: string; joined_at: number };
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
async function query<T>(
  tx: Transaction,
  sql: string,
  args: InValue[] = [],
): Promise<T[]> {
  return (await tx.execute({ sql, args })).rows as unknown as T[];
}
async function transaction<T>(
  mode: "read" | "write",
  fn: (tx: Transaction) => Promise<T>,
) {
  const tx = await databaseClient().transaction(mode);
  try {
    const value = await fn(tx);
    await tx.commit();
    return value;
  } catch (error) {
    await tx.rollback().catch(() => {});
    throw error;
  } finally {
    tx.close();
  }
}
export async function playerFor(
  request: Request,
  mutation = false,
): Promise<Player> {
  if (mutation && !isSameOriginMutation(request))
    throw new RoomError("Origem da solicitação inválida.", 403);
  const player = await getPlayer(request);
  if (!player)
    throw new RoomError("Escolha jogar como convidado ou entre na conta.", 401);
  return player;
}
export async function bodyFor(
  request: Request,
): Promise<Record<string, unknown>> {
  const raw = await request.text();
  if (raw.length > 12000) throw new RoomError("Dados muito grandes.", 413);
  try {
    const data = JSON.parse(raw);
    if (!data || typeof data !== "object" || Array.isArray(data))
      throw new Error();
    return data;
  } catch {
    throw new RoomError("Dados inválidos.");
  }
}
async function lobbyFor(
  tx: Transaction,
  code: string,
  player: Player,
  member = true,
) {
  if (!/^[A-Z2-9]{8}$/.test(code))
    throw new RoomError("Sala não encontrada.", 404);
  const [room] = await query<Lobby>(tx, "SELECT * FROM lobbies WHERE code=?", [
    code,
  ]);
  if (!room) throw new RoomError("Sala não encontrada.", 404);
  if (room.expires_at <= Date.now())
    throw new RoomError("Esta sala expirou.", 410);
  if (
    (
      await query(
        tx,
        "SELECT 1 FROM lobby_bans WHERE room_code=? AND player_id=?",
        [code, player.id],
      )
    ).length
  )
    throw new RoomError("Você foi banido desta sala.", 403);
  if (
    member &&
    !(
      await query(
        tx,
        "SELECT 1 FROM lobby_members WHERE room_code=? AND player_id=? AND active=1",
        [code, player.id],
      )
    ).length
  )
    throw new RoomError("Você não está nesta sala.", 403);
  return room;
}
const asEntry = (e: Entry): RoundEntry => ({
  playerId: e.player_id,
  displayName: e.display_name,
  status: e.status,
  score: e.score,
  elapsedMs: e.elapsed_ms,
  routeCost: e.route_cost,
  finishedAt: e.finished_at,
  mistakes: e.mistakes,
});
async function settle(tx: Transaction, room: Lobby) {
  if (!room.current_round) return;
  const [round] = await query<Round>(
    tx,
    "SELECT * FROM lobby_rounds WHERE id=?",
    [room.current_round],
  );
  if (!round || round.status !== "playing") return;
  const now = Date.now();
  if (now >= round.deadline)
    await tx.execute({
      sql: "UPDATE lobby_entries SET status='timeout',finished_at=? WHERE round_id=? AND status='pending'",
      args: [round.deadline, round.id],
    });
  const entries = await query<Entry>(
    tx,
    "SELECT * FROM lobby_entries WHERE round_id=?",
    [round.id],
  );
  if (entries.some((e) => e.status === "pending")) return;
  // Routes accepted by older versions were necessarily optimal; normalize only
  // unfinished rounds that straddle the scoring update, preserving past results.
  if (
    round.mode === "path" &&
    entries.some((e) => e.status === "solved" && e.route_cost == null)
  ) {
    const optimum = shortestPath(
      generateChallenge(round.seed, round.difficulty, "path"),
    ).cost;
    for (const entry of entries.filter(
      (e) => e.status === "solved" && e.route_cost == null,
    )) {
      entry.route_cost = optimum;
      entry.score = calculateScore(0, 0, 0, round.difficulty);
      await tx.execute({
        sql: "UPDATE lobby_entries SET route_cost=?,score=? WHERE round_id=? AND player_id=?",
        args: [entry.route_cost, entry.score, round.id, entry.player_id],
      });
    }
  }
  const winner = decideWinner(entries.map(asEntry), round.mode);
  await tx.execute({
    sql: "UPDATE lobby_rounds SET status='finished',finished_at=?,winner_id=?,winner_score=? WHERE id=? AND status='playing'",
    args: [now, winner?.playerId ?? null, winner?.score ?? null, round.id],
  });
  // Keep the existing leaderboard compatible; each round has its own immutable record.
  if (winner)
    await tx.execute({
      sql: "INSERT OR IGNORE INTO rooms(code,host_id,host_name,mode,difficulty,seed,status,created_at,expires_at,winner_id,winner_score,finished_at) VALUES(?,?,?,?,?,?,'finished',?,?,?,?,?)",
      args: [
        `round-${round.id}`,
        winner.playerId,
        winner.displayName,
        round.mode,
        round.difficulty,
        round.seed,
        round.starts_at,
        room.expires_at,
        winner.playerId,
        winner.score,
        now,
      ],
    });
}
async function view(
  tx: Transaction,
  room: Lobby,
  player: Player,
): Promise<RoomState> {
  const members = await query<Member>(
    tx,
    "SELECT * FROM lobby_members WHERE room_code=? AND active=1 ORDER BY joined_at,player_id",
    [room.code],
  );
  const [round] = room.current_round
    ? await query<Round>(tx, "SELECT * FROM lobby_rounds WHERE id=?", [
        room.current_round,
      ])
    : [];
  const entries = round
    ? await query<Entry>(
        tx,
        "SELECT * FROM lobby_entries WHERE round_id=? ORDER BY score DESC,elapsed_ms,player_id",
        [round.id],
      )
    : [];
  const messages = await query<{
    id: string;
    player_id: string;
    display_name: string;
    body: string;
    created_at: number;
  }>(
    tx,
    "SELECT * FROM (SELECT * FROM lobby_messages WHERE room_code=? AND expires_at>? ORDER BY created_at DESC,id DESC LIMIT 50) ORDER BY created_at,id",
    [room.code, Date.now()],
  );
  const settings = {
    mode: room.mode,
    difficulty: room.difficulty,
    maxPlayers: room.max_players,
    roundSeconds: room.round_seconds,
  };
  const own = entries.find((e) => e.player_id === player.id),
    host = members.find((m) => m.player_id === room.host_id);
  const finished = round?.status === "finished";
  return {
    code: room.code,
    mode: round?.mode ?? room.mode,
    difficulty: round?.difficulty ?? room.difficulty,
    seed: round?.seed ?? "lobby",
    status: round?.status ?? "waiting",
    hostName: host?.display_name ?? "Anfitrião",
    guestName:
      members.find((m) => m.player_id !== room.host_id)?.display_name ?? null,
    seat: room.host_id === player.id ? "host" : "guest",
    startsAt: round?.starts_at ?? null,
    expiresAt: room.expires_at,
    serverTime: Date.now(),
    winner: round?.winner_id
      ? round.winner_id === room.host_id
        ? "host"
        : "guest"
      : null,
    winnerScore: round?.winner_score ?? null,
    finishedAt: round?.finished_at ?? null,
    mistakes: own?.mistakes ?? 0,
    ownId: player.id,
    revision: room.revision,
    maxPlayers: room.max_players,
    roundSeconds: room.round_seconds,
    nextSettings: settings,
    roundId: round?.id ?? null,
    roundNumber: room.round_number,
    deadline: round?.deadline ?? null,
    winnerId: round?.winner_id ?? null,
    winnerName:
      entries.find((e) => e.player_id === round?.winner_id)?.display_name ??
      null,
    members: members.map((m) => ({
      id: m.player_id,
      name: m.display_name,
      host: m.player_id === room.host_id,
    })),
    entries: entries.map((e) => {
      const item = asEntry(e);
      return !finished && item.playerId !== player.id
        ? {
            ...item,
            score: 0,
            routeCost: null,
            elapsedMs: null,
            finishedAt: null,
            mistakes: 0,
          }
        : item;
    }),
    messages: messages.map((m) => ({
      id: m.id,
      playerId: m.player_id,
      name: m.display_name,
      text: m.body,
      createdAt: m.created_at,
    })),
  };
}
export async function getRoom(code: string, player: Player) {
  // Polling uses a read snapshot; only settlement acquires a write transaction.
  const snapshot = await transaction("read", async (tx) =>
    view(tx, await lobbyFor(tx, code, player), player),
  );
  if (
    snapshot.status === "playing" &&
    (Date.now() >= snapshot.deadline! ||
      snapshot.entries.every((e) => e.status !== "pending"))
  ) {
    return transaction("write", async (tx) => {
      const room = await lobbyFor(tx, code, player);
      await settle(tx, room);
      return view(tx, room, player);
    });
  }
  return snapshot;
}
export async function createRoom(
  player: Player,
  input: Record<string, unknown>,
) {
  let settings;
  try {
    settings = parseSettings(input);
  } catch (e) {
    throw new RoomError((e as Error).message);
  }
  return transaction("write", async (tx) => {
    const now = Date.now();
    await tx.execute({
      sql: "DELETE FROM lobby_messages WHERE expires_at<=?",
      args: [now],
    });
    const [count] = await query<{ n: number }>(
      tx,
      "SELECT COUNT(*) AS n FROM lobbies WHERE host_id=? AND expires_at>?",
      [player.id, now],
    );
    if (count.n >= 3)
      throw new RoomError(
        "Você já tem três salas abertas. Saia de uma delas antes de criar outra.",
        429,
      );
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const code = [...crypto.getRandomValues(new Uint8Array(8))]
      .map((x) => chars[x % chars.length])
      .join("");
    await tx.execute({
      sql: "INSERT INTO lobbies(code,host_id,mode,difficulty,max_players,round_seconds,created_at,expires_at) VALUES(?,?,?,?,?,?,?,?)",
      args: [
        code,
        player.id,
        settings.mode,
        settings.difficulty,
        settings.maxPlayers,
        settings.roundSeconds,
        now,
        now + 86400000,
      ],
    });
    await tx.execute({
      sql: "INSERT INTO lobby_members(room_code,player_id,display_name,joined_at) VALUES(?,?,?,?)",
      args: [code, player.id, player.displayName, now],
    });
    return view(tx, await lobbyFor(tx, code, player), player);
  });
}
export async function joinRoom(code: string, player: Player) {
  return transaction("write", async (tx) => {
    const room = await lobbyFor(tx, code, player, false);
    const [existing] = await query<{ active: number }>(
      tx,
      "SELECT active FROM lobby_members WHERE room_code=? AND player_id=?",
      [code, player.id],
    );
    if (!existing?.active) {
      const [count] = await query<{ n: number }>(
        tx,
        "SELECT COUNT(*) AS n FROM lobby_members WHERE room_code=? AND active=1",
        [code],
      );
      if (count.n >= room.max_players)
        throw new RoomError("Esta sala está cheia.", 409);
      await tx.execute({
        sql: "INSERT INTO lobby_members(room_code,player_id,display_name,joined_at,active) VALUES(?,?,?,?,1) ON CONFLICT(room_code,player_id) DO UPDATE SET active=1,display_name=excluded.display_name,joined_at=excluded.joined_at",
        args: [code, player.id, player.displayName, Date.now()],
      });
    }
    await settle(tx, room);
    return view(tx, room, player);
  });
}
export async function roomAction(
  code: string,
  player: Player,
  input: Record<string, unknown>,
) {
  return transaction("write", async (tx) => {
    let room = await lobbyFor(tx, code, player);
    await settle(tx, room);
    const action = input.action,
      now = Date.now();
    if (action === "chat") {
      let text;
      try {
        text = chatText(input.text);
      } catch (e) {
        throw new RoomError((e as Error).message);
      }
      const result = await tx.execute({
        sql: "UPDATE lobby_members SET last_chat=? WHERE room_code=? AND player_id=? AND active=1 AND last_chat<=?",
        args: [now, code, player.id, now - 1500],
      });
      if (!result.rowsAffected)
        throw new RoomError(
          "Aguarde um instante antes de enviar outra mensagem.",
          429,
        );
      await tx.execute({
        sql: "DELETE FROM lobby_messages WHERE expires_at<=?",
        args: [now],
      });
      await tx.execute({
        sql: "INSERT INTO lobby_messages(id,room_code,player_id,display_name,body,created_at,expires_at) VALUES(?,?,?,?,?,?,?)",
        args: [
          crypto.randomUUID(),
          code,
          player.id,
          player.displayName,
          text,
          now,
          Math.min(room.expires_at, now + 7200000),
        ],
      });
      await tx.execute({
        sql: "DELETE FROM lobby_messages WHERE room_code=? AND id NOT IN (SELECT id FROM lobby_messages WHERE room_code=? ORDER BY created_at DESC,id DESC LIMIT 50)",
        args: [code, code],
      });
    } else {
      if (room.host_id !== player.id)
        throw new RoomError(
          "Somente o anfitrião pode administrar a sala.",
          403,
        );
      if (action === "settings") {
        if (input.revision !== room.revision)
          throw new RoomError(
            "As configurações mudaram. Atualize a sala e tente novamente.",
            409,
          );
        let settings;
        try {
          settings = parseSettings(input);
        } catch (e) {
          throw new RoomError((e as Error).message);
        }
        const members = await query<Member>(
          tx,
          "SELECT * FROM lobby_members WHERE room_code=? AND active=1",
          [code],
        );
        if (settings.maxPlayers < members.length)
          throw new RoomError(
            "O limite não pode ser menor que o número de pessoas presentes.",
          );
        await tx.execute({
          sql: "UPDATE lobbies SET mode=?,difficulty=?,max_players=?,round_seconds=?,revision=revision+1 WHERE code=?",
          args: [
            settings.mode,
            settings.difficulty,
            settings.maxPlayers,
            settings.roundSeconds,
            code,
          ],
        });
      } else if (action === "start") {
        if (input.roundNumber !== room.round_number)
          throw new RoomError(
            "Esta rodada já foi iniciada. Atualize a sala.",
            409,
          );
        if (room.current_round) {
          const [round] = await query<Round>(
            tx,
            "SELECT * FROM lobby_rounds WHERE id=?",
            [room.current_round],
          );
          if (round.status === "playing")
            throw new RoomError("A rodada atual ainda está em andamento.", 409);
        }
        const members = await query<Member>(
          tx,
          "SELECT * FROM lobby_members WHERE room_code=? AND active=1 ORDER BY joined_at",
          [code],
        );
        if (members.length < 2)
          throw new RoomError("São necessários pelo menos dois jogadores.");
        if (now + 3000 + room.round_seconds * 1000 >= room.expires_at)
          throw new RoomError(
            "A sala está prestes a expirar. Crie outra para iniciar uma rodada completa.",
            409,
          );
        const id = crypto.randomUUID(),
          start = now + 3000;
        await tx.execute({
          sql: "INSERT INTO lobby_rounds(id,room_code,number,mode,difficulty,seed,status,starts_at,deadline) VALUES(?,?,?,?,?,?,'playing',?,?)",
          args: [
            id,
            code,
            room.round_number + 1,
            room.mode,
            room.difficulty,
            `room-v4-${crypto.randomUUID()}`,
            start,
            start + room.round_seconds * 1000,
          ],
        });
        for (const member of members)
          await tx.execute({
            sql: "INSERT INTO lobby_entries(round_id,player_id,display_name) VALUES(?,?,?)",
            args: [id, member.player_id, member.display_name],
          });
        await tx.execute({
          sql: "UPDATE lobbies SET current_round=?,round_number=round_number+1 WHERE code=?",
          args: [id, code],
        });
      } else if (action === "ban") {
        if (typeof input.playerId !== "string" || input.playerId === player.id)
          throw new RoomError("Escolha outro jogador da sala.");
        const [target] = await query<Member>(
          tx,
          "SELECT * FROM lobby_members WHERE room_code=? AND player_id=? AND active=1",
          [code, input.playerId],
        );
        if (!target)
          throw new RoomError("Este jogador não está mais na sala.", 409);
        await tx.execute({
          sql: "INSERT OR IGNORE INTO lobby_bans(room_code,player_id,created_at) VALUES(?,?,?)",
          args: [code, input.playerId, now],
        });
        await tx.execute({
          sql: "UPDATE lobby_members SET active=0 WHERE room_code=? AND player_id=?",
          args: [code, input.playerId],
        });
        await tx.execute({
          sql: "UPDATE lobby_entries SET status='banned',score=0,finished_at=? WHERE round_id=? AND player_id=? AND EXISTS(SELECT 1 FROM lobby_rounds WHERE id=? AND status='playing')",
          args: [now, room.current_round, input.playerId, room.current_round],
        });
        await settle(tx, room);
      } else throw new RoomError("Ação desconhecida.");
    }
    room = await lobbyFor(tx, code, player);
    return view(tx, room, player);
  });
}
export async function submitRoom(
  code: string,
  player: Player,
  input: Record<string, unknown>,
) {
  return transaction("write", async (tx) => {
    const room = await lobbyFor(tx, code, player);
    await settle(tx, room);
    const [round] = await query<Round>(
      tx,
      "SELECT * FROM lobby_rounds WHERE id=?",
      [room.current_round],
    );
    if (!round || round.status !== "playing" || input.roundId !== round.id)
      throw new RoomError(
        "A rodada terminou ou o envio pertence a outra rodada.",
        409,
      );
    const now = Date.now();
    if (now < round.starts_at)
      throw new RoomError("Aguarde a contagem de início.", 425);
    const [entry] = await query<Entry>(
      tx,
      "SELECT * FROM lobby_entries WHERE round_id=? AND player_id=?",
      [round.id, player.id],
    );
    if (!entry)
      throw new RoomError(
        "Você entrou durante a rodada. Participe da próxima.",
        403,
      );
    if (entry.status !== "pending")
      throw new RoomError(
        "Sua participação nesta rodada já foi encerrada.",
        409,
      );
    if (now - entry.last_submit < 400)
      throw new RoomError(
        "Aguarde um instante antes de enviar novamente.",
        429,
      );
    let result;
    if (input.giveUp === true) {
      await tx.execute({
        sql: "UPDATE lobby_entries SET status='gave_up',finished_at=? WHERE round_id=? AND player_id=?",
        args: [now, round.id, player.id],
      });
      result = {
        valid: false,
        message: "Participação encerrada. Aguarde o resultado dos demais.",
      };
    } else {
      let solution;
      try {
        solution = parseSolution(input);
      } catch (e) {
        throw new RoomError((e as Error).message);
      }
      const checked = evaluateDuel(
        round.mode,
        round.difficulty,
        round.seed,
        solution,
        round.starts_at,
        now,
        entry.mistakes,
      );
      await tx.execute({
        sql: "UPDATE lobby_entries SET status=?,score=?,elapsed_ms=?,finished_at=?,mistakes=?,last_submit=?,route_cost=? WHERE round_id=? AND player_id=?",
        args: [
          checked.valid ? "solved" : "pending",
          checked.valid ? checked.score : 0,
          checked.valid ? now - round.starts_at : null,
          checked.valid ? now : null,
          entry.mistakes + (checked.valid ? 0 : 1),
          now,
          checked.routeCost,
          round.id,
          player.id,
        ],
      });
      result = {
        valid: checked.valid,
        message: checked.valid
          ? round.mode === "path"
            ? "Trajeto registrado. Aguarde o resultado dos demais jogadores."
            : "Solução correta registrada. Aguarde os demais jogadores."
          : checked.message,
      };
    }
    await settle(tx, room);
    return { ...result, room: await view(tx, room, player) };
  });
}
export async function leaveRoom(code: string, player: Player) {
  return transaction("write", async (tx) => {
    const room = await lobbyFor(tx, code, player),
      now = Date.now();
    await tx.execute({
      sql: "UPDATE lobby_members SET active=0 WHERE room_code=? AND player_id=?",
      args: [code, player.id],
    });
    await tx.execute({
      sql: "UPDATE lobby_entries SET status='left',finished_at=? WHERE round_id=? AND player_id=? AND status='pending'",
      args: [now, room.current_round, player.id],
    });
    const [next] = await query<Member>(
      tx,
      "SELECT * FROM lobby_members WHERE room_code=? AND active=1 ORDER BY joined_at,player_id LIMIT 1",
      [code],
    );
    if (room.host_id === player.id)
      await tx.execute({
        sql: next
          ? "UPDATE lobbies SET host_id=?,revision=revision+1 WHERE code=?"
          : "UPDATE lobbies SET expires_at=?,revision=revision+1 WHERE code=?",
        args: [next?.player_id ?? now, code],
      });
    await settle(tx, room);
    return { left: true };
  });
}
export function roomFailure(error: unknown) {
  return Response.json(
    {
      error:
        error instanceof RoomError
          ? error.message
          : "A conexão com a sala falhou. Tente novamente.",
    },
    {
      status: error instanceof RoomError ? error.status : 503,
      headers: privateHeaders,
    },
  );
}
