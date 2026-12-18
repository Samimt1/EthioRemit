"use client";

import {FormEvent,Suspense,useEffect,useState} from "react";
import {useSearchParams} from "next/navigation";
import Link from "next/link";
import {ArrowRight,CheckCircle2,Clock3,Hourglass,Search,XCircle} from "lucide-react";
import {formatWalletCurrency} from "@/lib/format-wallet-money";

type Transfer={
  id:string;reference:string;recipientName:string;recipientPhone:string;recipientCountry:string;
  recipientDetails:string|null;amount:string;fee:string;currency:string;receiveAmount:string;
  paymentMethod:string;purpose:string;status:string;rejectionReason:string|null;
  additionalInfoRequest:string|null;createdAt:string;
};

function messageFrom(data:unknown,fallback:string) {
  return data&&typeof data==="object"&&"error" in data&&typeof data.error==="string"?data.error:fallback;
}

function Tracking() {
  const params=useSearchParams();
  const [query,setQuery]=useState(params.get("ref")??"");
  const [reference,setReference]=useState(params.get("ref")??"");
  const [transfers,setTransfers]=useState<Transfer[]>([]);
  const [response,setResponse]=useState("");
  const [error,setError]=useState("");
  const [loading,setLoading]=useState(false);
  const [busy,setBusy]=useState(false);

  useEffect(()=>{
    let active=true;
    async function load() {
      if(!reference.trim()){setTransfers([]);return;}
      setLoading(true);setError("");
      try {
        const result=await fetch("/api/transfers",{cache:"no-store"});
        const data:unknown=await result.json();
        if(!result.ok)throw new Error(messageFrom(data,"Unable to look up this transfer."));
        if(!data||typeof data!=="object"||!("transfers" in data)||!Array.isArray(data.transfers))throw new Error("The transfer response was invalid.");
        if(active)setTransfers(data.transfers as Transfer[]);
      } catch(loadError) {
        if(active)setError(loadError instanceof Error?loadError.message:"Unable to look up this transfer.");
      } finally {if(active)setLoading(false);}
    }
    void load();
    return ()=>{active=false;};
  },[reference]);

  const found=transfers.find(transfer=>transfer.reference.toLowerCase()===reference.trim().toLowerCase());
  const approved=found?.status==="APPROVED";
  const rejected=found?.status==="REJECTED";

  async function sendInformation(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(!found)return;
    setBusy(true);setError("");
    try {
      const result=await fetch(`/api/transfers/${encodeURIComponent(found.id)}`,{
        method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({response}),
      });
      const data:unknown=await result.json();
      if(!result.ok)throw new Error(messageFrom(data,"Unable to send the requested information."));
      setResponse("");setReference(found.reference);
      setError("");
      const refreshed=await fetch("/api/transfers",{cache:"no-store"});
      const refreshedData:unknown=await refreshed.json();
      if(refreshed.ok&&refreshedData&&typeof refreshedData==="object"&&"transfers" in refreshedData&&Array.isArray(refreshedData.transfers))setTransfers(refreshedData.transfers as Transfer[]);
    } catch(sendError) {
      setError(sendError instanceof Error?sendError.message:"Unable to send the requested information.");
    } finally {setBusy(false);}
  }

  return <main className="page"><div className="container narrow">
    <div className="page-title"><small>TRANSFER TRACKING</small><h1>Track your transfer</h1><p>Enter a transfer reference to view its latest database status.</p></div>
    <div className="panel"><label htmlFor="reference">Transfer reference number</label><form className="search-form" onSubmit={event=>{event.preventDefault();setReference(query.trim());}}><input id="reference" value={query} onChange={event=>setQuery(event.target.value)} placeholder="ETR-…"/><button className="btn black" type="submit"><Search size={17}/> Track</button></form></div>
    {error&&<p className="admin-alert error" role="alert">{error}</p>}
    {loading&&<p className="panel result">Looking up your transfer…</p>}
    {reference&&!loading&&(found?<div className="panel result">
      <div className="result-top"><span>{rejected?<XCircle/>:approved?<CheckCircle2/>:<Hourglass/>}</span><div><small>TRANSFER REQUEST</small><h2>{found.reference}</h2></div><b className={`status ${approved?"success":rejected?"rejected":"pending"}`}>{found.status.replaceAll("_"," ")}</b></div>
      <div className="detail-grid">{[["Recipient",found.recipientName],["Recipient phone",found.recipientPhone],["Amount sent",formatWalletCurrency(found.amount,found.currency)],["Transfer fee",formatWalletCurrency(found.fee,found.currency)],["Amount estimated",formatWalletCurrency(found.receiveAmount,"ETB")],["Delivery method",found.paymentMethod.replaceAll("_"," ")],["Destination",found.recipientCountry],["Submitted",new Date(found.createdAt).toLocaleString()]].map(([label,value])=><div key={label}><small>{label}</small><strong>{value}</strong></div>)}</div>
      <div className="timeline"><div><CheckCircle2/> Request submitted; funds reserved</div><div>{found.status==="PENDING"?<Clock3/>:found.status==="INFO_REQUESTED"?<Hourglass/>:<CheckCircle2/>}{found.status==="PENDING"?"Waiting for assigned manager review":found.status==="INFO_REQUESTED"?"Additional information requested":approved?"Approved; funds remain reserved pending external payment confirmation":"Rejected; reserved funds released"}</div>
        {found.rejectionReason&&<div className="decision-message">Rejection reason: {found.rejectionReason}</div>}
        {found.additionalInfoRequest&&<div className="decision-message">Information requested: {found.additionalInfoRequest}</div>}
      </div>
      {found.status==="INFO_REQUESTED"&&<form className="form customer-info-form" onSubmit={sendInformation}><label htmlFor="customer-response">Your response to the manager</label><textarea id="customer-response" minLength={3} maxLength={1000} required value={response} onChange={event=>setResponse(event.target.value)}/><button className="btn black" disabled={busy}>{busy?"Sending…":"Send information"} <ArrowRight size={17}/></button></form>}
      <Link href="/dashboard/transfers" className="btn black">View transfer history <ArrowRight size={18}/></Link>
      <p className="customer-note"><Clock3 size={15}/> Approval is not a payout confirmation. This system does not currently deliver funds.</p>
    </div>:<div className="panel notfound"><Search/><h3>No matching transfer</h3><p>Check that the reference belongs to your account and try again.</p></div>)}
  </div></main>;
}

export default function TrackPage() {
  return <Suspense fallback={<main className="page"><div className="container">Loading tracking…</div></main>}><Tracking/></Suspense>;
}
