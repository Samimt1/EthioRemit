import {Nav} from "@/components/Nav";

export function SiteShell({children}:{children:React.ReactNode}) {
  return <>
    <Nav/>
    {children}
    <footer><div className="container footer"><strong>Ethio<span>Remit</span></strong><small>Educational prototype only · No real transfers or financial services</small><small>© 2026 EthioRemit</small></div></footer>
  </>;
}
