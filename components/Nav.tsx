"use client";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {ArrowLeftRight,Menu,X} from "lucide-react";
import {useState} from "react";
const links=[["/","Home"],["/dashboard","Dashboard"],["/send","Send money"],["/track","Track transfer"],["/admin","Admin demo"],["/login","Log in"]];
export function Nav(){const path=usePathname();const [open,setOpen]=useState(false);return <header><div className="container nav-bar"><Link className="logo" href="/"><span className="logo-icon"><ArrowLeftRight size={22}/></span>Ethio<span>Remit</span></Link><nav className={open?"open":""}>{links.map(([href,label])=><Link key={href} className={path===href?"active":""} onClick={()=>setOpen(false)} href={href}>{label}</Link>)}</nav><span className="demo-tag">DEMO MODE</span><button aria-label="Toggle menu" className="mobile-menu" onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}</button></div></header>}
