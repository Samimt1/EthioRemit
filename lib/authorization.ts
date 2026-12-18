import {NextResponse} from "next/server";
import {getSessionUser,type SessionUser} from "@/lib/auth";

type AuthorizationResult=
  |{authorized:true;session:SessionUser}
  |{authorized:false;response:NextResponse};

export async function authorizeRoles(roles:SessionUser["role"][]) {
  const session=await getSessionUser();
  if (!session) {
    return {authorized:false,response:NextResponse.json({error:"Authentication required."},{status:401})} satisfies AuthorizationResult;
  }
  if (!roles.includes(session.role)) {
    return {authorized:false,response:NextResponse.json({error:"You are not authorized to perform this action."},{status:403})} satisfies AuthorizationResult;
  }
  return {authorized:true,session} satisfies AuthorizationResult;
}

export function isAdminRole(role:SessionUser["role"]) {
  return role==="SUPER_ADMIN"||role==="ADMIN";
}

export function canManageAssignedCustomer(session:SessionUser,assignedManagerId:string|null) {
  return session.role==="SUPER_ADMIN"||isAdminRole(session.role)||
    (session.role==="MANAGER"&&assignedManagerId===session.userId);
}
