"use client";

import {ArrowDownLeft,ArrowUpRight} from "lucide-react";
import {WalletBalanceCard} from "@/components/WalletBalanceCard";
import {formatWalletCurrency} from "@/lib/format-wallet-money";
import type {WalletSummary} from "@/lib/wallet";

export type WalletTransactionView = {
  reference:string;
  date:string;
  description:string;
  type:"CREDIT"|"DEBIT"|"RESERVATION"|"RELEASE";
  amount:string;
  previousBalance:string;
  newBalance:string;
  status:string;
};

export function WalletTransactions({wallet,transactions}:{wallet:WalletSummary;transactions:WalletTransactionView[]}) {
  return <main className="page">
    <div className="container">
      <div className="wallet-page-heading"><div><small>YOUR ACCOUNT</small><h1>My wallet</h1><p>Review your balance and every wallet transaction.</p></div></div>
      <WalletBalanceCard initialWallet={wallet}/>
      <section className="table-panel wallet-history" aria-labelledby="wallet-history-heading">
        <div className="table-heading"><div><h2 id="wallet-history-heading">Wallet transactions</h2><p>{transactions.length} transaction(s)</p></div></div>
        {transactions.length===0?<p className="wallet-empty">No wallet transactions yet. New credits will appear here.</p>:
          <div className="table-wrap"><table>
            <thead><tr><th>REFERENCE</th><th>DATE</th><th>TYPE</th><th>DESCRIPTION</th><th>CREDIT</th><th>DEBIT / HOLD</th><th>PREVIOUS BALANCE</th><th>NEW BALANCE</th><th>STATUS</th></tr></thead>
            <tbody>{transactions.map(transaction=>{
              const isCredit=transaction.type==="CREDIT";
              return <tr key={transaction.reference}>
                <td><strong>{transaction.reference}</strong></td>
                <td>{new Date(transaction.date).toLocaleString("en-US",{dateStyle:"medium",timeStyle:"short"})}</td>
                <td>{transaction.type}</td>
                <td>{transaction.description}</td>
                <td className={isCredit?"wallet-credit":""}>{isCredit&&<ArrowDownLeft size={14}/>} {isCredit?formatWalletCurrency(transaction.amount,wallet.currency):"—"}</td>
                <td className={!isCredit?"wallet-debit":""}>{!isCredit&&<ArrowUpRight size={14}/>} {!isCredit?formatWalletCurrency(transaction.amount,wallet.currency):"—"}</td>
                <td>{formatWalletCurrency(transaction.previousBalance,wallet.currency)}</td>
                <td>{formatWalletCurrency(transaction.newBalance,wallet.currency)}</td>
                <td><span className={`status ${transaction.status==="COMPLETED"?"success":transaction.status==="FAILED"||transaction.status==="REVERSED"?"rejected":"pending"}`}>{transaction.status}</span></td>
              </tr>;
            })}</tbody>
          </table></div>}
      </section>
    </div>
  </main>;
}
