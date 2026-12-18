"use client";

import Link from "next/link";
import {useEffect,useState} from "react";
import {ArrowRight,ArrowUpRight,Clock3,Send,Wallet,Bell} from "lucide-react";
import {WalletBalanceCard} from "@/components/WalletBalanceCard";
import {formatWalletCurrency} from "@/lib/format-wallet-money";
import type {WalletSummary} from "@/lib/wallet";

type Transfer={
  id:string;reference:string;recipientName:string;amount:string;fee:string;currency:string;
  status:string;createdAt:string;rejectionReason:string|null;additionalInfoRequest:string|null;
};
type NotificationItem={id:string;title:string;message:string;read:boolean;createdAt:string};

function isTransferList(value:unknown):value is {transfers:Transfer[]} {
  return Boolean(value&&typeof value==="object"&&"transfers" in value&&Array.isArray(value.transfers));
}

export function DashboardHome({initialWallet}:{initialWallet:WalletSummary}) {
  const [wallet,setWallet]=useState(initialWallet);
  const [transfers,setTransfers]=useState<Transfer[]>([]);
  const [notifications,setNotifications]=useState<NotificationItem[]>([]);
  const [error,setError]=useState("");
  const [loading,setLoading]=useState(true);

  useEffect(()=>{
    let active=true;
    async function refresh() {
      try {
        const [transferResponse,walletResponse,notificationResponse]=await Promise.all([
          fetch("/api/transfers",{cache:"no-store"}),
          fetch("/api/wallet",{cache:"no-store"}),
          fetch("/api/notifications",{cache:"no-store"}),
        ]);
        const [transferData,walletData,notificationData]:unknown[]=await Promise.all([
          transferResponse.json(),walletResponse.json(),notificationResponse.json(),
        ]);
        if(!transferResponse.ok)throw new Error(transferData&&typeof transferData==="object"&&"error" in transferData&&typeof transferData.error==="string"?transferData.error:"Unable to load transfer history.");
        if(!isTransferList(transferData))throw new Error("The transfer history response was invalid.");
        if(!walletResponse.ok)throw new Error(walletData&&typeof walletData==="object"&&"error" in walletData&&typeof walletData.error==="string"?walletData.error:"Unable to load wallet.");
        if(!walletData||typeof walletData!=="object"||!("wallet" in walletData))throw new Error("The wallet response was invalid.");
        if(active){
          setTransfers(transferData.transfers);
          setWallet(walletData.wallet as WalletSummary);
          if(notificationResponse.ok&&notificationData&&typeof notificationData==="object"&&"notifications" in notificationData&&Array.isArray(notificationData.notifications))setNotifications(notificationData.notifications as NotificationItem[]);
          setError("");
        }
      } catch(fetchError) {
        if(active)setError(fetchError instanceof Error?fetchError.message:"Unable to load transfer history.");
      } finally {if(active)setLoading(false);}
    }
    void refresh();
    const timer=window.setInterval(refresh,20000);
    return ()=>{active=false;window.clearInterval(timer);};
  },[]);

  const pending=transfers.filter(transfer=>transfer.status==="PENDING"||transfer.status==="INFO_REQUESTED").length;
  const received=wallet.totalReceived;
  const sent=wallet.totalSent;

  async function markNotificationRead(notification:NotificationItem) {
    try {
      const response=await fetch("/api/notifications",{
        method:"PATCH",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({id:notification.id}),
      });
      const data:unknown=await response.json();
      if(!response.ok)throw new Error(data&&typeof data==="object"&&"error" in data&&typeof data.error==="string"?data.error:"Unable to mark notification read.");
      setNotifications(current=>current.map(item=>item.id===notification.id?{...item,read:true}:item));
    } catch(readError) {
      setError(readError instanceof Error?readError.message:"Unable to update notification.");
    }
  }

  return <main className="page dashboard-home"><div className="container">
    <WalletBalanceCard initialWallet={wallet} pendingTransfers={pending}/>
    <div className="heading-row"><div><small>YOUR ACCOUNT</small><h1>Dashboard</h1><p>Your wallet, requests, and recent transfer activity.</p></div><Link className="btn yellow" href="/dashboard/send">Send money <ArrowRight size={18}/></Link></div>
    <div className="metrics">
      <div><span>Total money received <Wallet size={18}/></span><strong>{formatWalletCurrency(received,wallet.currency)}</strong><small>Posted wallet credits</small></div>
      <div><span>Total money sent <Send size={18}/></span><strong>{formatWalletCurrency(sent,wallet.currency)}</strong><small>Completed wallet debits</small></div>
      <div><span>Pending transfers <Clock3 size={18}/></span><strong>{pending}</strong><small>Awaiting review or information</small></div>
      <div><span>Wallet currency <Wallet size={18}/></span><strong>{wallet.currency}</strong><small>Customer wallet</small></div>
    </div>
    <section className="table-panel customer-notification-panel"><div className="table-heading"><div><h2><Bell size={18}/> Notifications</h2><p>Transfer and account updates</p></div></div>{notifications.length===0?<div className="empty-state">You have no notifications.</div>:<div className="admin-notifications">{notifications.slice(0,5).map(notification=><article key={notification.id} className={notification.read?"read":""}><div><strong>{notification.title}</strong><p>{notification.message}</p><small>{new Date(notification.createdAt).toLocaleString()}</small></div>{!notification.read&&<button onClick={()=>void markNotificationRead(notification)}>Mark read</button>}</article>)}</div>}</section>
    {error&&<p className="admin-alert error" role="alert">{error}</p>}
    <div className="table-panel"><div className="table-heading"><div><h2>Recent transfer requests</h2><p>{loading?"Loading requests…":`${transfers.length} request(s)`}</p></div><Link href="/dashboard/transfers">View all <ArrowUpRight size={16}/></Link></div>
      {transfers.length===0&&!loading?<div className="empty-state">You have not submitted any transfer requests.</div>:<div className="table-wrap"><table><thead><tr><th>REFERENCE</th><th>RECIPIENT</th><th>AMOUNT</th><th>STATUS</th><th>SUBMITTED</th><th></th></tr></thead><tbody>{transfers.slice(0,8).map(transfer=><tr key={transfer.id}>
        <td><strong>{transfer.reference}</strong></td><td>{transfer.recipientName}</td><td>{formatWalletCurrency(transfer.amount,transfer.currency)}<br/><small>Fee {formatWalletCurrency(transfer.fee,transfer.currency)}</small></td>
        <td><span className={`status ${transfer.status==="APPROVED"?"success":transfer.status==="REJECTED"?"rejected":"pending"}`}>{transfer.status.replaceAll("_"," ")}</span></td><td>{new Date(transfer.createdAt).toLocaleDateString()}</td>
        <td><Link href={`/dashboard/track?ref=${encodeURIComponent(transfer.reference)}`} aria-label={`Track ${transfer.reference}`}><ArrowUpRight size={17}/></Link></td>
      </tr>)}</tbody></table></div>}
    </div>
  </div></main>;
}
