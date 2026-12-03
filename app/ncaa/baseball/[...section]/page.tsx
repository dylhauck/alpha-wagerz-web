import { notFound } from "next/navigation";
import BaseballSection from "@/components/ncaa/BaseballSection";
export default async function Page({params}:{params:Promise<{section:string[]}>}) {
  const {section}=await params;
  const next=section[0]==="next";
  const rest=next?section.slice(1):section;
  const view=rest[0]??"slate";
  if(rest.length>1||!["slate","hitters","pitchers","teams","weather","projections","alpha-picks","injury-report","how-to"].includes(view))notFound();
  return <BaseballSection key={section.join("/")} next={next} view={view}/>;
}
