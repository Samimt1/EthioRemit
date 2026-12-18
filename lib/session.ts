import { SignJWT, jwtVerify } from "jose";
import type {Role} from "@/generated/prisma-admin";
export const COOKIE_NAME = "ethioremit_session";
const secret = () => {
  const value = process.env.AUTH_SECRET;
  if (!value || value.length < 32) throw new Error("AUTH_SECRET must be at least 32 characters.");
  return new TextEncoder().encode(value);
};
export type SessionUser = { userId: string; email: string; name: string; role: Role; phoneVerified: boolean };
export async function createSession(user: SessionUser) {
  return new SignJWT(user).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setIssuer("ethioremit").setAudience("ethioremit-web").setExpirationTime("7d").sign(secret());
}
export async function verifySession(token: string): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, secret(), { issuer: "ethioremit", audience: "ethioremit-web" });
    const roles:Role[]=["SUPER_ADMIN","ADMIN","MANAGER","CUSTOMER_SUPPORT","CUSTOMER"];
    if (typeof payload.userId !== "string" || typeof payload.email !== "string" || typeof payload.name !== "string" || typeof payload.role !== "string" || !roles.includes(payload.role as Role) || typeof payload.phoneVerified !== "boolean") return null;
    return { userId: payload.userId, email: payload.email, name: payload.name, role: payload.role as Role, phoneVerified: payload.phoneVerified };
  } catch { return null; }
}
