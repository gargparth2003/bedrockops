import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default:"BedrockOps — AI Model Intelligence & FinOps", template:"%s | BedrockOps" },
  description:"Intelligent model recommendations, request routing, evaluation and inference cost optimization for Amazon Bedrock workloads.",
  metadataBase:new URL("https://bedrockops-parth.vercel.app"),
  openGraph:{ title:"BedrockOps", description:"Right Model. Right Workload. Right Cost.", type:"website", siteName:"BedrockOps" },
  authors:[{name:"Parth Garg",url:"https://github.com/gargparth2003"}],
  robots:{index:true,follow:true}
};

export default function RootLayout({children}:{children:React.ReactNode}) {
  return <html lang="en"><body><a className="skip" href="#main">Skip to content</a>{children}</body></html>;
}
