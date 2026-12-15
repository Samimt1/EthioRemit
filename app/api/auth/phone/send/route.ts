import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateOtp, hashOtp, maskPhone, OTP_MAX_SENDS_PER_WINDOW, OTP_RESEND_COOLDOWN_MS, OTP_SEND_WINDOW_MS, OTP_TTL_MS } from "@/lib/phone-otp";
import { sendWhatsAppOtp } from "@/lib/whatsapp";
export const runtime = "nodejs";
export async function POST() {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  if (session.role !== "CUSTOMER") return NextResponse.json({ error: "Customer account required." }, { status: 403 });
  const user = await prisma.user.findUnique({ where: { id: session.userId } });
  if (!user?.phone) return NextResponse.json({ error: "Add a phone number before verification." }, { status: 400 });
  if (user.phoneVerifiedAt) return NextResponse.json({ message: "Your phone number is already verified." });
  const now = new Date();
  const current = await prisma.phoneOtp.findUnique({ where: { userId: user.id } });
  const sameWindow = Boolean(current && now.getTime() - current.windowStartedAt.getTime() < OTP_SEND_WINDOW_MS);
  if (current && now.getTime() - current.sentAt.getTime() < OTP_RESEND_COOLDOWN_MS) return NextResponse.json({ error: "Please wait 60 seconds before requesting another code." }, { status: 429 });
  if (sameWindow && current!.sendsInWindow >= OTP_MAX_SENDS_PER_WINDOW) return NextResponse.json({ error: "You have reached the 3-code hourly limit. Try again later." }, { status: 429 });
  const code = generateOtp();
  const windowStartedAt = sameWindow ? current!.windowStartedAt : now;
  const sendsInWindow = sameWindow ? current!.sendsInWindow + 1 : 1;
  await prisma.phoneOtp.upsert({
    where: { userId: user.id },
    create: { userId: user.id, phone: user.phone, codeHash: hashOtp(user.id, user.phone, code), expiresAt: new Date(now.getTime()+OTP_TTL_MS), attempts: 0, sentAt: now, windowStartedAt, sendsInWindow },
    update: { phone: user.phone, codeHash: hashOtp(user.id, user.phone, code), expiresAt: new Date(now.getTime()+OTP_TTL_MS), attempts: 0, sentAt: now, windowStartedAt, sendsInWindow, consumedAt: null }
  });
  try {
    await sendWhatsAppOtp(user.phone, code);
  } catch (error) {
    await prisma.phoneOtp.update({ where: { userId: user.id }, data: { expiresAt: now, consumedAt: now } });
    console.error("OTP delivery failed", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not send WhatsApp code." }, { status: 502 });
  }
  return NextResponse.json({ message: "Verification code sent to your WhatsApp.", phone: maskPhone(user.phone), expiresInSeconds: 300 });
}
