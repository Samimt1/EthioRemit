import { NextRequest, NextResponse } from "next/server";
import { getSessionUser, COOKIE_NAME, createSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hashOtp, safeHashCompare, OTP_MAX_ATTEMPTS } from "@/lib/phone-otp";
export const runtime = "nodejs";
export async function POST(request: NextRequest) {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  if (session.role !== "CUSTOMER") return NextResponse.json({ error: "Customer account required." }, { status: 403 });
  const body = await request.json().catch(() => ({}));
  const code = typeof body.code === "string" ? body.code.trim() : "";
  if (!/^\d{6}$/.test(code)) return NextResponse.json({ error: "Enter the 6-digit code." }, { status: 400 });
  const user = await prisma.user.findUnique({ where: { id: session.userId } });
  if (!user?.phone) return NextResponse.json({ error: "No phone number is registered." }, { status: 400 });
  if (user.phoneVerifiedAt) return NextResponse.json({ message: "Phone number already verified." });
  const challenge = await prisma.phoneOtp.findUnique({ where: { userId: user.id } });
  const now = new Date();
  if (!challenge || challenge.consumedAt) return NextResponse.json({ error: "Request a new verification code." }, { status: 400 });
  if (challenge.expiresAt <= now) return NextResponse.json({ error: "This code has expired. Request a new one." }, { status: 400 });
  if (challenge.attempts >= OTP_MAX_ATTEMPTS) return NextResponse.json({ error: "Too many incorrect attempts. Request a new code later." }, { status: 429 });

  // Conditional atomic increment prevents parallel requests from bypassing the attempt cap.
  const claimed = await prisma.phoneOtp.updateMany({
    where: { userId: user.id, codeHash: challenge.codeHash, consumedAt: null, expiresAt: { gt: now }, attempts: { lt: OTP_MAX_ATTEMPTS } },
    data: { attempts: { increment: 1 } }
  });
  if (claimed.count !== 1) return NextResponse.json({ error: "This code is no longer valid. Request a new code." }, { status: 429 });

  if (!safeHashCompare(challenge.codeHash, hashOtp(user.id, user.phone, code))) {
    const remaining = OTP_MAX_ATTEMPTS - (challenge.attempts + 1);
    return NextResponse.json({ error: remaining > 0 ? `Incorrect code. ${remaining} attempt(s) remaining.` : "Too many incorrect attempts. Request a new code later." }, { status: remaining > 0 ? 400 : 429 });
  }

  await prisma.$transaction([
    prisma.user.update({ where: { id: user.id }, data: { phoneVerifiedAt: now } }),
    prisma.phoneOtp.updateMany({ where: { userId: user.id, consumedAt: null }, data: { consumedAt: now } })
  ]);
  const token = await createSession({ userId: user.id, email: user.email, name: user.name, role: "CUSTOMER", phoneVerified: true });
  const response = NextResponse.json({ message: "Phone number verified successfully.", next: "/dashboard" });
  response.cookies.set(COOKIE_NAME, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60*60*24*7 });
  return response;
}
