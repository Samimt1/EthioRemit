import {NextRequest,NextResponse} from "next/server";
import {authorizeRoles} from "@/lib/authorization";
import {prisma} from "@/lib/prisma";

const statuses=["PENDING","INFO_REQUESTED","APPROVED","REJECTED"] as const;

export async function GET(request:NextRequest) {
  const auth=await authorizeRoles(["SUPER_ADMIN","ADMIN","MANAGER"]);
  if (!auth.authorized) return auth.response;

  const params=new URL(request.url).searchParams;
  const status=params.get("status")?.trim().toUpperCase();
  const search=params.get("search")?.trim()??"";
  if (status&&!statuses.includes(status as typeof statuses[number])) {
    return NextResponse.json({error:"Choose a valid transfer status."},{status:400});
  }
  if (search.length>100) return NextResponse.json({error:"Search can contain at most 100 characters."},{status:400});

  const transfers=await prisma.transfer.findMany({
    where:{
      ...(status==="PENDING"?{status:{in:["PENDING","INFO_REQUESTED"]}}:status?{status:status as typeof statuses[number]}:{}),
      ...(auth.session.role!=="SUPER_ADMIN"?{assignedManagerId:auth.session.userId}:{}),
      ...(search?{
        OR:[
          {reference:{contains:search,mode:"insensitive"}},
          {recipientName:{contains:search,mode:"insensitive"}},
          {recipientPhone:{contains:search}},
          {sender:{name:{contains:search,mode:"insensitive"}}},
          {sender:{phone:{contains:search}}},
        ],
      }:{}),
    },
    include:{
      sender:{select:{id:true,name:true,email:true,phone:true,assignedManagerId:true}},
      assignedManager:{select:{id:true,name:true}},
      approvedBy:{select:{name:true}},
      rejectedBy:{select:{name:true}},
    },
    orderBy:{createdAt:"desc"},
    take:200,
  });

  return NextResponse.json({transfers:transfers.map(transfer=>({
    id:transfer.id,
    reference:transfer.reference,
    customer:{id:transfer.sender.id,name:transfer.sender.name,email:transfer.sender.email,phone:transfer.sender.phone},
    recipientName:transfer.recipientName,
    recipientPhone:transfer.recipientPhone,
    recipientCountry:transfer.recipientCountry,
    amount:transfer.amount.toFixed(2),
    currency:transfer.currency,
    fee:transfer.fee.toFixed(2),
    totalAmount:transfer.totalAmount.toFixed(2),
    receiveAmount:transfer.receiveAmount.toFixed(2),
    paymentMethod:transfer.paymentMethod,
    purpose:transfer.purpose,
    assignedAdmin:transfer.assignedManager?.name??"Unassigned",
    status:transfer.status,
    rejectionReason:transfer.rejectionReason,
    additionalInfoRequest:transfer.additionalInfoRequest,
    customerResponse:transfer.customerResponse,
    approvedBy:transfer.approvedBy?.name??null,
    rejectedBy:transfer.rejectedBy?.name??null,
    createdAt:transfer.createdAt.toISOString(),
  }))});
}
