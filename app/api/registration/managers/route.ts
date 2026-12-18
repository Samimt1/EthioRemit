import {NextResponse} from "next/server";
import {prisma} from "@/lib/prisma";

export async function GET() {
  const managers=await prisma.user.findMany({
    where:{isActive:true,role:{in:["SUPER_ADMIN","ADMIN","MANAGER"]}},
    select:{id:true,name:true,role:true,region:true},
    orderBy:{name:"asc"},
  });
  return NextResponse.json({managers});
}
