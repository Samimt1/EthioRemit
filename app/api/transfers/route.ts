import {randomUUID} from "node:crypto";
import {Prisma} from "@/generated/prisma-admin";
import {NextRequest,NextResponse} from "next/server";
import {getSessionUser} from "@/lib/auth";
import {createAuditEntry,createNotification} from "@/lib/admin-audit";
import {prisma} from "@/lib/prisma";
import {getTransferFee} from "@/lib/transfer-config";

const moneyPattern=/^\d{1,17}(?:\.\d{1,2})?$/;
const allowedPaymentMethods=new Set(["BANK_DEPOSIT","MOBILE_WALLET","CASH_PICKUP"]);
const allowedPurposes=new Set(["FAMILY_SUPPORT","EDUCATION","MEDICAL","BUSINESS","OTHER"]);

function serializedTransfer(transfer:{
  id:string;
  reference:string;
  recipientName:string;
  recipientPhone:string;
  recipientCountry:string;
  recipientDetails:string|null;
  amount:Prisma.Decimal;
  currency:string;
  fee:Prisma.Decimal;
  totalAmount:Prisma.Decimal;
  exchangeRate:Prisma.Decimal;
  receiveAmount:Prisma.Decimal;
  paymentMethod:string;
  purpose:string;
  status:string;
  rejectionReason:string|null;
  additionalInfoRequest:string|null;
  createdAt:Date;
  assignedManager?:{name:string}|null;
}) {
  return {
    id:transfer.id,
    reference:transfer.reference,
    recipientName:transfer.recipientName,
    recipientPhone:transfer.recipientPhone,
    recipientCountry:transfer.recipientCountry,
    recipientDetails:transfer.recipientDetails,
    amount:transfer.amount.toFixed(2),
    currency:transfer.currency,
    fee:transfer.fee.toFixed(2),
    totalAmount:transfer.totalAmount.toFixed(2),
    exchangeRate:transfer.exchangeRate.toFixed(8),
    receiveAmount:transfer.receiveAmount.toFixed(2),
    paymentMethod:transfer.paymentMethod,
    purpose:transfer.purpose,
    status:transfer.status,
    rejectionReason:transfer.rejectionReason,
    additionalInfoRequest:transfer.additionalInfoRequest,
    createdAt:transfer.createdAt.toISOString(),
    assignedManager:transfer.assignedManager?.name??null,
  };
}

export async function GET() {
  const session=await getSessionUser();
  if (!session) return NextResponse.json({error:"Authentication required."},{status:401});
  if (session.role!=="CUSTOMER") return NextResponse.json({error:"Customer access required."},{status:403});

  const transfers=await prisma.transfer.findMany({
    where:{senderId:session.userId},
    include:{assignedManager:{select:{name:true}}},
    orderBy:{createdAt:"desc"},
    take:200,
  });
  const rate=await prisma.exchangeRate.findUnique({
    where:{baseCurrency_quoteCurrency:{baseCurrency:"USD",quoteCurrency:"ETB"}},
    select:{rate:true,updatedAt:true},
  });
  return NextResponse.json({
    transfers:transfers.map(serializedTransfer),
    quote:{fee:getTransferFee().toFixed(2),exchangeRate:rate?.rate.toFixed(8)??null,updatedAt:rate?.updatedAt.toISOString()??null},
  });
}

export async function POST(request:NextRequest) {
  const session=await getSessionUser();
  if (!session) return NextResponse.json({error:"Authentication required."},{status:401});
  if (session.role!=="CUSTOMER") return NextResponse.json({error:"Customer access required."},{status:403});
  if (!session.phoneVerified) return NextResponse.json({error:"Verify your phone number before requesting a transfer."},{status:403});

  let input:Record<string,unknown>;
  try {
    const body:unknown=await request.json();
    if (!body||typeof body!=="object") return NextResponse.json({error:"Invalid transfer request."},{status:400});
    input=body as Record<string,unknown>;
  } catch {
    return NextResponse.json({error:"Request body must be valid JSON."},{status:400});
  }

  const submissionKey=typeof input.submissionKey==="string"?input.submissionKey.trim():"";
  const amountText=typeof input.amount==="string"?input.amount.trim():"";
  const currency=typeof input.currency==="string"?input.currency.trim().toUpperCase():"USD";
  const recipientName=typeof input.recipientName==="string"?input.recipientName.trim():"";
  const recipientPhone=typeof input.recipientPhone==="string"?input.recipientPhone.trim():"";
  const recipientCountry=typeof input.recipientCountry==="string"?input.recipientCountry.trim().toUpperCase():"";
  const recipientDetails=typeof input.recipientDetails==="string"?input.recipientDetails.trim():"";
  const paymentMethod=typeof input.paymentMethod==="string"?input.paymentMethod:"";
  const purpose=typeof input.purpose==="string"?input.purpose:"";

  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(submissionKey)) {
    return NextResponse.json({error:"A valid request key is required."},{status:400});
  }
  if (!moneyPattern.test(amountText)||new Prisma.Decimal(amountText).isZero()) {
    return NextResponse.json({error:"Enter a positive amount with up to two decimal places."},{status:400});
  }
  if (currency!=="USD") return NextResponse.json({error:"Only USD sending wallets are supported right now."},{status:400});
  if (recipientName.length<2||recipientName.length>120) {
    return NextResponse.json({error:"Recipient name must be between 2 and 120 characters."},{status:400});
  }
  if (!/^\+[1-9]\d{7,14}$/.test(recipientPhone)) {
    return NextResponse.json({error:"Enter the recipient phone in international format."},{status:400});
  }
  if (!/^[A-Z]{2}$/.test(recipientCountry)) {
    return NextResponse.json({error:"Choose a valid recipient country."},{status:400});
  }
  if (recipientDetails.length<3||recipientDetails.length>300) {
    return NextResponse.json({error:"Enter bank or mobile-money details between 3 and 300 characters."},{status:400});
  }
  if (!allowedPaymentMethods.has(paymentMethod)) {
    return NextResponse.json({error:"Choose a supported delivery method."},{status:400});
  }
  if (!allowedPurposes.has(purpose)) {
    return NextResponse.json({error:"Choose a valid transfer purpose."},{status:400});
  }

  const amount=new Prisma.Decimal(amountText);
  const fee=getTransferFee();
  const totalAmount=amount.add(fee);
  if (totalAmount.greaterThan("99999999999999999.99")) {
    return NextResponse.json({error:"Transfer amount exceeds the supported limit."},{status:400});
  }

  const customer=await prisma.user.findUnique({
    where:{id:session.userId},
    select:{id:true,isActive:true,assignedManagerId:true},
  });
  if (!customer?.isActive) return NextResponse.json({error:"Active customer account required."},{status:403});

  const wallet=await prisma.wallet.findUnique({where:{userId:customer.id}});
  if (!wallet) return NextResponse.json({error:"Customer wallet is not available."},{status:409});

  try {
    const result=await prisma.$transaction(async transaction=>{
      await transaction.$queryRaw`SELECT "id" FROM "Wallet" WHERE "id" = ${wallet.id} FOR UPDATE`;
      const existing=await transaction.transfer.findUnique({
        where:{submissionKey},
        include:{assignedManager:{select:{name:true}}},
      });
      if (existing) {
        if (existing.senderId!==customer.id||!existing.amount.equals(amount)||
            existing.recipientName!==recipientName||existing.recipientPhone!==recipientPhone||
            existing.recipientCountry!==recipientCountry||
            existing.recipientDetails!==(recipientDetails||null)||
            existing.paymentMethod!==paymentMethod||existing.purpose!==purpose||
            existing.currency!==currency) {
          throw new Error("SUBMISSION_KEY_CONFLICT");
        }
        return {transfer:existing,duplicate:true};
      }

      const lockedWallet=await transaction.wallet.findUnique({where:{id:wallet.id}});
      if (!lockedWallet) throw new Error("WALLET_NOT_FOUND");
      const available=lockedWallet.balance.sub(lockedWallet.reservedBalance);
      if (available.lessThan(totalAmount)) throw new Error("INSUFFICIENT_FUNDS");

      const managerId=customer.assignedManagerId;
      const rate=await transaction.exchangeRate.findUnique({
        where:{baseCurrency_quoteCurrency:{baseCurrency:"USD",quoteCurrency:"ETB"}},
      });
      if (!rate) throw new Error("EXCHANGE_RATE_NOT_CONFIGURED");

      const reference=`ETR-${Date.now()}-${randomUUID().slice(0,8).toUpperCase()}`;
      const transfer=await transaction.transfer.create({
        data:{
          reference,
          submissionKey,
          senderId:customer.id,
          assignedManagerId:managerId,
          recipientName,
          recipientPhone,
          recipientCountry,
          recipientDetails:recipientDetails||null,
          amount,
          currency,
          fee,
          totalAmount,
          exchangeRate:rate.rate,
          receiveAmount:amount.mul(rate.rate).toDecimalPlaces(2),
          paymentMethod,
          purpose,
        },
        include:{assignedManager:{select:{name:true}}},
      });

      const newReserved=lockedWallet.reservedBalance.add(totalAmount);
      await transaction.wallet.update({
        where:{id:wallet.id},
        data:{reservedBalance:newReserved},
      });
      await transaction.walletTransaction.create({
        data:{
          reference:`HOLD-${reference}`,
          idempotencyKey:`transfer-reserve:${transfer.id}`,
          walletId:wallet.id,
          transferId:transfer.id,
          type:"RESERVATION",
          amount:totalAmount,
          previousBalance:lockedWallet.balance,
          newBalance:lockedWallet.balance,
          previousReservedBalance:lockedWallet.reservedBalance,
          newReservedBalance:newReserved,
          description:`Funds reserved for transfer ${reference}`,
          createdByUserId:customer.id,
        },
      });
      if (managerId) {
        await createNotification(
          transaction,
          managerId,
          "Transfer request awaiting review",
          `${session.name} submitted transfer ${reference} for ${totalAmount.toFixed(2)} USD.`,
          transfer.id,
        );
      }
      await createAuditEntry(
        transaction,
        customer.id,
        "TRANSFER_SUBMITTED",
        "Transfer",
        transfer.id,
        {reference,amount:amount.toFixed(2),fee:fee.toFixed(2),currency},
      );
      return {transfer,duplicate:false};
    });

    return NextResponse.json({
      transfer:serializedTransfer(result.transfer),
      duplicate:result.duplicate,
      message:result.duplicate?"This transfer request was already submitted.":"Transfer request submitted for approval.",
    },{status:result.duplicate?200:201});
  } catch(error) {
    if (error instanceof Error&&error.message==="SUBMISSION_KEY_CONFLICT") {
      return NextResponse.json({error:"This request key has already been used for a different transfer."},{status:409});
    }
    if (error instanceof Error&&error.message==="INSUFFICIENT_FUNDS") {
      return NextResponse.json({error:"Available wallet balance is not enough to cover the transfer and fee."},{status:422});
    }
    if (error instanceof Error&&error.message==="EXCHANGE_RATE_NOT_CONFIGURED") {
      return NextResponse.json({error:"The USD/ETB exchange rate is not configured. Contact support."},{status:503});
    }
    throw error;
  }
}
