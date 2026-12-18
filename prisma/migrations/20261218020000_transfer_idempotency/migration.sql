ALTER TABLE "Transfer"
  ADD COLUMN "submissionKey" TEXT NOT NULL DEFAULT gen_random_uuid()::text;

ALTER TABLE "Transfer"
  ALTER COLUMN "submissionKey" DROP DEFAULT;

CREATE UNIQUE INDEX "Transfer_submissionKey_key" ON "Transfer"("submissionKey");
