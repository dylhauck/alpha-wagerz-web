"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { Search, Trophy } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import AlphaPicks from "@/components/AlphaPicks";
import BasketballSlate from "@/components/ncaa/BasketballSlate";
import BasketballInjuryReport from "@/components/ncaa/BasketballInjuryReport";
import FootballSlate from "@/components/ncaa/FootballSlate";
import BasketballProjections from "@/components/ncaa/BasketballProjections";
import FootballProjections from "@/components/ncaa/FootballProjections";

type Sport="basketball"|"football";
type Props={sport:Sport;next:boolean;view:string};
type ATSRecord={wins:number;losses:number;pushes:number;record:string;games_with_line:number;ats_pct:number|null;source:string;as_of:string;status?:string};
type Block={ats?:ATSRecord|null;season?:string;games?:number;record?:{wins:number;losses:number;win_pct:number|null};per_game?:Record<string,number|null>};
type Row={team?:string;team_name?:string;player_name?:string;position?:string;status?:string;detail?:string;source?:string;report_date?:string;current_season?:Block;last_season?:Block;career?:Block};
type Team={abbr:string;name:string;logo?:string};
type Column={key:string;label:string;read:(r:Row)=>string|number|null|undefined;sortValue?:(r:Row)=>number|null|undefined};
const heading="text-3xl font-black neon-text sm:text-5xl";
const seasonLabel=(sport:Sport,year:string)=>/^\d{4}$/.test(year)?(sport==="basketball"?`${Number(year)-1}–${year.slice(-2)} Season`:`${year} Season`):"";
const cell="whitespace-nowrap px-3 py-3 text-center text-sm font-bold";
const fmt=(v:unknown)=>typeof v==="number"&&Number.isFinite(v)?Number(v.toFixed(2)).toString():v==null?"—":String(v);

function CollegeTable({sport,next,view}:{sport:Sport;next:boolean;view:string}){
 const [rows,setRows]=useState<Row[]>([]),[teams,setTeams]=useState<Team[]>([]);
 const [status,setStatus]=useState("loading"),[search,setSearch]=useState("");
 const [seasons,setSeasons]=useState({current:"",last:""});
 const [scope,setScope]=useState<"current_season"|"last_season">("current_season");
 const [sort,setSort]=useState({key:"games",desc:true});
 const root="/data/ncaa/"+sport;
 const name=sport==="basketball"?"NCAA Basketball":"NCAA Football";
 const centeredSearch=view==="teams"||view==="players";
 useEffect(()=>{
  let alive=true;
  const folder=root+(next?"/next":"");
  const path=view==="teams"?root+"/team_stats.json":view==="players"?root+"/player_stats.json":folder+"/injuries.json";
  Promise.all([fetch(path,{cache:"no-store"}).then(async r=>{if(!r.ok)throw Error("missing");return r.json()}),fetch(root+"/teams.json",{cache:"no-store"}).then(r=>r.ok?r.json():[])]).then(([data,t])=>{
   if(!alive)return;
   const list=view==="teams"?data.teams:view==="players"?data.players:data.injuries;
   if(!Array.isArray(list))throw Error("invalid");
   setTeams(Array.isArray(t)?t:[]);setRows(list);setStatus(data.status==="unavailable"||(view==="injuries"&&!list.length)?"unavailable":view==="injuries"&&data.status==="partial"?"partial":"ok");
   setSeasons({current:String(data.current_season??""),last:String(data.last_season??"")});
  }).catch(()=>{if(alive)setStatus("unavailable")});
  return()=>{alive=false};
 },[root,view,next]);
 const columns:Column[]=useMemo(()=>{
  const stat=(k:string)=>(r:Row)=>r[scope]?.per_game?.[k];
  if(view==="injuries")return [{key:"player",label:"Player",read:r=>r.player_name},{key:"team",label:"Team",read:r=>r.team},{key:"position",label:"Pos",read:r=>r.position},{key:"status",label:"Status",read:r=>r.status},{key:"detail",label:"Details",read:r=>r.detail},{key:"updated",label:"Updated",read:r=>r.report_date?.slice(0,10)},{key:"source",label:"Source",read:r=>r.source}];
  const common:Column[]=[{key:"name",label:view==="teams"?"Team":"Player",read:r=>view==="teams"?r.team_name:r.player_name},
   ...(view==="players"?[{key:"team",label:"Last Recorded Team",read:(r:Row)=>r.team},{key:"position",label:"Pos",read:(r:Row)=>r.position}]:[]),
   {key:"games",label:"Games",read:r=>r[scope]?.games}];
  if(view==="teams")return [...common,{key:"wins",label:"W",read:r=>r[scope]?.record?.wins},{key:"losses",label:"L",read:r=>r[scope]?.record?.losses},{key:"winpct",label:"Win %",read:r=>r[scope]?.record?.win_pct==null?null:100*r[scope]!.record!.win_pct!},{key:"pf",label:"Points/G",read:stat("pts")},{key:"pa",label:"Allowed/G",read:stat("pts_allowed")},{key:"diff",label:"Margin/G",read:stat("point_diff")},{key:"ats_record",label:"ATS Record",read:(r:Row)=>r[scope]?.ats?.record,sortValue:(r:Row)=>r[scope]?.ats?.wins},{key:"ats_pct",label:"ATS%",read:(r:Row)=>r[scope]?.ats?.ats_pct}];
  const fields=sport==="basketball"?[["min","MIN/G"],["pts","PTS/G"],["reb","REB/G"],["ast","AST/G"],["stl","STL/G"],["blk","BLK/G"],["tov","TOV/G"],["fg3m","3PM/G"]]:[["pass_yards","Pass Yds/G"],["pass_tds","Pass TD/G"],["rush_yards","Rush Yds/G"],["rush_tds","Rush TD/G"],["receptions","Rec/G"],["receiving_yards","Rec Yds/G"],["receiving_tds","Rec TD/G"]];
  return [...common,...fields.map(([key,label])=>({key,label,read:stat(key)}))];
 },[scope,view,sport]);
 const filtered=useMemo(()=>{
  const col=columns.find(c=>c.key===sort.key)??columns[0];
  return rows.filter(r=>[r.player_name,r.team_name,r.team,r.position,r.status].some(v=>String(v??"").toLowerCase().includes(search.toLowerCase()))).sort((a,b)=>{
   const av=col.sortValue?col.sortValue(a):col.read(a),bv=col.sortValue?col.sortValue(b):col.read(b);if(av==null)return bv==null?0:1;if(bv==null)return -1;
   const diff=typeof av==="number"&&typeof bv==="number"?av-bv:String(av).localeCompare(String(bv));
   return sort.desc?-diff:diff;
  });
 },[columns,rows,search,sort]);
 const isInjuries=view==="injuries";
 const [page,setPage]=useState(0);
 const pageSize=isInjuries?100:25;
 const totalPages=Math.max(1,Math.ceil(filtered.length/pageSize));
 const maxPage=totalPages-1;
 const activePage=Math.min(page,maxPage);
 const pageStart=activePage*pageSize;
 const selectedSeason=seasonLabel(sport,scope==="last_season"?seasons.last:seasons.current)||(scope==="last_season"?"Last Season":"Current Season");
 return <main className="space-y-5 pb-16">
  {isInjuries&&<div className="flex flex-col items-center justify-center gap-3 text-center">
   <h1 className="text-3xl font-black neon-text">{name} Injury Report</h1>
   <div className="rounded-full border border-cyan-300/25 bg-cyan-300/10 px-5 py-2 text-center text-xs font-black uppercase tracking-[0.2em] text-cyan-200">{status==="loading"?"Loading Injury Data":status==="unavailable"?"Injury Data Unavailable":`${rows.length} ${name} Injuries Loaded`}</div>
  </div>}
  <section className="glass overflow-hidden rounded-3xl">
   {!isInjuries&&<div className="border-b border-white/10 px-6 py-7">
    <div className="mx-auto flex max-w-5xl flex-col items-center text-center">
     <h1 className={heading}>{name} {view==="teams"?"Teams":"Players"}</h1>
     <div className="mt-3 flex items-center justify-center gap-2 text-sm font-bold text-slate-400"><Trophy size={16} className="text-cyan-300"/><span>{selectedSeason} Per-Game Averages</span></div>
     <div className="mt-6 flex flex-wrap justify-center gap-2">{(["current_season","last_season"] as const).map(x=><button key={x} type="button" aria-pressed={scope===x} onClick={()=>{setScope(x);setPage(0)}} className={"rounded-xl border px-4 py-2 text-xs font-black uppercase tracking-wide transition "+(scope===x?"border-pink-300/60 bg-pink-500/15 text-pink-100":"border-white/10 bg-slate-950/40 text-slate-400 hover:border-cyan-300/35 hover:text-cyan-100")}>{x==="current_season"?"Current Season":"Last Season"}</button>)}</div>
     {centeredSearch&&<>
      <div className="relative mt-5 w-full max-w-[360px]">
       <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"/>
       <input type="text" aria-label={view==="players"?"Search players":"Search teams"} value={search} onChange={e=>{setSearch(e.target.value);setPage(0)}} placeholder={view==="players"?"Search player...":"Search team..."} className="w-full rounded-xl border border-white/10 bg-slate-950/60 py-3 pl-11 pr-4 text-sm font-bold text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-300/50"/>
      </div>
      <div className="mt-4 flex flex-wrap justify-center gap-3"><div className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-4 py-2 text-xs font-black uppercase tracking-[0.14em] text-cyan-200">{filtered.length.toLocaleString()} {view==="players"?"Players":"Teams"} Loaded</div></div>
     </>}
    </div>
   </div>}
   <div className="p-4">
   {!centeredSearch&&<div className={"mb-4 flex flex-wrap items-center gap-3 "+(isInjuries?"justify-center":"justify-between")}>
    <input aria-label="Search table" value={search} onChange={e=>{setSearch(e.target.value);setPage(0)}} placeholder="Search..." className="rounded-xl border border-white/10 bg-slate-950 px-4 py-2 text-sm text-white"/>
    {!isInjuries&&<span className="text-xs font-bold uppercase tracking-wider text-slate-400">{filtered.length} {view} loaded</span>}
   </div>}
   {isInjuries&&status==="partial"&&<p className="mb-3 text-center text-xs text-slate-400">Reported availability only · unlisted players are not confirmed healthy.</p>}
   {status==="loading"?<p className="p-6 text-center text-slate-400">Loading college data…</p>:status==="unavailable"?<p className="p-6 text-center text-slate-400">{isInjuries?"No verified injury reports were received. Player availability is unconfirmed.":`Verified ${view} data has not been published.`}</p>:!filtered.length?<p className="p-6 text-center text-slate-400">No matching records reported.</p>:<>
    <div className="table-scroll"><table className="w-full text-white"><thead><tr className="border-b border-cyan-300/20">{columns.map(c=><th key={c.key} className={cell}><button onClick={()=>{setSort(s=>({key:c.key,desc:s.key===c.key?!s.desc:true}));setPage(0)}} className="text-cyan-200">{c.label}{sort.key===c.key?(sort.desc?" ↓":" ↑"):""}</button></th>)}</tr></thead><tbody>{filtered.slice(pageStart,pageStart+pageSize).map((r,i)=><tr key={i} className="border-b border-white/5 hover:bg-white/5">{columns.map((c,j)=><td key={c.key} className={cell+(j===0&&view!=="players"?" text-left":c.key==="ats_pct"?" text-cyan-100":"")} title={c.key.startsWith("ats_")&&r[scope]?.ats?`${r[scope]!.ats!.source} · ${r[scope]!.ats!.games_with_line} games with a line · as of ${r[scope]!.ats!.as_of.slice(0,10)}${r[scope]!.ats!.status==="stale"?" (cached; refresh unavailable)":""}`:undefined}>{j===0&&view==="teams"?<span className="flex items-center gap-3">{teams.find(t=>t.abbr===r.team)?.logo&&<img alt="" src={teams.find(t=>t.abbr===r.team)!.logo} className="h-8 w-8 object-contain"/>}{fmt(c.read(r))}</span>:c.key==="ats_pct"&&typeof c.read(r)==="number"?Number(c.read(r)).toFixed(1)+"%":fmt(c.read(r))}</td>)}</tr>)}</tbody></table></div>
    {isInjuries?maxPage>0&&<div className="mt-4 flex items-center justify-center gap-4 text-sm text-slate-300"><button disabled={!activePage} onClick={()=>setPage(activePage-1)}>Previous</button><span>{activePage+1} / {maxPage+1}</span><button disabled={activePage>=maxPage} onClick={()=>setPage(activePage+1)}>Next</button></div>:(
     <nav aria-label={name+" "+view+" pagination"} className="mt-4 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-4 sm:flex-row">
      <div className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">
       Showing {pageStart+1}-{Math.min(pageStart+pageSize,filtered.length)} of {filtered.length}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3">
       <button type="button" onClick={()=>setPage(Math.max(0,activePage-1))} disabled={activePage<=0} className="rounded-xl border border-cyan-300/20 bg-cyan-300/10 px-4 py-2 text-xs font-black uppercase tracking-[0.12em] text-cyan-100 transition hover:bg-cyan-300/15 disabled:cursor-not-allowed disabled:opacity-35">Previous</button>
       <div className="min-w-[110px] text-center text-xs font-black uppercase tracking-[0.12em] text-slate-300">Page {activePage+1} of {totalPages}</div>
       <button type="button" onClick={()=>setPage(Math.min(maxPage,activePage+1))} disabled={activePage>=maxPage} className="rounded-xl border border-cyan-300/20 bg-cyan-300/10 px-4 py-2 text-xs font-black uppercase tracking-[0.12em] text-cyan-100 transition hover:bg-cyan-300/15 disabled:cursor-not-allowed disabled:opacity-35">Next</button>
      </div>
     </nav>
    )}
   </>}
   </div>
  </section>
 </main>;
}
function CollegeInfo({sport,view}:{sport:Sport;view:string}){
 const name=sport==="basketball"?"NCAA Basketball":"NCAA Football";
 return <section className="glass rounded-3xl p-6 text-white"><div className="flex justify-center text-center"><h1 className={heading}>{name} {view==="weather"?"Weather Report":"How To"}</h1></div>
 {view==="weather"?<p className="mt-6 text-center text-slate-400">Verified college stadium weather is not yet published.</p>:<div className="mx-auto mt-6 max-w-3xl space-y-4 text-slate-300"><p><strong className="text-cyan-200">Slate Summary:</strong> Browse scheduled games and choose a matchup.</p><p><strong className="text-cyan-200">Projections:</strong> Full game and {sport==="basketball"?"first and second half":"quarter and half"} estimates come from observed college scoring history, not NBA or NFL data. Market odds are separate from Alpha probabilities. Missing odds or insufficient history remain unavailable.</p><p><strong className="text-cyan-200">Alpha Picks:</strong> Only verified sportsbook prices paired with modeled probabilities qualify. College scoring estimates are preliminary and not calibrated. Player-specific markets require additional validated player models.</p></div>}
 </section>;
}

export default function CollegeSection({sport,next,view}:Props){
 const [day,setDay]=useState("");
 useEffect(()=>{
  let alive=true;
  fetch("/data/ncaa/"+sport+(next?"/next":"")+"/slate.json",{cache:"no-store"}).then(r=>r.ok?r.json():null).then(d=>{
   if(!alive||typeof d?.slate_date!=="string")return;
   const dt=new Date(d.slate_date+"T12:00:00Z");
   if(Number.isFinite(dt.valueOf()))setDay(dt.toLocaleDateString("en-US",{timeZone:"America/Chicago",weekday:"long",month:"long",day:"numeric",year:"numeric"}));
  }).catch(()=>{});
  return()=>{alive=false};
 },[sport,next]);
 return <AppShell><div className="mb-3 flex flex-col items-center pt-8"><div className="flex h-[92px] w-full items-center justify-center overflow-hidden"><Image src="/follow-alpha.png" alt="Follow The Alpha" width={640} height={180} priority className="h-auto w-[560px] max-w-full object-contain"/></div><div className="-mt-2 text-center text-xs font-bold uppercase tracking-[0.3em] text-slate-400">{day}</div></div>
 {view==="slate"?(sport==="basketball"?<BasketballSlate/>:<FootballSlate/>):view==="projections"?(sport==="basketball"?<BasketballProjections/>:<FootballProjections/>):view==="alpha-picks"?<AlphaPicks sport={sport==="basketball"?"ncaa/basketball":"ncaa/football"} next={next}/>:view==="injuries"&&sport==="basketball"?<BasketballInjuryReport key={next?"next":"current"} next={next}/>:view==="teams"||view==="players"||view==="injuries"?<CollegeTable sport={sport} next={next} view={view}/>:<CollegeInfo sport={sport} view={view}/>}
 </AppShell>;
}
