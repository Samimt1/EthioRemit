"use client";

import Link from "next/link";
import {usePathname} from "next/navigation";
import {ArrowLeftRight, CircleHelp, LayoutDashboard, ReceiptText, Settings, UserRound, WalletCards} from "lucide-react";

const links=[
  {href:"/dashboard",label:"Dashboard",icon:LayoutDashboard},
  {href:"/dashboard/send",label:"Send money",icon:ArrowLeftRight},
  {href:"/dashboard/track",label:"Track transfer",icon:ReceiptText},
  {href:"/dashboard/transfers",label:"My transfers",icon:WalletCards},
  {href:"/dashboard/wallet",label:"My Wallet",icon:WalletCards},
  {href:"/dashboard/profile",label:"Profile",icon:UserRound},
  {href:"/dashboard/settings",label:"Settings",icon:Settings},
  {href:"/dashboard/support",label:"Help & support",icon:CircleHelp},
];

export function DashboardSidebar() {
  const pathname=usePathname();

  return <aside className="dashboard-sidebar">
    <Link className="dashboard-brand" href="/"><span><ArrowLeftRight size={20}/></span>Ethio<span>Remit</span></Link>
    <small className="dashboard-nav-label">CUSTOMER PORTAL</small>
    <nav aria-label="Customer navigation">
      {links.map(({href,label,icon:Icon})=>{
        const active=pathname===href||(href!=="/dashboard"&&pathname.startsWith(`${href}/`));
        return <Link key={href} className={`dashboard-nav-link${active?" active":""}`} href={href} aria-current={active?"page":undefined}>
          <Icon size={18}/>{label}
        </Link>;
      })}
    </nav>
  </aside>;
}
