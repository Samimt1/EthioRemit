import {NextResponse} from "next/server";
import {getSessionUser} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {getWalletSummary} from "@/lib/wallet";

export async function GET() {
  const session=await getSessionUser();
  if (!session) return NextResponse.json({error:"Authentication required."},{status:401});
  const user=await prisma.user.findUnique({where:{id:session.userId},select:{role:true}});
  if (!user) return NextResponse.json({error:"Authentication required."},{status:401});
  if (user.role!=="CUSTOMER") return NextResponse.json({error:"Customer access required."},{status:403});

  const summary=await getWalletSummary(session.userId);
  return NextResponse.json({wallet:summary});
}
