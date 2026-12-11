"use client";
import {Fragment,useEffect,useState} from "react";
import {AppShell} from "@/components/AppShell";
import Image from "next/image";
import {usePathname} from "next/navigation";
import PreviousEmptySlate from "@/components/PreviousEmptySlate";
import {PickCard,alphaPickTabs} from "@/components/AlphaPicks";
import {PreviousTabs,PreviousTicker,PreviousPerformance,PreviousHowTo,previousTab,type PreviousView} from "@/components/previous/PreviousControls";
import type {Sport,Ticket,MainTab} from "@/lib/alphaPickEngine";
import {teamLogoMap} from "@/lib/teamLogos";
import {ArchivedProjectionMarkets} from "@/components/previous/ArchivedProjectionMarkets";
import {archivedPeriods,archivedGrades} from "@/components/previous/archivedProjections";
import {soccerLogo} from "@/lib/internationalSoccerLogos";

type Selection={label:string;category:string;odds?:number;probability:number|null;period?:string;status?:string};
type Game={id:string;away:string;home:string;start:string;captured_at:string;projection?:Record<string,any>;result?:{away_score:number;home_score:number;periods?:Record<string,[number,number]>};selections:Selection[];feeds:Record<string,any>;latest_pregame?:Omit<Game,"latest_pregame"|"result">};
type Group={mode:MainTab;category:string;tickets:(Ticket & {status?:string})[]};
type Slot={captured_at:string;groups:Group[]};
type Archive={previous_date:string|null;days:Record<string,Record<string,Game>>;tickets?:Record<string,Record<string,Slot>>};
const names:Record<string,string>={nba:"NBA",nfl:"NFL",nhl:"NHL",mlb:"MLB",wnba:"WNBA",mls:"MLS",ufc:"UFC","ncaa-basketball":"NCAA Basketball","ncaa-football":"NCAA Football","ncaa-baseball":"NCAA Baseball"};
const grade=(s?:string)=>s==="win"?"✓ Correct":s==="loss"?"✕ Incorrect":s==="push"?"Push":s==="void"?"Void":"Ungraded";
const tone=(s?:string)=>s==="win"?"border-emerald-400/40 bg-emerald-950/60 text-emerald-100":s==="loss"?"border-red-500/40 bg-red-950/70 text-red-100":s==="push"||s==="void"?"border-white/10 bg-slate-900/60 text-slate-300":"border-amber-300/20 bg-amber-950/20 text-amber-100";
const modes:MainTab[]=["parlay","straight","lotto"];
const modeLabel=(m:MainTab)=>m==="parlay"?"Parlays":m==="straight"?"Straight Bets":"Lottos";
const formatTime=(s:string)=>{const d=new Date(s);return Number.isNaN(d.valueOf())?"Time unavailable":d.toLocaleTimeString("en-US",{timeZone:"America/Chicago",hour:"numeric",minute:"2-digit"})+" CT"};
const stamp=(s:string)=>{const d=new Date(s);return Number.isNaN(d.valueOf())?"Capture time unavailable":d.toLocaleString("en-US",{timeZone:"America/Chicago"})+" CT"};
const number=(v:unknown):v is number=>typeof v==="number"&&Number.isFinite(v);
const pct=(p:number|null|undefined)=>number(p)?(p*100).toFixed(1)+"%":"—";
const price=(p:number|undefined)=>number(p)?(p>0?"+":"")+p:"—";
const probability=(p:number|undefined)=>number(p)&&Math.abs(p)>=100?(p>0?100/(p+100):-p/(100-p)):null;
function sourceRows(g:Game){return [g.projection??g.feeds?.projection??{},...Object.values(g.feeds??{}).flatMap(x=>Array.isArray(x?.games)?x.games:[])];}
type TeamMetadata=Record<string,unknown>;
const normalized=(v:unknown)=>typeof v==="string"?v.trim().toLowerCase().replace(/[^a-z0-9]/g,""):"";
const safeLogo=(v:unknown):v is string=>typeof v==="string"&&/^(https:\/\/|\/[^/])/.test(v);
function teamMeta(g:Game,side:"away"|"home",teams:TeamMetadata[]){
 const rows=sourceRows(g),ids=new Set(rows.map(r=>r[side+"_team_id"]).filter(v=>v!=null).map(String));
 const names=new Set([g[side],...rows.flatMap(r=>[r[side+"_abbr"],r[side+"_abbreviation"],r[side+"_team"],r[side+"_name"]])].map(normalized).filter(Boolean));
 const byId=teams.filter(t=>(t.id!=null&&ids.has(String(t.id)))||(t.team_id!=null&&ids.has(String(t.team_id))));
 if(byId.length===1)return byId[0];
 const matches=teams.filter(t=>[t.abbr,t.abbreviation,t.name,t.full_name,t.team_name,...(Array.isArray(t.aliases)?t.aliases:[])].some(v=>names.has(normalized(v))&&normalized(v)!==""));
 return matches.length===1?matches[0]:undefined;
}
function teamCode(g:Game,side:"away"|"home",teams:TeamMetadata[]){
 const team=teamMeta(g,side,teams);
 const values=[team?.abbr,team?.abbreviation,...sourceRows(g).flatMap(r=>[r[side+"_abbr"],r[side+"_abbreviation"]]),g[side]];
 return values.find((v):v is string=>typeof v==="string"&&/^[A-Z0-9]{2,4}$/.test(v));
}
function teamLogo(g:Game,side:"away"|"home",sport:string,teams:TeamMetadata[]=[]):string|undefined{
 const team=teamMeta(g,side,teams);
 for(const row of sourceRows(g)){
  const logo=row[side+"_logo"]??row[side+"_team_logo"];if(safeLogo(logo))return logo;
 }
 if(safeLogo(team?.logo))return team.logo;
 if(sport==="mls")return soccerLogo(typeof team?.name==="string"?team.name:g[side])??undefined;
 const abbr=teamCode(g,side,teams)??(sport==="mlb"?teamLogoMap[g[side]]:undefined);
 if(!abbr)return undefined;
 if(sport==="nhl")return "https://assets.nhle.com/logos/nhl/svg/"+abbr+"_light.svg";
 const league=["nba","nfl","wnba","mlb"].includes(sport)?sport:null;
 const code=sport==="nba"&&abbr==="NOP"?"no":sport==="nba"&&abbr==="BKN"?"bkn":abbr.toLowerCase();
 return league?"https://a.espncdn.com/i/teamlogos/"+league+"/500/"+code+".png":undefined;
}
function ProjectionCard({game:g,selections,sport,teams,filter,onResetFilter}:{game:Game;selections:Selection[];sport:string;teams:TeamMetadata[];filter:string;onResetFilter:()=>void}){
 const grouped=new Map<string,Selection[]>();
 for(const p of selections){const key=p.category||"Other projections";grouped.set(key,[...(grouped.get(key)??[]),p]);}
 const fight=sport==="ufc";
 return <section className="glass rounded-3xl p-4 sm:p-5">
  <div className="text-center"><p className="text-xs font-black uppercase tracking-widest text-cyan-200">Archived {fight?"Fight":"Game"} Projections</p><h2 className="neon-text mt-2 text-2xl font-black sm:text-4xl">{g.away} {fight?"vs":"@"} {g.home}</h2><p className="mt-2 text-xs text-slate-400">{formatTime(g.start)} · Captured {stamp(g.captured_at)}</p></div>
  <div className="mt-4 grid gap-3 sm:grid-cols-2">{(["away","home"] as const).map((side,i)=><div key={side} className={"rounded-2xl border p-4 text-center "+(i?"border-pink-300/25 bg-pink-300/5":"border-cyan-300/25 bg-cyan-300/5")}><div className="flex items-center justify-center gap-2">{teamLogo(g,side,sport,teams)&&<img src={teamLogo(g,side,sport,teams)} alt="" className="h-10 w-10 object-contain" onError={e=>{e.currentTarget.style.display="none"}}/>}<h3 className="font-black">{g[side]}</h3></div></div>)}</div>
  {!fight&&<ArchivedProjectionMarkets key={g.id} game={g} sport={sport} filter={filter} onResetFilter={onResetFilter}/>}
  {!selections.length?(fight?<p className="py-6 text-center text-slate-400">No archived selections in this category for this matchup.</p>:null):<div className="mt-4 grid gap-4 xl:grid-cols-2">{[...grouped].map(([category,items])=><article key={category} className="rounded-2xl border border-white/10 bg-slate-950/40 p-4"><h3 className="mb-3 text-center text-xs font-black uppercase tracking-widest text-cyan-200">{category}</h3><div className="grid gap-3 sm:grid-cols-2">{items.map((p,i)=>{const market=probability(p.odds),edge=market!==null&&number(p.probability)?(p.probability-market)*100:null;return <div key={p.label+i} className={"rounded-xl border p-3 "+tone(p.status)}><div className="flex flex-wrap items-center justify-between gap-2 text-xs font-black">{p.period&&<span>{p.period}</span>}<span>{grade(p.status)}</span></div><p className="mt-2 font-black text-white">{p.label} <span className="text-pink-200">{price(p.odds)}</span></p><div className="mt-3 grid grid-cols-3 gap-1">{[["Market Prob.",pct(market)],["Alpha Prob.",pct(p.probability)],["Margin Edge",edge===null?"—":edge.toFixed(1)+" pp"]].map(([label,value])=><div key={label} className="rounded-lg border border-white/10 bg-black/20 p-2"><p className="text-[9px] font-black uppercase text-slate-400">{label}</p><p className="mt-1 text-xs font-black tabular-nums">{value}</p></div>)}</div></div>})}</div></article>)}</div>}
  <details className="mt-4 text-xs text-slate-400"><summary className="cursor-pointer font-bold">Original archived projection and market data</summary><pre className="mt-3 max-h-80 overflow-auto whitespace-pre-wrap break-all rounded-xl bg-black/30 p-3">{JSON.stringify(g.feeds,null,2)}</pre></details>
 </section>;
}
export default function PreviousSlate({sport}:{sport:string}){
 const section=usePathname().split("/previous")[1]?.split("/").filter(Boolean)[0]??"";
 const [data,setData]=useState<Archive|null>(null),[loading,setLoading]=useState(true),[failed,setFailed]=useState(false);
 const [teamData,setTeamData]=useState<{sport:string;rows:TeamMetadata[]}>({sport:"",rows:[]});
 const teams=teamData.sport===sport?teamData.rows:[];
 useEffect(()=>{const controller=new AbortController();const paths:Record<string,string>={nba:"nba/teams.json",nfl:"nfl/teams.json",wnba:"wnba/teams.json","ncaa-basketball":"ncaa/basketball/teams.json","ncaa-football":"ncaa/football/teams.json",mls:"mls/slate.json","ncaa-baseball":"ncaa/baseball/team_stats.json"};const path=paths[sport];if(!path)return;fetch("/data/"+path,{cache:"no-store",signal:controller.signal}).then(r=>r.ok?r.json():null).then(d=>{if(!controller.signal.aborted)setTeamData({sport,rows:Array.isArray(d)?d:Array.isArray(d?.teams)?d.teams:[]})}).catch(()=>{});return()=>controller.abort()},[sport]);
 const [view,setView]=useState<PreviousView>(section==="alpha-picks"?"Alpha Picks":"Projections"),[filter,setFilter]=useState("All"),[id,setId]=useState(""),[mode,setMode]=useState<MainTab>("parlay"),[market,setMarket]=useState("moneyline"),[slot,setSlot]=useState("current");
 useEffect(()=>{let active=true;setLoading(true);setData(null);setFailed(false);setId("");setFilter("All");setSlot("current");setMarket("moneyline");fetch("/data/previous/"+sport+"/archive.json",{cache:"no-store"}).then(r=>{if(r.status===404)return null;if(!r.ok)throw Error("Archive unavailable");return r.json()}).then(d=>{if(d!==null&&(!d||typeof d.days!=="object"||d.days===null))throw Error("Invalid archive");if(active)setData(d)}).catch(()=>{if(active)setFailed(true)}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[sport]);
 useEffect(()=>{setView(section==="alpha-picks"?"Alpha Picks":"Projections");setFilter("All")},[section]);
 const games=Object.values(data?.previous_date?data.days[data.previous_date]??{}:{}).map(g=>{const p=g.latest_pregame;return p&&p.id===g.id&&p.away===g.away&&p.home===g.home&&Number.isFinite(Date.parse(p.captured_at))&&Date.parse(p.captured_at)<Date.parse(p.start)?{...g,...p,result:g.result}:g}).sort((a,b)=>a.start.localeCompare(b.start));
 const active=games.find(g=>g.id===id)??games[0];
 const slots=data?.previous_date?data.tickets?.[data.previous_date]??{}:{};
 const activeSlot=slots[slot]??slots.current??slots.next??Object.values(slots)[0];
 const groups=(activeSlot?.groups??[]).filter(g=>g.mode===mode);
 const liveTabs=alphaPickTabs(sport.replace("ncaa-","ncaa/") as Sport);
 const tabs=[...liveTabs,...groups.filter(g=>!liveTabs.some(t=>t.id===g.category)).map(g=>({id:g.category,label:g.category.replace(/_/g," ")}))];
 const selectedMarket=tabs.some(t=>t.id===market)?market:tabs[0]?.id;
 const tickets=groups.find(g=>g.category===selectedMarket)?.tickets??[];
 const teamMarketCategories=new Set(["Projected winner","Moneylines","Spreads","Over / Unders","Period Moneylines","Period Spreads","Period Totals","Team Totals","Period Team Totals"]);
 // First Basket belongs to archived Alpha Picks, not game projections or their hit rate.
 const legacy=(g:Game)=>(g.selections??[]).filter(p=>p.category!=="First Basket"&&(sport==="ufc"||!teamMarketCategories.has(p.category)));
 const all=games.flatMap(g=>[...legacy(g),...archivedGrades(g,sport)]);
 const marketCategories=games.flatMap(g=>archivedPeriods(g,sport).flatMap(p=>p.markets.map(m=>m.category)));
 const categories=["All",...new Set([...marketCategories,...all.map(p=>p.category)])];
 const currentFilter=categories.includes(filter)?filter:"All";
 const filtered=all.filter(p=>currentFilter==="All"||p.category===currentFilter);
 const home=sport==="mlb"?"/":"/"+sport.replace("ncaa-","ncaa/");
 const dateText=data?.previous_date?new Date(data.previous_date+"T12:00:00Z").toLocaleDateString("en-US",{timeZone:"America/Chicago",weekday:"long",month:"long",day:"numeric",year:"numeric"}):"Archived results";
 const inherited=["nba","nfl","nhl","wnba","ufc"].includes(sport);
 const Shell=inherited?Fragment:AppShell;
 const choose=(v:PreviousView)=>{setView(v);setFilter("All")};
 return <Shell>{!inherited&&<div className="mb-3 flex justify-center pt-8"><Image src="/follow-alpha.png" alt="Follow The Alpha" width={640} height={180} priority className="h-auto w-[560px] max-w-full object-contain"/></div>}
 <main className="mx-auto max-w-7xl space-y-5 pb-16 pt-4">
 {section==="how-to"?<PreviousHowTo sport={names[sport]}/>:<>
 <header className="text-center"><h1 className="neon-text text-3xl font-black sm:text-5xl">{names[sport]} Previous Slate</h1><p className="mt-2 text-sm font-bold text-slate-400">{dateText}</p></header>
 {loading?<p className="glass rounded-3xl p-8 text-center">Loading previous slate…</p>:!games.length&&!Object.keys(slots).length?<PreviousEmptySlate sport={names[sport]} home={home} unavailable={failed}/>:<>
 <PreviousTicker sport={sport} games={games.map(g=>({id:g.id,away:g.away,home:g.home,time:formatTime(g.start),score:g.result&&sport!=="ufc"&&number(g.result.away_score)&&number(g.result.home_score)?"Final: "+g.result.away_score+" – "+g.result.home_score:undefined,awayLogo:teamLogo(g,"away",sport,teams),homeLogo:teamLogo(g,"home",sport,teams),awayCode:teamCode(g,"away",teams),homeCode:teamCode(g,"home",teams)}))} selected={active?.id} onSelect={v=>{setId(v);setView("Projections")}}/>
 <PreviousPerformance statuses={view==="Projections"?filtered.map(p=>p.status):tickets.map(t=>t.status)}/>
 <PreviousTabs view={view} onChange={choose}/>
 {view==="Projections"?<>
 <div role="group" aria-label="Projection categories" className="flex flex-wrap justify-center gap-2">{categories.map(c=><button type="button" key={c} aria-pressed={currentFilter===c} className={previousTab(currentFilter===c,true)} onClick={()=>setFilter(c)}>{c}</button>)}</div>
 {active?<ProjectionCard game={active} sport={sport} teams={teams} filter={currentFilter} onResetFilter={()=>setFilter("All")} selections={legacy(active).filter(p=>currentFilter==="All"||p.category===currentFilter)}/>:<p className="glass rounded-2xl p-6 text-center text-slate-400">No archived projections.</p>}
 </>:<section className="space-y-5">
 {Object.keys(slots).length>1&&<div className="flex flex-wrap justify-center gap-2">{Object.keys(slots).map(v=><button type="button" key={v} className={previousTab(activeSlot===slots[v])} aria-pressed={activeSlot===slots[v]} onClick={()=>setSlot(v)}>{v==="current"?"Next Slate archive":v==="next"?"Future Slate archive":v}</button>)}</div>}
 <div className="flex flex-wrap justify-center gap-2">{modes.map(v=><button type="button" key={v} aria-pressed={mode===v} className={previousTab(mode===v)} onClick={()=>setMode(v)}>{modeLabel(v)}</button>)}</div>
 <div className="flex flex-wrap justify-center gap-2">{tabs.map(t=><button type="button" key={t.id} aria-pressed={selectedMarket===t.id} className={previousTab(selectedMarket===t.id,true)} onClick={()=>setMarket(t.id)}>{t.label}</button>)}</div>
 {activeSlot&&<p className="text-center text-xs text-slate-400">Archived {stamp(activeSlot.captured_at)}</p>}
 {tickets.length?<div className="grid items-stretch gap-5 md:grid-cols-2 xl:grid-cols-3">{tickets.map((t,i)=><PickCard key={mode+selectedMarket+i} ticket={t} index={i} category={mode} sport={sport.replace("ncaa-","ncaa/") as Sport} graded showGambly={false}/>)}</div>:<p className="glass rounded-2xl p-6 text-center text-slate-400">No archived qualifying tickets for this category.</p>}
 </section>}
 <p className="text-center text-xs text-slate-500">Archived selections only · Hit rate excludes ungraded selections, pushes and voids.</p>
 </>}</>}
 </main></Shell>;
}
