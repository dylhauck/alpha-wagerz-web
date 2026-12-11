"use client";
import {PreviousTabs,PreviousPerformance,previousTab} from "@/components/previous/PreviousControls";
import {useEffect,useMemo,useState} from "react";
import {MostConfidentBet} from "@/components/projections/MostConfidentBet";
type Scope="career"|"ufc";
type Summary={bouts?:number;wins?:number;losses?:number;draws?:number;no_contests?:number;other?:number;ko_wins?:number;submission_wins?:number;decision_wins?:number;finish_rate?:number|null;win_rate?:number|null;win_streak?:number;average_minutes?:number|null;last_fight?:string|null};
type RecordData={wins:number;losses:number;draws:number;no_contests?:number;other?:number};
type HistoricalBout={date:string;result:string;method?:string;round?:string;time?:string};
type Forecast={win_probability_a?:number|null;win_probability_b?:number|null;method_probabilities?:Record<string,number>};
type Fighter={name:string;rating?:number|null;career_rating?:number|null;career_stats?:Summary;ufc_stats?:Summary;wins?:number|null;losses?:number|null;other?:number|null;career_record?:RecordData;stats?:Record<string,number|null>;history?:HistoricalBout[];last_fight?:string|null;physical?:{height_in?:number|null;reach_in?:number|null;stance?:string|null}};
type Quote={type:string;pick?:string;odds?:number;probability?:number|null;model_status?:string};
type Outcome={side:"a"|"b";method:string;round:number;half:number;probability:number};
type Fight={winner?:"a"|"b"|"draw";market_win_probabilities?:{a:number;b:number;draw?:number;books:number;kind:"two_way"|"three_way";source:string};draw_probability?:number|null;distance_probability?:number|null;round_totals?:Record<string,number>;round_totals_under?:Record<string,number>;round_probabilities?:Record<string,number>;outcomes?:Outcome[];analysis_scopes?:Partial<Record<Scope,Forecast>>;id:string;fighter_a:string;fighter_b:string;weight_class?:string;status?:string;win_probability_a?:number|null;win_probability_b?:number|null;win_model_status?:string;win_model_cohort?:string;method_probabilities?:Record<string,number>;method_model_status?:string;comparison?:(Fighter|null)[];markets?:Quote[];scheduled_rounds?:number;session_start_time?:string;session_time_source?:string;scheduled_time?:string;card_order?:number;card_order_source?:string};
type Event={id:string;name?:string;date:string;fights?:Fight[]};
const methodsList=[["KO/TKO","ko_wins"],["Decision","decision_wins"]] as const;
function scopedRecord(f:Fighter|null|undefined,scope:Scope):RecordData|null{
 if(scope==="career")return f?.career_record??(f?.wins!=null&&f.losses!=null&&f.other!=null?{wins:f.wins,losses:f.losses,draws:f.other}:null);
 const u=f?.ufc_stats;
 if(u?.wins!=null&&u.losses!=null)return {wins:u.wins,losses:u.losses,draws:u.draws??0,no_contests:u.no_contests,other:u.other};
 if(f?.wins==null||f.losses==null||f.other==null)return null;
 return {wins:f.wins,losses:f.losses,draws:0,other:f.other};
}
function fighterRecord(f:Fighter|null|undefined,scope:Scope){
 const r=scopedRecord(f,scope);
 if(!r)return scope==="career"?"Record pending verification":"Boxing record pending verification";
 const suffix=(r.no_contests?" ("+r.no_contests+" NC)":"")+(r.other?" ("+r.other+" unclassified)":"");
 return r.wins+"-"+r.losses+"-"+r.draws+suffix+(scope==="career"?" · Tracked":" · Boxing");
}
function summaryFor(f:Fighter|null|undefined,scope:Scope):Summary{
 if(scope==="career")return f?.career_stats??{};
 if(f?.ufc_stats)return f.ufc_stats;
 // Older feeds expose only the last ten bouts. Derive totals only when
 // that list demonstrably contains the entire tracked record.
 const r=scopedRecord(f,"ufc");
 if(!r)return {};
 const n=r.wins+r.losses+(r.other??0);
 const h=f?.history??[];
 const out:Summary={bouts:n,wins:r.wins,losses:r.losses,last_fight:f?.last_fight,win_rate:n>0&&!r.other?r.wins/n:null};
 if(h.length!==n)return out;
 const counts={ko_wins:0,submission_wins:0,decision_wins:0};
 for(const bout of h.filter(x=>x.result==="W")){
  const m=(bout.method??"").toLowerCase();
  if(m.includes("ko"))counts.ko_wins++;
  else if(m.includes("sub"))counts.submission_wins++;
  else if(m.includes("dec"))counts.decision_wins++;
 }
 let streak=0;for(const bout of [...h].reverse()){if(bout.result!=="W")break;streak++}
 const duration=h.map(x=>{const parts=x.time?.split(":").map(Number)??[];const round=Number(x.round);return parts.length===2&&parts.every(Number.isFinite)&&Number.isFinite(round)&&round>0?(round-1)*5+parts[0]+parts[1]/60:null}).filter((x):x is number=>x!==null);
 return {...out,...counts,win_streak:streak,finish_rate:r.wins&&Object.values(counts).reduce((a,b)=>a+b,0)===r.wins?(counts.ko_wins+counts.submission_wins)/r.wins:null,average_minutes:duration.length?duration.reduce((a,b)=>a+b,0)/duration.length:null};
}
function scopeForecast(f:Fight|undefined,scope:Scope):Forecast|undefined{
 if(!f)return undefined;
 if(f.analysis_scopes)return f.analysis_scopes[scope];
 // Backward-compatible: never label a mixed/unknown legacy graph career.
 if(scope==="ufc"&&f.win_model_cohort&&!f.win_model_cohort.startsWith("career_")&&!f.method_model_status?.startsWith("Professional"))return f;
 return undefined;
}
const percent=(v?:number|null)=>typeof v==="number"&&Number.isFinite(v)?(v*100).toFixed(1)+"%":null;
function methodHistory(f:Fighter|null|undefined,scope:Scope):[string,number][]{
 const wins=scopedRecord(f,scope)?.wins;
 const stats=summaryFor(f,scope);
 if(!wins||!methodsList.every(([,key])=>typeof stats[key]==="number"&&Number.isFinite(stats[key])&&stats[key]!>=0&&stats[key]!<=wins))return [];
 return methodsList.map(([label,key])=>[label,stats[key]!/wins]);
}
function comparisonRows(a:Fighter|null|undefined,b:Fighter|null|undefined,scope:Scope):React.ReactNode[][]{
 const sa=summaryFor(a,scope),sb=summaryFor(b,scope);
 const ra=scopedRecord(a,scope),rb=scopedRecord(b,scope);
 const prefix="Tracked";
 const winRate=(r:RecordData|null,s:Summary)=>s.win_rate??(r&&!r.other&&r.wins+r.losses+r.draws>0?r.wins/(r.wins+r.losses+r.draws):null);
 const rate=(f:Fighter|null|undefined)=>f?.rating;
 const rows:[string,React.ReactNode,React.ReactNode][]=[
  ["Alpha Rating",rate(a),rate(b)],
  [prefix+" Record",fighterRecord(a,scope),fighterRecord(b,scope)],
  [prefix+" Bouts",sa.bouts??(ra?ra.wins+ra.losses+ra.draws+(ra.no_contests??0)+(ra.other??0):null),sb.bouts??(rb?rb.wins+rb.losses+rb.draws+(rb.no_contests??0)+(rb.other??0):null)],
  [prefix+" Wins",ra?.wins,rb?.wins],[prefix+" Losses",ra?.losses,rb?.losses],
  [prefix+" Win %",percent(winRate(ra,sa)),percent(winRate(rb,sb))],
  ["KO/TKO Wins",sa.ko_wins,sb.ko_wins],["Decision Wins",sa.decision_wins,sb.decision_wins],
  ["Finish % of Wins",percent(sa.finish_rate),percent(sb.finish_rate)],
  ["Current Win Streak",sa.win_streak,sb.win_streak],["Avg. Fight Duration (min)",sa.average_minutes,sb.average_minutes],
  ["Last "+("Tracked")+" Fight",sa.last_fight,sb.last_fight],
  ["Height (in)",a?.physical?.height_in,b?.physical?.height_in],["Reach (in)",a?.physical?.reach_in,b?.physical?.reach_in],["Stance",a?.physical?.stance,b?.physical?.stance]
 ];

 const fmt=(x:React.ReactNode)=>x==null?"Not reported":typeof x==="number"?Number(x.toFixed(1)):x;
 return rows.map(([k,x,y])=>[fmt(x),k,fmt(y)]);
}
const pct=(p:number|null|undefined)=>typeof p==="number"&&Number.isFinite(p)?(p*100).toFixed(1)+"%":"—";
const odds=(n:number|undefined)=>typeof n==="number"&&Number.isFinite(n)?(n>0?"+":"")+n:"—";
const implied=(n:number|undefined)=>typeof n==="number"&&Math.abs(n)>=100?(n>0?100/(n+100):Math.abs(n)/(Math.abs(n)+100)):null;
const edge=(q:Quote)=>typeof q.probability==="number"&&Number.isFinite(q.probability)&&implied(q.odds)!==null?q.probability-implied(q.odds)!:null;
const dateLabel=(d:string)=>{const t=new Date(d.slice(0,10)+"T12:00:00Z");return Number.isNaN(t.valueOf())?"Date TBD":new Intl.DateTimeFormat("en-US",{timeZone:"America/Chicago",weekday:"short",month:"short",day:"numeric",year:"numeric"}).format(t)};
const formatFightTime=(t:number)=>new Intl.DateTimeFormat("en-US",{timeZone:"America/Chicago",hour:"numeric",minute:"2-digit"}).format(new Date(t))+" CT";
// ESPN publishes broadcast windows, not guaranteed walkout times. Estimate
// each bout from the published window and listed running order. Keep the
// broadcast time separate and never use sportsbook placeholders.
function fightSchedule(event:Event|undefined){
 const source=(event?.fights??[]).filter(f=>!f.status||(f.status==="scheduled"||f.status==="final"));
 const hasOrder=source.every(f=>Number.isInteger(f.card_order));
 const trustedOrder=hasOrder||Boolean(event?.id.startsWith("espn-"));
 const ordered=hasOrder?[...source].sort((a,b)=>a.card_order!-b.card_order!):[...source];
 const stamp=(f:Fight)=>f.session_start_time?Date.parse(f.session_start_time):NaN;
 const valid=ordered.map(stamp).filter(Number.isFinite);
 if(valid.length>1&&valid[0]>valid[valid.length-1])ordered.reverse();
 const estimates=new Map<string,number>();
 const groups=new Map<number,Fight[]>();
 for(const f of ordered){const t=stamp(f);if(Number.isFinite(t)){const g=groups.get(t)??[];g.push(f);groups.set(t,g)}}
 const starts=[...groups.keys()].sort((a,b)=>a-b);
 const chronological=ordered.every((f,i)=>i===0||stamp(f)>=stamp(ordered[i-1]));
 if(trustedOrder&&chronological&&valid.length===ordered.length){
  for(let i=0;i<starts.length;i++){
   const start=starts[i],group=groups.get(start)!;
   const windowMinutes=i+1<starts.length?(starts[i+1]-start)/60000:Infinity;
   // A normal broadcast allows roughly 30 minutes per matchup; compress
   // estimates to the next announced session if the prelim slate is dense.
   const step=Math.min(30,windowMinutes/group.length);
   group.forEach((f,j)=>estimates.set(f.id,start+Math.round(j*step/5)*5*60000));
  }
 }
 return {fights:ordered,estimates};
}
const fightTime=(fight:Fight,estimates:Map<string,number>)=>{
 const estimate=estimates.get(fight.id);
 if(estimate!==undefined)return "Est. "+formatFightTime(estimate);
 const d=fight.session_start_time??fight.scheduled_time;
 const t=d?Date.parse(d):NaN;
 return Number.isFinite(t)?formatFightTime(t):"Time TBD";
};
const button=(on:boolean)=>"rounded-xl border px-4 py-2 text-xs font-black uppercase tracking-wider transition "+(on?"border-cyan-300/60 bg-cyan-300/15 text-cyan-100":"border-white/10 bg-slate-950/60 text-slate-400 hover:border-pink-300/40 hover:text-white");
const box="rounded-2xl border border-white/10 bg-white/[0.035] p-4";
const label="text-[10px] font-black uppercase tracking-widest text-slate-500";
// Use the same paired market rows for every fight length.
const projectionMarkets=[
  ["moneyline","Moneyline"],["spread","Spread / Handicap"],
  ["ko","KO/TKO"],["decision","Decision"],
  ["distance","Fight Distance"],
  ["total","Total Rounds"],["round","Round Betting"],
] as const;
type MarketSection=(typeof projectionMarkets)[number];
function Panel({children}:{children:React.ReactNode}){return <section className="glass rounded-3xl p-4 sm:p-6">{children}</section>}
function Table({heads,rows}:{heads:string[];rows:React.ReactNode[][]}){
 const sections:Record<string,string>={"Career Rating":"Record & Performance","Alpha Rating":"Record & Performance","KO/TKO Wins":"Methods of Victory","Current Win Streak":"Recent Form","Height (in)":"Tale of the Tape","Net strikes / 15 min":"Technical Statistics"};
 const display=(value:React.ReactNode,side:"a"|"b")=>{
  const missing=value==="Not reported"||value==null;
  return <span className={"break-words tabular-nums "+(missing?"text-xs font-medium text-slate-500":side==="a"?"font-bold text-cyan-100":"font-bold text-pink-100")}>{value}</span>;
 };
 return <div className="overflow-hidden rounded-2xl border border-white/10 bg-slate-950/25">
  <div className="overflow-x-auto"><table className="w-full table-fixed border-collapse text-center text-xs sm:text-sm">
   <colgroup><col className="w-[34%]"/><col className="w-[32%]"/><col className="w-[34%]"/></colgroup>
   <thead><tr className="border-b border-white/10 bg-slate-950/45">
    <th scope="col" className="break-words border-t-2 border-cyan-400/70 bg-cyan-400/[0.06] px-2 py-4 text-sm font-black text-cyan-200 sm:px-4 sm:text-base">{heads[0]}</th>
    <th scope="col" className="px-1 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">{heads[1]}</th>
    <th scope="col" className="break-words border-t-2 border-pink-400/70 bg-pink-400/[0.06] px-2 py-4 text-sm font-black text-pink-200 sm:px-4 sm:text-base">{heads[2]}</th>
   </tr></thead>
   <tbody>{rows.flatMap(([a,metric,b],i)=>{
    const section=sections[String(metric)];
    const row=<tr key={"row-"+i} className={"border-b border-white/[0.045] transition-colors hover:bg-white/[0.045] "+(i%2?"bg-white/[0.015]":"")}>
     <td className="px-2 py-3 sm:px-4">{display(a,"a")}</td>
     <th scope="row" className="border-x border-white/[0.035] bg-slate-950/20 px-1.5 py-3 font-semibold text-slate-300 sm:px-3">{metric}</th>
     <td className="px-2 py-3 sm:px-4">{display(b,"b")}</td>
    </tr>;
    return section?[<tr key={"section-"+i} className="border-y border-white/[0.06] bg-slate-900/80"><th colSpan={3} className="px-3 py-2.5 text-[10px] font-black uppercase tracking-[0.18em] text-slate-400">{section}</th></tr>,row]:[row];
   })}</tbody>
  </table></div>
  {!rows.length&&<p className="py-6 text-center text-sm text-slate-400">No verified data available.</p>}
 </div>;
}
// Model-only selections are presentation data, never sportsbook quotes or Alpha Picks.
function modelSelections(f:Fight|undefined):Quote[]{
 if(!f)return [];
 const out:Quote[]=[];
 const add=(type:string,pick:string,p:number|null|undefined,model_status?:string)=>{
  if(typeof p==="number"&&Number.isFinite(p)&&p>=0&&p<=1)out.push({type,pick,probability:p,model_status});
 };
 for(const side of ["a","b"] as const){
  const name=side==="a"?f.fighter_a:f.fighter_b;
  if(f.draw_probability!=null)add("moneyline",name+" ML",side==="a"?f.win_probability_a:f.win_probability_b);
  for(const [method,type] of [["KO/TKO","ko"],["Decision","decision"]] as const){
   if(f.draw_probability!=null)add(type,name+" by "+method,f.method_probabilities?.[name+" by "+method],f.method_model_status);
  }
 }
 add("moneyline","Draw",f.draw_probability);
 if(typeof f.distance_probability==="number"){
  add("distance","Goes the distance — Yes",f.distance_probability);
  add("distance","Goes the distance — No",1-f.distance_probability);
 }
 const n=f.scheduled_rounds;
 if(Number.isInteger(n)&&n!>=1&&n!<=12){
  for(const [line,p] of Object.entries(f.round_totals??{})){
   if(Number(line)>0&&Number(line)<n!)add("total","Over "+line+" rounds",p);
  }
  for(const [line,p] of Object.entries(f.round_totals_under??{})){
   if(Number(line)>0&&Number(line)<n!)add("total","Under "+line+" rounds",p);
  }
  for(const [pick,p] of Object.entries(f.round_probabilities??{})){
   const round=Number(pick.match(/ round (\d+)$/)?.[1]);
   if(Number.isInteger(round)&&round>=1&&round<=n!)add("round",pick,p);
  }
 }
 return out;
}
function MarketCard({name,quotes,models,settle}:{name:string;quotes:Quote[];models:Quote[];settle?:(q:Quote)=>string}){
  const best=new Map<string,Quote>();for(const q of quotes){if(!q.pick||typeof q.odds!=="number"||Math.abs(q.odds)<100)continue;const old=best.get(q.pick);if(!old||q.odds>(old.odds??-Infinity))best.set(q.pick,q)}
  for(const q of models){if(!q.pick)continue;if(!best.has(q.pick))best.set(q.pick,q);}
  const rows=[...best.values()].sort((a,b)=>(b.probability??-1)-(a.probability??-1));
  const pick=rows.filter(q=>(edge(q)??-1)>0).sort((a,b)=>edge(b)!-edge(a)!)[0];
  return <article className={box}><h3 className="mb-3 text-xs font-black uppercase tracking-[0.18em] text-cyan-200">{name}</h3>{rows.length?<div className="grid gap-3 sm:grid-cols-2">{rows.map(q=><div key={q.pick} className={"rounded-xl border p-3 "+(settle?.(q)==="win"?"border-emerald-400/40 bg-emerald-950/50":settle?.(q)==="loss"?"border-red-500/40 bg-red-950/50":"border-white/10 bg-slate-950/40")}>{settle&&<p className="mb-2 text-xs font-black text-slate-200">{settle(q)==="win"?"✓ Correct":settle(q)==="loss"?"✕ Incorrect":"Ungraded"}</p>}<p className="font-black text-white">{q.pick} <span className="text-pink-200">{q.odds==null?"Odds unavailable":odds(q.odds)}</span></p><div className="mt-3 grid grid-cols-3 gap-2">{[["Market Prob.",pct(implied(q.odds))],["Alpha Prob.",pct(q.probability)],["Margin Edge",edge(q)===null?"—":(edge(q)!*100).toFixed(1)+" pp"]].map(([k,v])=><div key={k} className="rounded-lg border border-white/10 bg-black/20 p-2"><p className={label}>{k}</p><p className="mt-1 text-sm font-black">{v}</p></div>)}</div>{q.model_status&&<p className="mt-2 text-[11px] text-slate-400">{q.model_status}</p>}</div>)}</div>:<p className="py-4 text-center text-sm text-slate-400">Market unavailable</p>}{!settle&&<div className="mt-3 rounded-xl border border-pink-300/25 bg-pink-300/10 px-4 py-3 text-center"><p className={label+" text-pink-200/75"}>Alpha Pick</p><p className="mt-1 font-black text-pink-200">{pick?pick.pick+" "+odds(pick.odds):"No qualifying selection"}</p></div>}</article>
}
export default function BoxingOverview({view="current",next=false,previous=false}:{view?:"current"|"next"|"projections"|"alpha-picks";next?:boolean;previous?:boolean}){
 const [events,setEvents]=useState<Event[]>([]);const [loading,setLoading]=useState(true);const [error,setError]=useState(false);const [selected,setSelected]=useState("");const [tab,setTab]=useState<"methods"|"comparison">("methods");const scope:Scope="career";
 const future=next||view==="next";const projection=view==="projections"||previous;const alpha=previous&&view==="alpha-picks";const [pickMode,setPickMode]=useState("Parlays"),[pickMarket,setPickMarket]=useState("Moneylines");
 useEffect(()=>{let alive=true;setLoading(true);setError(false);setEvents([]);setSelected("");fetch(previous?"/data/international/boxing/previous.json":"/data/international/boxing/events.json",{cache:"no-store"}).then(r=>{if(!r.ok)throw Error("missing");return r.json()}).then(d=>{if(!Array.isArray(d.events))throw Error("invalid");if(alive)setEvents(d.events)}).catch(()=>{if(alive)setError(true)}).finally(()=>{if(alive)setLoading(false)});return()=>{alive=false}},[previous]);
 const upcoming=useMemo(()=>{const today=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Chicago",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());return events.filter(e=>previous?e.date?.slice(0,10)<today:e.date?.slice(0,10)>=today).sort((a,b)=>a.date.localeCompare(b.date))},[events,previous]);
 const event=previous?upcoming[upcoming.length-1]:upcoming[future?1:0];const {fights,estimates}=useMemo(()=>fightSchedule(event),[event]);const active=fights.find(f=>f.id===selected)??fights[0];
 const a=active?.comparison?.[0],b=active?.comparison?.[1];
 // Both statistical tabs describe the same upcoming Boxing fight.
 const forecast=active;
 const predictedMethods=Object.entries(forecast?.method_probabilities??{}).filter(([,p])=>Number.isFinite(p)&&p>=0&&p<=1);
 const predicted=predictedMethods.length===4;
 const graphRows=[a,b].map((f,i)=>{
  const name=i?active?.fighter_b:active?.fighter_a;
  return predicted?predictedMethods.filter(([m])=>m.startsWith(name+" by ")).map(([m,p]):[string,number]=>[m.slice((name?.length??0)+4),p]):methodHistory(f,scope);
 });
 const quotes=(active?.markets??[]).filter(q=>q.pick&&typeof q.odds==="number"&&Math.abs(q.odds)>=100);
 const modeledQuotes=modelSelections(active);
 const settle=(q:Quote)=>{if(q.type!=="moneyline"||!active?.winner)return "pending";if(q.pick==="Draw")return active.winner==="draw"?"win":"loss";if(q.pick?.endsWith(" (2-way)"))return "pending";const side=q.pick===active.fighter_a+" ML"?"a":q.pick===active.fighter_b+" ML"?"b":null;return side?(side===active.winner?"win":"loss"):"pending"};
 const renderMarket=([id,name]:MarketSection)=><MarketCard settle={previous?settle:undefined} key={id} name={name} quotes={quotes.filter(q=>q.type===id)} models={modeledQuotes.filter(q=>q.type===id)}/>;
 if(!active)return <main className="space-y-5 pb-16 text-white">{previous&&<PreviousTabs view={alpha?"Alpha Picks":"Projections"} base="/international/boxing/previous"/>}<section className="glass rounded-3xl p-6 text-center sm:p-10"><h1 className="text-3xl font-black neon-text sm:text-5xl">International Boxing {projection?"Projections":"Slate Summary"}</h1><p className="mt-5 text-sm font-bold text-slate-400">{loading?"Loading boxing slate…":error?"Boxing feed unavailable.": "No confirmed fights on this slate."}</p></section></main>;
 return <main className="space-y-5 pb-16 text-white">
 <div className="flex justify-center"><div className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-5 py-2 text-center text-xs font-black uppercase tracking-[0.2em] text-cyan-200">{loading?"Loading Boxing Slate…":event?fights.length+" Boxing Fights Loaded For "+dateLabel(event.date):"Boxing "+(projection?"Projections":"Slate Summary")}</div></div>
 <section className="glass rounded-3xl p-4">
  <div className="mb-4"><div className="table-scroll mt-2 pb-2"><div className="flex min-w-max gap-2">{fights.map(f=><button key={f.id} type="button" aria-pressed={active?.id===f.id} onClick={()=>{setSelected(f.id);setTab("methods")}} className={"flex w-[164px] shrink-0 flex-col items-center justify-center rounded-xl border px-3 py-2 text-center transition sm:w-[176px] "+(active?.id===f.id?"border-cyan-300/70 bg-cyan-300/15 shadow-[0_0_20px_rgba(35,216,255,0.25)]":"border-white/10 bg-slate-950/80 hover:border-pink-300/40")}><div className="w-full break-words text-xs font-black leading-tight text-cyan-100">{f.fighter_a}</div><div className="my-0.5 text-[9px] font-black uppercase leading-none text-slate-500">VS</div><div className="w-full break-words text-xs font-black leading-tight text-pink-100">{f.fighter_b}</div><div className="mt-1.5 text-xs font-bold text-slate-400">{fightTime(f,estimates)}</div></button>)}</div></div></div>
  {previous&&<div className="mb-4 space-y-4"><PreviousTabs view={alpha?"Alpha Picks":"Projections"} base="/international/boxing/previous"/>{!alpha&&<><p className="text-center text-xs text-slate-400">Projected winner performance</p><PreviousPerformance statuses={fights.map(f=>{const a=f.win_probability_a,b=f.win_probability_b;if(a==null||b==null||a===b||!f.winner||f.winner==="draw")return "pending";return (a>b?"a":"b")===f.winner?"win":"loss"})}/></>}</div>}
  {!alpha&&<div className="rounded-3xl border border-cyan-300/15 bg-white/[0.035] p-3 text-center sm:p-4"><div className="text-xs font-black uppercase tracking-[0.3em] text-cyan-200/70">Boxing {projection?"Projections":"Slate Summary"}</div><h1 className="mx-auto mt-1 break-words pb-1 text-2xl font-black leading-tight neon-text sm:text-3xl lg:text-4xl">{active?active.fighter_a+" vs "+active.fighter_b:event?.name??"Boxing "+(projection?"Projections":"Slate Summary")}</h1>
  {event&&<div className="mt-1.5 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs font-bold text-slate-400"><span>{event.name}</span><span>{dateLabel(event.date)}</span>{active&&<><span>{fightTime(active,estimates)}</span><span>{active.weight_class??"Division TBD"}{active.scheduled_rounds?" · "+active.scheduled_rounds+" rounds":""}</span></>}</div>}

  {active?<div className="mt-3 grid gap-3 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:items-center">{([["a",active.fighter_a,a,forecast?.win_probability_a],["b",active.fighter_b,b,forecast?.win_probability_b]] as const).map(([side,name,f,p],i)=><div key={side} className="contents">{i===1&&<div className="hidden rounded-full border border-cyan-300/25 bg-cyan-300/10 px-3 py-2 text-base font-black md:block">VS</div>}<div className={"min-w-0 rounded-2xl border px-3 py-3 sm:px-4 "+(side==="a"?"border-cyan-300/20 bg-cyan-300/5 text-cyan-200":"border-pink-300/20 bg-pink-300/5 text-pink-200")}><div className="break-words text-base font-black leading-tight sm:text-lg">{name}</div><div className="mt-1 text-xs font-bold text-slate-400">{fighterRecord(f,projection?"career":scope)}</div><div className="mt-2 flex flex-wrap items-baseline justify-center gap-x-2 gap-y-1"><span className="text-xl font-black tabular-nums">{p==null?(active.market_win_probabilities?pct(active.market_win_probabilities[side]):"N/A"):pct(p)}</span><span className={label}>{p==null&&active.market_win_probabilities?"Market implied (no-vig)":"Win Probability"}</span></div></div></div>)}</div>:<p className="py-7 text-sm font-bold text-slate-400">{loading?"Loading Boxing data…":error?"Boxing feed has not been published yet.": "No confirmed fights on this slate."}</p>}
  {active&&forecast?.win_probability_a==null&&active.market_win_probabilities&&<p className="mt-2 text-center text-[11px] text-slate-400">{active.market_win_probabilities.kind==="two_way"?"Two-way moneyline consensus":"Three-way moneyline consensus"} · Not an Alpha model projection</p>}
  {previous&&active.winner&&<p className="mt-3 text-sm font-black text-cyan-200">Result: {active.winner==="draw"?"Draw":(active.winner==="a"?active.fighter_a:active.fighter_b)+" wins"}</p>}
  </div>}</section>
 {alpha?<section className="space-y-4"><PreviousPerformance statuses={[]}/><div className="flex flex-wrap justify-center gap-2">{["Parlays","Straight Bets","Lottos"].map(m=><button key={m} className={previousTab(pickMode===m)} onClick={()=>setPickMode(m)}>{m}</button>)}</div><div className="flex flex-wrap justify-center gap-2">{["Moneylines","Spread / Handicap","Total Rounds","KO/TKO","Decision","Fight Distance","Round Betting","Combos"].map(m=><button key={m} className={previousTab(pickMarket===m,true)} onClick={()=>setPickMarket(m)}>{m}</button>)}</div><p className="glass rounded-2xl p-6 text-center text-slate-400">No archived validated boxing tickets have been published.</p></section>:projection?<><Panel><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-black">Fight Projections</h2>{!previous&&<MostConfidentBet candidates={quotes.map(q=>({label:q.pick!,probability:q.probability}))}/>}</div><div className="grid gap-3 xl:grid-cols-2">{projectionMarkets.map(renderMarket)}</div></Panel></>:<Panel><div className="text-[11px] font-black uppercase tracking-[0.18em] text-cyan-200/70">Fight Analysis</div><h2 className="mt-1 text-lg font-black">{tab==="methods"?"Method of Victory":"Fighter Comparison"}</h2><div className="my-4 flex flex-wrap justify-center gap-2">{([["methods","Method of Victory Graph"],["comparison","Fighter Comparison"]] as const).map(([id,title])=><button key={id} type="button" aria-pressed={tab===id} onClick={()=>setTab(id)} className={button(tab===id)}>{title}</button>)}</div>
 {tab==="methods"?<div className="overflow-hidden rounded-2xl border border-white/10 bg-slate-950/25">
 {active?<><div className="border-b border-white/10 bg-slate-950/40 px-3 py-3 text-center text-xs font-semibold text-slate-400">{predicted?(forecast?.method_model_status??"Projected victory probabilities"):"Tracked boxing wins by method (% of wins)"}</div>
 <div className="grid grid-cols-[minmax(0,1fr)_minmax(76px,0.65fr)_minmax(0,1fr)] items-center gap-2 border-b border-white/10 px-3 py-4 text-center sm:gap-4 sm:px-5">
  <h3 className="break-words text-sm font-black text-cyan-200 sm:text-base">{active.fighter_a}</h3><span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Method</span><h3 className="break-words text-sm font-black text-pink-200 sm:text-base">{active.fighter_b}</h3>
 </div>
 <div className="divide-y divide-white/[0.06] px-3 sm:px-5">{methodsList.map(([method])=>{
  const left=graphRows[0].find(([m])=>m===method)?.[1],right=graphRows[1].find(([m])=>m===method)?.[1];
  return <div key={method} className="grid grid-cols-[minmax(0,1fr)_minmax(76px,0.65fr)_minmax(0,1fr)] items-center gap-2 py-4 sm:gap-4 sm:py-5">
   <div className="min-w-0"><div className="mb-2 text-right text-sm font-black tabular-nums text-cyan-200 sm:text-base">{left==null?"N/A":pct(left)}</div><div className="flex h-2.5 justify-end overflow-hidden rounded-full bg-slate-800/80 sm:h-3"><div className="h-full rounded-full bg-gradient-to-l from-cyan-300 to-blue-600 transition-all duration-300" style={{width:(left==null?0:Math.max(0,Math.min(1,left))*100)+"%"}}/></div></div>
   <div className="text-center text-xs font-black text-slate-200 sm:text-sm">{method}</div>
   <div className="min-w-0"><div className="mb-2 text-left text-sm font-black tabular-nums text-pink-200 sm:text-base">{right==null?"N/A":pct(right)}</div><div className="h-2.5 overflow-hidden rounded-full bg-slate-800/80 sm:h-3"><div className="h-full rounded-full bg-gradient-to-r from-pink-300 to-fuchsia-600 transition-all duration-300" style={{width:(right==null?0:Math.max(0,Math.min(1,right))*100)+"%"}}/></div></div>
  </div>;
 })}</div></>:<p className="py-6 text-center text-slate-400">No fight selected.</p>}</div>:<Table heads={[active?.fighter_a??"Fighter A","Metric",active?.fighter_b??"Fighter B"]} rows={active?comparisonRows(a,b,scope):[]}/>}
 </Panel>}
 </main>
}
