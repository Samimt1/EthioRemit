import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { normalizePhone } from "@/lib/phone-otp";

export async function POST(request: NextRequest) {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  if (session.role !== "CUSTOMER") return NextResponse.json({ error: "Customer account required." }, { status: 403 });
  const body = await request.json().catch(() => ({}));
  const phone = normalizePhone(typeof body.phone === "string" ? body.phone : "");
  if (!phone) return NextResponse.json({ error: "Enter a valid phone number, such as +251911234567." }, { status: 400 });
  const user = await prisma.user.findUnique({ where: { id: session.userId }, select: { phoneVerifiedAt: true } });
  if (!user) return NextResponse.json({ error: "Account not found." }, { status: 404 });
  if (user.phoneVerifiedAt) return NextResponse.json({ error: "A verified phone number cannot be changed here." }, { status: 409 });
  const existing = await prisma.user.findUnique({ where: { phone }, select: { id: true } });
  if (existing && existing.id !== session.userId) return NextResponse.json({ error: "This phone number is already linked to another account." }, { status: 409 });
  await prisma.$transaction([
    prisma.user.update({ where: { id: session.userId }, data: { phone } }),
    prisma.phoneOtp.deleteMany({ where: { userId: session.userId } })
  ]);
  return NextResponse.json({ message: "Phone number saved. Request a new WhatsApp code.", phone });
}
