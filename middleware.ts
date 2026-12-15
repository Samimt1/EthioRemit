import { NextRequest, NextResponse } from "next/server";
import { COOKIE_NAME, verifySession } from "@/lib/session";
export async function middleware(request: NextRequest) {
  const token = request.cookies.get(COOKIE_NAME)?.value;
  const user = token ? await verifySession(token) : null;
  const path = request.nextUrl.pathname;
  if (!user) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", path);
    return NextResponse.redirect(url);
  }
  if (path.startsWith("/admin") && user.role !== "ADMIN") return NextResponse.redirect(new URL("/dashboard?error=admin-only", request.url));
  if (path.startsWith("/dashboard") && user.role === "ADMIN") return NextResponse.redirect(new URL("/admin", request.url));
  if (path.startsWith("/verify-phone")) {
    if (user.role === "ADMIN") return NextResponse.redirect(new URL("/admin", request.url));
    if (user.phoneVerified) return NextResponse.redirect(new URL("/dashboard", request.url));
  }
  if (path.startsWith("/send") && user.role !== "ADMIN" && !user.phoneVerified) return NextResponse.redirect(new URL("/verify-phone", request.url));
  return NextResponse.next();
}
export const config = { matcher: ["/dashboard/:path*", "/send/:path*", "/admin/:path*", "/verify-phone/:path*"] };
