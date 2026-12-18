import type {Metadata} from "next";
import "./globals.css";
export const metadata:Metadata={title:"EthioRemit | Transfer Money Demo",description:"An educational demo of international money transfers. No actual financial services."};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}
