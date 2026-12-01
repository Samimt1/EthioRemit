"use client";
import {createContext,useContext,useEffect,useState} from "react";
import {seeds,Transfer} from "@/lib/demo";
type State={transfers:Transfer[];add:(t:Transfer)=>void};
const Context=createContext<State>({transfers:seeds,add:()=>{}});
export function Store({children}:{children:React.ReactNode}){const [transfers,setTransfers]=useState<Transfer[]>(seeds);useEffect(()=>{try{const v=localStorage.getItem("ethioremit-demo");if(v){const data=JSON.parse(v);if(Array.isArray(data))setTransfers(data)}}catch{}},[]);function add(t:Transfer){setTransfers(old=>{const next=[t,...old];try{localStorage.setItem("ethioremit-demo",JSON.stringify(next))}catch{}return next})}return <Context.Provider value={{transfers,add}}>{children}</Context.Provider>}
export const useTransfers=()=>useContext(Context);
