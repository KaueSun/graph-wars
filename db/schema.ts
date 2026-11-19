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
  publicId: text("public_id").unique(),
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

// Student platform tables; incremental SQL migrations remain the deployment source.
export const credentials = sqliteTable("credentials", {
  userId: text("user_id")
    .primaryKey()
    .references(() => profiles.userId),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  recoveryHash: text("recovery_hash").notNull(),
});
export const accountSessions = sqliteTable(
  "account_sessions",
  {
    tokenHash: text("token_hash").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => profiles.userId),
    expiresAt: integer("expires_at").notNull(),
  },
  (t) => [index("account_sessions_user_idx").on(t.userId)],
);
export const accountLimits = sqliteTable("account_limits", {
  key: text("key").primaryKey(),
  hits: integer("hits").notNull(),
  resetsAt: integer("resets_at").notNull(),
});
export const careerAttempts = sqliteTable(
  "career_attempts",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => profiles.userId),
    stageId: text("stage_id").notNull(),
    seed: text("seed").notNull(),
    status: text("status").notNull().default("playing"),
    mistakes: integer("mistakes").notNull().default(0),
    hints: integer("hints").notNull().default(0),
    createdAt: integer("created_at").notNull(),
    expiresAt: integer("expires_at").notNull(),
    completedAt: integer("completed_at"),
  },
  (t) => [index("career_attempts_user_idx").on(t.userId, t.createdAt)],
);
export const careerProgress = sqliteTable(
  "career_progress",
  {
    userId: text("user_id")
      .notNull()
      .references(() => profiles.userId),
    stageId: text("stage_id").notNull(),
    stars: integer("stars").notNull(),
    xp: integer("xp").notNull(),
    completedAt: integer("completed_at").notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.stageId] })],
);
export const studyDays = sqliteTable(
  "study_days",
  {
    userId: text("user_id")
      .notNull()
      .references(() => profiles.userId),
    day: text("day").notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.day] })],
);
export const achievements = sqliteTable(
  "achievements",
  {
    userId: text("user_id")
      .notNull()
      .references(() => profiles.userId),
    badgeId: text("badge_id").notNull(),
    earnedAt: integer("earned_at").notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.badgeId] })],
);
export const profileBadges = sqliteTable(
  "profile_badges",
  {
    userId: text("user_id")
      .notNull()
      .references(() => profiles.userId),
    badgeId: text("badge_id").notNull(),
    slot: integer("slot").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.slot] }),
    unique().on(t.userId, t.badgeId),
  ],
);
export const friendships = sqliteTable(
  "friendships",
  {
    lowId: text("low_id")
      .notNull()
      .references(() => profiles.userId),
    highId: text("high_id")
      .notNull()
      .references(() => profiles.userId),
    requester: text("requester")
      .notNull()
      .references(() => profiles.userId),
    state: text("state").notNull(),
    createdAt: integer("created_at").notNull(),
  },
  (t) => [primaryKey({ columns: [t.lowId, t.highId] })],
);

export const eduClasses = sqliteTable("edu_classes", {
  id: text("id").primaryKey(),
  ownerId: text("owner_id")
    .notNull()
    .references(() => profiles.userId),
  name: text("name").notNull(),
  code: text("code").notNull().unique(),
  createdAt: integer("created_at").notNull(),
});
export const eduMembers = sqliteTable(
  "edu_members",
  {
    classId: text("class_id")
      .notNull()
      .references(() => eduClasses.id),
    userId: text("user_id")
      .notNull()
      .references(() => profiles.userId),
    joinedAt: integer("joined_at").notNull(),
  },
  (t) => [primaryKey({ columns: [t.classId, t.userId] })],
);
export const eduActivities = sqliteTable("edu_activities", {
  id: text("id").primaryKey(),
  classId: text("class_id")
    .notNull()
    .references(() => eduClasses.id),
  title: text("title").notNull(),
  configJson: text("config_json").notNull(),
  questionsJson: text("questions_json").notNull(),
  status: text("status").notNull().default("open"),
  createdAt: integer("created_at").notNull(),
  dueAt: integer("due_at"),
});
export const eduSessions = sqliteTable(
  "edu_sessions",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => profiles.userId),
    mode: text("mode").notNull(),
    lessonId: text("lesson_id"),
    activityId: text("activity_id").references(() => eduActivities.id),
    configJson: text("config_json").notNull(),
    questionsJson: text("questions_json").notNull(),
    status: text("status").notNull().default("active"),
    createdAt: integer("created_at").notNull(),
    deadline: integer("deadline"),
    finishedAt: integer("finished_at"),
  },
  (t) => [
    index("edu_sessions_user_idx").on(t.userId, t.createdAt),
    index("edu_sessions_activity_idx").on(t.activityId, t.userId),
    unique("edu_sessions_participation_unique").on(t.activityId, t.userId),
  ],
);
export const eduAnswers = sqliteTable(
  "edu_answers",
  {
    sessionId: text("session_id")
      .notNull()
      .references(() => eduSessions.id),
    questionIndex: integer("question_index").notNull(),
    attempt: integer("attempt").notNull(),
    answerJson: text("answer_json").notNull(),
    correct: integer("correct").notNull(),
    hints: integer("hints").notNull(),
    submittedAt: integer("submitted_at").notNull(),
  },
  (t) => [primaryKey({ columns: [t.sessionId, t.questionIndex, t.attempt] })],
);
export const eduHints = sqliteTable(
  "edu_hints",
  {
    sessionId: text("session_id")
      .notNull()
      .references(() => eduSessions.id),
    questionIndex: integer("question_index").notNull(),
    level: integer("level").notNull(),
    usedAt: integer("used_at").notNull(),
  },
  (t) => [primaryKey({ columns: [t.sessionId, t.questionIndex, t.level] })],
);
