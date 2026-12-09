-- isDefault was never set to true anywhere; drop the dead flag
ALTER TABLE "Category" DROP COLUMN "isDefault";
