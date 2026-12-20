CREATE TABLE `club_messages` (
	`id` int AUTO_INCREMENT NOT NULL,
	`club_id` int NOT NULL,
	`user_id` int NOT NULL,
	`text` text NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `club_messages_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `club_messages` ADD CONSTRAINT `club_messages_club_id_clubs_id_fk` FOREIGN KEY (`club_id`) REFERENCES `clubs`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `club_messages` ADD CONSTRAINT `club_messages_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;