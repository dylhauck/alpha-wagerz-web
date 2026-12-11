"use client";
import {useState} from "react";
import {archivedPeriods,fmt,signed,percent,type ArchivedGame,type Market,type Outcome} from "./archivedProjections";
import {previousTab} from "./PreviousControls";

const statusText=(s:string)=>s==="win"?"✓ Correct":s==="loss"?"✕ Incorrect":s==="push"?"Push":s==="void"?"Void":"Ungraded";
const statusStyle=(s:string)=>s==="win"?"border-emerald-400/40 bg-emerald-400/10 text-emerald-200":s==="loss"?"border-red-400/40 bg-red-400/10 text-red-200":s==="push"||s==="void"?"border-white/15 bg-white/5 text-slate-300":"border-amber-300/25 bg-amber-300/5 text-amber-200";
const card="rounded-2xl border border-white/10 bg-white/[0.035] p-4";
function Badge({status}:{status:string}){return <span className={"inline-flex rounded-lg border px-2 py-1 text-xs font-black "+statusStyle(status)}>{statusText(status)}</span>}
function Metric({label,value}:{label:string;value:string}){return <div className="min-w-0 rounded-xl border border-white/10 bg-slate-950/40 p-3"><p className="text-[10px] font-black uppercase tracking-widest text-slate-500">{label}</p><p className="mt-1 break-words text-sm font-black text-white">{value}</p></div>}
function MarketRow({row}:{row:Outcome}){
 const edge=row.marketProbability!=null&&row.probability!=null?(row.probability-row.marketProbability)*100:null;
 return <div className={"min-w-0 rounded-xl border p-3 "+statusStyle(row.status)}><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-black text-white">{row.label} {row.odds!=null&&<span className="text-pink-200">{signed(row.odds)}</span>}</p><Badge status={row.status}/></div>
 <div className="mt-3 grid grid-cols-3 gap-2"><Metric label="Market Prob." value={percent(row.marketProbability)}/><Metric label="Alpha Prob." value={percent(row.probability)}/><Metric label="Margin Edge" value={edge==null?"—":signed(edge)+" pp"}/></div></div>;
}
function MarketCard({market:m}:{market:Market}){
 const pick=m.rows.find(r=>r.selected);
 return <article className={card}><h3 className="mb-3 text-xs font-black uppercase tracking-wider text-slate-400">{m.name}</h3>
 {m.metrics.length>0&&<div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">{m.metrics.map(([label,value])=><Metric key={label} label={label} value={value}/>)}</div>}
 <div className="grid gap-2 sm:grid-cols-2">{m.rows.map(r=><MarketRow key={r.label} row={r}/>)}</div>
 <div className={"mt-3 rounded-xl border px-4 py-3 text-center "+(pick?statusStyle(pick.status):"border-pink-300/25 bg-pink-300/10 text-pink-200")}><p className="text-[10px] font-black uppercase tracking-widest">Alpha Pick</p><div className="mt-1 flex flex-wrap items-center justify-center gap-2 font-black">{pick?pick.label+(pick.odds!=null?" "+signed(pick.odds):""):"No qualifying selection"}{pick&&<Badge status={pick.status}/>}</div></div>
 </article>;
}
export function ArchivedProjectionMarkets({game,sport,filter,onResetFilter}:{game:ArchivedGame;sport:string;filter:string;onResetFilter?:()=>void}){
 const periods=archivedPeriods(game,sport);
 const [selected,setSelected]=useState("Full Game");
 if(!periods.length)return null;
 const matches=(m:Market)=>filter==="All"||m.category===filter||filter==="Projected winner"&&m.key==="moneyline";
 const matchingPeriods=periods.filter(p=>p.markets.some(matches));
 if(!matchingPeriods.length)return null;
 // Keep all regulation periods navigable even when a market category is
 // filtered. A period with no archived data remains explicitly unavailable.
 const possible=(sport==="nba"||sport==="nfl")?periods:matchingPeriods;
 const p=possible.find(x=>x.key===selected)??possible[0];
 const [a,h]=p.final??[null,null];
 const most=p.mostConfident;
 return <div className="mt-5 space-y-4">
 <div role="group" aria-label="Projection period" className="flex flex-wrap justify-center gap-2">{possible.map(x=><button type="button" key={x.key} aria-pressed={x.key===p.key} className={previousTab(x.key===p.key)} onClick={()=>{setSelected(x.key);if(!x.markets.some(matches))onResetFilter?.()}}>{x.label}</button>)}</div>
 <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="text-xl font-black text-white">{game.away} @ {game.home} — {p.label}</h3>{most&&<div className="flex flex-wrap items-center gap-2 rounded-full border border-pink-300/30 bg-pink-300/10 px-3 py-1 text-xs font-black text-pink-200">Most Confident Bet: {most.label} — {percent(most.confidenceProbability??most.probability)} <Badge status={most.status}/></div>}</div>
 <div className="grid gap-3 md:grid-cols-3"><div className="rounded-2xl border border-cyan-400/20 bg-cyan-400/10 p-4"><p className="mb-3 text-xs font-black uppercase text-slate-400">Projected Score</p><p className="text-lg font-black">{game.away}: {fmt(p.away)}</p><p className="text-lg font-black">{game.home}: {fmt(p.home)}</p><p className="mt-2 text-xs font-bold text-cyan-200">Final: {fmt(a)} – {fmt(h)}</p></div>
 <div className="rounded-2xl border border-pink-300/20 bg-pink-300/10 p-4"><p className="mb-3 text-xs font-black uppercase text-slate-400">Win Probability</p><p className="text-lg font-black">{game.away}: {percent(p.awayWin)}</p><p className="text-lg font-black">{game.home}: {percent(p.homeWin)}</p>{p.draw!==null&&<p className="text-xs font-bold text-slate-300">Tie / Draw: {percent(p.draw)}</p>}</div>
 <div className={card}><p className="mb-3 text-xs font-black uppercase text-slate-400">Projected Total</p><p className="text-3xl font-black">{fmt(p.total)}</p><p className="mt-2 text-xs font-bold text-cyan-200">Final Total: {a===null||h===null?"—":fmt(a+h)}</p></div></div>
 {!p.available&&<p className="rounded-xl border border-white/10 bg-slate-950/30 p-3 text-center text-sm text-slate-400">No pregame model or market snapshot was saved for this period.</p>}
 {p.markets.some(matches)?<div className="grid gap-3 lg:grid-cols-2">{p.markets.filter(matches).map(m=><div key={m.key} className={m.key==="total"?"lg:col-span-2":""}><MarketCard market={m}/></div>)}</div>:<p className="rounded-xl border border-white/10 bg-slate-950/30 p-3 text-center text-sm text-slate-400">No selections in this category for {p.label}. Select All to view every market for this period.</p>}
 </div>;
}
