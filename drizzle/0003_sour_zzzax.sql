CREATE TABLE `books` (
	`id` int AUTO_INCREMENT NOT NULL,
	`title` varchar(255) NOT NULL,
	`isbn` varchar(20) NOT NULL,
	`publication_year` int,
	`pages` int,
	`synopsis` text,
	`cover_url` varchar(500),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `books_id` PRIMARY KEY(`id`),
	CONSTRAINT `books_isbn_unique` UNIQUE(`isbn`)
);
--> statement-breakpoint
CREATE TABLE `book_authors` (
	`book_id` int NOT NULL,
	`author_id` int NOT NULL,
	CONSTRAINT `book_authors_book_id_author_id_pk` PRIMARY KEY(`book_id`,`author_id`)
);
--> statement-breakpoint
CREATE TABLE `book_genres` (
	`book_id` int NOT NULL,
	`genre_id` int NOT NULL,
	CONSTRAINT `book_genres_book_id_genre_id_pk` PRIMARY KEY(`book_id`,`genre_id`)
);
--> statement-breakpoint
ALTER TABLE `book_authors` ADD CONSTRAINT `book_authors_book_id_books_id_fk` FOREIGN KEY (`book_id`) REFERENCES `books`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `book_authors` ADD CONSTRAINT `book_authors_author_id_authors_id_fk` FOREIGN KEY (`author_id`) REFERENCES `authors`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `book_genres` ADD CONSTRAINT `book_genres_book_id_books_id_fk` FOREIGN KEY (`book_id`) REFERENCES `books`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `book_genres` ADD CONSTRAINT `book_genres_genre_id_genres_id_fk` FOREIGN KEY (`genre_id`) REFERENCES `genres`(`id`) ON DELETE cascade ON UPDATE no action;