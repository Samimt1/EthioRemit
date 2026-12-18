import {NextResponse} from "next/server";
import {Prisma} from "@/generated/prisma-admin";
import {authorizeRoles} from "@/lib/authorization";
import {prisma} from "@/lib/prisma";

export async function GET() {
  const auth=await authorizeRoles(["SUPER_ADMIN","ADMIN"]);
  if (!auth.authorized) return auth.response;
  const [
    totalUsers,totalAdmins,walletTotals,transactionTotals,totalTransfers,pendingTransfers,
    approvedTransfers,rejectedTransfers,recentTransfers,recentAudit,
  ]=await Promise.all([
    prisma.user.count({where:{role:"CUSTOMER"}}),
    prisma.user.count({where:{role:{in:["SUPER_ADMIN","ADMIN","MANAGER","CUSTOMER_SUPPORT"]}}}),
    prisma.wallet.aggregate({ _sum:{balance:true,reservedBalance:true} }),
    prisma.walletTransaction.aggregate({
      where:{type:"CREDIT"},
      _sum:{amount:true},
    }),
    prisma.transfer.count(),
    prisma.transfer.count({where:{status:{in:["PENDING","INFO_REQUESTED"]}}}),
    prisma.transfer.count({where:{status:"APPROVED"}}),
    prisma.transfer.count({where:{status:"REJECTED"}}),
    prisma.transfer.findMany({
      include:{sender:{select:{name:true}},assignedManager:{select:{name:true}}},
      orderBy:{createdAt:"desc"},take:8,
    }),
    prisma.auditLog.findMany({
      include:{actor:{select:{name:true,role:true}}},
      orderBy:{createdAt:"desc"},take:8,
    }),
  ]);
  const balance=walletTotals._sum.balance??new Prisma.Decimal(0);
  const reserved=walletTotals._sum.reservedBalance??new Prisma.Decimal(0);
  return NextResponse.json({
    stats:{
      totalUsers,totalAdmins,totalWalletBalance:balance.toFixed(2),
      totalAvailableBalance:balance.sub(reserved).toFixed(2),
      totalReservedBalance:reserved.toFixed(2),
      totalMoneyAdded:(transactionTotals._sum.amount??new Prisma.Decimal(0)).toFixed(2),
      totalTransfers,pendingTransfers,approvedTransfers,rejectedTransfers,
      totalTransactions:await prisma.walletTransaction.count(),
    },
    recentTransfers:recentTransfers.map(transfer=>({
      id:transfer.id,reference:transfer.reference,customer:transfer.sender.name,
      assignedManager:transfer.assignedManager?.name??"Unassigned",
      amount:transfer.amount.toFixed(2),currency:transfer.currency,status:transfer.status,
      createdAt:transfer.createdAt.toISOString(),
    })),
    recentActivity:recentAudit.map(entry=>({
      id:entry.id,actor:entry.actor.name,role:entry.actor.role,action:entry.action,
      entityType:entry.entityType,createdAt:entry.createdAt.toISOString(),
    })),
  });
}
