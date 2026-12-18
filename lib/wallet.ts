import {prisma} from "@/lib/prisma";

export type WalletSummary = {
  balance:string;
  reservedBalance:string;
  availableBalance:string;
  totalReceived:string;
  totalSent:string;
  currency:string;
};

export async function getWalletSummary(userId:string):Promise<WalletSummary> {
  await prisma.wallet.upsert({
    where:{userId},
    create:{userId},
    update:{},
  });

  const [wallet,credits,debits]=await prisma.$transaction([
    prisma.wallet.findUniqueOrThrow({where:{userId}}),
    prisma.walletTransaction.aggregate({
      where:{wallet:{userId},type:"CREDIT",status:"COMPLETED"},
      _sum:{amount:true},
    }),
    prisma.walletTransaction.aggregate({
      where:{wallet:{userId},type:"DEBIT",status:"COMPLETED"},
      _sum:{amount:true},
    }),
  ]);

  return {
    balance:wallet.balance.toFixed(2),
    reservedBalance:wallet.reservedBalance.toFixed(2),
    availableBalance:wallet.balance.sub(wallet.reservedBalance).toFixed(2),
    totalReceived:(credits._sum.amount??0).toFixed(2),
    totalSent:(debits._sum.amount??0).toFixed(2),
    currency:wallet.currency,
  };
}
