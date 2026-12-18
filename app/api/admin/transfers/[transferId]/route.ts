import {Prisma} from "@/generated/prisma-admin";
import {NextRequest,NextResponse} from "next/server";
import {authorizeRoles} from "@/lib/authorization";
import {createAuditEntry,createNotification} from "@/lib/admin-audit";
import {prisma} from "@/lib/prisma";

export async function GET(_request:NextRequest,{params}:{params:Promise<{transferId:string}>}) {
  const auth=await authorizeRoles(["SUPER_ADMIN","ADMIN","MANAGER"]);
  if (!auth.authorized) return auth.response;
  const {transferId}=await params;

  const transfer=await prisma.transfer.findUnique({
    where:{id:transferId},
    include:{
      sender:{select:{id:true,name:true,email:true,phone:true,phoneVerifiedAt:true,assignedManagerId:true}},
      assignedManager:{select:{id:true,name:true,role:true}},
      approvals:{include:{actor:{select:{id:true,name:true,role:true}}},orderBy:{createdAt:"asc"}},
    },
  });
  if (!transfer) return NextResponse.json({error:"Transfer not found."},{status:404});
  if (auth.session.role!=="SUPER_ADMIN"&&transfer.assignedManagerId!==auth.session.userId) {
    return NextResponse.json({error:"This transfer is not assigned to you."},{status:403});
  }

  return NextResponse.json({transfer:{
    id:transfer.id,
    reference:transfer.reference,
    customer:transfer.sender,
    recipientName:transfer.recipientName,
    recipientPhone:transfer.recipientPhone,
    recipientCountry:transfer.recipientCountry,
    recipientDetails:transfer.recipientDetails,
    amount:transfer.amount.toFixed(2),
    currency:transfer.currency,
    fee:transfer.fee.toFixed(2),
    totalAmount:transfer.totalAmount.toFixed(2),
    exchangeRate:transfer.exchangeRate.toFixed(8),
    receiveAmount:transfer.receiveAmount.toFixed(2),
    paymentMethod:transfer.paymentMethod,
    purpose:transfer.purpose,
    assignedManager:transfer.assignedManager,
    status:transfer.status,
    rejectionReason:transfer.rejectionReason,
    additionalInfoRequest:transfer.additionalInfoRequest,
    customerResponse:transfer.customerResponse,
    approvedAt:transfer.approvedAt?.toISOString()??null,
    rejectedAt:transfer.rejectedAt?.toISOString()??null,
    approvals:transfer.approvals.map(approval=>({
      action:approval.action,
      reason:approval.reason,
      actor:approval.actor,
      createdAt:approval.createdAt.toISOString(),
    })),
    createdAt:transfer.createdAt.toISOString(),
  }});
}

export async function POST(request:NextRequest,{params}:{params:Promise<{transferId:string}>}) {
  const auth=await authorizeRoles(["SUPER_ADMIN","ADMIN","MANAGER"]);
  if (!auth.authorized) return auth.response;
  const {transferId}=await params;

  let input:Record<string,unknown>;
  try {
    const body:unknown=await request.json();
    if (!body||typeof body!=="object") return NextResponse.json({error:"Invalid transfer decision."},{status:400});
    input=body as Record<string,unknown>;
  } catch {
    return NextResponse.json({error:"Request body must be valid JSON."},{status:400});
  }

  const action=typeof input.action==="string"?input.action.toUpperCase():"";
  const reason=typeof input.reason==="string"?input.reason.trim():"";
  if (!["APPROVED","REJECTED","INFO_REQUESTED"].includes(action)) {
    return NextResponse.json({error:"Choose approve, reject, or request additional information."},{status:400});
  }
  if ((action==="REJECTED"||action==="INFO_REQUESTED")&&(reason.length<3||reason.length>500)) {
    return NextResponse.json({error:"Enter a reason between 3 and 500 characters."},{status:400});
  }
  if (reason.length>500) return NextResponse.json({error:"Decision note must be 500 characters or fewer."},{status:400});

  try {
    const result=await prisma.$transaction(async transaction=>{
      await transaction.$queryRaw`SELECT "id" FROM "Transfer" WHERE "id" = ${transferId} FOR UPDATE`;
      const transfer=await transaction.transfer.findUnique({where:{id:transferId}});
      if (!transfer) throw new Error("TRANSFER_NOT_FOUND");
      if (auth.session.role!=="SUPER_ADMIN"&&transfer.assignedManagerId!==auth.session.userId) {
        throw new Error("TRANSFER_NOT_ASSIGNED");
      }

      const alreadyApproved=action==="APPROVED"&&transfer.status==="APPROVED";
      const alreadyRejected=action==="REJECTED"&&transfer.status==="REJECTED";
      if (alreadyApproved||alreadyRejected) return {duplicate:true,status:transfer.status};
      if (transfer.status!=="PENDING"&&transfer.status!=="INFO_REQUESTED") {
        throw new Error("TRANSFER_NOT_PENDING");
      }

      const actorId=auth.session.userId;
      if (action==="INFO_REQUESTED") {
        await transaction.transfer.update({
          where:{id:transfer.id},
          data:{status:"INFO_REQUESTED",additionalInfoRequest:reason},
        });
        await transaction.transferApproval.create({
          data:{transferId:transfer.id,actorId,action:"INFO_REQUESTED",reason},
        });
        await createNotification(
          transaction,
          transfer.senderId,
          "More information needed",
          `Please provide additional information for transfer ${transfer.reference}: ${reason}`,
          transfer.id,
        );
      } else if (action==="APPROVED") {
        await transaction.$queryRaw`SELECT "id" FROM "Wallet" WHERE "userId" = ${transfer.senderId} FOR UPDATE`;
        const wallet=await transaction.wallet.findUnique({where:{userId:transfer.senderId}});
        if (!wallet||wallet.reservedBalance.lessThan(transfer.totalAmount)) {
          throw new Error("RESERVED_FUNDS_MISSING");
        }
        const sender=await transaction.user.findUnique({where:{id:transfer.senderId},select:{isActive:true}});
        if (!sender?.isActive) throw new Error("CUSTOMER_INACTIVE");
        await transaction.transfer.update({
          where:{id:transfer.id},
          data:{status:"APPROVED",approvedById:actorId,approvedAt:new Date(),additionalInfoRequest:null},
        });
        await transaction.transferApproval.create({
          data:{transferId:transfer.id,actorId,action:"APPROVED",reason:reason||null},
        });
        await createNotification(
          transaction,
          transfer.senderId,
          "Transfer request approved",
          `Transfer ${transfer.reference} has been approved. Funds remain reserved pending external payment confirmation.`,
          transfer.id,
        );
      } else {
        await transaction.$queryRaw`SELECT "id" FROM "Wallet" WHERE "userId" = ${transfer.senderId} FOR UPDATE`;
        const wallet=await transaction.wallet.findUnique({where:{userId:transfer.senderId}});
        if (!wallet||wallet.reservedBalance.lessThan(transfer.totalAmount)) {
          throw new Error("RESERVED_FUNDS_MISSING");
        }
        const newReservedBalance=wallet.reservedBalance.sub(transfer.totalAmount);
        await transaction.wallet.update({
          where:{id:wallet.id},
          data:{reservedBalance:newReservedBalance},
        });
        await transaction.walletTransaction.create({
          data:{
            reference:`RELEASE-${transfer.reference}`,
            idempotencyKey:`transfer-release:${transfer.id}`,
            transferId:transfer.id,
            walletId:wallet.id,
            type:"RELEASE",
            amount:transfer.totalAmount,
            previousBalance:wallet.balance,
            newBalance:wallet.balance,
            previousReservedBalance:wallet.reservedBalance,
            newReservedBalance,
            description:`Reserved funds released for rejected transfer ${transfer.reference}`,
            createdByUserId:actorId,
          },
        });
        await transaction.transfer.update({
          where:{id:transfer.id},
          data:{status:"REJECTED",rejectedById:actorId,rejectedAt:new Date(),rejectionReason:reason},
        });
        await transaction.transferApproval.create({
          data:{transferId:transfer.id,actorId,action:"REJECTED",reason},
        });
        await createNotification(
          transaction,
          transfer.senderId,
          "Transfer request rejected",
          `Transfer ${transfer.reference} was rejected. Reserved funds have been released. Reason: ${reason}`,
          transfer.id,
        );
      }

      await createAuditEntry(
        transaction,
        actorId,
        `TRANSFER_${action}`,
        "Transfer",
        transfer.id,
        {reference:transfer.reference,reason:reason||null},
      );
      return {duplicate:false,status:action};
    });

    return NextResponse.json({
      message:result.duplicate?"This transfer decision was already recorded.":"Transfer decision recorded.",
      status:result.status,
      duplicate:result.duplicate,
    },{status:result.duplicate?200:201});
  } catch(error) {
    if (error instanceof Error) {
      if (error.message==="TRANSFER_NOT_FOUND") return NextResponse.json({error:"Transfer not found."},{status:404});
      if (error.message==="TRANSFER_NOT_ASSIGNED") return NextResponse.json({error:"This transfer is not assigned to you."},{status:403});
      if (error.message==="TRANSFER_NOT_PENDING") return NextResponse.json({error:"Only pending transfers can receive a decision."},{status:409});
      if (error.message==="RESERVED_FUNDS_MISSING") return NextResponse.json({error:"Reserved wallet funds are inconsistent; the transfer was not changed."},{status:409});
      if (error.message==="CUSTOMER_INACTIVE") return NextResponse.json({error:"The customer account is inactive; the transfer was not approved."},{status:409});
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError&&error.code==="P2002") {
      return NextResponse.json({error:"A ledger entry already exists for this transfer action."},{status:409});
    }
    throw error;
  }
}
