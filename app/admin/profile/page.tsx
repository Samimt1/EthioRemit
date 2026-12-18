import {AccountProfile} from "@/components/AccountProfile";

export const dynamic = "force-dynamic";

export default function AdminProfilePage() {
  return <AccountProfile returnTo="/admin/profile"/>;
}
