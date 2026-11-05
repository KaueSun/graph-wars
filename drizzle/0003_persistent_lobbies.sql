CREATE TABLE `lobbies` (
	`code` text PRIMARY KEY NOT NULL,
	`host_id` text NOT NULL,
	`mode` text NOT NULL,
	`difficulty` text NOT NULL,
	`max_players` integer DEFAULT 2 NOT NULL,
	`round_seconds` integer DEFAULT 180 NOT NULL,
	`revision` integer DEFAULT 0 NOT NULL,
	`round_number` integer DEFAULT 0 NOT NULL,
	`current_round` text,
	`created_at` integer NOT NULL,
	`expires_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `lobbies_host_idx` ON `lobbies` (`host_id`,`expires_at`);--> statement-breakpoint
CREATE TABLE `lobby_bans` (
	`room_code` text NOT NULL,
	`player_id` text NOT NULL,
	`created_at` integer NOT NULL,
	PRIMARY KEY(`room_code`, `player_id`)
);
--> statement-breakpoint
CREATE TABLE `lobby_entries` (
	`round_id` text NOT NULL,
	`player_id` text NOT NULL,
	`display_name` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`score` integer DEFAULT 0 NOT NULL,
	`elapsed_ms` integer,
	`finished_at` integer,
	`mistakes` integer DEFAULT 0 NOT NULL,
	`last_submit` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`round_id`, `player_id`)
);
--> statement-breakpoint
CREATE TABLE `lobby_members` (
	`room_code` text NOT NULL,
	`player_id` text NOT NULL,
	`display_name` text NOT NULL,
	`active` integer DEFAULT 1 NOT NULL,
	`joined_at` integer NOT NULL,
	`last_chat` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`room_code`, `player_id`)
);
--> statement-breakpoint
CREATE TABLE `lobby_messages` (
	`id` text PRIMARY KEY NOT NULL,
	`room_code` text NOT NULL,
	`player_id` text NOT NULL,
	`display_name` text NOT NULL,
	`body` text NOT NULL,
	`created_at` integer NOT NULL,
	`expires_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `lobby_messages_room_idx` ON `lobby_messages` (`room_code`,`created_at`);--> statement-breakpoint
CREATE INDEX `lobby_messages_expiry_idx` ON `lobby_messages` (`expires_at`);--> statement-breakpoint
CREATE TABLE `lobby_rounds` (
	`id` text PRIMARY KEY NOT NULL,
	`room_code` text NOT NULL,
	`number` integer NOT NULL,
	`mode` text NOT NULL,
	`difficulty` text NOT NULL,
	`seed` text NOT NULL,
	`status` text NOT NULL,
	`starts_at` integer NOT NULL,
	`deadline` integer NOT NULL,
	`finished_at` integer,
	`winner_id` text,
	`winner_score` integer
);
--> statement-breakpoint
CREATE INDEX `lobby_rounds_room_idx` ON `lobby_rounds` (`room_code`,`number`);--> statement-breakpoint
CREATE UNIQUE INDEX `lobby_rounds_room_number` ON `lobby_rounds` (`room_code`,`number`);
--> statement-breakpoint
INSERT INTO lobbies(code,host_id,mode,difficulty,max_players,round_seconds,created_at,expires_at)
SELECT code,host_id,mode,difficulty,2,180,created_at,CAST(strftime('%s','now') AS INTEGER)*1000+86400000
FROM rooms WHERE length(code)=8 AND status IN ('waiting','playing','finished') AND expires_at>CAST(strftime('%s','now') AS INTEGER)*1000;
--> statement-breakpoint
INSERT INTO lobby_members(room_code,player_id,display_name,joined_at)
SELECT r.code,r.host_id,r.host_name,r.created_at FROM rooms r JOIN lobbies l ON l.code=r.code;
--> statement-breakpoint
INSERT INTO lobby_members(room_code,player_id,display_name,joined_at)
SELECT r.code,r.guest_id,COALESCE(r.guest_name,'Convidado'),r.created_at+1 FROM rooms r JOIN lobbies l ON l.code=r.code WHERE r.guest_id IS NOT NULL AND r.guest_id<>r.host_id;
