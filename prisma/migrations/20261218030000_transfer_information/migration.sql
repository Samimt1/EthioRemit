ALTER TYPE "TransferAction" ADD VALUE 'INFO_PROVIDED';

ALTER TABLE "Transfer"
ADD COLUMN "customerResponse" TEXT;
