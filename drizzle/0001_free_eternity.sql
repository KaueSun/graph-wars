CREATE TABLE `guests` (
	`id` text PRIMARY KEY NOT NULL,
	`token_hash` text NOT NULL,
	`display_name` text NOT NULL,
	`expires_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `guests_token_hash_unique` ON `guests` (`token_hash`);--> statement-breakpoint
CREATE TABLE `rooms` (
	`code` text PRIMARY KEY NOT NULL,
	`host_id` text NOT NULL,
	`host_name` text NOT NULL,
	`guest_id` text,
	`guest_name` text,
	`mode` text NOT NULL,
	`difficulty` text NOT NULL,
	`seed` text NOT NULL,
	`status` text NOT NULL,
	`created_at` integer NOT NULL,
	`starts_at` integer,
	`expires_at` integer NOT NULL,
	`winner_id` text,
	`winner_score` integer,
	`finished_at` integer,
	`host_mistakes` integer DEFAULT 0 NOT NULL,
	`guest_mistakes` integer DEFAULT 0 NOT NULL,
	`host_last_submit` integer DEFAULT 0 NOT NULL,
	`guest_last_submit` integer DEFAULT 0 NOT NULL
);
