"use client";
import {MatchupTicker} from "@/components/games/MatchupTicker";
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
const box="rounded-2xl border border-white/10 bg-white/[0.035] p-4";
const label="text-[10px] font-black uppercase tracking-widest text-slate-500";
// Use the same paired market rows for every fight length.
const projectionMarkets=[["moneyline","Moneyline"],["distance","Fight Distance"],["total","Total Rounds"]] as const;
type MarketSection=(typeof projectionMarkets)[number];
function Panel({children}:{children:React.ReactNode}){return <section className="glass rounded-3xl p-4 sm:p-6">{children}</section>}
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
 const [events,setEvents]=useState<Event[]>([]);const [loading,setLoading]=useState(true);const [error,setError]=useState(false);const [selected,setSelected]=useState("");const scope:Scope="career";
 const future=next||view==="next";const projection=view==="projections"||previous;const alpha=previous&&view==="alpha-picks";const [pickMode,setPickMode]=useState("Parlays"),[pickMarket,setPickMarket]=useState("Moneylines");
 useEffect(()=>{let alive=true;setLoading(true);setError(false);setEvents([]);setSelected("");fetch(previous?"/data/international/boxing/previous.json":"/data/international/boxing/events.json",{cache:"no-store"}).then(r=>{if(!r.ok)throw Error("missing");return r.json()}).then(d=>{if(!Array.isArray(d.events))throw Error("invalid");if(alive)setEvents(d.events)}).catch(()=>{if(alive)setError(true)}).finally(()=>{if(alive)setLoading(false)});return()=>{alive=false}},[previous]);
 const upcoming=useMemo(()=>{const today=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Chicago",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());return events.filter(e=>previous?e.date?.slice(0,10)<today:e.date?.slice(0,10)>=today).sort((a,b)=>a.date.localeCompare(b.date))},[events,previous]);
 const event=previous?upcoming[upcoming.length-1]:upcoming[future?1:0];const {fights,estimates}=useMemo(()=>fightSchedule(event),[event]);const active=fights.find(f=>f.id===selected)??fights[0];
 const a=active?.comparison?.[0],b=active?.comparison?.[1];
 const forecast=active;
 const quotes=(active?.markets??[]).filter(q=>q.pick&&typeof q.odds==="number"&&Math.abs(q.odds)>=100);
 const modeledQuotes=modelSelections(active);
 const settle=(q:Quote)=>{if(q.type!=="moneyline"||!active?.winner)return "pending";if(q.pick==="Draw")return active.winner==="draw"?"win":"loss";if(q.pick?.endsWith(" (2-way)"))return "pending";const side=q.pick===active.fighter_a+" ML"?"a":q.pick===active.fighter_b+" ML"?"b":null;return side?(side===active.winner?"win":"loss"):"pending"};
 const renderMarket=([id,name]:MarketSection)=><MarketCard settle={previous?settle:undefined} key={id} name={name} quotes={quotes.filter(q=>q.type===id)} models={modeledQuotes.filter(q=>q.type===id)}/>;
 if(!active)return <main className="space-y-5 pb-16 text-white">{previous&&<PreviousTabs view={alpha?"Alpha Picks":"Projections"} base="/international/boxing/previous"/>}<section className="glass rounded-3xl p-6 text-center sm:p-10"><h1 className="text-3xl font-black neon-text sm:text-5xl">International Boxing {projection?"Projections":"Slate Summary"}</h1><p className="mt-5 text-sm font-bold text-slate-400">{loading?"Loading boxing slate…":error?"Boxing feed unavailable.": "No confirmed fights on this slate."}</p></section></main>;
 return <main className="space-y-5 pb-16 text-white">
 <div className="flex justify-center"><div className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-5 py-2 text-center text-xs font-black uppercase tracking-[0.2em] text-cyan-200">{loading?"Loading Boxing Slate…":event?fights.length+" Boxing Fights Loaded For "+dateLabel(event.date):"Boxing "+(projection?"Projections":"Slate Summary")}</div></div>
 <section className="glass rounded-3xl p-4">
  <MatchupTicker combat games={fights.map(f=>({id:f.id,away:f.fighter_a,home:f.fighter_b,caption:previous&&f.winner?(f.winner==="draw"?"Draw":(f.winner==="a"?f.fighter_a:f.fighter_b)+" wins"):fightTime(f,estimates)}))} selected={active?.id} onSelect={setSelected}/>
  {previous&&<div className="mb-4 space-y-4"><PreviousTabs view={alpha?"Alpha Picks":"Projections"} base="/international/boxing/previous"/>{!alpha&&<><p className="text-center text-xs text-slate-400">Projected winner performance</p><PreviousPerformance statuses={fights.map(f=>{const a=f.win_probability_a,b=f.win_probability_b;if(a==null||b==null||a===b||!f.winner||f.winner==="draw")return "pending";return (a>b?"a":"b")===f.winner?"win":"loss"})}/></>}</div>}
  {!alpha&&<div className="rounded-3xl border border-cyan-300/15 bg-white/[0.035] p-3 text-center sm:p-4"><div className="text-xs font-black uppercase tracking-[0.3em] text-cyan-200/70">Boxing {projection?"Projections":"Slate Summary"}</div><h1 className="mx-auto mt-1 break-words pb-1 text-2xl font-black leading-tight neon-text sm:text-3xl lg:text-4xl">{active?active.fighter_a+" vs "+active.fighter_b:event?.name??"Boxing "+(projection?"Projections":"Slate Summary")}</h1>
  {event&&<div className="mt-1.5 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs font-bold text-slate-400"><span>{event.name}</span><span>{dateLabel(event.date)}</span>{active&&<><span>{fightTime(active,estimates)}</span><span>{active.weight_class??"Division TBD"}{active.scheduled_rounds?" · "+active.scheduled_rounds+" rounds":""}</span></>}</div>}

  {active?<div className="mt-3 grid gap-3 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:items-center">{([["a",active.fighter_a,a,forecast?.win_probability_a],["b",active.fighter_b,b,forecast?.win_probability_b]] as const).map(([side,name,f,p],i)=><div key={side} className="contents">{i===1&&<div className="hidden rounded-full border border-cyan-300/25 bg-cyan-300/10 px-3 py-2 text-base font-black md:block">VS</div>}<div className={"min-w-0 rounded-2xl border px-3 py-3 sm:px-4 "+(side==="a"?"border-cyan-300/20 bg-cyan-300/5 text-cyan-200":"border-pink-300/20 bg-pink-300/5 text-pink-200")}><div className="break-words text-base font-black leading-tight sm:text-lg">{name}</div><div className="mt-1 text-xs font-bold text-slate-400">{fighterRecord(f,projection?"career":scope)}</div><div className="mt-2 flex flex-wrap items-baseline justify-center gap-x-2 gap-y-1"><span className="text-xl font-black tabular-nums">{p==null?(active.market_win_probabilities?pct(active.market_win_probabilities[side]):"N/A"):pct(p)}</span><span className={label}>{p==null&&active.market_win_probabilities?"Market implied (no-vig)":"Win Probability"}</span></div></div></div>)}</div>:<p className="py-7 text-sm font-bold text-slate-400">{loading?"Loading Boxing data…":error?"Boxing feed has not been published yet.": "No confirmed fights on this slate."}</p>}
  {active&&forecast?.win_probability_a==null&&active.market_win_probabilities&&<p className="mt-2 text-center text-[11px] text-slate-400">{active.market_win_probabilities.kind==="two_way"?"Two-way moneyline consensus":"Three-way moneyline consensus"} · Not an Alpha model projection</p>}
  {previous&&active.winner&&<p className="mt-3 text-sm font-black text-cyan-200">Result: {active.winner==="draw"?"Draw":(active.winner==="a"?active.fighter_a:active.fighter_b)+" wins"}</p>}
  </div>}</section>
 {alpha?<section className="space-y-4"><PreviousPerformance statuses={[]}/><div className="flex flex-wrap justify-center gap-2">{["Parlays","Straight Bets","Lottos"].map(m=><button key={m} className={previousTab(pickMode===m)} onClick={()=>setPickMode(m)}>{m}</button>)}</div><div className="flex flex-wrap justify-center gap-2">{["Moneylines","Spread / Handicap","Total Rounds","KO/TKO","Decision","Fight Distance","Round Betting","Combos"].map(m=><button key={m} className={previousTab(pickMarket===m,true)} onClick={()=>setPickMarket(m)}>{m}</button>)}</div><p className="glass rounded-2xl p-6 text-center text-slate-400">No archived validated boxing tickets have been published.</p></section>:projection?<><Panel><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-black">Fight Projections</h2>{!previous&&<MostConfidentBet candidates={quotes.filter(q=>projectionMarkets.some(([id])=>id===q.type)).map(q=>({label:q.pick!,probability:q.probability}))}/>}</div><div className="grid gap-3 xl:grid-cols-2">{projectionMarkets.map(renderMarket)}</div></Panel></>:null}
 </main>
}
