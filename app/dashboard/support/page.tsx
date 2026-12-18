import Link from "next/link";
import {ArrowRight} from "lucide-react";

export default function SupportPage() {
  return <main className="page"><div className="container narrow">
    <div className="page-title"><small>HELP CENTER</small><h1>Help &amp; support</h1><p>Find your transfer status or review your account information.</p></div>
    <div className="panel"><h2>Need help with a transfer?</h2><p>Use your transfer reference to view its latest demo status.</p>
      <Link className="btn black" href="/dashboard/track">Track a transfer <ArrowRight size={18}/></Link>
    </div>
  </div></main>;
}
