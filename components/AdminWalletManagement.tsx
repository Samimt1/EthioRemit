"use client";

import {FormEvent,useEffect,useState} from "react";
import {ArrowDownLeft,LoaderCircle,Search,WalletCards} from "lucide-react";

type CustomerWallet={
  id:string;
  name:string;
  email:string;
  phone:string|null;
  balance:string;
  reservedBalance:string;
  availableBalance:string;
  currency:string;
};

type CreditResult={
  reference:string;
  amount:string;
  newBalance:string;
  availableBalance:string;
  duplicate:boolean;
};

function isCustomerList(value:unknown):value is {customers:CustomerWallet[]} {
  if (!value||typeof value!=="object"||!("customers" in value)||!Array.isArray(value.customers)) return false;
  return value.customers.every(customer=>customer&&typeof customer==="object"&&
    "id" in customer&&typeof customer.id==="string"&&
    "name" in customer&&typeof customer.name==="string"&&
    "email" in customer&&typeof customer.email==="string"&&
    "balance" in customer&&typeof customer.balance==="string"&&
    "reservedBalance" in customer&&typeof customer.reservedBalance==="string"&&
    "availableBalance" in customer&&typeof customer.availableBalance==="string"&&
    "currency" in customer&&typeof customer.currency==="string"&&
    "phone" in customer&&(typeof customer.phone==="string"||customer.phone===null));
}

function isCreditResult(value:unknown):value is CreditResult {
  return Boolean(value&&typeof value==="object"&&
    "reference" in value&&typeof value.reference==="string"&&
    "amount" in value&&typeof value.amount==="string"&&
    "newBalance" in value&&typeof value.newBalance==="string"&&
    "availableBalance" in value&&typeof value.availableBalance==="string"&&
    "duplicate" in value&&typeof value.duplicate==="boolean");
}

function errorMessage(value:unknown,fallback:string) {
  return value&&typeof value==="object"&&"error" in value&&typeof value.error==="string"?value.error:fallback;
}

export function AdminWalletManagement({title="Wallet management"}:{title?:string}) {
  const [customers,setCustomers]=useState<CustomerWallet[]>([]);
  const [search,setSearch]=useState("");
  const [selectedUserId,setSelectedUserId]=useState("");
  const [amount,setAmount]=useState("");
  const [description,setDescription]=useState("");
  const [reference,setReference]=useState("");
  const [loading,setLoading]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");

  async function findCustomers(value:string) {
    setLoading(true);
    setError("");
    setNotice("");
    try {
      const response=await fetch(`/api/admin/wallets?search=${encodeURIComponent(value.trim())}`,{cache:"no-store"});
      const data:unknown=await response.json();
      if (!response.ok) throw new Error(errorMessage(data,"Unable to search customers."));
      if (!isCustomerList(data)) throw new Error("The customer search response was invalid.");
      setCustomers(data.customers);
      setSelectedUserId(current=>data.customers.some(customer=>customer.id===current)?current:"");
    } catch (searchError) {
      setError(searchError instanceof Error?searchError.message:"Unable to search customers.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(()=>{
    void findCustomers("");
    setReference(`CR-${crypto.randomUUID().toUpperCase()}`);
  },[]);

  async function creditWallet(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const response=await fetch("/api/admin/wallets",{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({userId:selectedUserId,amount,description,reference,currency:selectedCustomer?.currency??"USD"}),
      });
      const data:unknown=await response.json();
      if (!response.ok) throw new Error(errorMessage(data,"Unable to credit this wallet."));
      if (!isCreditResult(data)) throw new Error("The wallet credit response was invalid.");

      setCustomers(current=>current.map(customer=>customer.id===selectedUserId?{...customer,balance:data.newBalance,availableBalance:data.availableBalance}:customer));
      setNotice(`${data.duplicate?"Credit already processed":"Wallet credited"}: ${data.amount} ${customers.find(customer=>customer.id===selectedUserId)?.currency??"USD"}. New balance: ${data.newBalance}. Reference: ${data.reference}`);
      setAmount("");
      setDescription("");
      setReference(`CR-${crypto.randomUUID().toUpperCase()}`);
    } catch (creditError) {
      setError(creditError instanceof Error?creditError.message:"Unable to credit this wallet.");
    } finally {
      setBusy(false);
    }
  }

  const selectedCustomer=customers.find(customer=>customer.id===selectedUserId);

  return <main className="page"><div className="container admin-wallet-page">
    <div className="heading-row"><div><small>ADMINISTRATION</small><h1>{title}</h1><p>Search a customer and issue a recorded wallet credit.</p></div></div>
    <section className="wallet-admin-card">
      <div className="wallet-admin-title"><span><WalletCards size={21}/></span><div><h2>Customer wallet credit</h2><p>Credits are recorded in the ledger and applied atomically.</p></div></div>
      <form className="wallet-search-form" onSubmit={event=>{event.preventDefault();void findCustomers(search);}}>
        <label htmlFor="customer-search">Search registered customers</label>
        <div><input id="customer-search" value={search} onChange={event=>setSearch(event.target.value)} placeholder="Name, email, or phone"/><button className="btn black" type="submit" disabled={loading}><Search size={17}/>{loading?"Searching…":"Search"}</button></div>
      </form>
      <form className="wallet-credit-form" onSubmit={creditWallet}>
        <label htmlFor="customer-select">Select customer</label>
        <select id="customer-select" value={selectedUserId} onChange={event=>setSelectedUserId(event.target.value)} required>
          <option value="">Choose a customer</option>
          {customers.map(customer=><option key={customer.id} value={customer.id}>{customer.name} — {customer.email} (available {customer.availableBalance} {customer.currency})</option>)}
        </select>
        {selectedCustomer&&<div className="wallet-selected-customer"><span>{selectedCustomer.name}<small>{selectedCustomer.email}{selectedCustomer.phone?` · ${selectedCustomer.phone}`:""}</small></span><strong>Available {selectedCustomer.currency} {selectedCustomer.availableBalance}</strong></div>}
        <div className="wallet-credit-fields">
            <div><label htmlFor="credit-amount">Credit amount (USD)</label><input id="credit-amount" type="number" min="0.01" step="0.01" max="99999999999999999.99" value={amount} onChange={event=>setAmount(event.target.value)} required/></div>
            <div><label htmlFor="credit-currency">Currency</label><select id="credit-currency" value={selectedCustomer?.currency??"USD"} disabled><option value="USD">USD</option></select></div>
        </div>
          <label htmlFor="credit-reference">Transaction reference</label><input id="credit-reference" maxLength={60} minLength={6} pattern="[A-Za-z0-9][A-Za-z0-9_-]{5,59}" value={reference} onChange={event=>setReference(event.target.value.toUpperCase())} required/>
          <label htmlFor="credit-description">Transaction description (optional)</label><input id="credit-description" maxLength={200} value={description} onChange={event=>setDescription(event.target.value)} placeholder="e.g. Initial wallet funding"/>
        {error&&<p className="wallet-form-error" role="alert">{error}</p>}
        {notice&&<p className="wallet-form-success" role="status"><ArrowDownLeft size={17}/>{notice}</p>}
        <button className="btn yellow wallet-credit-button" type="submit" disabled={busy||!selectedUserId}>{busy&&<LoaderCircle className="wallet-spinner" size={17}/>}Confirm and credit wallet</button>
      </form>
    </section>
  </div></main>;
}
