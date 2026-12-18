"use client";

import Link from "next/link";
import {usePathname,useRouter} from "next/navigation";
import {
  ArrowLeftRight,ChartNoAxesCombined,CheckCircle2,ClipboardList,Coins,FileClock,
  LayoutDashboard,LogOut,MessageSquare,Settings,ShieldCheck,UserCog,Users,WalletCards,XCircle,
} from "lucide-react";
import {useState} from "react";
import type {Role} from "@/generated/prisma-admin";

const links=[
  {href:"/admin",label:"Dashboard Overview",icon:LayoutDashboard,roles:["SUPER_ADMIN","ADMIN","MANAGER","CUSTOMER_SUPPORT"]},
  {href:"/admin/users",label:"Manage Users",icon:Users,roles:["SUPER_ADMIN","ADMIN","MANAGER","CUSTOMER_SUPPORT"]},
  {href:"/admin/admins",label:"Manage Admins",icon:UserCog,roles:["SUPER_ADMIN"]},
  {href:"/admin/add-money",label:"Add Money to User",icon:Coins,roles:["SUPER_ADMIN","ADMIN"]},
  {href:"/admin/transfers",label:"Money Transfer Requests",icon:ClipboardList,roles:["SUPER_ADMIN","ADMIN","MANAGER"]},
  {href:"/admin/transfers/approved",label:"Approved Transfers",icon:CheckCircle2,roles:["SUPER_ADMIN","ADMIN","MANAGER"]},
  {href:"/admin/transfers/rejected",label:"Rejected Transfers",icon:XCircle,roles:["SUPER_ADMIN","ADMIN","MANAGER"]},
  {href:"/admin/wallets",label:"Wallet Management",icon:WalletCards,roles:["SUPER_ADMIN","ADMIN"]},
  {href:"/admin/transactions",label:"Transaction History",icon:FileClock,roles:["SUPER_ADMIN","ADMIN","CUSTOMER_SUPPORT"]},
  {href:"/admin/exchange-rates",label:"Exchange Rates",icon:ArrowLeftRight,roles:["SUPER_ADMIN","ADMIN"]},
  {href:"/admin/reports",label:"Reports & Analytics",icon:ChartNoAxesCombined,roles:["SUPER_ADMIN","ADMIN"]},
  {href:"/admin/notifications",label:"Notifications",icon:MessageSquare,roles:["SUPER_ADMIN","ADMIN","MANAGER","CUSTOMER_SUPPORT"]},
  {href:"/admin/settings",label:"Settings",icon:Settings,roles:["SUPER_ADMIN","ADMIN"]},
];

export function AdminSidebar({role}:{role:Role}) {
  const pathname=usePathname();
  const router=useRouter();
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");

  async function logout() {
    setBusy(true);
    setError("");
    try {
      const response=await fetch("/api/auth/logout",{method:"POST"});
      if (!response.ok) throw new Error("Unable to sign out. Please try again.");
      router.replace("/login");
      router.refresh();
    } catch(logoutError) {
      setError(logoutError instanceof Error?logoutError.message:"Unable to sign out.");
    } finally {
      setBusy(false);
    }
  }

  return <aside className="dashboard-sidebar admin-sidebar">
    <Link className="dashboard-brand" href="/"><span><ArrowLeftRight size={20}/></span>Ethio<span>Remit</span></Link>
    <small className="dashboard-nav-label">{role.replace("_"," ")}</small>
    <nav aria-label="Admin navigation">
      {links.filter(link=>link.roles.includes(role)).map(({href,label,icon:Icon})=>{
        const active=pathname===href||(href!=="/admin"&&pathname.startsWith(`${href}/`));
        return <Link key={href} className={`dashboard-nav-link${active?" active":""}`} href={href} aria-current={active?"page":undefined}>
          <Icon size={18}/>{label}
        </Link>;
      })}
      <button className="dashboard-nav-link admin-logout" type="button" onClick={logout} disabled={busy}>
        <LogOut size={18}/>{busy?"Signing out…":"Logout"}
      </button>
      {error&&<small className="admin-logout-error" role="alert">{error}</small>}
    </nav>
  </aside>;
}
