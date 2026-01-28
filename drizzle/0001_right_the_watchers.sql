CREATE TABLE `receiptBatches` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`sheetName` varchar(255) NOT NULL,
	`selectedColumn` varchar(10) NOT NULL,
	`totalImages` int NOT NULL,
	`totalMappings` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `receiptBatches_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `receiptMappings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`batchId` int NOT NULL,
	`originalName` varchar(255) NOT NULL,
	`newName` varchar(255) NOT NULL,
	`status` enum('success','warning') NOT NULL DEFAULT 'success',
	`message` text,
	CONSTRAINT `receiptMappings_id` PRIMARY KEY(`id`)
);
