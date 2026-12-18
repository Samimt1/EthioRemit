import {Prisma} from "@/generated/prisma-admin";
import {NextRequest,NextResponse} from "next/server";
import {prisma} from "@/lib/prisma";
import {authorizeRoles} from "@/lib/authorization";
import {createAuditEntry,createNotification} from "@/lib/admin-audit";

const amountPattern=/^\d{1,17}(?:\.\d{1,2})?$/;
const referencePattern=/^[A-Za-z0-9][A-Za-z0-9_-]{5,59}$/;
const maximumBalance=new Prisma.Decimal("99999999999999999.99");

function isDuplicateCredit(
  transaction:{walletId:string;type:string;amount:Prisma.Decimal;description:string;reference:string},
  walletId:string,
  amount:Prisma.Decimal,
  description:string,
  reference:string
) {
  return transaction.walletId===walletId&&transaction.type==="CREDIT"&&
    transaction.amount.equals(amount)&&transaction.description===description&&transaction.reference===reference;
}

function serializeTransaction(transaction:{
  reference:string;
  amount:Prisma.Decimal;
  previousBalance:Prisma.Decimal;
  newBalance:Prisma.Decimal;
  createdAt:Date;
}) {
  return {
    reference:transaction.reference,
    amount:transaction.amount.toFixed(2),
    previousBalance:transaction.previousBalance.toFixed(2),
    newBalance:transaction.newBalance.toFixed(2),
    createdAt:transaction.createdAt.toISOString(),
  };
}

export async function GET(request:NextRequest) {
  const auth=await authorizeRoles(["SUPER_ADMIN","ADMIN"]);
  if (!auth.authorized) return auth.response;

  const search=new URL(request.url).searchParams.get("search")?.trim()??"";
  if (search.length>100) {
    return NextResponse.json({error:"Search can contain no more than 100 characters."},{status:400});
  }

  const customers=await prisma.user.findMany({
    where:{
      role:"CUSTOMER",
      ...(search?{
        OR:[
          {name:{contains:search,mode:"insensitive"}},
          {email:{contains:search,mode:"insensitive"}},
          {phone:{contains:search}},
        ],
      }:{}),
    },
    orderBy:{createdAt:"desc"},
    take:20,
    select:{id:true,name:true,email:true,phone:true},
  });

  const results=await Promise.all(customers.map(async customer=>{
    const wallet=await prisma.wallet.upsert({
      where:{userId:customer.id},
      create:{userId:customer.id},
      update:{},
    });
    return {
      id:customer.id,
      name:customer.name,
      email:customer.email,
      phone:customer.phone,
      balance:wallet.balance.toFixed(2),
      reservedBalance:wallet.reservedBalance.toFixed(2),
      availableBalance:wallet.balance.sub(wallet.reservedBalance).toFixed(2),
      currency:wallet.currency,
    };
  }));

  return NextResponse.json({customers:results});
}

export async function POST(request:NextRequest) {
  const auth=await authorizeRoles(["SUPER_ADMIN","ADMIN"]);
  if (!auth.authorized) return auth.response;

  let body:unknown;
  try {
    body=await request.json();
  } catch {
    return NextResponse.json({error:"Request body must be valid JSON."},{status:400});
  }

  if (!body||typeof body!=="object") {
    return NextResponse.json({error:"Invalid credit request."},{status:400});
  }

  const input=body as Record<string,unknown>;
  const userId=typeof input.userId==="string"?input.userId.trim():"";
  const amountText=typeof input.amount==="string"?input.amount.trim():"";
  const description=typeof input.description==="string"?input.description.trim():"";
  const reference=typeof input.reference==="string"?input.reference.trim().toUpperCase():"";
  const currency=typeof input.currency==="string"?input.currency.trim().toUpperCase():"USD";

  if (!userId||userId.length>100||!amountPattern.test(amountText)) {
    return NextResponse.json({error:"Select a customer and enter an amount with up to two decimal places."},{status:400});
  }
  if (!referencePattern.test(reference)) {
    return NextResponse.json({error:"Enter a transaction reference between 6 and 60 letters, numbers, underscores, or hyphens."},{status:400});
  }
  if (currency!=="USD") {
    return NextResponse.json({error:"Only USD customer wallets are currently supported."},{status:400});
  }
  const idempotencyKey=`admin-credit:${reference}`;
  const amount=new Prisma.Decimal(amountText);
  if (amount.isZero()) {
    return NextResponse.json({error:"Credit amount must be greater than zero."},{status:400});
  }
  if (description.length>200) {
    return NextResponse.json({error:"Transaction description must be no more than 200 characters."},{status:400});
  }
  const transactionDescription=description||"Admin wallet credit";
  const customer=await prisma.user.findFirst({
    where:{id:userId,role:"CUSTOMER",isActive:true},
    select:{id:true},
  });
  if (!customer) return NextResponse.json({error:"Customer account not found."},{status:404});

  const wallet=await prisma.wallet.upsert({
    where:{userId:customer.id},
    create:{userId:customer.id},
    update:{},
  });
  try {
    const result=await prisma.$transaction(async transactionClient=>{
      await transactionClient.$queryRaw`SELECT "id" FROM "Wallet" WHERE "id" = ${wallet.id} FOR UPDATE`;

      const existing=await transactionClient.walletTransaction.findUnique({
        where:{idempotencyKey},
      });
      if (existing) {
        if (!isDuplicateCredit(existing,wallet.id,amount,transactionDescription,reference)) {
          throw new Error("IDEMPOTENCY_CONFLICT");
        }
        return {transaction:existing,duplicate:true};
      }

      const lockedWallet=await transactionClient.wallet.findUnique({
        where:{id:wallet.id},
      });
      if (!lockedWallet) throw new Error("WALLET_NOT_FOUND");

      const previousBalance=lockedWallet.balance;
      const newBalance=previousBalance.add(amount);
      if (newBalance.greaterThan(maximumBalance)) {
        throw new Error("BALANCE_LIMIT");
      }
      await transactionClient.wallet.update({
        where:{id:lockedWallet.id},
        data:{balance:newBalance},
      });
      const created=await transactionClient.walletTransaction.create({
        data:{
          reference,
          idempotencyKey,
          walletId:lockedWallet.id,
          type:"CREDIT",
          amount,
          previousBalance,
          newBalance,
          description:transactionDescription,
          status:"COMPLETED",
          createdByUserId:auth.session.userId,
        },
      });
      await createAuditEntry(
        transactionClient,
        auth.session.userId,
        "WALLET_CREDITED",
        "WalletTransaction",
        created.id,
        {userId:customer.id,reference,amount:amount.toFixed(2),currency,description:transactionDescription},
      );
      await createNotification(
        transactionClient,
        customer.id,
        "Wallet credited",
        `${amount.toFixed(2)} USD was added to your wallet. Reference: ${reference}.`,
      );
      return {transaction:created,duplicate:false};
    });
    const currentWallet=await prisma.wallet.findUniqueOrThrow({
      where:{id:wallet.id},
      select:{balance:true,reservedBalance:true},
    });

    return NextResponse.json({
      ...serializeTransaction(result.transaction),
      newBalance:currentWallet.balance.toFixed(2),
      availableBalance:currentWallet.balance.sub(currentWallet.reservedBalance).toFixed(2),
      duplicate:result.duplicate,
    },{status:result.duplicate?200:201});
  } catch (error) {
    if (error instanceof Error&&error.message==="IDEMPOTENCY_CONFLICT") {
      return NextResponse.json({error:"This idempotency key was already used for a different credit."},{status:409});
    }
    if (error instanceof Error&&error.message==="BALANCE_LIMIT") {
      return NextResponse.json({error:"This credit would exceed the maximum supported wallet balance."},{status:422});
    }

    if (error instanceof Prisma.PrismaClientKnownRequestError&&error.code==="P2002") {
      const existing=await prisma.walletTransaction.findUnique({where:{idempotencyKey}});
      if (existing&&isDuplicateCredit(existing,wallet.id,amount,transactionDescription,reference)) {
        const currentWallet=await prisma.wallet.findUniqueOrThrow({where:{id:wallet.id},select:{balance:true,reservedBalance:true}});
        return NextResponse.json({
          ...serializeTransaction(existing),
          newBalance:currentWallet.balance.toFixed(2),
          availableBalance:currentWallet.balance.sub(currentWallet.reservedBalance).toFixed(2),
          duplicate:true,
        },{status:200});
      }
      return NextResponse.json({error:"This transaction reference is already in use for a different transaction."},{status:409});
    }

    throw error;
  }
}
