import Link from "next/link";
import {ArrowRight} from "lucide-react";

export default function SettingsPage() {
  return <main className="page"><div className="container narrow">
    <div className="page-title"><small>ACCOUNT PREFERENCES</small><h1>Settings</h1><p>Manage your account details and verification status.</p></div>
    <div className="panel"><h2>Account information</h2><p>Review your personal details and phone verification from your profile.</p>
      <Link className="btn black" href="/dashboard/profile">Go to profile <ArrowRight size={18}/></Link>
    </div>
  </div></main>;
}
