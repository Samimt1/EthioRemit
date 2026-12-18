"use client";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, MessageCircle, ShieldCheck } from "lucide-react";
import styles from "../login/login.module.css";
import {SiteShell} from "@/components/SiteShell";
export default function VerifyPhone() {
  const router = useRouter();
  const [code,setCode] = useState(""); const [phone,setPhone] = useState(""); const [phoneInput,setPhoneInput] = useState("");
  const [error,setError] = useState(""); const [notice,setNotice] = useState("");
  const [busy,setBusy] = useState(false); const [sending,setSending] = useState(false);
  useEffect(() => {
    fetch("/api/auth/me").then(async r => {
      if (!r.ok) throw new Error("Please sign in to verify your phone.");
      const data = await r.json();
      if (data.user?.phoneVerified) router.replace("/dashboard");
      setPhone(data.user?.phone || "");
      setPhoneInput(data.user?.phone || "");
    }).catch(e => setError(e.message));
    const saved = sessionStorage.getItem("ethioremitOtpSendError");
    if (saved) { setError(saved); sessionStorage.removeItem("ethioremitOtpSendError"); }
  }, [router]);
  async function resend() {
    setSending(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/auth/phone/send", { method:"POST" }); const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not send code.");
      setNotice(data.message + (data.phone ? " (" + data.phone + ")" : ""));
    } catch (e) { setError(e instanceof Error ? e.message : "Could not send code."); }
    finally { setSending(false); }
  }
  async function savePhone(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setSending(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/auth/phone/update", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({phone:phoneInput}) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || "Could not save phone number.");
      setPhone(data.phone);
      await resend();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save phone number."); }
    finally { setSending(false); }
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/auth/phone/verify", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({code}) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || "Verification failed.");
      setNotice(data.message || "Phone verified."); router.replace("/dashboard"); router.refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Verification failed."); }
    finally { setBusy(false); }
  }
  return <SiteShell><main className={styles.page}><section className={styles.shell}>
    <aside className={styles.brand}><span className={styles.kicker}><MessageCircle size={18}/> WHATSAPP VERIFICATION</span><h1>One more step.<br/><em>Verify your number.</em></h1><p>Enter the six-digit code sent to WhatsApp. Your number must be verified before creating transfer requests.</p><div className={styles.notice}><ShieldCheck size={22}/><span>Codes expire after 5 minutes. Five attempts per code; up to three codes per hour.</span></div></aside>
    <div className={styles.content}><span className={styles.kicker}>PHONE SECURITY</span><h2>Check WhatsApp.</h2>
      {!phone ? <><p>Add the WhatsApp number for this customer account.</p><form onSubmit={savePhone} className={styles.form}><label htmlFor="phone">WhatsApp phone number</label><input id="phone" type="tel" required value={phoneInput} onChange={e=>setPhoneInput(e.target.value)} placeholder="+251911234567"/><small>Include country code. Ethiopian local numbers are also accepted.</small>{error&&<p role="alert" className={styles.error}>{error}</p>}<button className="btn black full" type="submit" disabled={sending}>{sending?"Saving and sending…":"Save number and send code"} <ArrowRight size={18}/></button></form></> :
      <><p>Verification code destination: {phone}.</p><form onSubmit={submit} className={styles.form}><label htmlFor="code">6-digit verification code</label><input id="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,"").slice(0,6))} placeholder="000000"/>{error&&<p role="alert" className={styles.error}>{error}</p>}{notice&&<p role="status">{notice}</p>}<button className="btn black full" type="submit" disabled={busy || code.length!==6}>{busy?"Verifying…":"Verify phone number"} <ArrowRight size={18}/></button></form><button type="button" className="btn outline full" onClick={resend} disabled={sending}>{sending?"Sending…":"Resend WhatsApp code"}</button></>}
      <p className={styles.foot}><Link href="/dashboard">Go to dashboard</Link><Link href="/">Back to home</Link></p>
    </div>
  </section></main></SiteShell>;
}
