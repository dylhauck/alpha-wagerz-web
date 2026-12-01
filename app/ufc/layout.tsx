"use client";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
export default function UFCLayout({children}:{children:React.ReactNode}) {
  const pathname=usePathname();
  const next=pathname.startsWith("/ufc/next");
  const [date,setDate]=useState("");
  useEffect(()=>{let active=true;setDate("");fetch("/data/ufc/events.json",{cache:"no-store"}).then(r=>{if(!r.ok)throw Error("missing");return r.json()}).then(d=>{
    const today=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Chicago",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
    const events=Array.isArray(d.events)?d.events.filter((e:{date:string})=>e.date?.slice(0,10)>=today).sort((a:{date:string},b:{date:string})=>a.date.localeCompare(b.date)):[];
    const day=events[next?1:0]?.date;
    if(active&&day){const parsed=new Date(day.slice(0,10)+"T12:00:00Z");if(!Number.isNaN(parsed.valueOf()))setDate(new Intl.DateTimeFormat("en-US",{timeZone:"America/Chicago",weekday:"long",month:"long",day:"numeric",year:"numeric"}).format(parsed));}
  }).catch(()=>{});return()=>{active=false}},[next]);
  return <AppShell><div className="mb-3 flex flex-col items-center pt-8"><div className="flex h-[92px] w-full items-center justify-center overflow-hidden"><Image src="/follow-alpha.png" alt="Follow The Alpha" width={640} height={180} priority className="h-auto w-[560px] max-w-full object-contain"/></div><div className="-mt-2 text-center text-xs font-bold uppercase tracking-[0.3em] text-slate-400">{date||"UFC · "+(next?"Future Slate":"Next Slate")}</div></div>{children}</AppShell>
}
