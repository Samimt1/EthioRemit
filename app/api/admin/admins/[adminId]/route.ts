import {NextRequest,NextResponse} from "next/server";
import {authorizeRoles} from "@/lib/authorization";
import {createAuditEntry} from "@/lib/admin-audit";
import {prisma} from "@/lib/prisma";
import type {Role} from "@/generated/prisma-admin";

const adminRoles:Role[]=["SUPER_ADMIN","ADMIN","MANAGER","CUSTOMER_SUPPORT"];

export async function PATCH(request:NextRequest,{params}:{params:Promise<{adminId:string}>}) {
  const auth=await authorizeRoles(["SUPER_ADMIN"]);
  if (!auth.authorized) return auth.response;
  const {adminId}=await params;
  let body:unknown;
  try {body=await request.json();} catch {return NextResponse.json({error:"Request body must be valid JSON."},{status:400});}
  if (!body||typeof body!=="object") return NextResponse.json({error:"Invalid administrator update."},{status:400});
  const input=body as Record<string,unknown>;
  const target=await prisma.user.findFirst({where:{id:adminId,role:{in:adminRoles}},select:{id:true,role:true,isActive:true}});
  if (!target) return NextResponse.json({error:"Administrator not found."},{status:404});

  const data:{name?:string;role?:Role;isActive?:boolean;region?:string|null}={};
  if (typeof input.name==="string") {
    const name=input.name.trim();
    if (name.length<2||name.length>100) return NextResponse.json({error:"Name must be between 2 and 100 characters."},{status:400});
    data.name=name;
  }
  if (typeof input.role==="string") {
    const role=input.role.toUpperCase();
    if (!adminRoles.includes(role as Role)) return NextResponse.json({error:"Choose a valid administrator role."},{status:400});
    data.role=role as Role;
  }
  if (typeof input.isActive==="boolean") data.isActive=input.isActive;
  if (typeof input.region==="string"||input.region===null) data.region=typeof input.region==="string"?input.region.trim()||null:null;
  if (!Object.keys(data).length) return NextResponse.json({error:"No supported administrator changes were provided."},{status:400});

  return prisma.$transaction(async transaction=>{
    if (target.role==="SUPER_ADMIN"&&target.isActive&&
      ((data.role&&data.role!=="SUPER_ADMIN")||data.isActive===false)) {
      const activeSuperAdmins=await transaction.user.count({where:{role:"SUPER_ADMIN",isActive:true}});
      if (activeSuperAdmins<=1) return NextResponse.json({error:"At least one active super administrator must remain."},{status:409});
    }
    const updated=await transaction.user.update({
      where:{id:target.id},data,
      select:{id:true,name:true,email:true,role:true,isActive:true,region:true},
    });
    await createAuditEntry(transaction,auth.session.userId,"ADMIN_UPDATED","User",updated.id,{
      role:updated.role,isActive:updated.isActive,region:updated.region,
    });
    return NextResponse.json({admin:updated});
  });
}
