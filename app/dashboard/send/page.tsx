"use client";

import {FormEvent,useEffect,useRef,useState} from "react";
import {useRouter} from "next/navigation";
import Link from "next/link";
import {ArrowRight,ShieldCheck} from "lucide-react";
import {formatWalletCurrency} from "@/lib/format-wallet-money";

type TransferQuote={fee:string;exchangeRate:string|null};
type ApiTransfer={reference:string};

function messageFrom(data:unknown,fallback:string) {
  return data&&typeof data==="object"&&"error" in data&&typeof data.error==="string"?data.error:fallback;
}

export default function SendMoneyPage() {
  const router=useRouter();
  const key=useRef("");
  const [amount,setAmount]=useState("");
  const [recipientName,setRecipientName]=useState("");
  const [recipientPhone,setRecipientPhone]=useState("");
  const [recipientCountry,setRecipientCountry]=useState("ET");
  const [recipientDetails,setRecipientDetails]=useState("");
  const [paymentMethod,setPaymentMethod]=useState("BANK_DEPOSIT");
  const [purpose,setPurpose]=useState("FAMILY_SUPPORT");
  const [quote,setQuote]=useState<TransferQuote|null>(null);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);

  useEffect(()=>{
    let active=true;
    async function loadQuote() {
      try {
        const response=await fetch("/api/transfers",{cache:"no-store"});
        const data:unknown=await response.json();
        if(!response.ok)throw new Error(messageFrom(data,"Unable to load current transfer pricing."));
        if(data&&typeof data==="object"&&"quote" in data&&data.quote&&typeof data.quote==="object") {
          const value=data.quote as Record<string,unknown>;
          if(typeof value.fee==="string"&&(typeof value.exchangeRate==="string"||value.exchangeRate===null)&&active)setQuote({fee:value.fee,exchangeRate:value.exchangeRate});
        }
      } catch(loadError) {
        if(active)setError(loadError instanceof Error?loadError.message:"Unable to load current pricing.");
      }
    }
    void loadQuote();
    return ()=>{active=false;};
  },[]);

  const amountValue=Number(amount);
  const fee=Number(quote?.fee??0);
  const exchangeRate=Number(quote?.exchangeRate??0);

  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();setError("");setBusy(true);
    if(!key.current)key.current=crypto.randomUUID();
    try {
      const response=await fetch("/api/transfers",{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({
          submissionKey:key.current,amount,recipientName,recipientPhone,recipientCountry,
          recipientDetails,paymentMethod,purpose,currency:"USD",
        }),
      });
      const data:unknown=await response.json();
      if(!response.ok)throw new Error(messageFrom(data,"Unable to submit transfer request."));
      if(!data||typeof data!=="object"||!("transfer" in data)||!data.transfer||typeof data.transfer!=="object"||!("reference" in data.transfer)||typeof data.transfer.reference!=="string") {
        throw new Error("The transfer response was invalid.");
      }
      const transfer=data.transfer as ApiTransfer;
      key.current="";
      router.push(`/dashboard/track?ref=${encodeURIComponent(transfer.reference)}`);
      router.refresh();
    } catch(submitError) {
      setError(submitError instanceof Error?submitError.message:"Unable to submit transfer request.");
    } finally {setBusy(false);}
  }

  return <main className="page"><div className="container narrow">
    <div className="page-title"><small>SEND MONEY</small><h1>Create a transfer request</h1><p>Enter the recipient details. The amount and fee are reserved for approval; no payout is initiated.</p></div>
    <div className="panel"><h2>Transfer details</h2><p>Requests are assigned to your manager and must be approved before any external payment.</p>
      <form onSubmit={submit} className="form">
        <label htmlFor="amount">Amount to send (USD)</label><input id="amount" required type="number" min="0.01" step="0.01" max="99999999999999999.99" value={amount} onChange={event=>setAmount(event.target.value)}/>
        <label htmlFor="recipient-name">Recipient full name</label><input id="recipient-name" required minLength={2} maxLength={120} value={recipientName} onChange={event=>setRecipientName(event.target.value)}/>
        <label htmlFor="recipient-phone">Recipient phone (international format)</label><input id="recipient-phone" required type="tel" placeholder="+251912345678" pattern="\\+[1-9][0-9]{7,14}" value={recipientPhone} onChange={event=>setRecipientPhone(event.target.value)}/>
        <label htmlFor="recipient-country">Recipient country</label><select id="recipient-country" value={recipientCountry} onChange={event=>setRecipientCountry(event.target.value)}><option value="ET">Ethiopia</option><option value="KE">Kenya</option><option value="UG">Uganda</option><option value="DJ">Djibouti</option><option value="US">United States</option><option value="GB">United Kingdom</option></select>
        <label htmlFor="recipient-details">Recipient bank or mobile money details</label><textarea id="recipient-details" required minLength={3} maxLength={300} value={recipientDetails} onChange={event=>setRecipientDetails(event.target.value)} placeholder="Bank name and account, or mobile wallet details"/>
        <label htmlFor="payment-method">Delivery method</label><select id="payment-method" value={paymentMethod} onChange={event=>setPaymentMethod(event.target.value)}><option value="BANK_DEPOSIT">Bank deposit</option><option value="MOBILE_WALLET">Mobile wallet</option><option value="CASH_PICKUP">Cash pickup</option></select>
        <label htmlFor="purpose">Transfer purpose</label><select id="purpose" value={purpose} onChange={event=>setPurpose(event.target.value)}><option value="FAMILY_SUPPORT">Family support</option><option value="EDUCATION">Education</option><option value="MEDICAL">Medical</option><option value="BUSINESS">Business</option><option value="OTHER">Other</option></select>
        <div className="quote"><div><span>Transfer fee</span><b>{formatWalletCurrency(String(Number.isFinite(fee)?fee:0),"USD")}</b></div><div><span>Exchange rate (when available)</span><b>{quote?.exchangeRate?`1 USD = ${quote.exchangeRate} ETB`:"Not configured"}</b></div><div><span>Recipient estimate (ETB)</span><b>{formatWalletCurrency(String((Number.isFinite(amountValue)?amountValue:0)*exchangeRate),"ETB")}</b></div><div><span>Total reserved</span><b>{formatWalletCurrency(String((Number.isFinite(amountValue)?amountValue:0)+(Number.isFinite(fee)?fee:0)),"USD")}</b></div></div>
        {error&&<p className="error" role="alert">{error}{error.includes("Verify your phone")&&<> <Link href="/dashboard/profile">Verify your phone</Link></>}</p>}
        <button type="submit" className="btn black full" disabled={busy||!quote?.exchangeRate}>{busy?"Submitting…":"Submit for manager approval"} <ArrowRight size={18}/></button>
        <small className="disclaimer"><ShieldCheck size={15}/> Funds are reserved, not paid. Approval does not mean delivery has occurred.</small>
      </form>
    </div>
  </div></main>;
}
