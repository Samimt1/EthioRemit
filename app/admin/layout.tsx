import {redirect} from "next/navigation";
import {AdminSidebar} from "@/components/AdminSidebar";
import {getSessionUser} from "@/lib/auth";

export default async function AdminDashboardLayout({children}:{children:React.ReactNode}) {
  const session=await getSessionUser();
  if (!session) redirect("/login?next=%2Fadmin");
  if (session.role==="CUSTOMER") redirect("/dashboard");

  return <div className="dashboard-layout">
    <AdminSidebar role={session.role}/>
    <div className="dashboard-content">{children}</div>
  </div>;
}
