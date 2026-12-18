import {redirect} from "next/navigation";

export default function LegacyTransfersPage() {
  redirect("/dashboard/transfers");
}
