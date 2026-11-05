import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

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
