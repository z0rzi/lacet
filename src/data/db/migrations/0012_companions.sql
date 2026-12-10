CREATE TABLE `activity_companions` (
	`activity_id` integer NOT NULL,
	`companion_id` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `activity_companions_pair_unique` ON `activity_companions` (`activity_id`,`companion_id`);--> statement-breakpoint
CREATE INDEX `activity_companions_companion_idx` ON `activity_companions` (`companion_id`);--> statement-breakpoint
CREATE TABLE `companions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`name_key` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `companions_name_key_unique` ON `companions` (`name_key`);