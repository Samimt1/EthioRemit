import {NextRequest,NextResponse} from "next/server";
import {authorizeRoles} from "@/lib/authorization";
import {prisma} from "@/lib/prisma";

export async function GET(request:NextRequest) {
  const auth=await authorizeRoles(["SUPER_ADMIN","ADMIN","MANAGER","CUSTOMER_SUPPORT"]);
  if (!auth.authorized) return auth.response;

  const search=new URL(request.url).searchParams.get("search")?.trim()??"";
  if (search.length>100) return NextResponse.json({error:"Search can contain at most 100 characters."},{status:400});
  const users=await prisma.user.findMany({
    where:{
      role:"CUSTOMER",
      ...(auth.session.role==="MANAGER"?{assignedManagerId:auth.session.userId}:{}),
      ...(search?{
        OR:[
          {name:{contains:search,mode:"insensitive"}},
          {email:{contains:search,mode:"insensitive"}},
          {phone:{contains:search}},
        ],
      }:{}),
    },
    include:{
      wallet:{select:{balance:true,reservedBalance:true,currency:true}},
      assignedManager:{select:{id:true,name:true,role:true}},
    },
    orderBy:{createdAt:"desc"},
    take:200,
  });
  return NextResponse.json({users:users.map(user=>({
    id:user.id,
    name:user.name,
    email:user.email,
    phone:user.phone,
    country:user.country,
    isActive:user.isActive,
    phoneVerified:Boolean(user.phoneVerifiedAt),
    createdAt:user.createdAt.toISOString(),
    assignedManager:user.assignedManager,
    wallet:user.wallet?{
      balance:user.wallet.balance.toFixed(2),
      reservedBalance:user.wallet.reservedBalance.toFixed(2),
      availableBalance:user.wallet.balance.sub(user.wallet.reservedBalance).toFixed(2),
      currency:user.wallet.currency,
    }:null,
  }))});
}
