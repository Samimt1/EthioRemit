import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { FEE, RATE } from "@/lib/demo";
export async function GET() {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (session.role !== "ADMIN") {
    const user = await prisma.user.findUnique({ where: { id: session.userId }, select: { phoneVerifiedAt: true } });
    if (!user?.phoneVerifiedAt) return NextResponse.json({ error: "Verify your phone number before accessing transfers." }, { status: 403 });
  }
  return NextResponse.json({ mode: "demo", rate: RATE, fee: FEE, storage: "localStorage", message: "No real money is transferred." });
}
export async function POST() {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (session.role !== "ADMIN") {
    const user = await prisma.user.findUnique({ where: { id: session.userId }, select: { phoneVerifiedAt: true } });
    if (!user?.phoneVerifiedAt) return NextResponse.json({ error: "Verify your phone number before creating a transfer request." }, { status: 403 });
  }
  return NextResponse.json({ error: "Real money transfers are disabled. This is an educational simulator." }, { status: 501 });
}
