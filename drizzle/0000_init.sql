CREATE TABLE `bookings` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`stylist_id` text NOT NULL,
	`starts_at` integer NOT NULL,
	`duration_min` integer NOT NULL,
	`status` text DEFAULT 'pending_payment' NOT NULL,
	`brief` text,
	`price_cents` integer NOT NULL,
	`currency` text NOT NULL,
	`room_id` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`stylist_id`) REFERENCES `stylists`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `booking_user_idx` ON `bookings` (`user_id`);--> statement-breakpoint
CREATE INDEX `booking_stylist_idx` ON `bookings` (`stylist_id`,`starts_at`);--> statement-breakpoint
CREATE TABLE `considerations` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`image_key` text NOT NULL,
	`title` text,
	`retailer` text,
	`price_cents` integer,
	`url` text,
	`status` text DEFAULT 'pending' NOT NULL,
	`fit_report` text,
	`purchase_report` text,
	`verdict` text,
	`provider` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `consider_user_idx` ON `considerations` (`user_id`);--> statement-breakpoint
CREATE TABLE `payments` (
	`id` text PRIMARY KEY NOT NULL,
	`booking_id` text NOT NULL,
	`provider` text NOT NULL,
	`provider_ref` text NOT NULL,
	`amount_cents` integer NOT NULL,
	`currency` text NOT NULL,
	`status` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`booking_id`) REFERENCES `bookings`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `profiles` (
	`user_id` text PRIMARY KEY NOT NULL,
	`height_cm` real,
	`weight_kg` real,
	`measurements` text DEFAULT '{}',
	`body_shape` text,
	`face_shape` text,
	`skin_tone` text,
	`undertone` text,
	`colour_season` text,
	`styles` text DEFAULT '[]',
	`favourite_colours` text DEFAULT '[]',
	`avoid_colours` text DEFAULT '[]',
	`fit` text,
	`occasions` text DEFAULT '[]',
	`sizes` text DEFAULT '{}',
	`brands` text,
	`budget` text,
	`portrait_key` text,
	`updated_at` integer,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`expires_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `stylists` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`name` text NOT NULL,
	`title` text NOT NULL,
	`city` text NOT NULL,
	`bio` text NOT NULL,
	`philosophy` text,
	`specialties` text NOT NULL,
	`languages` text NOT NULL,
	`years_experience` integer NOT NULL,
	`rating` real NOT NULL,
	`review_count` integer NOT NULL,
	`price_cents` integer NOT NULL,
	`currency` text DEFAULT 'GBP' NOT NULL,
	`session_minutes` integer DEFAULT 45 NOT NULL,
	`weekly_hours` text NOT NULL,
	`tone` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `stylists_slug_unique` ON `stylists` (`slug`);--> statement-breakpoint
CREATE TABLE `try_ons` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`person_key` text NOT NULL,
	`garment_key` text NOT NULL,
	`wardrobe_item_id` text,
	`status` text DEFAULT 'pending' NOT NULL,
	`result_key` text,
	`provider` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `tryon_user_idx` ON `try_ons` (`user_id`);--> statement-breakpoint
CREATE TABLE `users` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`name` text NOT NULL,
	`password_hash` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `users_email_unique` ON `users` (`email`);--> statement-breakpoint
CREATE TABLE `wardrobe_items` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`image_key` text NOT NULL,
	`name` text,
	`category` text,
	`colour` text,
	`pattern` text,
	`style` text,
	`season` text,
	`brand` text,
	`notes` text,
	`ai_status` text DEFAULT 'manual' NOT NULL,
	`ai_tags` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `wardrobe_user_idx` ON `wardrobe_items` (`user_id`);