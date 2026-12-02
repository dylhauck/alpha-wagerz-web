import { notFound } from "next/navigation";
import CollegeSection from "@/components/ncaa/CollegeSection";

export default async function CollegePage({params}:{params:Promise<{sport:string;section?:string[]}>}) {
  const {sport,section=[]}=await params;
  if(sport!=="basketball"&&sport!=="football")notFound();
  const next=section[0]==="next";
  const rest=next?section.slice(1):section;
  const view=rest[0]??"slate";
  if(rest.length>1||!["slate","players","teams","projections","alpha-picks","injuries","weather","how-to"].includes(view)||
     (view==="weather"&&sport!=="football"))notFound();
  return <CollegeSection key={sport+"/"+section.join("/")} sport={sport} next={next} view={view}/>;
}
