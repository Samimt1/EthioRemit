import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { COOKIE_NAME, createSession } from "@/lib/auth";
import { normalizePhone } from "@/lib/phone-otp";
import {createNotification} from "@/lib/admin-audit";

const countryCodes=new Set(["ET","US","AE","GB","CA","AU","KE","SA"]);

async function findDefaultManager() {
  const configuredId=process.env.DEFAULT_MANAGER_ID?.trim();
  if (configuredId) {
    return prisma.user.findFirst({
      where:{id:configuredId,isActive:true,role:{in:["SUPER_ADMIN","ADMIN","MANAGER"]}},
      select:{id:true,name:true},
    });
  }
  return prisma.user.findFirst({
    where:{isActive:true,role:{in:["SUPER_ADMIN","ADMIN","MANAGER"]}},
    select:{id:true,name:true},
    orderBy:{createdAt:"asc"},
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const phone = normalizePhone(typeof body.phone === "string" ? body.phone : "");
    const country=typeof body.country==="string"?body.country.trim().toUpperCase():"ET";
    const selectedManagerId=typeof body.assignedManagerId==="string"?body.assignedManagerId.trim():"";

    if (name.length < 2 || name.length > 80) {
      return NextResponse.json({ error: "Enter a name between 2 and 80 characters." }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
    }
    if (!phone) {
      return NextResponse.json({ error: "Enter a valid phone number, such as +251911234567." }, { status: 400 });
    }
    if (!countryCodes.has(country)) {
      return NextResponse.json({error:"Choose a supported country."},{status:400});
    }
    if (password.length < 10 || password.length > 72) {
      return NextResponse.json({ error: "Password must be at least 10 characters." }, { status: 400 });
    }

    const [existingEmail, existingPhone] = await Promise.all([
      prisma.user.findUnique({ where: { email } }),
      prisma.user.findUnique({ where: { phone } }),
    ]);
    if (existingEmail) {
      return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
    }
    if (existingPhone) {
      return NextResponse.json({ error: "This phone number is already linked to an account." }, { status: 409 });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const manager=selectedManagerId
      ?await prisma.user.findFirst({
        where:{id:selectedManagerId,isActive:true,role:{in:["SUPER_ADMIN","ADMIN","MANAGER"]}},
        select:{id:true,name:true},
      })
      :await findDefaultManager();
    if (!manager) {
      return NextResponse.json({error:"No active manager is available. Contact support before registering."},{status:503});
    }

    const user=await prisma.$transaction(async transaction=>{
      const created=await transaction.user.create({
        data:{
          name,email,phone,passwordHash,role:"CUSTOMER",country,
          assignedManagerId:manager.id,
          phoneVerifiedAt:null,
          wallet:{create:{balance:0,currency:"USD"}},
        },
      });
      await transaction.adminAssignment.create({
        data:{customerId:created.id,managerId:manager.id},
      });
      await createNotification(
        transaction,
        manager.id,
        "New customer assigned",
        `${created.name} has registered and is assigned to you.`,
      );
      return created;
    });

    const token = await createSession({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      phoneVerified: false,
    });

    const response = NextResponse.json(
      {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          phoneVerified: false,
          assignedManager:manager.name,
        },
        next: "/",
      },
      { status: 201 }
    );

    response.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (error) {
    console.error("Registration failed", error);
    return NextResponse.json(
      { error: "Could not create your account. Check database configuration and try again." },
      { status: 500 }
    );
  }
}