"use client";
import {useEffect,useState, type FormEvent} from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {ArrowRight, Eye, EyeOff, Globe2, LockKeyhole} from "lucide-react";
import styles from "../login/login.module.css";
type RegistrationManager={id:string;name:string;role:string;region:string|null};
export default function Register() {
  const router = useRouter();
  const [name,setName] = useState(""); const [email,setEmail] = useState(""); const [phone,setPhone] = useState("");
  const [country,setCountry]=useState("ET"); const [assignedManagerId,setAssignedManagerId]=useState("");
  const [managers,setManagers]=useState<RegistrationManager[]>([]);
  const [password,setPassword] = useState(""); const [confirm,setConfirm] = useState(""); const [visible,setVisible] = useState(false);
  const [error,setError] = useState(""); const [busy,setBusy] = useState(false);
  const [managerError,setManagerError]=useState("");
  useEffect(()=>{
    let active=true;
    async function loadManagers() {
      try {
        const response=await fetch("/api/registration/managers",{cache:"no-store"});
        const data=await response.json();
        if(!response.ok) throw new Error(data.error||"Unable to load managers.");
        if(!Array.isArray(data.managers)) throw new Error("Manager list response was invalid.");
        if(active) setManagers(data.managers);
      } catch(loadError) {
        if(active) setManagerError(loadError instanceof Error?loadError.message:"Unable to load managers.");
      }
    }
    void loadManagers();
    return ()=>{active=false;};
  },[]);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError("");
    if (password !== confirm) { setError("Passwords do not match."); return; }
    setBusy(true);
    try {
      const response = await fetch("/api/auth/register", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({name,email,phone,password,country,assignedManagerId}) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Registration failed.");
      const sent = await fetch("/api/auth/phone/send", { method:"POST" });
      const sentData = await sent.json();
      if (!sent.ok) sessionStorage.setItem("ethioremitOtpSendError", sentData.error || "Could not send your code. Use resend.");
      router.replace("/verify-phone"); router.refresh();
    } catch (err) { setError(err instanceof Error ? err.message : "Could not create account."); }
    finally { setBusy(false); }
  }
  return <main className={styles.page}><section className={styles.shell}>
    <aside className={styles.brand}><span className={styles.kicker}><Globe2 size={18}/> ETHIOREMIT</span><h1>Send with care.<br/><em>Stay connected.</em></h1><p>Create your customer account and verify your WhatsApp number before making a simulated transfer.</p><div className={styles.notice}><LockKeyhole size={22}/><span>Your password is hashed. OTP hashes and expiry are stored in Neon.</span></div></aside>
    <div className={styles.content}><span className={styles.kicker}>CUSTOMER REGISTRATION</span><h2>Create account.</h2><p>We will send a one-time code to your WhatsApp number.</p>
      <form onSubmit={submit} className={styles.form}>
        <label htmlFor="name">Full name</label><input id="name" required minLength={2} maxLength={80} value={name} onChange={e=>setName(e.target.value)} autoComplete="name" placeholder="Your full name"/>
        <label htmlFor="email">Email address</label><input id="email" type="email" required value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" placeholder="you@example.com"/>
        <label htmlFor="phone">WhatsApp phone number</label><input id="phone" type="tel" required value={phone} onChange={e=>setPhone(e.target.value)} autoComplete="tel" placeholder="+251911234567"/><small>Include country code. Ethiopian local numbers are also accepted.</small>
        <label htmlFor="country">Country</label><select id="country" value={country} onChange={e=>setCountry(e.target.value)}><option value="ET">Ethiopia</option><option value="US">United States</option><option value="AE">United Arab Emirates</option><option value="GB">United Kingdom</option><option value="CA">Canada</option><option value="AU">Australia</option><option value="KE">Kenya</option><option value="SA">Saudi Arabia</option></select>
        <label htmlFor="manager">Assigned manager</label><select id="manager" value={assignedManagerId} onChange={e=>setAssignedManagerId(e.target.value)}><option value="">Use the configured default</option>{managers.map(manager=><option key={manager.id} value={manager.id}>{manager.name} · {manager.role}{manager.region?` · ${manager.region}`:""}</option>)}</select>{managerError&&<small role="status">{managerError} A configured default may still be used.</small>}
        <label htmlFor="password">Password</label><div className={styles.password}><input id="password" type={visible?"text":"password"} required minLength={10} maxLength={72} value={password} onChange={e=>setPassword(e.target.value)} autoComplete="new-password" placeholder="At least 10 characters"/><button type="button" aria-label="Toggle password visibility" onClick={()=>setVisible(!visible)}>{visible?<EyeOff size={20}/>:<Eye size={20}/>}</button></div>
        <label htmlFor="confirm">Confirm password</label><input id="confirm" type="password" required value={confirm} onChange={e=>setConfirm(e.target.value)} autoComplete="new-password" placeholder="Re-enter password"/>
        {error&&<p role="alert" className={styles.error}>{error}</p>}
        <button className="btn black full" type="submit" disabled={busy}>{busy?"Creating account…":"Create account"} <ArrowRight size={18}/></button>
      </form><p className={styles.foot}>Already registered? <Link href="/login">Sign in</Link><Link href="/">Back to home</Link></p>
    </div>
  </section></main>;
}
