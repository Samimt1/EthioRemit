import {redirect} from "next/navigation";
import {WalletTransactions} from "@/components/WalletTransactions";
import {getSessionUser} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {getWalletSummary} from "@/lib/wallet";

export const dynamic="force-dynamic";

export default async function WalletPage() {
  const session=await getSessionUser();
  if (!session) redirect("/login?next=%2Fdashboard%2Fwallet");
  if (session.role!=="CUSTOMER") redirect("/admin");

  const walletSummary=await getWalletSummary(session.userId);
  const wallet=await prisma.wallet.findUniqueOrThrow({
    where:{userId:session.userId},
    include:{transactions:{orderBy:{createdAt:"desc"}}},
  });
  const transactions=wallet.transactions.map(transaction=>({
    reference:transaction.reference,
    date:transaction.createdAt.toISOString(),
    description:transaction.description,
    type:transaction.type,
    amount:transaction.amount.toFixed(2),
    previousBalance:transaction.previousBalance.toFixed(2),
    newBalance:transaction.newBalance.toFixed(2),
    status:transaction.status,
  }));

  return <WalletTransactions wallet={walletSummary} transactions={transactions}/>;
}
