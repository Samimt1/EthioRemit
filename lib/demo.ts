export type TransferStatus="Pending Approval"|"Approved"|"Disapproved"|"Processing"|"Completed";
export type Transfer={id:string;recipient:string;amount:number;received:number;fee:number;method:string;date:string;status:TransferStatus;decisionNote?:string;decidedAt?:string};
export const RATE=150;
export const FEE=2.5;
export const seeds:Transfer[]=[{id:"ETR-2026-10021",recipient:"Abel Tesfaye",amount:500,received:75000,fee:FEE,method:"Bank deposit",date:"2026-11-28",status:"Completed"},{id:"ETR-2026-10022",recipient:"Hana Bekele",amount:250,received:37500,fee:FEE,method:"Mobile wallet",date:"2026-11-30",status:"Pending Approval"},{id:"ETR-2026-10023",recipient:"Mekdes Alemu",amount:120,received:18000,fee:FEE,method:"Cash pickup",date:"2026-11-24",status:"Approved"}];
export function money(n:number,c="USD"){return new Intl.NumberFormat("en-US",{style:"currency",currency:c,maximumFractionDigits:2}).format(n)}
