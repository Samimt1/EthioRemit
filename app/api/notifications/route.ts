import {NextRequest,NextResponse} from "next/server";
import {getSessionUser} from "@/lib/auth";
import {prisma} from "@/lib/prisma";

export async function GET() {
  const session=await getSessionUser();
  if (!session) return NextResponse.json({error:"Authentication required."},{status:401});
  const notifications=await prisma.notification.findMany({
    where:{userId:session.userId},
    orderBy:{createdAt:"desc"},
    take:100,
  });
  return NextResponse.json({notifications:notifications.map(notification=>({
    id:notification.id,title:notification.title,message:notification.message,
    transferId:notification.transferId,read:Boolean(notification.readAt),
    createdAt:notification.createdAt.toISOString(),
  }))});
}

export async function PATCH(request:NextRequest) {
  const session=await getSessionUser();
  if (!session) return NextResponse.json({error:"Authentication required."},{status:401});
  let body:unknown;
  try {body=await request.json();} catch {return NextResponse.json({error:"Request body must be valid JSON."},{status:400});}
  const id=body&&typeof body==="object"&&"id" in body&&typeof body.id==="string"?body.id:"";
  if (!id) return NextResponse.json({error:"Notification ID is required."},{status:400});
  const result=await prisma.notification.updateMany({
    where:{id,userId:session.userId,readAt:null},
    data:{readAt:new Date()},
  });
  if (result.count===0) {
    const notification=await prisma.notification.findFirst({where:{id,userId:session.userId},select:{id:true}});
    if (!notification) return NextResponse.json({error:"Notification not found."},{status:404});
  }
  return NextResponse.json({message:"Notification marked as read."});
}
