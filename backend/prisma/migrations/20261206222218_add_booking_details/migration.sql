-- AlterTable
ALTER TABLE `bookings` ADD COLUMN `contact_email` VARCHAR(100) NULL,
    ADD COLUMN `seat_preference` VARCHAR(20) NULL;

-- AlterTable
ALTER TABLE `passengers` ADD COLUMN `title` VARCHAR(10) NULL;
