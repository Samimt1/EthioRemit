import type {Metadata} from "next";
import "./globals.css";
import {Store} from "@/components/Store";
import {Nav} from "@/components/Nav";
export const metadata:Metadata={title:"EthioRemit | Transfer Money Demo",description:"An educational demo of international money transfers. No actual financial services."};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body><Store><Nav/>{children}<footer><div className="container footer"><strong>Ethio<span>Remit</span></strong><small>Educational prototype only · No real transfers or financial services</small><small>© 2026 EthioRemit</small></div></footer></Store></body></html>}
