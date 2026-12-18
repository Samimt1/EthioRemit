import {redirect} from "next/navigation";
import {getSessionUser} from "@/lib/auth";

export default async function LegacyProfilePage() {
  const session=await getSessionUser();
  redirect(session?.role==="ADMIN"?"/admin/profile":"/dashboard/profile");
}
