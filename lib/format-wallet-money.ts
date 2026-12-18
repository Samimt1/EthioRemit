export function formatWalletCurrency(value:string,currency:string) {
  const [whole,fraction=""]=value.split(".");
  if (!/^\d+$/.test(whole)||!/^\d{0,2}$/.test(fraction)) {
    throw new Error("Wallet amount must be a non-negative decimal with at most two fractional digits.");
  }

  const integer=new Intl.NumberFormat("en-US").format(BigInt(whole));
  const parts=new Intl.NumberFormat("en-US",{
    style:"currency",
    currency,
    minimumFractionDigits:2,
    maximumFractionDigits:2,
  }).formatToParts(0);
  let insertedInteger=false;

  return parts.map(part=>{
    if (part.type==="integer") {
      if (insertedInteger) return "";
      insertedInteger=true;
      return integer;
    }
    if (part.type==="group") return "";
    if (part.type==="fraction") return fraction.padEnd(2,"0");
    return part.value;
  }).join("");
}
