import { cookies } from "next/headers";
import { COOKIE_NAME, verifySession } from "@/lib/session";
import {prisma} from "@/lib/prisma";
export { COOKIE_NAME, createSession, verifySession } from "@/lib/session";
export type { SessionUser } from "@/lib/session";
export async function getSessionUser() {
  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value;
  const session=token?await verifySession(token):null;
  if (!session) return null;

  const user=await prisma.user.findUnique({
    where:{id:session.userId},
    select:{id:true,email:true,name:true,role:true,isActive:true,phoneVerifiedAt:true},
  });
  if (!user||!user.isActive) return null;

  return {
    userId:user.id,
    email:user.email,
    name:user.name,
    role:user.role,
    phoneVerified:user.role!=="CUSTOMER"||Boolean(user.phoneVerifiedAt),
  };
}
