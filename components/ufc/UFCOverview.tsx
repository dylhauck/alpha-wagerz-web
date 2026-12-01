"use client";
import {useEffect,useMemo,useState} from "react";
import {MostConfidentBet} from "@/components/projections/MostConfidentBet";
type Fighter={name:string;rating?:number|null;initial_rating?:number;career_rating?:number|null;career_stats?:{bouts:number;wins:number;losses:number;ko_wins:number;submission_wins:number;decision_wins:number;finish_rate?:number|null;win_rate?:number|null;win_streak:number;average_minutes?:number|null;duration_samples:number;last_fight:string};career_history_source?:string;wins?:number|null;losses?:number|null;other?:number|null;career_record?:{wins:number;losses:number;draws:number;no_contests?:number};career_record_source?:string;stats?:Record<string,number|null>;physical?:{height_in?:number|null;reach_in?:number|null;stance?:string|null}};
type Quote={type:string;pick?:string;odds?:number;probability?:number|null;model_status?:string};
type Fight={id:string;fighter_a:string;fighter_b:string;weight_class?:string;status?:string;win_probability_a?:number|null;win_probability_b?:number|null;win_model_status?:string;win_model_cohort?:string;method_probabilities?:Record<string,number>;method_model_status?:string;comparison?:(Fighter|null)[];markets?:Quote[];scheduled_rounds?:number;session_start_time?:string;session_time_source?:string;scheduled_time?:string;card_order?:number;card_order_source?:string};
type Event={id:string;name?:string;date:string;fights?:Fight[]};
const fighterRecord=(f?:Fighter|null)=>{const r=f?.career_record;return r? r.wins+"-"+r.losses+"-"+r.draws+(r.no_contests?" ("+r.no_contests+" NC)":"")+" · Career":"Career record pending verification"};
const netStat=(f:Fighter|null|undefined,key:string)=>f?.stats?.[key]??"Not measured in UFC data";
const rating=(f?:Fighter|null)=>f?.rating??(f?.career_rating!=null?f.career_rating.toFixed(1)+" (career estimate)":"Insufficient rating history");
const careerPercent=(v?:number|null)=>v==null?null:(v*100).toFixed(1)+"%";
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
 const source=(event?.fights??[]).filter(f=>!f.status||f.status==="scheduled");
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
 return Number.isFinite(t)?"Card start: "+formatFightTime(t):"Card time TBD";
};
const button=(on:boolean)=>"rounded-xl border px-4 py-2 text-xs font-black uppercase tracking-wider transition "+(on?"border-cyan-300/60 bg-cyan-300/15 text-cyan-100":"border-white/10 bg-slate-950/60 text-slate-400 hover:border-pink-300/40 hover:text-white");
const box="rounded-2xl border border-white/10 bg-white/[0.035] p-4";
const label="text-[10px] font-black uppercase tracking-widest text-slate-500";
const markets=[["moneyline","Moneyline"],["spread","Spread"],["total","Total Rounds"],["ko","KO/TKO"],["submission","Submission"],["decision","Decision"],["distance","Fight Distance"],["round","Round Betting"]] as const;
function Panel({children}:{children:React.ReactNode}){return <section className="glass rounded-3xl p-4 sm:p-6">{children}</section>}
function Table({heads,rows}:{heads:string[];rows:React.ReactNode[][]}){return <div className="overflow-x-auto"><table className="w-full min-w-[460px] border-separate border-spacing-y-2 text-sm"><thead><tr>{heads.map(h=><th key={h} className="px-3 py-3 text-left text-[11px] font-black uppercase tracking-wider text-slate-400">{h}</th>)}</tr></thead><tbody>{rows.map((row,i)=><tr key={i} className="bg-white/[0.045]">{row.map((v,j)=><td key={j} className="px-3 py-3 font-semibold text-slate-200">{v}</td>)}</tr>)}</tbody></table>{!rows.length&&<p className="py-6 text-center text-sm text-slate-400">No verified data available.</p>}</div>}
function MarketCard({name,quotes}:{name:string;quotes:Quote[]}){
  const best=new Map<string,Quote>();for(const q of quotes){if(!q.pick||typeof q.odds!=="number"||Math.abs(q.odds)<100)continue;const old=best.get(q.pick);if(!old||q.odds>(old.odds??-Infinity))best.set(q.pick,q)}
  const rows=[...best.values()].sort((a,b)=>(b.probability??-1)-(a.probability??-1));
  const pick=rows.filter(q=>(edge(q)??-1)>0).sort((a,b)=>edge(b)!-edge(a)!)[0];
  return <article className={box}><h3 className="mb-3 text-xs font-black uppercase tracking-[0.18em] text-cyan-200">{name}</h3>{rows.length?<div className="grid gap-3 sm:grid-cols-2">{rows.map(q=><div key={q.pick} className="rounded-xl border border-white/10 bg-slate-950/40 p-3"><p className="font-black text-white">{q.pick} <span className="text-pink-200">{odds(q.odds)}</span></p><div className="mt-3 grid grid-cols-3 gap-2">{[["Market Prob.",pct(implied(q.odds))],["Alpha Prob.",pct(q.probability)],["Margin Edge",edge(q)===null?"—":(edge(q)!*100).toFixed(1)+" pp"]].map(([k,v])=><div key={k} className="rounded-lg border border-white/10 bg-black/20 p-2"><p className={label}>{k}</p><p className="mt-1 text-sm font-black">{v}</p></div>)}</div>{q.model_status&&<p className="mt-2 text-[11px] text-slate-400">{q.model_status}</p>}</div>)}</div>:<p className="py-4 text-center text-sm text-slate-400">Market unavailable</p>}<div className="mt-3 rounded-xl border border-pink-300/25 bg-pink-300/10 px-4 py-3 text-center"><p className={label+" text-pink-200/75"}>Alpha Pick</p><p className="mt-1 font-black text-pink-200">{pick?pick.pick+" "+odds(pick.odds):"No qualifying selection"}</p></div></article>
}
export default function UFCOverview({view="current",next=false}:{view?:"current"|"next"|"projections";next?:boolean}){
 const [events,setEvents]=useState<Event[]>([]);const [loading,setLoading]=useState(true);const [error,setError]=useState(false);const [selected,setSelected]=useState("");const [tab,setTab]=useState<"methods"|"comparison">("methods");const [market,setMarket]=useState("all");
 const future=next||view==="next";const projection=view==="projections";
 useEffect(()=>{let alive=true;fetch("/data/ufc/events.json",{cache:"no-store"}).then(r=>{if(!r.ok)throw Error("missing");return r.json()}).then(d=>{if(!Array.isArray(d.events))throw Error("invalid");if(alive)setEvents(d.events)}).catch(()=>{if(alive)setError(true)}).finally(()=>{if(alive)setLoading(false)});return()=>{alive=false}},[]);
 const upcoming=useMemo(()=>{const today=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Chicago",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());return events.filter(e=>e.date?.slice(0,10)>=today).sort((a,b)=>a.date.localeCompare(b.date))},[events]);
 const event=upcoming[future?1:0];const {fights,estimates}=useMemo(()=>fightSchedule(event),[event]);const active=fights.find(f=>f.id===selected)??fights[0];
 const a=active?.comparison?.[0],b=active?.comparison?.[1];
 const methods=Object.entries(active?.method_probabilities??{}).filter(([,p])=>Number.isFinite(p)&&p>=0&&p<=1);
 const methodRange={min:Math.min(...methods.map(([,p])=>p)),max:Math.max(...methods.map(([,p])=>p))};
 const heat=(p:number)=>{const t=methodRange.max>methodRange.min?(p-methodRange.min)/(methodRange.max-methodRange.min):.5;return "hsl("+(t*135)+" 65% 35%)"};
 const quotes=(active?.markets??[]).filter(q=>q.pick&&typeof q.odds==="number"&&Math.abs(q.odds)>=100);
 return <main className="space-y-5 pb-16 text-white">
 <div className="flex justify-center"><div className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-5 py-2 text-center text-xs font-black uppercase tracking-[0.2em] text-cyan-200">{loading?"Loading UFC Slate…":event?fights.length+" UFC Fights Loaded For "+dateLabel(event.date):"UFC "+(projection?"Projections":"Slate Summary")}</div></div>
 <section className="glass rounded-3xl p-4">
  <div className="mb-4"><div className="table-scroll mt-2 pb-2"><div className="flex min-w-max gap-2">{fights.map(f=><button key={f.id} type="button" aria-pressed={active?.id===f.id} onClick={()=>{setSelected(f.id);setTab("methods");setMarket("all")}} className={"flex w-[164px] shrink-0 flex-col items-center justify-center rounded-xl border px-3 py-2 text-center transition sm:w-[176px] "+(active?.id===f.id?"border-cyan-300/70 bg-cyan-300/15 shadow-[0_0_20px_rgba(35,216,255,0.25)]":"border-white/10 bg-slate-950/80 hover:border-pink-300/40")}><div className="w-full break-words text-xs font-black leading-tight text-cyan-100">{f.fighter_a}</div><div className="my-0.5 text-[9px] font-black uppercase leading-none text-slate-500">VS</div><div className="w-full break-words text-xs font-black leading-tight text-pink-100">{f.fighter_b}</div><div className="mt-1.5 text-xs font-bold text-slate-400">{fightTime(f,estimates)}</div></button>)}</div></div></div>
  <div className="rounded-3xl border border-cyan-300/15 bg-white/[0.035] p-3 text-center sm:p-4"><div className="text-xs font-black uppercase tracking-[0.3em] text-cyan-200/70">UFC {projection?"Projections":"Slate Summary"}</div><h1 className="mx-auto mt-1 break-words pb-1 text-2xl font-black leading-tight neon-text sm:text-3xl lg:text-4xl">{active?active.fighter_a+" vs "+active.fighter_b:event?.name??"UFC "+(projection?"Projections":"Slate Summary")}</h1>
  {event&&<div className="mt-1.5 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs font-bold text-slate-400"><span>{event.name}</span><span>{dateLabel(event.date)}</span>{active&&<><span>{fightTime(active,estimates)}</span><span>{active.weight_class??"Division TBD"}{active.scheduled_rounds?" · "+active.scheduled_rounds+" rounds":""}</span></>}</div>}
  {active?<div className="mt-3 grid gap-3 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:items-center">{([["a",active.fighter_a,a,active.win_probability_a],["b",active.fighter_b,b,active.win_probability_b]] as const).map(([side,name,f,p],i)=><div key={side} className="contents">{i===1&&<div className="hidden rounded-full border border-cyan-300/25 bg-cyan-300/10 px-3 py-2 text-base font-black md:block">VS</div>}<div className={"min-w-0 rounded-2xl border px-3 py-3 sm:px-4 "+(side==="a"?"border-cyan-300/20 bg-cyan-300/5 text-cyan-200":"border-pink-300/20 bg-pink-300/5 text-pink-200")}><div className="break-words text-base font-black leading-tight sm:text-lg">{name}</div><div className="mt-1 text-xs font-bold text-slate-400">{fighterRecord(f)}</div><div className="mt-2 flex flex-wrap items-baseline justify-center gap-x-2 gap-y-1"><span className="text-xl font-black tabular-nums">{pct(p)}</span><span className={label}>Win Probability</span></div></div></div>)}</div>:<p className="py-7 text-sm font-bold text-slate-400">{loading?"Loading UFC data…":error?"UFC feed has not been published yet.": "No confirmed fights on this slate."}</p>}
  </div></section>
 {projection?<><div className="flex flex-wrap justify-center gap-2">{[["all","All Markets"],...markets].map(([id,name])=><button key={id} onClick={()=>setMarket(id)} className={button(market===id)}>{name}</button>)}</div><Panel><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-black">Fight Projections</h2><MostConfidentBet candidates={quotes.map(q=>({label:q.pick!,probability:q.probability}))}/></div><div className="grid gap-3 xl:grid-cols-2">{markets.filter(([id])=>market==="all"||market===id).map(([id,name])=><MarketCard key={id} name={name} quotes={quotes.filter(q=>q.type===id)}/>)}</div></Panel></>:<Panel><div className="text-[11px] font-black uppercase tracking-[0.18em] text-cyan-200/70">Fight Analysis</div><h2 className="mt-1 text-lg font-black">{tab==="methods"?"Method of Victory":"Fighter Comparison"}</h2><div className="my-4 flex flex-wrap justify-center gap-2">{([["methods","Method of Victory Graph"],["comparison","Fighter Comparison"]] as const).map(([id,title])=><button key={id} onClick={()=>setTab(id)} className={button(tab===id)}>{title}</button>)}</div>
 {tab==="methods"?<div className="grid gap-3 lg:grid-cols-2">{[active?.fighter_a,active?.fighter_b].filter(Boolean).map((name,i)=><article key={name} className={box}><h3 className={"mb-3 text-lg font-black "+(i?"text-pink-200":"text-cyan-200")}>{name}</h3>{methods.filter(([m])=>m.startsWith(name+" by ")).map(([m,p])=><div key={m} className="mb-4"><div className="mb-1 flex justify-between text-sm font-bold"><span>{m.slice(name!.length+4)}</span><span className="rounded-lg px-2" style={{backgroundColor:heat(p)}}>{pct(p)}</span></div><div className="h-3 overflow-hidden rounded-full bg-slate-800"><div className="h-full rounded-full" style={{width:(p*100)+"%",backgroundColor:heat(p)}}/></div></div>)}{!methods.some(([m])=>m.startsWith(name+" by "))&&<p className="text-sm text-slate-400">Method probabilities unavailable.</p>}</article>)}{!active&&<p className="py-6 text-center text-slate-400 lg:col-span-2">No fight selected.</p>}</div>:<Table heads={[active?.fighter_a??"Fighter A","Metric",active?.fighter_b??"Fighter B"]} rows={active?[["Alpha Rating",rating(a),rating(b)],["Career Record",fighterRecord(a),fighterRecord(b)],["Career Wins",a?.career_record?.wins,b?.career_record?.wins],["Career Losses",a?.career_record?.losses,b?.career_record?.losses],["Career Win %",careerPercent(a?.career_stats?.win_rate),careerPercent(b?.career_stats?.win_rate)],["KO/TKO Wins",a?.career_stats?.ko_wins,b?.career_stats?.ko_wins],["Submission Wins",a?.career_stats?.submission_wins,b?.career_stats?.submission_wins],["Decision Wins",a?.career_stats?.decision_wins,b?.career_stats?.decision_wins],["Finish % of Wins",careerPercent(a?.career_stats?.finish_rate),careerPercent(b?.career_stats?.finish_rate)],["Current Win Streak",a?.career_stats?.win_streak,b?.career_stats?.win_streak],["Avg. Fight Duration (min)",a?.career_stats?.average_minutes,b?.career_stats?.average_minutes],["Last Professional Fight",a?.career_stats?.last_fight,b?.career_stats?.last_fight],["Height (in)",a?.physical?.height_in,b?.physical?.height_in],["Reach (in)",a?.physical?.reach_in,b?.physical?.reach_in],["Stance",a?.physical?.stance,b?.physical?.stance],...["strikes","takedowns","knockdowns","submission_attempts"].map(k=>["UFC Net "+k.replace(/_/g," ")+" / 15 min",netStat(a,k),netStat(b,k)])].map(([k,x,y])=>[x==null?"Not reported":typeof x==="number"?Number(x.toFixed(1)):x,k,y==null?"Not reported":typeof y==="number"?Number(y.toFixed(1)):y]):[]}/>}</Panel>}
 </main>
}
