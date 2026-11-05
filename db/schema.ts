import {
  index,
  integer,
  sqliteTable,
  text,
  primaryKey,
  unique,
} from "drizzle-orm/sqlite-core";

export const profiles = sqliteTable("profiles", {
  userId: text("user_id").primaryKey(),
  displayName: text("display_name").notNull(),
  createdAt: integer("created_at").notNull(),
  updatedAt: integer("updated_at").notNull(),
});

export const guests = sqliteTable("guests", {
  id: text("id").primaryKey(),
  tokenHash: text("token_hash").notNull().unique(),
  displayName: text("display_name").notNull(),
  expiresAt: integer("expires_at").notNull(),
});

export const rooms = sqliteTable(
  "rooms",
  {
    code: text("code").primaryKey(),
    hostId: text("host_id").notNull(),
    hostName: text("host_name").notNull(),
    guestId: text("guest_id"),
    guestName: text("guest_name"),
    mode: text("mode").notNull(),
    difficulty: text("difficulty").notNull(),
    seed: text("seed").notNull(),
    status: text("status").notNull(),
    createdAt: integer("created_at").notNull(),
    startsAt: integer("starts_at"),
    expiresAt: integer("expires_at").notNull(),
    winnerId: text("winner_id"),
    winnerScore: integer("winner_score"),
    finishedAt: integer("finished_at"),
    hostMistakes: integer("host_mistakes").notNull().default(0),
    guestMistakes: integer("guest_mistakes").notNull().default(0),
    hostLastSubmit: integer("host_last_submit").notNull().default(0),
    guestLastSubmit: integer("guest_last_submit").notNull().default(0),
  },
  (table) => [
    index("rooms_active_host_idx").on(
      table.hostId,
      table.status,
      table.expiresAt,
    ),
    index("rooms_finished_idx").on(table.status, table.finishedAt),
  ],
);

export const lobbies = sqliteTable(
  "lobbies",
  {
    code: text("code").primaryKey(),
    hostId: text("host_id").notNull(),
    mode: text("mode").notNull(),
    difficulty: text("difficulty").notNull(),
    maxPlayers: integer("max_players").notNull().default(2),
    roundSeconds: integer("round_seconds").notNull().default(180),
    revision: integer("revision").notNull().default(0),
    roundNumber: integer("round_number").notNull().default(0),
    currentRound: text("current_round"),
    createdAt: integer("created_at").notNull(),
    expiresAt: integer("expires_at").notNull(),
  },
  (table) => [index("lobbies_host_idx").on(table.hostId, table.expiresAt)],
);
export const lobbyMembers = sqliteTable(
  "lobby_members",
  {
    roomCode: text("room_code").notNull(),
    playerId: text("player_id").notNull(),
    displayName: text("display_name").notNull(),
    active: integer("active").notNull().default(1),
    joinedAt: integer("joined_at").notNull(),
    lastChat: integer("last_chat").notNull().default(0),
  },
  (table) => [primaryKey({ columns: [table.roomCode, table.playerId] })],
);
export const lobbyBans = sqliteTable(
  "lobby_bans",
  {
    roomCode: text("room_code").notNull(),
    playerId: text("player_id").notNull(),
    createdAt: integer("created_at").notNull(),
  },
  (table) => [primaryKey({ columns: [table.roomCode, table.playerId] })],
);
export const lobbyRounds = sqliteTable(
  "lobby_rounds",
  {
    id: text("id").primaryKey(),
    roomCode: text("room_code").notNull(),
    number: integer("number").notNull(),
    mode: text("mode").notNull(),
    difficulty: text("difficulty").notNull(),
    seed: text("seed").notNull(),
    status: text("status").notNull(),
    startsAt: integer("starts_at").notNull(),
    deadline: integer("deadline").notNull(),
    finishedAt: integer("finished_at"),
    winnerId: text("winner_id"),
    winnerScore: integer("winner_score"),
  },
  (table) => [
    unique("lobby_rounds_room_number").on(table.roomCode, table.number),
    index("lobby_rounds_room_idx").on(table.roomCode, table.number),
  ],
);
export const lobbyEntries = sqliteTable(
  "lobby_entries",
  {
    roundId: text("round_id").notNull(),
    playerId: text("player_id").notNull(),
    displayName: text("display_name").notNull(),
    status: text("status").notNull().default("pending"),
    score: integer("score").notNull().default(0),
    elapsedMs: integer("elapsed_ms"),
    routeCost: integer("route_cost"),
    finishedAt: integer("finished_at"),
    mistakes: integer("mistakes").notNull().default(0),
    lastSubmit: integer("last_submit").notNull().default(0),
  },
  (table) => [primaryKey({ columns: [table.roundId, table.playerId] })],
);
export const lobbyMessages = sqliteTable(
  "lobby_messages",
  {
    id: text("id").primaryKey(),
    roomCode: text("room_code").notNull(),
    playerId: text("player_id").notNull(),
    displayName: text("display_name").notNull(),
    body: text("body").notNull(),
    createdAt: integer("created_at").notNull(),
    expiresAt: integer("expires_at").notNull(),
  },
  (table) => [
    index("lobby_messages_room_idx").on(table.roomCode, table.createdAt),
    index("lobby_messages_expiry_idx").on(table.expiresAt),
  ],
);
