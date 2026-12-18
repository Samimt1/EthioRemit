"use client";

import Link from "next/link";
import {useEffect,useState} from "react";
import {ArrowDownLeft,ArrowRight,ArrowUpRight,Clock3,WalletCards} from "lucide-react";
import {formatWalletCurrency} from "@/lib/format-wallet-money";
import type {WalletSummary} from "@/lib/wallet";

function isWalletSummary(value:unknown):value is WalletSummary {
  if (!value||typeof value!=="object") return false;
  const summary=value as Record<string,unknown>;
  return typeof summary.balance==="string"&&
    typeof summary.reservedBalance==="string"&&
    typeof summary.availableBalance==="string"&&
    typeof summary.totalReceived==="string"&&
    typeof summary.totalSent==="string"&&
    typeof summary.currency==="string";
}

export function WalletBalanceCard({initialWallet,pendingTransfers}:{initialWallet:WalletSummary;pendingTransfers?:number}) {
  const [wallet,setWallet]=useState(initialWallet);
  const [error,setError]=useState("");

  useEffect(()=>{
    let active=true;
    async function refresh() {
      try {
        const response=await fetch("/api/wallet",{cache:"no-store"});
        const data:unknown=await response.json();
        if (!response.ok) {
          const message=data&&typeof data==="object"&&"error" in data&&typeof data.error==="string"?data.error:"Unable to refresh wallet.";
          throw new Error(message);
        }
        if (!data||typeof data!=="object"||!("wallet" in data)||!isWalletSummary(data.wallet)) {
          throw new Error("The wallet response was invalid.");
        }
        if (active) {
          setWallet(data.wallet);
          setError("");
        }
      } catch (refreshError) {
        if (active) setError(refreshError instanceof Error?refreshError.message:"Unable to refresh wallet.");
      }
    }

    const interval=window.setInterval(refresh,15000);
    window.addEventListener("focus",refresh);
    return ()=>{
      active=false;
      window.clearInterval(interval);
      window.removeEventListener("focus",refresh);
    };
  },[]);

  return <section className="wallet-overview" aria-labelledby="wallet-balance-heading">
    <div className="wallet-overview-top">
      <div>
        <span className="wallet-eyebrow"><WalletCards size={16}/> CUSTOMER WALLET</span>
        <h2 id="wallet-balance-heading">Available wallet balance</h2>
        <strong className="wallet-balance">{formatWalletCurrency(wallet.availableBalance,wallet.currency)}</strong>
      </div>
      <span className="wallet-currency">{wallet.currency} wallet</span>
    </div>
    <div className="wallet-overview-stats">
      <div><span><ArrowDownLeft size={17}/> Total money received</span><strong className="wallet-credit">{formatWalletCurrency(wallet.totalReceived,wallet.currency)}</strong></div>
      <div><span><ArrowUpRight size={17}/> Total money sent</span><strong>{formatWalletCurrency(wallet.totalSent,wallet.currency)}</strong></div>
      {pendingTransfers!==undefined&&<div><span><Clock3 size={17}/> Pending transfers</span><strong>{pendingTransfers}</strong></div>}
      <div><span><WalletCards size={17}/> Wallet currency</span><strong>{wallet.currency}</strong></div>
      <div><span><Clock3 size={17}/> Reserved balance</span><strong>{formatWalletCurrency(wallet.reservedBalance,wallet.currency)}</strong></div>
    </div>
    <div className="wallet-overview-footer">
      <Link href="/dashboard/wallet" className="wallet-transactions-link">View wallet transactions <ArrowRight size={17}/></Link>
      {error&&<span className="wallet-refresh-error" role="status">{error}</span>}
    </div>
  </section>;
}
