import {Prisma} from "@/generated/prisma-admin";

export function getTransferFee() {
  const raw=process.env.TRANSFER_FEE_USD?.trim()||"2.50";
  if (!/^\d{1,8}(?:\.\d{1,2})?$/.test(raw)) {
    throw new Error("TRANSFER_FEE_USD must be a non-negative USD amount with up to two decimal places.");
  }
  return new Prisma.Decimal(raw);
}
