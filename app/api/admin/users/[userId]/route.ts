import {NextRequest,NextResponse} from "next/server";
import {authorizeRoles} from "@/lib/authorization";
import {createAuditEntry,createNotification} from "@/lib/admin-audit";
import {prisma} from "@/lib/prisma";

export async function GET(_request:NextRequest,{params}:{params:Promise<{userId:string}>}) {
  const auth=await authorizeRoles(["SUPER_ADMIN","ADMIN","MANAGER","CUSTOMER_SUPPORT"]);
  if (!auth.authorized) return auth.response;
  const {userId}=await params;
  const user=await prisma.user.findFirst({
    where:{id:userId,role:"CUSTOMER"},
    include:{
      wallet:{include:{transactions:{orderBy:{createdAt:"desc"},take:100}}},
      assignedManager:{select:{id:true,name:true,email:true,role:true}},
      transfersSent:{orderBy:{createdAt:"desc"},take:100},
      assignmentsAsCustomer:{include:{manager:{select:{id:true,name:true,role:true}},assignedBy:{select:{name:true}}},orderBy:{assignedAt:"desc"}},
    },
  });
  if (!user) return NextResponse.json({error:"Customer not found."},{status:404});
  if (auth.session.role==="MANAGER"&&user.assignedManagerId!==auth.session.userId) {
    return NextResponse.json({error:"You may only view customers assigned to you."},{status:403});
  }
  return NextResponse.json({user:{
    id:user.id,name:user.name,email:user.email,phone:user.phone,country:user.country,region:user.region,
    isActive:user.isActive,phoneVerified:Boolean(user.phoneVerifiedAt),createdAt:user.createdAt.toISOString(),
    assignedManager:user.assignedManager,
    assignments:user.assignmentsAsCustomer.map(assignment=>({
      manager:assignment.manager,assignedBy:assignment.assignedBy?.name??"System",assignedAt:assignment.assignedAt.toISOString(),
    })),
    wallet:user.wallet?{
      balance:user.wallet.balance.toFixed(2),reservedBalance:user.wallet.reservedBalance.toFixed(2),
      availableBalance:user.wallet.balance.sub(user.wallet.reservedBalance).toFixed(2),currency:user.wallet.currency,
      transactions:user.wallet.transactions.map(transaction=>({
        reference:transaction.reference,type:transaction.type,amount:transaction.amount.toFixed(2),
        previousBalance:transaction.previousBalance.toFixed(2),newBalance:transaction.newBalance.toFixed(2),
        previousReservedBalance:transaction.previousReservedBalance.toFixed(2),newReservedBalance:transaction.newReservedBalance.toFixed(2),
        description:transaction.description,status:transaction.status,createdAt:transaction.createdAt.toISOString(),
      })),
    }:null,
    transfers:user.transfersSent.map(transfer=>({
      id:transfer.id,reference:transfer.reference,status:transfer.status,amount:transfer.amount.toFixed(2),
      fee:transfer.fee.toFixed(2),currency:transfer.currency,createdAt:transfer.createdAt.toISOString(),
    })),
  }});
}

export async function PATCH(request:NextRequest,{params}:{params:Promise<{userId:string}>}) {
  const auth=await authorizeRoles(["SUPER_ADMIN","ADMIN"]);
  if (!auth.authorized) return auth.response;
  const {userId}=await params;
  let body:unknown;
  try {body=await request.json();} catch {return NextResponse.json({error:"Request body must be valid JSON."},{status:400});}
  if (!body||typeof body!=="object") return NextResponse.json({error:"Invalid customer update."},{status:400});
  const input=body as Record<string,unknown>;
  const target=await prisma.user.findFirst({where:{id:userId,role:"CUSTOMER"},select:{id:true,isActive:true,phoneVerifiedAt:true,assignedManagerId:true}});
  if (!target) return NextResponse.json({error:"Customer not found."},{status:404});

  const data:{isActive?:boolean;phoneVerifiedAt?:Date|null;assignedManagerId?:string|null}={};
  if (typeof input.isActive==="boolean") data.isActive=input.isActive;
  if (typeof input.phoneVerified==="boolean") data.phoneVerifiedAt=input.phoneVerified?new Date():null;

  let manager:{id:string;name:string}|null=null;
  if (typeof input.assignedManagerId==="string"&&input.assignedManagerId!==target.assignedManagerId) {
    manager=await prisma.user.findFirst({
      where:{id:input.assignedManagerId,isActive:true,role:{in:["SUPER_ADMIN","ADMIN","MANAGER"]}},
      select:{id:true,name:true},
    });
    if (!manager) return NextResponse.json({error:"Choose an active administrator or manager."},{status:400});
    data.assignedManagerId=manager.id;
  }
  if (Object.keys(data).length===0) return NextResponse.json({error:"No supported customer changes were provided."},{status:400});

  const updated=await prisma.$transaction(async transaction=>{
    const user=await transaction.user.update({where:{id:target.id},data,select:{id:true,name:true,isActive:true,phoneVerifiedAt:true,assignedManagerId:true}});
    if (manager) {
      await transaction.adminAssignment.create({data:{customerId:user.id,managerId:manager.id,assignedById:auth.session.userId}});
      await createNotification(transaction,user.id,"Manager assigned",`Your account manager is now ${manager.name}.`);
    }
    if (typeof input.isActive==="boolean"&&input.isActive!==target.isActive) {
      await createNotification(transaction,user.id,input.isActive?"Account reactivated":"Account suspended",input.isActive?"Your account has been reactivated.":"Your account has been suspended. Contact support for assistance.");
    }
    await createAuditEntry(transaction,auth.session.userId,"CUSTOMER_UPDATED","User",user.id,{
      isActive:data.isActive??target.isActive,
      phoneVerified:typeof data.phoneVerifiedAt==="undefined"?Boolean(target.phoneVerifiedAt):Boolean(data.phoneVerifiedAt),
      assignedManagerId:data.assignedManagerId??target.assignedManagerId,
    });
    return user;
  });
  return NextResponse.json({user:{id:updated.id,isActive:updated.isActive,phoneVerified:Boolean(updated.phoneVerifiedAt),assignedManagerId:updated.assignedManagerId}});
}
