import {redirect} from "next/navigation";
import {BadgeCheck,Mail,Phone,ShieldCheck,UserRound} from "lucide-react";
import {getSessionUser} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import styles from "../app/profile/profile.module.css";

export async function AccountProfile({returnTo}:{returnTo:string}) {
  const session=await getSessionUser();
  if (!session) redirect(`/login?next=${encodeURIComponent(returnTo)}`);

  const user=await prisma.user.findUnique({
    where:{id:session.userId},
    select:{
      name:true,email:true,phone:true,phoneVerifiedAt:true,role:true,createdAt:true,country:true,
      assignedManager:{select:{name:true,email:true,region:true}},
    }
  });
  if (!user) redirect(`/login?next=${encodeURIComponent(returnTo)}`);

  const verified=user.role!=="CUSTOMER"||Boolean(user.phoneVerifiedAt);

  return <main className={styles.page}>
    <div className={styles.container}>
      <div className={styles.heading}>
        <small>YOUR ACCOUNT</small>
        <h1>Profile settings</h1>
        <p>Review your personal information and account security.</p>
      </div>
      <section className={styles.card} aria-labelledby="personal-info">
        <div className={styles.cardHeading}>
          <span className={styles.icon}><UserRound size={20}/></span>
          <div><h2 id="personal-info">Personal information</h2><p>Your account details</p></div>
        </div>
        <dl className={styles.details}>
          <div><dt>Full name</dt><dd>{user.name}</dd></div>
          <div><dt>Email address</dt><dd><Mail size={16}/>{user.email}</dd></div>
          <div><dt>Phone number</dt><dd><Phone size={16}/>{user.phone||"Not provided"}</dd></div>
          <div><dt>Account type</dt><dd>{user.role.replaceAll("_"," ")}</dd></div>
          {user.role==="CUSTOMER"&&<div><dt>Assigned manager</dt><dd>{user.assignedManager?`${user.assignedManager.name} (${user.assignedManager.email})`:"Not assigned"}</dd></div>}
          <div><dt>Member since</dt><dd>{user.createdAt.toLocaleDateString("en",{year:"numeric",month:"long",day:"numeric"})}</dd></div>
        </dl>
      </section>
      <section className={styles.card} aria-labelledby="security-settings">
        <div className={styles.cardHeading}>
          <span className={styles.icon}><ShieldCheck size={20}/></span>
          <div><h2 id="security-settings">Security &amp; verification</h2><p>Keep your account information up to date</p></div>
        </div>
        <div className={styles.verification}>
          <div><BadgeCheck size={19}/><span>WhatsApp phone verification</span></div>
          <strong className={verified?styles.verified:styles.pending}>{verified?"Verified":"Not verified"}</strong>
        </div>
        {!verified&&<p className={styles.hint}>Verify your phone number to use customer transfer features.</p>}
      </section>
    </div>
  </main>;
}
