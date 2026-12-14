"use client";
import {createContext,useContext,useEffect,useState} from "react";
import {seeds,Transfer,TransferStatus} from "@/lib/demo";
type State={transfers:Transfer[];add:(t:Transfer)=>void;updateStatus:(id:string,status:TransferStatus,note?:string)=>void};
const Context=createContext<State>({transfers:seeds,add:()=>{},updateStatus:()=>{}});
export function Store({children}:{children:React.ReactNode}){const [transfers,setTransfers]=useState<Transfer[]>(seeds);useEffect(()=>{try{const v=localStorage.getItem("ethioremit-demo");if(v){const data=JSON.parse(v);if(Array.isArray(data))setTransfers(data)}}catch{}},[]);function persist(next:Transfer[]){try{localStorage.setItem("ethioremit-demo",JSON.stringify(next))}catch{}return next}function add(t:Transfer){setTransfers(old=>persist([t,...old]))}function updateStatus(id:string,status:TransferStatus,note?:string){setTransfers(old=>persist(old.map(t=>t.id===id&&t.status==="Pending Approval"?{...t,status,decisionNote:note,decidedAt:new Date().toISOString()}:t)))}return <Context.Provider value={{transfers,add,updateStatus}}>{children}</Context.Provider>}
export const useTransfers=()=>useContext(Context);
