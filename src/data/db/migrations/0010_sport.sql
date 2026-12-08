ALTER TABLE `activities` ADD `sport` text DEFAULT 'hike' NOT NULL;--> statement-breakpoint
ALTER TABLE `recording_sessions` ADD `sport` text DEFAULT 'hike' NOT NULL;--> statement-breakpoint
ALTER TABLE `trails` ADD `sport` text DEFAULT 'hike' NOT NULL;