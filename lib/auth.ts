import { cookies } from "next/headers";
import { COOKIE_NAME, verifySession } from "@/lib/session";
export { COOKIE_NAME, createSession, verifySession } from "@/lib/session";
export type { SessionUser } from "@/lib/session";
export async function getSessionUser() {
  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value;
  return token ? verifySession(token) : null;
}
