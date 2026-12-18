import {Prisma} from "@/generated/prisma-admin";
import {NextRequest,NextResponse} from "next/server";
import {authorizeRoles} from "@/lib/authorization";
import {createAuditEntry} from "@/lib/admin-audit";
import {prisma} from "@/lib/prisma";

export async function GET() {
  const auth=await authorizeRoles(["SUPER_ADMIN","ADMIN"]);
  if (!auth.authorized) return auth.response;
  const rates=await prisma.exchangeRate.findMany({
    include:{updatedBy:{select:{name:true}}},
    orderBy:{updatedAt:"desc"},
  });
  return NextResponse.json({rates:rates.map(rate=>({
    id:rate.id,baseCurrency:rate.baseCurrency,quoteCurrency:rate.quoteCurrency,
    rate:rate.rate.toFixed(8),updatedBy:rate.updatedBy?.name??"System",updatedAt:rate.updatedAt.toISOString(),
  }))});
}

export async function POST(request:NextRequest) {
  const auth=await authorizeRoles(["SUPER_ADMIN","ADMIN"]);
  if (!auth.authorized) return auth.response;
  let body:unknown;
  try {body=await request.json();} catch {return NextResponse.json({error:"Request body must be valid JSON."},{status:400});}
  if (!body||typeof body!=="object") return NextResponse.json({error:"Invalid exchange-rate update."},{status:400});
  const input=body as Record<string,unknown>;
  const raw=typeof input.rate==="string"?input.rate.trim():"";
  if (!/^\d{1,12}(?:\.\d{1,8})?$/.test(raw)||new Prisma.Decimal(raw).isZero()) {
    return NextResponse.json({error:"Enter a positive rate with up to 8 decimal places."},{status:400});
  }
  const rate=new Prisma.Decimal(raw);
  const updated=await prisma.$transaction(async transaction=>{
    const saved=await transaction.exchangeRate.upsert({
      where:{baseCurrency_quoteCurrency:{baseCurrency:"USD",quoteCurrency:"ETB"}},
      create:{baseCurrency:"USD",quoteCurrency:"ETB",rate,updatedById:auth.session.userId},
      update:{rate,updatedById:auth.session.userId},
    });
    await createAuditEntry(transaction,auth.session.userId,"EXCHANGE_RATE_UPDATED","ExchangeRate",saved.id,{baseCurrency:"USD",quoteCurrency:"ETB",rate:rate.toFixed(8)});
    return saved;
  });
  return NextResponse.json({rate:{
    id:updated.id,baseCurrency:updated.baseCurrency,quoteCurrency:updated.quoteCurrency,
    rate:updated.rate.toFixed(8),updatedAt:updated.updatedAt.toISOString(),
  }});
}
