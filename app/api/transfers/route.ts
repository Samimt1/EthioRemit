import {NextResponse} from "next/server";
import {FEE,RATE} from "@/lib/demo";
export function GET(){return NextResponse.json({mode:"demo",rate:RATE,fee:FEE,storage:"localStorage",message:"No server-side transfer data. This is a browser-only simulation."})}
export function POST(){return NextResponse.json({error:"Real money transfers are disabled. This is a simulator."},{status:501})}
