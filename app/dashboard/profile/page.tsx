import {AccountProfile} from "@/components/AccountProfile";

export const dynamic = "force-dynamic";

export default function ProfilePage() {
  return <AccountProfile returnTo="/dashboard/profile"/>;
}
