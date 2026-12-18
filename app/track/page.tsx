import {redirect} from "next/navigation";

export default async function LegacyTrackPage({searchParams}:{searchParams:Promise<{ref?:string|string[]}>}) {
  const {ref}=await searchParams;
  const query=typeof ref==="string"?`?ref=${encodeURIComponent(ref)}`:"";
  redirect(`/dashboard/track${query}`);
}
