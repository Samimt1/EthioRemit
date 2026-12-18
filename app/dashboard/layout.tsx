import {DashboardSidebar} from "@/components/DashboardSidebar";

export default function CustomerDashboardLayout({children}:{children:React.ReactNode}) {
  return <div className="dashboard-layout">
    <DashboardSidebar/>
    <div className="dashboard-content">{children}</div>
  </div>;
}
