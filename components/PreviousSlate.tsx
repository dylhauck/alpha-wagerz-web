"use client";
import {Fragment as ReactFragment,useEffect,useState} from "react";
import {AppShell} from "@/components/AppShell";
import Image from "next/image";
import {usePathname} from "next/navigation";
import Link from "next/link";
import {HitterTable} from "@/components/HitterTable";
import {PitcherTable} from "@/components/pitchers/PitcherTable";
import PreviousEmptySlate from "@/components/PreviousEmptySlate";
import {PickCard} from "@/components/AlphaPicks";
import type {Sport,Ticket,MainTab} from "@/lib/alphaPickEngine";

type Selection={label:string;category:string;odds?:number;probability:number|null;period?:string;status?:string};
type Game={id:string;away:string;home:string;start:string;captured_at:string;result?:{away_score:number;home_score:number;periods?:Record<string,[number,number]>};selections:Selection[];feeds:Record<string,unknown>};
type Group={mode:MainTab;category:string;tickets:(Ticket & {status?:string})[]};
type Slot={captured_at:string;groups:Group[]};
type Archive={previous_date:string|null;days:Record<string,Record<string,Game>>;tickets?:Record<string,Record<string,Slot>>};
const names:Record<string,string>={nba:"NBA",nfl:"NFL",nhl:"NHL",mlb:"MLB",wnba:"WNBA",mls:"MLS",ufc:"UFC","ncaa-basketball":"NCAA Basketball","ncaa-football":"NCAA Football","ncaa-baseball":"NCAA Baseball"};
const tone=(s?:string)=>s==="win"?"border-emerald-400/40 bg-emerald-950/60 text-emerald-100":s==="loss"?"border-red-500/40 bg-red-950/70 text-red-100":"border-white/10 bg-slate-900/60 text-slate-300";
const status=(s?:string)=>s==="win"?"✓ Correct":s==="loss"?"✕ Incorrect":s==="push"?"– Push":s==="void"?"– Void":"Ungraded";
export default function PreviousSlate({sport}:{sport:string}){
  const pathname=usePathname();
  const section=pathname.split("/previous")[1]?.split("/").filter(Boolean)[0]??"";
  const sectionTitles:Record<string,string>={"hitters":"Hitters","pitchers":"Pitchers","players":"Players","teams":"Teams","weather":"Weather Report","injuries":"Injury Report","injury-report":"Injury Report","fighters":"Fighters","rankings":"Rankings","how-to":"How To"};
  const [data,setData]=useState<Archive|null>(null),[loading,setLoading]=useState(true),[failed,setFailed]=useState(false),[filter,setFilter]=useState("All"),[view,setView]=useState(section==="alpha-picks"?"Alpha Picks":"Projections"),[mode,setMode]=useState<MainTab>("parlay"),[market,setMarket]=useState(""),[slot,setSlot]=useState("current");
  useEffect(()=>{let active=true;setLoading(true);setData(null);setFailed(false);setFilter("All");
    fetch("/data/previous/"+sport+"/archive.json",{cache:"no-store"}).then(r=>{if(r.status===404)return null;if(!r.ok)throw Error("Archive unavailable");return r.json()}).then(d=>{if(d!==null&&(!d||typeof d.days!=="object"||d.days===null))throw Error("Invalid archive");if(active)setData(d)}).catch(()=>{if(active)setFailed(true)}).finally(()=>{if(active)setLoading(false)});return()=>{active=false};
  },[sport]);
  useEffect(()=>{setView(section==="alpha-picks"?"Alpha Picks":"Projections");setFilter("All");},[section]);
  const games=Object.values(data?.previous_date?data.days[data.previous_date]??{}:{});
  const slots=data?.previous_date?data.tickets?.[data.previous_date]??{}:{};
  const activeSlot=slots[slot]??slots.current??slots.next;
  const groups=(activeSlot?.groups??[]).filter(g=>g.mode===mode);
  const activeGroup=groups.find(g=>g.category===market)??groups[0];
  const displayCategory=(c:string)=>({moneyline:"Moneylines",spread:"Spreads",total:"Over / Unders",player_prop:"Player Props",combos:"Combos",first_basket:"First Basket",anytime_td:"Anytime TD Scorers",ko:"KO/TKO",submission:"Submission",decision:"Decision",distance:"Fight Distance",round:"Round Betting"} as Record<string,string>)[c]??c;
  const tab=(active:boolean)=>"rounded-xl border px-4 py-2 text-xs font-black uppercase "+(active?"border-cyan-300/50 bg-cyan-300/15 text-cyan-100":"border-white/10 text-slate-400");
  const all=games.flatMap(g=>g.selections);
  const categories=["All",...new Set(all.map(p=>p.category))];
  const wins=all.filter(p=>p.status==="win").length,losses=all.filter(p=>p.status==="loss").length;
  const home=sport==="mlb"?"/":"/"+sport.replace("ncaa-","ncaa/");
  const dateText=new Date(data?.previous_date?data.previous_date+"T12:00:00Z":Date.now()).toLocaleDateString("en-US",{timeZone:"America/Chicago",weekday:"long",month:"long",day:"numeric",year:"numeric"});
  // These sports already receive AppShell and the branded header from their route layout.
  const inheritedLayout=["nba","nfl","nhl","wnba","ufc"].includes(sport);
  const Shell=inheritedLayout?ReactFragment:AppShell;
  if(!loading&&!games.length)return <Shell>
    {!inheritedLayout&&<div className="mb-3 flex flex-col items-center pt-8">
      <div className="flex h-[92px] w-full items-center justify-center overflow-hidden"><Image src="/follow-alpha.png" alt="Follow The Alpha" width={640} height={180} priority className="h-auto w-[560px] max-w-full object-contain"/></div>
      <div className="-mt-2 text-center text-xs font-bold uppercase tracking-[0.3em] text-slate-400">{dateText}</div>
    </div>}
    <PreviousEmptySlate sport={names[sport]} home={home} unavailable={failed}/>
  </Shell>;
  if(!loading&&games.length&&sectionTitles[section]){
    const archivedRows=(name:string,field:string):Record<string,any>[]=>games.flatMap<Record<string,any>>(g=>{
      const feed=g.feeds[name] as {games?:Record<string,any>[]} | undefined;
      return (feed?.games??[]).flatMap<Record<string,any>>(row=>{
        if(field==="hitters"){
          return ["away","home"].flatMap(side=>{
            const nested=row.hitters?.[side]??row[side+"_hitters"];
            return Array.isArray(nested)?nested.map((p:Record<string,any>)=>({...p,Player:p.Player??p.name??p.player_name,Team:p.Team??p.team??row[side+"_team"],Opponent:p.Opponent??row[side==="away"?"home_team":"away_team"],Game:p.Game??row.game??g.away+" @ "+g.home,"Game ID":p["Game ID"]??g.id})):[];});
        }
        return Array.isArray(row[field])?row[field].map((p:Record<string,any>)=>({...p,Pitcher:p.Pitcher??p.name??p.player_name,Game:p.Game??row.game??g.away+" @ "+g.home,"Game ID":p["Game ID"]??g.id})): [];
      });
    });
    const hitters=section==="hitters"&&sport==="mlb"?archivedRows("all_games.json","hitters").filter(p=>p.Player):[];
    const pitchers=section==="pitchers"&&sport==="mlb"?archivedRows("all_games.json","pitchers").filter(p=>p.Pitcher):[];
    return <Shell><div className="mx-auto w-full max-w-[1500px] space-y-5 py-8">
      <header className="text-center"><h1 className="neon-text text-3xl font-black sm:text-5xl">{names[sport]} {sectionTitles[section]}</h1><p className="mt-3 text-sm font-bold text-slate-400">{dateText} · Previous Slate</p></header>
      {hitters.length?<HitterTable hitters={hitters} slateLabel="Previous Slate"/>:pitchers.length?<PitcherTable pitchers={pitchers} slateLabel="Previous Slate"/>:<section className="glass rounded-3xl p-8 text-center text-slate-400">No archived {sectionTitles[section].toLowerCase()} data is available for this slate.</section>}
      <Link href={(sport==="mlb"?"":"/"+sport.replace("ncaa-","ncaa/"))+"/previous"} className="block text-center text-sm font-bold text-cyan-200">Back to Previous Slate</Link>
    </div></Shell>;
  }
  return <Shell><div className="mx-auto max-w-7xl space-y-5 py-8">
    <header className="text-center"><h1 className="neon-text text-3xl font-black sm:text-5xl">{names[sport]} Previous Slate</h1><p className="mt-3 text-sm font-bold text-slate-400">{data?.previous_date??"Archived results"}</p></header>
    {loading?<p className="glass rounded-3xl p-8 text-center">Loading previous slate…</p>:<>
    <div className="flex flex-wrap justify-center gap-2">{["Projections","Alpha Picks","First Basket"].filter(v=>v!=="First Basket"||["nba","wnba","ncaa-basketball"].includes(sport)).map(v=><button key={v} className={tab(view===v)} onClick={()=>{setView(v);setFilter(v==="First Basket"?"First Basket":"All")}}>{v}</button>)}</div>
    {view==="Alpha Picks"?<section className="space-y-5">
      {Object.keys(slots).length>1&&<div className="flex justify-center gap-2">{Object.keys(slots).map(v=><button key={v} className={tab(activeSlot===slots[v])} onClick={()=>setSlot(v)}>{v==="current"?"Next Slate archive":"Future Slate archive"}</button>)}</div>}
      <div className="flex justify-center gap-2">{(["parlay","straight","lotto"] as MainTab[]).map(v=><button key={v} className={tab(mode===v)} onClick={()=>{setMode(v);setMarket("")}}>{v==="parlay"?"Parlays":v==="straight"?"Straight Bets":"Lottos"}</button>)}</div>
      <div className="flex flex-wrap justify-center gap-2">{groups.map(g=><button key={g.category} className={tab(activeGroup===g)} onClick={()=>setMarket(g.category)}>{displayCategory(g.category)}</button>)}</div>
      {activeSlot&&<p className="text-center text-xs text-slate-400">Archived {new Date(activeSlot.captured_at).toLocaleString("en-US",{timeZone:"America/Chicago"})} CT</p>}
      {activeGroup?.tickets.length?<div className="grid items-stretch gap-5 md:grid-cols-2 xl:grid-cols-3">{activeGroup.tickets.map((t,i)=><PickCard key={mode+activeGroup.category+i} ticket={t} index={i} category={mode} sport={sport.replace("ncaa-","ncaa/") as Sport} graded showGambly={false}/>)}</div>:<p className="glass rounded-2xl p-6 text-center text-slate-400">No archived qualifying tickets for this category.</p>}
    </section>:<>
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{[["Correct",wins],["Incorrect",losses],["Ungraded",all.filter(p=>!["win","loss","push","void"].includes(p.status??"")).length],["Hit rate",wins+losses?(100*wins/(wins+losses)).toFixed(1)+"%":"—"]].map(([label,value])=><div key={label} className="glass rounded-2xl p-4 text-center"><div className="text-xs font-black uppercase tracking-widest text-slate-400">{label}</div><div className="mt-2 text-2xl font-black text-cyan-100">{value}</div></div>)}</div>
    <div className="flex flex-wrap justify-center gap-2">{categories.map(c=><button key={c} onClick={()=>setFilter(c)} className={"rounded-xl border px-4 py-2 text-xs font-black uppercase "+(filter===c?"border-cyan-300/50 bg-cyan-300/15 text-cyan-100":"border-white/10 text-slate-400")}>{c}</button>)}</div>
    {games.map(g=><section key={g.id} className="glass rounded-3xl p-5"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="neon-text text-2xl font-black">{g.away} @ {g.home}</h2><span className="font-black text-slate-200">{g.result?g.result.away_score+" – "+g.result.home_score:"Result unavailable"}</span></div>
      <p className="mt-2 text-xs text-slate-400">Archived {new Date(g.captured_at).toLocaleString("en-US",{timeZone:"America/Chicago"})} CT</p>
      <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">{g.selections.filter(p=>filter==="All"||p.category===filter).map((p,i)=><article key={p.label+i} className={"rounded-2xl border p-4 "+tone(p.status)}><div className="flex justify-between gap-3 text-xs font-bold"><span>{p.period?p.period+" · ":""}{p.category}</span><span>{status(p.status)}</span></div><div className="mt-3 text-lg font-black">{p.label}</div><div className="mt-2 flex justify-between text-sm"><span>{typeof p.probability==="number"?(p.probability*100).toFixed(1)+"%":"—"}</span>{typeof p.odds==="number"&&<span>{p.odds>0?"+":""}{p.odds}</span>}</div></article>)}</div>
      <details className="mt-4 text-xs text-slate-400"><summary className="cursor-pointer font-bold">Original archived projection and market data</summary><pre className="mt-3 max-h-80 overflow-auto whitespace-pre-wrap break-all rounded-xl bg-black/30 p-3">{JSON.stringify(g.feeds,null,2)}</pre></details>
    </section>)}
    <p className="text-center text-xs text-slate-500">Archived pregame model selections only. Unsupported settlement markets remain ungraded; hit rate excludes ungraded selections and pushes.</p>
    </>}
    </>}
  </div></Shell>;
}
