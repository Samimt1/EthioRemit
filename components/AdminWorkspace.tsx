"use client";

import {FormEvent,useCallback,useEffect,useState} from "react";
import {CheckCircle2,Search,ShieldCheck,Users,WalletCards} from "lucide-react";

type Kind="overview"|"users"|"admins"|"transfers"|"approved"|"rejected"|"transactions"|"reports"|"notifications"|"exchange-rates"|"settings";
type JsonRecord=Record<string,unknown>;
type UserRow={id:string;name:string;email:string;phone:string|null;country:string;isActive:boolean;phoneVerified:boolean;createdAt:string;assignedManager:{id:string;name:string;role:string}|null;wallet:{balance:string;reservedBalance:string;availableBalance:string;currency:string}|null};
type AdminRow={id:string;name:string;email:string;phone:string|null;role:string;isActive:boolean;region:string|null;assignedCustomers:number;assignedTransfers:number};
type TransferRow={id:string;reference:string;customer:{id:string;name:string;email:string;phone:string|null};recipientName:string;recipientPhone:string;recipientCountry:string;amount:string;currency:string;fee:string;totalAmount:string;status:string;assignedAdmin:string;createdAt:string;rejectionReason:string|null;additionalInfoRequest:string|null;customerResponse:string|null};
type TransactionRow={id:string;reference:string;type:string;status:string;customer:{name:string;email:string};amount:string;currency:string;previousBalance:string;newBalance:string;description:string;createdBy:string;createdAt:string};
type Notice={id:string;title:string;message:string;read:boolean;createdAt:string};
type Stats=Record<string,string|number>;

const headings:Record<Kind,{eyebrow:string;title:string;description:string}>={
  overview:{eyebrow:"ADMINISTRATION",title:"Dashboard overview",description:"A live view of registered customers, wallets, transfer requests, and recent activity."},
  users:{eyebrow:"CUSTOMERS",title:"Manage users",description:"Search registered customers, inspect wallet activity, and manage account status."},
  admins:{eyebrow:"ACCESS CONTROL",title:"Manage administrators",description:"Create staff accounts and manage roles, assignments, and active access."},
  transfers:{eyebrow:"TRANSFER QUEUE",title:"Money transfer requests",description:"Review pending requests assigned to you and record an approval decision."},
  approved:{eyebrow:"TRANSFER QUEUE",title:"Approved transfers",description:"Approved requests remain reserved until an external payment confirmation is available."},
  rejected:{eyebrow:"TRANSFER QUEUE",title:"Rejected transfers",description:"Rejected requests and the reasons sent to customers."},
  transactions:{eyebrow:"WALLET LEDGER",title:"Transaction history",description:"Append-only wallet ledger for credits, transfers, reservations, and releases."},
  reports:{eyebrow:"ANALYTICS",title:"Reports & analytics",description:"Current account, wallet, and transfer metrics from the database."},
  notifications:{eyebrow:"ACTIVITY",title:"Notifications",description:"Administrative notifications and transfer updates for your account."},
  "exchange-rates":{eyebrow:"TRANSFER CONFIGURATION",title:"Exchange rates",description:"Manage the USD to ETB quote used when new transfer requests are created."},
  settings:{eyebrow:"CONFIGURATION",title:"System settings",description:"Review active system configuration and integrations."},
};

function objectValue(value:unknown):JsonRecord{return value&&typeof value==="object"?value as JsonRecord:{};}
function text(value:unknown,fallback="—"){return typeof value==="string"&&value?value:fallback;}
function numberText(value:unknown){return typeof value==="number"||typeof value==="string"?String(value):"0";}
function dateText(value:string){return new Date(value).toLocaleString();}
function statusClass(status:string){return status==="APPROVED"?"success":status==="REJECTED"?"rejected":"pending";}

export function AdminWorkspace({kind}:{kind:Kind}) {
  const heading=headings[kind];
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const [search,setSearch]=useState("");
  const [users,setUsers]=useState<UserRow[]>([]);
  const [admins,setAdmins]=useState<AdminRow[]>([]);
  const [transfers,setTransfers]=useState<TransferRow[]>([]);
  const [transactions,setTransactions]=useState<TransactionRow[]>([]);
  const [notifications,setNotifications]=useState<Notice[]>([]);
  const [expandedUser,setExpandedUser]=useState<JsonRecord|null>(null);
  const [expandedTransfer,setExpandedTransfer]=useState<JsonRecord|null>(null);
  const [stats,setStats]=useState<Stats>({});
  const [other,setOther]=useState<JsonRecord>({});
  const [notes,setNotes]=useState<Record<string,string>>({});

  const api=useCallback(async(path:string,options?:RequestInit)=>{
    const headers=new Headers(options?.headers);
    headers.set("Content-Type","application/json");
    const response=await fetch(path,{cache:"no-store",...options,headers});
    const data:unknown=await response.json();
    const result=objectValue(data);
    if(!response.ok)throw new Error(text(result.error,"The request failed."));
    return result;
  },[]);

  const load=useCallback(async(searchTerm="")=>{
    setLoading(true);setError("");
    try {
      if(kind==="overview"||kind==="reports") {
        const result=await api("/api/admin/reports");
        setStats(objectValue(result.stats) as Stats);
        setOther(result);
      } else if(kind==="users") {
        const result=await api(`/api/admin/users?search=${encodeURIComponent(searchTerm)}`);
        setUsers(Array.isArray(result.users)?result.users as UserRow[]:[]);
      } else if(kind==="admins") {
        const result=await api("/api/admin/admins");
        setAdmins(Array.isArray(result.admins)?result.admins as AdminRow[]:[]);
      } else if(["transfers","approved","rejected"].includes(kind)) {
        const status=kind==="approved"?"APPROVED":kind==="rejected"?"REJECTED":"PENDING";
        const result=await api(`/api/admin/transfers?status=${status}&search=${encodeURIComponent(searchTerm)}`);
        setTransfers(Array.isArray(result.transfers)?result.transfers as TransferRow[]:[]);
      } else if(kind==="transactions") {
        const result=await api(`/api/admin/transactions?search=${encodeURIComponent(searchTerm)}`);
        setTransactions(Array.isArray(result.transactions)?result.transactions as TransactionRow[]:[]);
      } else if(kind==="notifications") {
        const result=await api("/api/notifications");
        setNotifications(Array.isArray(result.notifications)?result.notifications as Notice[]:[]);
      } else if(kind==="exchange-rates") {
        const result=await api("/api/admin/exchange-rates");
        setOther(result);
      } else {
        setOther(await api("/api/admin/settings"));
      }
    } catch(loadError) {
      setError(loadError instanceof Error?loadError.message:"Unable to load this page.");
    } finally {setLoading(false);}
  },[api,kind]);

  useEffect(()=>{void load("");},[load]);

  async function submitSearch(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await load(search);
  }

  async function changeUser(user:UserRow,change:JsonRecord) {
    try {
      const result=await api(`/api/admin/users/${encodeURIComponent(user.id)}`,{method:"PATCH",body:JSON.stringify(change)});
      const updated=objectValue(result.user);
      setUsers(rows=>rows.map(row=>row.id===user.id?{...row,isActive:typeof updated.isActive==="boolean"?updated.isActive:row.isActive,phoneVerified:typeof updated.phoneVerified==="boolean"?updated.phoneVerified:row.phoneVerified}:row));
      setNotice("Customer record updated.");
      if(expandedUser?.id===user.id) await showUser(user.id);
    } catch(actionError){setError(actionError instanceof Error?actionError.message:"Unable to update customer.");}
  }

  async function showUser(id:string) {
    try {
      const result=await api(`/api/admin/users/${encodeURIComponent(id)}`);
      setExpandedUser(objectValue(result.user));
    } catch(actionError){setError(actionError instanceof Error?actionError.message:"Unable to load customer details.");}
  }

  async function showTransfer(id:string) {
    try {
      const result=await api(`/api/admin/transfers/${encodeURIComponent(id)}`);
      setExpandedTransfer(objectValue(result.transfer));
    } catch(actionError){setError(actionError instanceof Error?actionError.message:"Unable to load transfer details.");}
  }

  async function decide(transfer:TransferRow,action:"APPROVED"|"REJECTED"|"INFO_REQUESTED") {
    const reason=notes[transfer.id]?.trim()??"";
    if((action==="REJECTED"||action==="INFO_REQUESTED")&&reason.length<3){setError(action==="REJECTED"?"A rejection reason is required.":"Enter the information requested from the customer.");return;}
    setBusy(true);setError("");setNotice("");
    try {
      await api(`/api/admin/transfers/${encodeURIComponent(transfer.id)}`,{method:"POST",body:JSON.stringify({action,reason})});
      setNotice(action==="APPROVED"?"Transfer approved; funds remain reserved pending external payment.":action==="REJECTED"?"Transfer rejected and reserved funds released.":"Information request sent to the customer.");
      await load(search);
    } catch(actionError){setError(actionError instanceof Error?actionError.message:"Unable to record the transfer decision.");}
    finally{setBusy(false);}
  }

  async function markRead(notification:Notice) {
    try {
      await api("/api/notifications",{method:"PATCH",body:JSON.stringify({id:notification.id})});
      setNotifications(rows=>rows.map(row=>row.id===notification.id?{...row,read:true}:row));
    } catch(actionError){setError(actionError instanceof Error?actionError.message:"Unable to update notification.");}
  }

  async function createAdmin(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();setBusy(true);setError("");setNotice("");
    const target=event.currentTarget;
    const form=new FormData(target);
    const payload=Object.fromEntries(form.entries());
    try {
      await api("/api/admin/admins",{method:"POST",body:JSON.stringify(payload)});
      target.reset();
      setNotice("Administrator account created.");
      await load("");
    } catch(actionError){setError(actionError instanceof Error?actionError.message:"Unable to create administrator.");}
    finally{setBusy(false);}
  }

  async function updateAdmin(admin:AdminRow,change:JsonRecord) {
    try {
      await api(`/api/admin/admins/${encodeURIComponent(admin.id)}`,{method:"PATCH",body:JSON.stringify(change)});
      setNotice("Administrator access updated.");
      await load("");
    } catch(actionError){setError(actionError instanceof Error?actionError.message:"Unable to update administrator.");}
  }

  async function saveRate(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();setBusy(true);setError("");setNotice("");
    const form=new FormData(event.currentTarget);
    try {
      await api("/api/admin/exchange-rates",{method:"POST",body:JSON.stringify({rate:form.get("rate")})});
      setNotice("USD/ETB exchange rate updated.");
      await load("");
    } catch(actionError){setError(actionError instanceof Error?actionError.message:"Unable to update exchange rate.");}
    finally{setBusy(false);}
  }

  const keyMetrics=[
    ["Registered customers","totalUsers"],["Administrators","totalAdmins"],["Wallet balance (USD)","totalWalletBalance"],
    ["Available balance (USD)","totalAvailableBalance"],["Total money added (USD)","totalMoneyAdded"],
    ["Transfer requests","totalTransfers"],["Pending requests","pendingTransfers"],["Approved","approvedTransfers"],
    ["Rejected","rejectedTransfers"],["Wallet transactions","totalTransactions"],
  ] as const;

  return <main className="page admin-workspace"><div className="container">
    <div className="heading-row"><div><small>{heading.eyebrow}</small><h1>{heading.title}</h1><p>{heading.description}</p></div></div>
    {error&&<p className="admin-alert error" role="alert">{error}</p>}
    {notice&&<p className="admin-alert success" role="status">{notice}</p>}
    {(kind==="users"||kind==="transactions"||kind==="transfers")&&<form className="admin-search" onSubmit={submitSearch}>
      <input value={search} onChange={event=>setSearch(event.target.value)} placeholder={kind==="users"?"Search name, email, or phone":kind==="transactions"?"Search customer, reference, or description":"Search customer, recipient, or reference"}/>
      <button className="btn black" type="submit"><Search size={16}/>Search</button>
    </form>}
    {loading?<div className="admin-loading">Loading database records…</div>:null}

    {(kind==="overview"||kind==="reports")&&!loading&&<>
      <div className="metrics admin-metrics">{keyMetrics.map(([label,key])=><div key={key}><span>{label}{key.includes("Wallet")?<WalletCards size={17}/>:<Users size={17}/>}</span><strong>{numberText(stats[key])}</strong></div>)}</div>
      {kind==="overview"&&<div className="admin-report-grid">
        <section className="table-panel"><div className="table-heading"><div><h2>Recent transfer requests</h2><p>Latest activity from customer accounts</p></div></div><div className="table-wrap"><table><thead><tr><th>REFERENCE</th><th>CUSTOMER</th><th>AMOUNT</th><th>STATUS</th><th>DATE</th></tr></thead><tbody>{(Array.isArray(other.recentTransfers)?other.recentTransfers:[]).map((value,index)=>{const row=objectValue(value);return <tr key={text(row.id,String(index))}><td><strong>{text(row.reference)}</strong></td><td>{text(row.customer)}</td><td>{text(row.amount)} {text(row.currency)}</td><td><span className={`status ${statusClass(text(row.status))}`}>{text(row.status)}</span></td><td>{typeof row.createdAt==="string"?dateText(row.createdAt):"—"}</td></tr>;})}</tbody></table></div></section>
        <section className="table-panel"><div className="table-heading"><div><h2>Recent administrative activity</h2><p>Audited administrative and customer actions</p></div></div><div className="admin-activity-list">{(Array.isArray(other.recentActivity)?other.recentActivity:[]).map((value,index)=>{const row=objectValue(value);return <div key={text(row.id,String(index))}><ShieldCheck size={17}/><span><strong>{text(row.action)}</strong><small>{text(row.actor)} · {text(row.entityType)} · {typeof row.createdAt==="string"?dateText(row.createdAt):""}</small></span></div>;})}</div></section>
      </div>}
      {kind==="reports"&&<div className="table-panel"><div className="table-heading"><div><h2>Transfer activity</h2><p>Latest customer submissions and assigned managers</p></div></div><div className="table-wrap"><table><thead><tr><th>REFERENCE</th><th>CUSTOMER</th><th>ASSIGNED MANAGER</th><th>AMOUNT</th><th>STATUS</th></tr></thead><tbody>{(Array.isArray(other.recentTransfers)?other.recentTransfers:[]).map((value,index)=>{const row=objectValue(value);return <tr key={text(row.id,String(index))}><td><strong>{text(row.reference)}</strong></td><td>{text(row.customer)}</td><td>{text(row.assignedManager)}</td><td>{text(row.amount)} {text(row.currency)}</td><td>{text(row.status)}</td></tr>;})}</tbody></table></div></div>}
    </>}

    {kind==="users"&&!loading&&<section className="table-panel"><div className="table-heading"><div><h2>Registered customers</h2><p>{users.length} customer record(s)</p></div></div><div className="table-wrap"><table><thead><tr><th>CUSTOMER</th><th>PHONE</th><th>WALLET</th><th>MANAGER</th><th>ACCOUNT</th><th>PHONE</th><th>ACTIONS</th></tr></thead><tbody>{users.map(user=><tr key={user.id}>
      <td><strong>{user.name}</strong><br/>{user.email}<br/><small>Joined {dateText(user.createdAt)}</small></td><td>{user.phone??"—"}</td>
      <td>{user.wallet?`${user.wallet.currency} ${user.wallet.balance} (available ${user.wallet.availableBalance})`:"No wallet"}</td><td>{user.assignedManager?.name??"Unassigned"}</td>
      <td><span className={`status ${user.isActive?"success":"rejected"}`}>{user.isActive?"Active":"Suspended"}</span></td><td>{user.phoneVerified?"Verified":"Unverified"}</td>
      <td className="admin-actions"><button onClick={()=>void showUser(user.id)}>Details</button><button onClick={()=>void changeUser(user,{isActive:!user.isActive})}>{user.isActive?"Suspend":"Activate"}</button><button onClick={()=>void changeUser(user,{phoneVerified:!user.phoneVerified})}>{user.phoneVerified?"Unverify":"Verify phone"}</button></td>
    </tr>)}</tbody></table></div>
    {expandedUser&&<div className="admin-user-detail"><button className="admin-detail-close" onClick={()=>setExpandedUser(null)}>Close</button><h2>{text(expandedUser.name)} — customer profile</h2><p>{text(expandedUser.email)} · {text(expandedUser.phone)} · {text(expandedUser.country)}</p><p>Assigned manager: {text(objectValue(expandedUser.assignedManager).name,"Unassigned")}</p><h3>Recent transfers</h3><div className="table-wrap"><table><thead><tr><th>REFERENCE</th><th>STATUS</th><th>AMOUNT</th><th>DATE</th></tr></thead><tbody>{(Array.isArray(expandedUser.transfers)?expandedUser.transfers:[]).map((value,index)=>{const row=objectValue(value);return <tr key={text(row.id,String(index))}><td>{text(row.reference)}</td><td>{text(row.status)}</td><td>{text(row.amount)} {text(row.currency)}</td><td>{typeof row.createdAt==="string"?dateText(row.createdAt):"—"}</td></tr>;})}</tbody></table></div><h3>Recent wallet ledger</h3><div className="table-wrap"><table><thead><tr><th>REFERENCE</th><th>TYPE</th><th>AMOUNT</th><th>DESCRIPTION</th><th>DATE</th></tr></thead><tbody>{(Array.isArray(objectValue(expandedUser.wallet).transactions)?objectValue(expandedUser.wallet).transactions as unknown[]:[]).slice(0,20).map((value,index)=>{const row=objectValue(value);return <tr key={text(row.reference,String(index))}><td>{text(row.reference)}</td><td>{text(row.type)}</td><td>{text(row.amount)}</td><td>{text(row.description)}</td><td>{typeof row.createdAt==="string"?dateText(row.createdAt):"—"}</td></tr>;})}</tbody></table></div></div>}
    </section>}

    {kind==="admins"&&!loading&&<>
      <form className="panel admin-create-form" onSubmit={createAdmin}><h2>Create administrator</h2><div className="admin-form-grid"><label>Full name<input name="name" required minLength={2} maxLength={100}/></label><label>Email<input name="email" type="email" required/></label><label>Phone<input name="phone" type="tel"/></label><label>Role<select name="role" defaultValue="MANAGER"><option value="ADMIN">ADMIN</option><option value="MANAGER">MANAGER</option><option value="CUSTOMER_SUPPORT">CUSTOMER_SUPPORT</option><option value="SUPER_ADMIN">SUPER_ADMIN</option></select></label><label>Branch or region<input name="region" maxLength={100}/></label><label>Temporary password<input name="password" type="password" required minLength={12} autoComplete="new-password"/></label></div><button className="btn black" disabled={busy}>Create staff account</button></form>
      <section className="table-panel"><div className="table-heading"><div><h2>Administrator accounts</h2><p>{admins.length} staff account(s)</p></div></div><div className="table-wrap"><table><thead><tr><th>ADMINISTRATOR</th><th>ROLE</th><th>REGION</th><th>ASSIGNED CUSTOMERS</th><th>TRANSFERS</th><th>ACCESS</th><th>UPDATE ROLE</th></tr></thead><tbody>{admins.map(admin=><tr key={admin.id}><td><strong>{admin.name}</strong><br/>{admin.email}</td><td>{admin.role}</td><td>{admin.region??"—"}</td><td>{admin.assignedCustomers}</td><td>{admin.assignedTransfers}</td><td><button className="admin-action-button" onClick={()=>void updateAdmin(admin,{isActive:!admin.isActive})}>{admin.isActive?"Deactivate":"Activate"}</button></td><td><select value={admin.role} onChange={event=>void updateAdmin(admin,{role:event.target.value})}><option>SUPER_ADMIN</option><option>ADMIN</option><option>MANAGER</option><option>CUSTOMER_SUPPORT</option></select></td></tr>)}</tbody></table></div></section>
    </>}

    {["transfers","approved","rejected"].includes(kind)&&!loading&&<section className="table-panel"><div className="table-heading"><div><h2>{kind==="transfers"?"Requests awaiting review":kind==="approved"?"Approved transfers":"Rejected transfers"}</h2><p>{transfers.length} record(s) · Approved requests are not marked paid</p></div></div><div className="table-wrap"><table><thead><tr><th>REFERENCE / CUSTOMER</th><th>RECIPIENT</th><th>AMOUNT</th><th>TOTAL</th><th>MANAGER</th><th>STATUS</th><th>SUBMITTED</th>{kind==="transfers"&&<th>DECISION</th>}</tr></thead><tbody>{transfers.map(transfer=><tr key={transfer.id}>
      <td><strong>{transfer.reference}</strong><br/>{transfer.customer.name}<br/>{transfer.customer.phone??transfer.customer.email}<br/><button className="admin-action-button" onClick={()=>void showTransfer(transfer.id)}>Full details</button></td>
      <td>{transfer.recipientName}<br/>{transfer.recipientPhone}<br/>{transfer.recipientCountry}</td><td>{transfer.amount} {transfer.currency}<br/>Fee: {transfer.fee}</td><td>{transfer.totalAmount} {transfer.currency}</td><td>{transfer.assignedAdmin}</td><td><span className={`status ${statusClass(transfer.status)}`}>{transfer.status}</span>{transfer.rejectionReason&&<p>{transfer.rejectionReason}</p>}{transfer.additionalInfoRequest&&<p>Requested: {transfer.additionalInfoRequest}</p>}{transfer.customerResponse&&<p>Customer response: {transfer.customerResponse}</p>}</td><td>{dateText(transfer.createdAt)}</td>
      {kind==="transfers"&&<td><input className="decision-input" aria-label={`Decision note ${transfer.reference}`} value={notes[transfer.id]??""} onChange={event=>setNotes(old=>({...old,[transfer.id]:event.target.value}))} placeholder="Reason / note"/><div className="admin-decision-buttons"><button disabled={busy} onClick={()=>void decide(transfer,"APPROVED")}>Approve</button><button disabled={busy} onClick={()=>void decide(transfer,"REJECTED")}>Reject</button><button disabled={busy} onClick={()=>void decide(transfer,"INFO_REQUESTED")}>Request info</button></div></td>}
    </tr>)}</tbody></table></div>{kind==="transfers"&&transfers.length===0&&<div className="empty-state">No pending transfer requests.</div>}
      {expandedTransfer&&<div className="admin-user-detail"><button className="admin-detail-close" onClick={()=>setExpandedTransfer(null)}>Close</button><h2>Transfer {text(expandedTransfer.reference)}</h2><div className="detail-grid">{[
        ["Customer",text(objectValue(expandedTransfer.customer).name)],
        ["Customer email",text(objectValue(expandedTransfer.customer).email)],
        ["Customer phone",text(objectValue(expandedTransfer.customer).phone)],
        ["Phone verified",objectValue(expandedTransfer.customer).phoneVerifiedAt?"Yes":"No"],
        ["Recipient",text(expandedTransfer.recipientName)],
        ["Recipient phone",text(expandedTransfer.recipientPhone)],
        ["Recipient country",text(expandedTransfer.recipientCountry)],
        ["Delivery details",text(expandedTransfer.recipientDetails,"Not provided")],
        ["Amount",`${text(expandedTransfer.amount)} ${text(expandedTransfer.currency)}`],
        ["Fee",`${text(expandedTransfer.fee)} ${text(expandedTransfer.currency)}`],
        ["Total reserved",`${text(expandedTransfer.totalAmount)} ${text(expandedTransfer.currency)}`],
        ["Estimated received",`${text(expandedTransfer.receiveAmount)} ETB`],
        ["Delivery method",text(expandedTransfer.paymentMethod)],
        ["Purpose",text(expandedTransfer.purpose)],
        ["Assigned manager",text(objectValue(expandedTransfer.assignedManager).name,"Unassigned")],
        ["Exchange rate",`1 USD = ${text(expandedTransfer.exchangeRate)} ETB`],
      ].map(([label,value])=><div key={label}><small>{label}</small><strong>{value}</strong></div>)}</div><h3>Decision history</h3>{(Array.isArray(expandedTransfer.approvals)?expandedTransfer.approvals:[]).map((value,index)=>{const entry=objectValue(value);return <p key={`${text(entry.action)}-${index}`}><strong>{text(entry.action)}</strong> — {text(objectValue(entry.actor).name)} — {text(entry.reason,"No note")} — {typeof entry.createdAt==="string"?dateText(entry.createdAt):""}</p>;})}</div>}
    </section>}

    {kind==="transactions"&&!loading&&<section className="table-panel"><div className="table-heading"><div><h2>Wallet ledger</h2><p>{transactions.length} newest transaction(s)</p></div></div><div className="table-wrap"><table><thead><tr><th>REFERENCE</th><th>CUSTOMER</th><th>TYPE / STATUS</th><th>AMOUNT</th><th>PREVIOUS → NEW</th><th>DESCRIPTION</th><th>PERFORMED BY</th><th>DATE</th></tr></thead><tbody>{transactions.map(transaction=><tr key={transaction.id}><td><strong>{transaction.reference}</strong></td><td>{transaction.customer.name}<br/>{transaction.customer.email}</td><td>{transaction.type}<br/>{transaction.status}</td><td>{transaction.amount} {transaction.currency}</td><td>{transaction.previousBalance} → {transaction.newBalance}</td><td>{transaction.description}</td><td>{transaction.createdBy}</td><td>{dateText(transaction.createdAt)}</td></tr>)}</tbody></table></div></section>}

    {kind==="notifications"&&!loading&&<section className="table-panel"><div className="table-heading"><div><h2>Your notifications</h2><p>{notifications.filter(item=>!item.read).length} unread</p></div></div><div className="admin-notifications">{notifications.map(item=><article key={item.id} className={item.read?"read":""}><div><strong>{item.title}</strong><p>{item.message}</p><small>{dateText(item.createdAt)}</small></div>{!item.read&&<button onClick={()=>void markRead(item)}>Mark read</button>}</article>)}</div>{notifications.length===0&&<div className="empty-state">No notifications to display.</div>}</section>}

    {kind==="exchange-rates"&&!loading&&<section className="table-panel"><div className="table-heading"><div><h2>USD → ETB</h2><p>New transfer quotes use this rate; existing transfer quotes do not change.</p></div></div><div className="admin-rate-current">{(Array.isArray(other.rates)?other.rates:[]).map((value,index)=>{const rate=objectValue(value);return <div key={text(rate.id,String(index))}><strong>1 {text(rate.baseCurrency)} = {text(rate.rate)} {text(rate.quoteCurrency)}</strong><small>Updated {typeof rate.updatedAt==="string"?dateText(rate.updatedAt):"—"} by {text(rate.updatedBy)}</small></div>;})}</div><form className="panel admin-rate-form" onSubmit={saveRate}><label htmlFor="exchange-rate">New rate (ETB per USD)</label><input id="exchange-rate" name="rate" type="number" min="0.00000001" step="0.00000001" required/><button className="btn black" disabled={busy}>Save exchange rate</button></form></section>}

    {kind==="settings"&&!loading&&<section className="table-panel"><div className="table-heading"><div><h2>Current system configuration</h2><p>Environment-backed values are shown read-only here.</p></div></div><div className="admin-settings-grid">{Object.entries(other).map(([key,value])=><div key={key}><small>{key.replace(/[A-Z]/g,letter=>` ${letter}`).toUpperCase()}</small><strong>{typeof value==="object"&&value!==null?JSON.stringify(value):String(value)}</strong></div>)}</div></section>}
  </div></main>;
}
