import {NextRequest,NextResponse} from "next/server";
import bcrypt from "bcryptjs";
import {authorizeRoles} from "@/lib/authorization";
import {createAuditEntry} from "@/lib/admin-audit";
import {prisma} from "@/lib/prisma";
import type {Role} from "@/generated/prisma-admin";

const adminRoles:Role[]=["SUPER_ADMIN","ADMIN","MANAGER","CUSTOMER_SUPPORT"];

export async function GET() {
  const auth=await authorizeRoles(["SUPER_ADMIN"]);
  if (!auth.authorized) return auth.response;
  const users=await prisma.user.findMany({
    where:{role:{in:adminRoles}},
    select:{
      id:true,name:true,email:true,phone:true,role:true,isActive:true,region:true,createdAt:true,
      _count:{select:{managedCustomers:true,assignedTransfers:true}},
    },
    orderBy:[{role:"asc"},{createdAt:"desc"}],
  });
  return NextResponse.json({admins:users.map(user=>({
    id:user.id,name:user.name,email:user.email,phone:user.phone,role:user.role,isActive:user.isActive,
    region:user.region,createdAt:user.createdAt.toISOString(),
    assignedCustomers:user._count.managedCustomers,assignedTransfers:user._count.assignedTransfers,
  }))});
}

export async function POST(request:NextRequest) {
  const auth=await authorizeRoles(["SUPER_ADMIN"]);
  if (!auth.authorized) return auth.response;
  let body:unknown;
  try {body=await request.json();} catch {return NextResponse.json({error:"Request body must be valid JSON."},{status:400});}
  if (!body||typeof body!=="object") return NextResponse.json({error:"Invalid administrator details."},{status:400});
  const input=body as Record<string,unknown>;
  const name=typeof input.name==="string"?input.name.trim():"";
  const email=typeof input.email==="string"?input.email.trim().toLowerCase():"";
  const phone=typeof input.phone==="string"?input.phone.trim()||null:null;
  const password=typeof input.password==="string"?input.password:"";
  const role=typeof input.role==="string"?input.role.toUpperCase():"";
  const region=typeof input.region==="string"?input.region.trim()||null:null;
  if (name.length<2||name.length>100) return NextResponse.json({error:"Name must be between 2 and 100 characters."},{status:400});
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254) return NextResponse.json({error:"Enter a valid email address."},{status:400});
  if (password.length<12||password.length>128) return NextResponse.json({error:"Administrator password must be at least 12 characters."},{status:400});
  if (!adminRoles.includes(role as Role)) return NextResponse.json({error:"Choose a valid administrator role."},{status:400});

  const passwordHash=await bcrypt.hash(password,12);
  try {
    const user=await prisma.$transaction(async transaction=>{
      const created=await transaction.user.create({
        data:{name,email,phone,passwordHash,role:role as Role,region},
        select:{id:true,name:true,email:true,phone:true,role:true,isActive:true,region:true,createdAt:true},
      });
      await createAuditEntry(transaction,auth.session.userId,"ADMIN_CREATED","User",created.id,{role:created.role});
      return created;
    });
    return NextResponse.json({admin:{...user,createdAt:user.createdAt.toISOString()}},{status:201});
  } catch(error) {
    if (error&&typeof error==="object"&&"code" in error&&error.code==="P2002") {
      return NextResponse.json({error:"An account already uses this email or phone number."},{status:409});
    }
    throw error;
  }
}
