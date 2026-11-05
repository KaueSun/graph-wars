CREATE INDEX `rooms_active_host_idx` ON `rooms` (`host_id`,`status`,`expires_at`);--> statement-breakpoint
CREATE INDEX `rooms_finished_idx` ON `rooms` (`status`,`finished_at`);