PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_activities` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`effort` text,
	`sport` text DEFAULT 'hike' NOT NULL,
	`comments` text,
	`linked_trail_id` integer,
	`geometry` text NOT NULL,
	`overview_geometry` text,
	`start_lat` real,
	`start_lng` real,
	`distance_meters` real NOT NULL,
	`duration_seconds` integer NOT NULL,
	`elevation_gain_meters` real,
	`elevation_loss_meters` real,
	`started_at` integer NOT NULL,
	`ended_at` integer NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
INSERT INTO `__new_activities`("id", "name", "effort", "sport", "comments", "linked_trail_id", "geometry", "overview_geometry", "start_lat", "start_lng", "distance_meters", "duration_seconds", "elevation_gain_meters", "elevation_loss_meters", "started_at", "ended_at", "created_at") SELECT "id", "name", "effort", "sport", "comments", "linked_trail_id", "geometry", "overview_geometry", "start_lat", "start_lng", "distance_meters", "duration_seconds", "elevation_gain_meters", "elevation_loss_meters", "started_at", "ended_at", "created_at" FROM `activities`;--> statement-breakpoint
DROP TABLE `activities`;--> statement-breakpoint
ALTER TABLE `__new_activities` RENAME TO `activities`;--> statement-breakpoint
PRAGMA foreign_keys=ON;