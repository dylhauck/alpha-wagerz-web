"use client";
import { usePathname } from "next/navigation";
import Image from "next/image";
import { AppShell } from "@/components/AppShell";
import { internationalSports } from "@/lib/internationalSports";
import { useState } from "react";
import {PreviousHowTo,PreviousTabs} from "@/components/previous/PreviousControls";
import BoxingLayout from "@/components/boxing/BoxingLayout";
import BoxingOverview from "@/components/boxing/BoxingOverview";
import BoxingFighters from "@/components/boxing/BoxingFighters";
import InternationalHockey from "@/components/InternationalHockey";
import InternationalBasketball from "@/components/InternationalBasketball";
import InternationalBaseball from "@/components/InternationalBaseball";
import InternationalSoccer from "@/components/InternationalSoccer";
import SportHowToPage from "@/components/how-to/SportHowToPage";

export default function InternationalSection(){
  const pathname=usePathname();
  const sport=internationalSports.find(s=>pathname===s.path||pathname.startsWith(s.path+"/"));
  const [league,setLeague]=useState("All");
  if(!sport)return <AppShell><p className="p-8 text-center">International sport not found.</p></AppShell>;
  const parts=pathname.slice(sport.path.length).split("/").filter(Boolean);
  const slate=parts[0]==="previous"?"Previous Slate":parts[0]==="next"?"Future Slate":"Next Slate";
  const requested=parts.filter(p=>p!=="previous"&&p!=="next")[0]??"slate";
  const section=parts[0]==="previous"&&!["alpha-picks","how-to"].includes(requested)?"projections":requested;
  const currentDate = new Date().toLocaleDateString("en-US",{timeZone:"America/Chicago",weekday:"long",month:"long",day:"numeric",year:"numeric"});
  if(parts[0]==="previous"&&sport.path==="/international/boxing")return <BoxingLayout>{section==="how-to"?<PreviousHowTo sport={sport.label}/>:<BoxingOverview previous view={section==="alpha-picks"?"alpha-picks":"projections"}/>}</BoxingLayout>;
  if(sport.path==="/international/boxing")return <BoxingLayout>{section==="fighters"||section==="rankings"?<BoxingFighters rankings={section==="rankings"}/>:section==="how-to"?<SportHowToPage sport="International Boxing"/>:section==="alpha-picks"?<section className="glass rounded-3xl p-6 text-center"><h1 className="neon-text text-4xl font-black">International Boxing Alpha Picks</h1><p className="mt-4 text-slate-400">No validated settlement-compatible boxing selections have been published.</p></section>:<BoxingOverview view={section==="projections"?"projections":"current"} next={parts[0]==="next"} previous={parts[0]==="previous"}/>}</BoxingLayout>;
  if(sport.path==="/international/hockey")return <InternationalHockey section={section==="players"||section==="injuries"?"slate":section} slate={parts[0]==="previous"?"previous":parts[0]==="next"?"next":"current"}/>;
  if(sport.path==="/international/basketball")return <InternationalBasketball section={section==="players"||section==="projections"?"slate":section} slate={parts[0]==="previous"?"previous":parts[0]==="next"?"next":"current"}/>;
  if(sport.path==="/international/baseball")return <InternationalBaseball section={section} slate={parts[0]==="previous"?"previous":parts[0]==="next"?"next":"current"}/>;
  if(sport.path==="/international/soccer"){const view=section==="players"||section==="teams"||section==="projections"||section==="alpha-picks"||section==="injuries"||section==="how-to"?section:"slate";return <InternationalSoccer view={view} slate={parts[0]==="previous"?"previous":parts[0]==="next"?"next":"current"}/>;}
  const labels:Record<string,string>={"slate":"Slate Summary","alpha-picks":"Alpha Picks","projections":"Projections","players":"Players","teams":"Teams","injuries":"Injury Report","fighters":"Fighters","rankings":"Rankings","how-to":"How To"};
  return <AppShell><div className="mb-3 flex flex-col items-center pt-8"><div className="flex h-[92px] w-full items-center justify-center overflow-hidden"><Image src="/follow-alpha.png" alt="Follow The Alpha" width={640} height={180} priority className="h-auto w-[560px] max-w-full object-contain"/></div><div className="-mt-2 text-center text-xs font-bold uppercase tracking-[0.3em] text-slate-400" suppressHydrationWarning>{currentDate}</div></div>
  {section==="how-to"?(parts[0]==="previous"?<PreviousHowTo sport={sport.label}/>:<SportHowToPage sport={sport.label}/>):<>{parts[0]==="previous"&&<PreviousTabs view={section==="alpha-picks"?"Alpha Picks":"Projections"} base={sport.path+"/previous"}/>}
  <header className="flex w-full justify-center py-5 text-center"><h1 className="mx-auto max-w-full neon-text text-3xl font-black sm:text-5xl">{sport.label} {labels[section]??"Slate Summary"}</h1></header>
  <div className="flex flex-wrap justify-center gap-2 py-4">{["All",...sport.leagues].map(l=><button type="button" key={l} onClick={()=>setLeague(l)} aria-pressed={league===l} className={"rounded-xl border px-4 py-2 text-xs font-black uppercase "+(league===l?"border-cyan-300/50 bg-cyan-300/15 text-cyan-100":"border-white/10 text-slate-400")}>{l}</button>)}</div>
  <section className="relative mx-auto mt-8 max-w-[1170px] rounded-[24px] border border-cyan-400/35 bg-[#07101f]/80 px-6 py-14 text-center"><div className="mb-6 text-6xl">{sport.emoji}</div><div className="mb-4 text-xs font-black uppercase tracking-[0.3em] text-cyan-300">{league==="All"?sport.label:league} · {slate}</div><h2 className="neon-text text-3xl font-black uppercase sm:text-5xl">Awaiting Verified Data</h2><div className="my-7 text-cyan-300">★ <span className="text-purple-300">★</span> <span className="text-pink-300">★</span></div><p className="text-sm font-bold text-slate-400">International statistical models and market feeds are not yet connected for this section.</p></section>
  </>}
  </AppShell>;
}
