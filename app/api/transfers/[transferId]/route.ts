import {NextRequest,NextResponse} from "next/server";
import {getSessionUser} from "@/lib/auth";
import {createAuditEntry,createNotification} from "@/lib/admin-audit";
import {prisma} from "@/lib/prisma";

export async function PATCH(request:NextRequest,{params}:{params:Promise<{transferId:string}>}) {
  const session=await getSessionUser();
  if (!session) return NextResponse.json({error:"Authentication required."},{status:401});
  if (session.role!=="CUSTOMER") return NextResponse.json({error:"Customer access required."},{status:403});
  const {transferId}=await params;
  let body:unknown;
  try {body=await request.json();} catch {return NextResponse.json({error:"Request body must be valid JSON."},{status:400});}
  const response=body&&typeof body==="object"&&"response" in body&&typeof body.response==="string"?body.response.trim():"";
  if (response.length<3||response.length>1000) {
    return NextResponse.json({error:"Your response must be between 3 and 1,000 characters."},{status:400});
  }

  const result=await prisma.$transaction(async transaction=>{
    await transaction.$queryRaw`SELECT "id" FROM "Transfer" WHERE "id" = ${transferId} FOR UPDATE`;
    const transfer=await transaction.transfer.findUnique({where:{id:transferId}});
    if (!transfer||transfer.senderId!==session.userId) return {error:"NOT_FOUND" as const};
    if (transfer.status!=="INFO_REQUESTED") return {error:"NOT_REQUESTED" as const};
    await transaction.transfer.update({
      where:{id:transfer.id},
      data:{status:"PENDING",customerResponse:response,additionalInfoRequest:null},
    });
    await transaction.transferApproval.create({
      data:{transferId:transfer.id,actorId:session.userId,action:"INFO_PROVIDED",reason:response},
    });
    if (transfer.assignedManagerId) {
      await createNotification(
        transaction,transfer.assignedManagerId,"Customer provided additional information",
        `The customer provided the requested information for transfer ${transfer.reference}.`,transfer.id,
      );
    }
    await createAuditEntry(transaction,session.userId,"TRANSFER_INFO_PROVIDED","Transfer",transfer.id,{reference:transfer.reference});
    return {error:null as null};
  });
  if (result.error==="NOT_FOUND") return NextResponse.json({error:"Transfer not found."},{status:404});
  if (result.error==="NOT_REQUESTED") return NextResponse.json({error:"This transfer is not waiting for additional information."},{status:409});
  return NextResponse.json({message:"Your information was sent to the assigned manager."});
}
