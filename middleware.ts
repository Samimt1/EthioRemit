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

  const isAdminAreaUser=user.role!=="CUSTOMER";

  if (path.startsWith("/admin") && !isAdminAreaUser) {
    return NextResponse.redirect(new URL("/dashboard?error=admin-only", request.url));
  }

  if (path.startsWith("/dashboard") && isAdminAreaUser) {
    return NextResponse.redirect(new URL("/admin", request.url));
  }

  if (path.startsWith("/verify-phone")) {
    return NextResponse.redirect(new URL(isAdminAreaUser ? "/admin" : "/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/send/:path*", "/track/:path*", "/transfers/:path*", "/admin/:path*", "/profile/:path*", "/verify-phone/:path*"],
};