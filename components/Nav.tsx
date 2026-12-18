"use client";

import Link from "next/link";
import {usePathname} from "next/navigation";
import {ArrowLeftRight,ChevronDown,Globe2,Menu,X} from "lucide-react";
import {useState} from "react";

const links=[
  {href:"/dashboard/send",label:"Send money"},
  {href:"/dashboard/track",label:"Track a transfer"},
];

export function Nav() {
  const pathname=usePathname();
  const [open,setOpen]=useState(false);

  function closeMenu() {
    setOpen(false);
  }

  return <header className="site-header">
    <div className="container site-header-inner">
      <Link className="logo" href="/" onClick={closeMenu} aria-label="EthioRemit home">
        <span className="logo-icon"><ArrowLeftRight size={22}/></span>
        Ethio<span>Remit</span>
      </Link>

      <div id="site-header-content" className={`site-header-content${open?" open":""}`}>
        <nav className="site-nav" aria-label="Main navigation">
          {links.map(({href,label})=>{
            const active=pathname===href||pathname.startsWith(`${href}/`);
            return <Link key={href} className={active?"active":""} href={href} onClick={closeMenu} aria-current={active?"page":undefined}>
              {label}
            </Link>;
          })}
        </nav>

        <div className="site-header-actions">
          <span className="nav-language" aria-label="Selected language: English">
            <Globe2 size={17}/> English <ChevronDown size={14}/>
          </span>
          <Link className="nav-login" href="/login" onClick={closeMenu}>Log in</Link>
          <Link className="nav-register" href="/register" onClick={closeMenu}>Register</Link>
        </div>
      </div>

      <button
        type="button"
        aria-label={open?"Close navigation menu":"Open navigation menu"}
        aria-expanded={open}
        aria-controls="site-header-content"
        className="mobile-menu"
        onClick={()=>setOpen(!open)}
      >
        {open?<X size={22}/>:<Menu size={22}/>}
      </button>
    </div>
  </header>;
}
