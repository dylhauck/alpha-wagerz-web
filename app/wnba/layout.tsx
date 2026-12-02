"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";

function formatDate(value:string) {
  const date = new Date(value + "T12:00:00Z");
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString("en-US", {timeZone:"America/Chicago",weekday:"long",month:"long",day:"numeric",year:"numeric"});
}

export default function WNBALayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  const isNextSlate =
    pathname === "/wnba/next" ||
    pathname.startsWith("/wnba/next/");

  const historicalPage = /\/(players|teams)$/.test(pathname);
  const todayLabel = () => new Date().toLocaleDateString("en-US",{timeZone:"America/Chicago",weekday:"long",month:"long",day:"numeric",year:"numeric"});
  const [displayedDate,setDisplayedDate]=useState("");
  useEffect(()=>{
    let active=true;
    setDisplayedDate(todayLabel());
    if(historicalPage)return;
    fetch(`/data/wnba/${isNextSlate?"next/":""}slate.json`,{cache:"no-store"})
      .then(r=>{if(!r.ok)throw Error("Slate unavailable");return r.json()})
      .then(data=>{if(active)setDisplayedDate(data.slate_date?formatDate(data.slate_date):todayLabel())})
      .catch(()=>{if(active)setDisplayedDate(todayLabel())});
    return ()=>{active=false};
  },[isNextSlate,historicalPage]);

  return (
    <AppShell>
      <div className="mb-3 flex flex-col items-center pt-8">
        <div className="flex h-[92px] w-full items-center justify-center overflow-hidden">
          <Image
            src="/follow-alpha.png"
            alt="Follow The Alpha"
            width={640}
            height={180}
            priority
            className="h-auto w-[560px] max-w-full object-contain"
          />
        </div>

        <div className="-mt-2 text-center text-xs font-bold uppercase tracking-[0.3em] text-slate-400">
          {displayedDate}
        </div>
      </div>

      {children}
    </AppShell>
  );
}