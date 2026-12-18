import {redirect} from "next/navigation";
import {DashboardHome} from "@/components/DashboardHome";
import {getSessionUser} from "@/lib/auth";
import {getWalletSummary} from "@/lib/wallet";

export const dynamic="force-dynamic";

export default async function DashboardPage() {
  const session=await getSessionUser();
  if (!session) redirect("/login?next=%2Fdashboard");
  if (session.role!=="CUSTOMER") redirect("/admin");

  const wallet=await getWalletSummary(session.userId);
  return <DashboardHome initialWallet={wallet}/>;
}
