ALTER TYPE "Role" ADD VALUE IF NOT EXISTS 'SUPER_ADMIN';
ALTER TYPE "Role" ADD VALUE IF NOT EXISTS 'MANAGER';
ALTER TYPE "Role" ADD VALUE IF NOT EXISTS 'CUSTOMER_SUPPORT';

ALTER TYPE "WalletTransactionType" ADD VALUE IF NOT EXISTS 'RESERVATION';
ALTER TYPE "WalletTransactionType" ADD VALUE IF NOT EXISTS 'RELEASE';

CREATE TYPE "TransferStatus" AS ENUM ('PENDING', 'INFO_REQUESTED', 'APPROVED', 'REJECTED');
CREATE TYPE "TransferAction" AS ENUM ('APPROVED', 'REJECTED', 'INFO_REQUESTED');

ALTER TABLE "User"
  ADD COLUMN "isActive" BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN "country" CHAR(2) NOT NULL DEFAULT 'ET',
  ADD COLUMN "region" TEXT,
  ADD COLUMN "assignedManagerId" TEXT;

ALTER TABLE "Wallet"
  ADD COLUMN "reservedBalance" DECIMAL(19,2) NOT NULL DEFAULT 0.00;

ALTER TABLE "WalletTransaction"
  ADD COLUMN "previousReservedBalance" DECIMAL(19,2) NOT NULL DEFAULT 0.00,
  ADD COLUMN "newReservedBalance" DECIMAL(19,2) NOT NULL DEFAULT 0.00,
  ADD COLUMN "transferId" TEXT;

CREATE TABLE "AdminAssignment" (
  "id" TEXT NOT NULL,
  "customerId" TEXT NOT NULL,
  "managerId" TEXT NOT NULL,
  "assignedById" TEXT,
  "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AdminAssignment_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "AdminAssignment_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "AdminAssignment_managerId_fkey" FOREIGN KEY ("managerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "AdminAssignment_assignedById_fkey" FOREIGN KEY ("assignedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE TABLE "Transfer" (
  "id" TEXT NOT NULL,
  "reference" TEXT NOT NULL,
  "senderId" TEXT NOT NULL,
  "assignedManagerId" TEXT,
  "recipientName" TEXT NOT NULL,
  "recipientPhone" TEXT NOT NULL,
  "recipientCountry" CHAR(2) NOT NULL,
  "recipientDetails" TEXT,
  "amount" DECIMAL(19,2) NOT NULL,
  "currency" CHAR(3) NOT NULL DEFAULT 'USD',
  "fee" DECIMAL(19,2) NOT NULL,
  "totalAmount" DECIMAL(19,2) NOT NULL,
  "exchangeRate" DECIMAL(20,8) NOT NULL,
  "receiveAmount" DECIMAL(19,2) NOT NULL,
  "paymentMethod" TEXT NOT NULL,
  "purpose" TEXT NOT NULL,
  "status" "TransferStatus" NOT NULL DEFAULT 'PENDING',
  "rejectionReason" TEXT,
  "additionalInfoRequest" TEXT,
  "approvedById" TEXT,
  "approvedAt" TIMESTAMP(3),
  "rejectedById" TEXT,
  "rejectedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Transfer_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Transfer_amount_positive" CHECK ("amount" > 0),
  CONSTRAINT "Transfer_fee_nonnegative" CHECK ("fee" >= 0),
  CONSTRAINT "Transfer_total_check" CHECK ("totalAmount" = "amount" + "fee"),
  CONSTRAINT "Transfer_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "Transfer_assignedManagerId_fkey" FOREIGN KEY ("assignedManagerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "Transfer_approvedById_fkey" FOREIGN KEY ("approvedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "Transfer_rejectedById_fkey" FOREIGN KEY ("rejectedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE TABLE "TransferApproval" (
  "id" TEXT NOT NULL,
  "transferId" TEXT NOT NULL,
  "actorId" TEXT NOT NULL,
  "action" "TransferAction" NOT NULL,
  "reason" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "TransferApproval_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "TransferApproval_transferId_fkey" FOREIGN KEY ("transferId") REFERENCES "Transfer"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "TransferApproval_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE "Notification" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "transferId" TEXT,
  "title" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "readAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Notification_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "Notification_transferId_fkey" FOREIGN KEY ("transferId") REFERENCES "Transfer"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "AuditLog" (
  "id" TEXT NOT NULL,
  "actorId" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "entityType" TEXT NOT NULL,
  "entityId" TEXT NOT NULL,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "AuditLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE "ExchangeRate" (
  "id" TEXT NOT NULL,
  "baseCurrency" CHAR(3) NOT NULL,
  "quoteCurrency" CHAR(3) NOT NULL,
  "rate" DECIMAL(20,8) NOT NULL,
  "updatedById" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ExchangeRate_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ExchangeRate_rate_positive" CHECK ("rate" > 0),
  CONSTRAINT "ExchangeRate_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "Transfer_reference_key" ON "Transfer"("reference");
CREATE INDEX "User_role_isActive_idx" ON "User"("role", "isActive");
CREATE INDEX "User_assignedManagerId_idx" ON "User"("assignedManagerId");
CREATE INDEX "AdminAssignment_customerId_assignedAt_idx" ON "AdminAssignment"("customerId", "assignedAt");
CREATE INDEX "AdminAssignment_managerId_assignedAt_idx" ON "AdminAssignment"("managerId", "assignedAt");
CREATE INDEX "Wallet_currency_idx" ON "Wallet"("currency");
CREATE INDEX "WalletTransaction_transferId_idx" ON "WalletTransaction"("transferId");
CREATE INDEX "Transfer_status_createdAt_idx" ON "Transfer"("status", "createdAt");
CREATE INDEX "Transfer_senderId_createdAt_idx" ON "Transfer"("senderId", "createdAt");
CREATE INDEX "Transfer_assignedManagerId_status_createdAt_idx" ON "Transfer"("assignedManagerId", "status", "createdAt");
CREATE INDEX "TransferApproval_transferId_createdAt_idx" ON "TransferApproval"("transferId", "createdAt");
CREATE INDEX "TransferApproval_actorId_createdAt_idx" ON "TransferApproval"("actorId", "createdAt");
CREATE INDEX "Notification_userId_readAt_createdAt_idx" ON "Notification"("userId", "readAt", "createdAt");
CREATE INDEX "Notification_transferId_idx" ON "Notification"("transferId");
CREATE INDEX "AuditLog_actorId_createdAt_idx" ON "AuditLog"("actorId", "createdAt");
CREATE INDEX "AuditLog_entityType_entityId_createdAt_idx" ON "AuditLog"("entityType", "entityId", "createdAt");
CREATE UNIQUE INDEX "ExchangeRate_baseCurrency_quoteCurrency_key" ON "ExchangeRate"("baseCurrency", "quoteCurrency");
CREATE INDEX "ExchangeRate_updatedAt_idx" ON "ExchangeRate"("updatedAt");

ALTER TABLE "User"
  ADD CONSTRAINT "User_assignedManagerId_fkey" FOREIGN KEY ("assignedManagerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Wallet"
  ADD CONSTRAINT "Wallet_reserved_nonnegative" CHECK ("reservedBalance" >= 0),
  ADD CONSTRAINT "Wallet_reserved_lte_balance" CHECK ("reservedBalance" <= "balance");
ALTER TABLE "WalletTransaction"
  ADD CONSTRAINT "WalletTransaction_reserved_balances_nonnegative" CHECK ("previousReservedBalance" >= 0 AND "newReservedBalance" >= 0),
  ADD CONSTRAINT "WalletTransaction_transferId_fkey" FOREIGN KEY ("transferId") REFERENCES "Transfer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

INSERT INTO "ExchangeRate" ("id", "baseCurrency", "quoteCurrency", "rate", "updatedAt")
VALUES ('default-usd-etb', 'USD', 'ETB', 150.00000000, CURRENT_TIMESTAMP)
ON CONFLICT ("baseCurrency", "quoteCurrency") DO NOTHING;

DO $$
DECLARE default_manager TEXT;
BEGIN
  SELECT "id" INTO default_manager
  FROM "User"
  WHERE "role" = 'ADMIN' AND "isActive" = TRUE
  ORDER BY "createdAt", "id"
  LIMIT 1;

  IF default_manager IS NOT NULL THEN
    UPDATE "User"
    SET "assignedManagerId" = default_manager
    WHERE "role" = 'CUSTOMER' AND "assignedManagerId" IS NULL;

    INSERT INTO "AdminAssignment" ("id", "customerId", "managerId", "assignedAt")
    SELECT 'migration-' || customer."id", customer."id", default_manager, CURRENT_TIMESTAMP
    FROM "User" customer
    WHERE customer."role" = 'CUSTOMER'
      AND customer."assignedManagerId" = default_manager
    ON CONFLICT DO NOTHING;
  END IF;
END $$;

CREATE OR REPLACE FUNCTION reject_wallet_transaction_mutation()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'Wallet transaction ledger entries are immutable';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "WalletTransaction_immutable"
BEFORE UPDATE OR DELETE ON "WalletTransaction"
FOR EACH ROW EXECUTE FUNCTION reject_wallet_transaction_mutation();
