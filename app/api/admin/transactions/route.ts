import {NextRequest,NextResponse} from "next/server";
import {authorizeRoles} from "@/lib/authorization";
import {prisma} from "@/lib/prisma";

export async function GET(request:NextRequest) {
  const auth=await authorizeRoles(["SUPER_ADMIN","ADMIN","CUSTOMER_SUPPORT"]);
  if (!auth.authorized) return auth.response;
  const params=new URL(request.url).searchParams;
  const search=params.get("search")?.trim()??"";
  if (search.length>100) return NextResponse.json({error:"Search can contain at most 100 characters."},{status:400});
  const transactions=await prisma.walletTransaction.findMany({
    where:search?{
      OR:[
        {reference:{contains:search,mode:"insensitive"}},
        {description:{contains:search,mode:"insensitive"}},
        {wallet:{user:{name:{contains:search,mode:"insensitive"}}}},
        {wallet:{user:{email:{contains:search,mode:"insensitive"}}}},
      ],
    }:undefined,
    include:{
      wallet:{include:{user:{select:{id:true,name:true,email:true}}}},
      createdBy:{select:{name:true,role:true}},
    },
    orderBy:{createdAt:"desc"},
    take:300,
  });
  return NextResponse.json({transactions:transactions.map(transaction=>({
    id:transaction.id,reference:transaction.reference,type:transaction.type,status:transaction.status,
    customer:transaction.wallet.user,amount:transaction.amount.toFixed(2),currency:transaction.wallet.currency,
    previousBalance:transaction.previousBalance.toFixed(2),newBalance:transaction.newBalance.toFixed(2),
    previousReservedBalance:transaction.previousReservedBalance.toFixed(2),
    newReservedBalance:transaction.newReservedBalance.toFixed(2),description:transaction.description,
    createdBy:transaction.createdBy.name,createdAt:transaction.createdAt.toISOString(),
  }))});
}
