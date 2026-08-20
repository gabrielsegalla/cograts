CREATE TABLE `profiles` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`name` text NOT NULL,
	`phone` text NOT NULL,
	`age` integer NOT NULL,
	`photo_key` text,
	`photo_content_type` text,
	`participant_mode` text,
	`payment_status` text DEFAULT 'not_required' NOT NULL,
	`role` text DEFAULT 'athlete' NOT NULL,
	`payment_submitted_at` text,
	`payment_reviewed_at` text,
	`payment_reviewed_by` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_profiles_phone_unique` ON `profiles` (`phone`);--> statement-breakpoint
CREATE UNIQUE INDEX `idx_profiles_email_unique` ON `profiles` (`email`);--> statement-breakpoint
CREATE INDEX `idx_profiles_payment_review` ON `profiles` (`participant_mode`,`payment_status`);--> statement-breakpoint
PRAGMA optimize;
