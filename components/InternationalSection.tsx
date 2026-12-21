"use client";
import { usePathname } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { internationalSports } from "@/lib/internationalSports";
import {PreviousHowTo} from "@/components/previous/PreviousControls";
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
  if(!sport)return <AppShell><p className="p-8 text-center">International sport not found.</p></AppShell>;
  const parts=pathname.slice(sport.path.length).split("/").filter(Boolean);
  const requested=parts.filter(p=>p!=="previous"&&p!=="next")[0]??"slate";
  const section=parts[0]==="previous"&&!["alpha-picks","how-to"].includes(requested)?"projections":requested;
  if(parts[0]==="previous"&&sport.path==="/international/boxing")return <BoxingLayout>{section==="how-to"?<PreviousHowTo sport={sport.label}/>:<BoxingOverview previous view={section==="alpha-picks"?"alpha-picks":"projections"}/>}</BoxingLayout>;
  if(sport.path==="/international/boxing")return <BoxingLayout>{section==="fighters"||section==="rankings"?<BoxingFighters rankings={section==="rankings"}/>:section==="how-to"?<SportHowToPage sport="International Boxing"/>:section==="alpha-picks"?<section className="glass rounded-3xl p-6 text-center"><h1 className="neon-text text-4xl font-black">International Boxing Alpha Picks</h1><p className="mt-4 text-slate-400">No validated settlement-compatible boxing selections have been published.</p></section>:<BoxingOverview view={section==="projections"?"projections":"current"} next={parts[0]==="next"} previous={parts[0]==="previous"}/>}</BoxingLayout>;
  if(sport.path==="/international/hockey")return <InternationalHockey section={section==="players"||section==="injuries"?"slate":section} slate={parts[0]==="previous"?"previous":parts[0]==="next"?"next":"current"}/>;
  if(sport.path==="/international/basketball")return <InternationalBasketball section={section==="players"||section==="projections"?"slate":section} slate={parts[0]==="previous"?"previous":parts[0]==="next"?"next":"current"}/>;
  if(sport.path==="/international/baseball")return <InternationalBaseball section={section} slate={parts[0]==="previous"?"previous":parts[0]==="next"?"next":"current"}/>;
  if(sport.path==="/international/soccer"){const view=section==="players"||section==="teams"||section==="projections"||section==="alpha-picks"||section==="injuries"||section==="how-to"?section:"slate";return <InternationalSoccer view={view} slate={parts[0]==="previous"?"previous":parts[0]==="next"?"next":"current"}/>;}
  return null;
}
