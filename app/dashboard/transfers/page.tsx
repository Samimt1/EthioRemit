"use client";

import Link from "next/link";
import {useEffect,useState} from "react";
import {ArrowUpRight} from "lucide-react";
import {formatWalletCurrency} from "@/lib/format-wallet-money";

type Transfer={
  id:string;reference:string;recipientName:string;recipientPhone:string;amount:string;fee:string;
  currency:string;paymentMethod:string;status:string;rejectionReason:string|null;
  additionalInfoRequest:string|null;createdAt:string;
};

export default function TransfersPage() {
  const [transfers,setTransfers]=useState<Transfer[]>([]);
  const [error,setError]=useState("");
  const [loading,setLoading]=useState(true);

  useEffect(()=>{
    let active=true;
    async function load() {
      try {
        const response=await fetch("/api/transfers",{cache:"no-store"});
        const data:unknown=await response.json();
        if(!response.ok)throw new Error(data&&typeof data==="object"&&"error" in data&&typeof data.error==="string"?data.error:"Unable to load your transfers.");
        if(!data||typeof data!=="object"||!("transfers" in data)||!Array.isArray(data.transfers))throw new Error("The transfer response was invalid.");
        if(active)setTransfers(data.transfers as Transfer[]);
      } catch(loadError) {
        if(active)setError(loadError instanceof Error?loadError.message:"Unable to load your transfers.");
      } finally {if(active)setLoading(false);}
    }
    void load();
    return ()=>{active=false;};
  },[]);

  return <main className="page"><div className="container">
    <div className="heading-row"><div><small>TRANSFER HISTORY</small><h1>My transfers</h1><p>Review your submitted transfer requests and decision history.</p></div></div>
    {error&&<p className="admin-alert error" role="alert">{error}</p>}
    <div className="table-panel"><div className="table-heading"><div><h2>Transfer requests</h2><p>{loading?"Loading…":`${transfers.length} request(s)`}</p></div></div>
      {transfers.length===0&&!loading?<div className="empty-state">You have not submitted any transfer requests.</div>:<div className="table-wrap"><table>
        <thead><tr><th>REFERENCE</th><th>RECIPIENT</th><th>AMOUNT</th><th>FEE</th><th>STATUS</th><th>DATE</th><th>NOTE / ACTION</th></tr></thead>
        <tbody>{transfers.map(transfer=><tr key={transfer.id}>
          <td><strong>{transfer.reference}</strong></td><td>{transfer.recipientName}<br/>{transfer.recipientPhone}</td>
          <td>{formatWalletCurrency(transfer.amount,transfer.currency)}</td><td>{formatWalletCurrency(transfer.fee,transfer.currency)}</td>
          <td><span className={`status ${transfer.status==="APPROVED"?"success":transfer.status==="REJECTED"?"rejected":"pending"}`}>{transfer.status.replaceAll("_"," ")}</span></td>
          <td>{new Date(transfer.createdAt).toLocaleDateString()}</td>
          <td>{transfer.rejectionReason??transfer.additionalInfoRequest??"—"}<br/><Link href={`/dashboard/track?ref=${encodeURIComponent(transfer.reference)}`}>Track <ArrowUpRight size={14}/></Link></td>
        </tr>)}</tbody>
      </table></div>}
    </div>
  </div></main>;
}
