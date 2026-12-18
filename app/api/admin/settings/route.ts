import {NextResponse} from "next/server";
import {authorizeRoles} from "@/lib/authorization";
import {prisma} from "@/lib/prisma";
import {getTransferFee} from "@/lib/transfer-config";

export async function GET() {
  const auth=await authorizeRoles(["SUPER_ADMIN","ADMIN"]);
  if (!auth.authorized) return auth.response;
  const configuredManagerId=process.env.DEFAULT_MANAGER_ID?.trim()??"";
  const defaultManager=configuredManagerId?await prisma.user.findFirst({
    where:{id:configuredManagerId,isActive:true,role:{in:["SUPER_ADMIN","ADMIN","MANAGER"]}},
    select:{id:true,name:true,email:true,role:true},
  }):null;
  return NextResponse.json({
    walletCurrency:"USD",
    transferCurrencies:["USD"],
    recipientCurrency:"ETB",
    defaultManager:defaultManager??"First active administrator or manager at registration",
    defaultTransferFeeUsd:getTransferFee().toFixed(2),
    payoutIntegration:"Not configured — approved transfers remain reserved and require external payment confirmation.",
  });
}
