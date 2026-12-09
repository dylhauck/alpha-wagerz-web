"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";

type Stat=Record<string,string|number|null|undefined>;
type Player=Stat & {player:string;player_id:string;team_id:string};
export type RecentMatch={game_id:string;game_date:string;opponent_id?:string|null;goals?:number|null;assists?:number|null;shots?:number|null;shots_on_target?:number|null;minutes?:number|null;saves?:number|null};
export type PlayerHistory={player_id:string;team_id:string;recent:RecentMatch[]};
export type PlayerProp={stat:string;line:number;bookmaker:string;over?:number|null;under?:number|null;projection?:number|null;over_probability?:number|null;under_probability?:number|null;samples?:number;model?:string};
export type GamePlayer=PlayerHistory & {player:string;availability?:string;unavailable?:boolean;opponent_id?:string;opponent_stats?:Record<string,number|null>;props?:PlayerProp[];scoring_probability?:number|null;historical_scoring_probability?:number|null};
type Game={game_id:string;game_date:string;away_team_id:string;home_team_id:string;away_team:string;home_team:string;scorers?: (Player & {probability?:number|null;odds?:number|null})[];picks?:{category:string;label:string;odds:number;probability:number}[];player_details?:GamePlayer[]};
const statLabels:Record<string,string>={goals:"Goals",assists:"Assists",shots:"Shots",shots_on_target:"Shots on Target",minutes:"Minutes",saves:"Saves",yellow_cards:"Yellow Cards",red_cards:"Red Cards"};
const stats=["goals","assists","shots","shots_on_target","minutes","saves"] as const;
const value=(v:unknown)=>typeof v==="number"&&Number.isFinite(v)?Number.isInteger(v)?String(v):v.toFixed(2):"—";
const percent=(v:unknown)=>typeof v==="number"&&Number.isFinite(v)&&v>=0&&v<=1?(v*100).toFixed(1)+"%":"—";
const price=(v:unknown)=>typeof v==="number"&&Number.isFinite(v)&&Math.abs(v)>=100?(v>0?"+":"")+v:"—";
function Metric({label,v}:{label:string;v:string|number}){
 return <div className="rounded-xl border border-white/10 bg-white/[0.035] p-3"><div className="text-[10px] font-black uppercase tracking-wide text-slate-400">{label}</div><div className="mt-1 text-base font-black text-white">{v}</div></div>;
}
function Recent({rows,teamNames}:{rows:RecentMatch[];teamNames:Record<string,string>}){
 return rows.length?<div className="table-scroll overflow-x-auto"><table className="w-full min-w-max text-center text-xs"><thead><tr>{["Date","Opponent","G","AST","SH","SOT","MIN","SV"].map(x=><th key={x} className="px-3 py-2 text-cyan-200">{x}</th>)}</tr></thead><tbody>{rows.map(r=><tr key={r.game_id} className="border-t border-white/10"><td className="px-3 py-2">{r.game_date}</td><td className="px-3 py-2">{teamNames[r.opponent_id??""]??"—"}</td>{stats.map(k=><td key={k} className="px-3 py-2">{value(r[k])}</td>)}</tr>)}</tbody></table></div>:<p className="text-sm text-slate-400">No verified recent appearances.</p>;
}
function Props({props}:{props:PlayerProp[]}){
 const unique=new Map<string,PlayerProp[]>();
 for(const q of props){const key=q.stat+":"+q.line;unique.set(key,[...(unique.get(key)??[]),q]);}
 return unique.size?<div className="space-y-3">{[...unique.entries()].map(([key,quotes])=>{const q=quotes[0];return <div key={key} className="rounded-xl border border-white/10 p-3">
 <div className="font-black text-cyan-100">{q.stat==="goals"&&q.line===.5?"Anytime Goal Scorer":(statLabels[q.stat]??q.stat)+" · "+q.line}</div>
 <div className="my-2 grid grid-cols-2 gap-2 sm:grid-cols-4"><Metric label="Alpha Projection" v={value(q.projection)}/><Metric label="Over / Yes" v={percent(q.over_probability)}/><Metric label="Under / No" v={percent(q.under_probability)}/><Metric label="Observed Samples" v={value(q.samples)}/></div>
 <div className="table-scroll overflow-x-auto"><table className="w-full text-center text-xs"><thead><tr><th className="py-2 text-left text-slate-400">Sportsbook</th><th className="text-slate-400">Over / Yes</th><th className="text-slate-400">Under / No</th></tr></thead><tbody>{quotes.map((b,i)=><tr key={b.bookmaker+i} className="border-t border-white/10"><td className="py-2 text-left">{b.bookmaker}</td><td>{price(b.over)}</td><td>{price(b.under)}</td></tr>)}</tbody></table></div>
 </div>})}</div>:<p className="text-sm text-slate-400">No verified player prop quotes for this matchup.</p>;
}
export default function SoccerPlayerDetails({player,teamName,games,history,teamNames={}}:{player:Player;teamName?:string;games:Game[];history?:PlayerHistory;teamNames?:Record<string,string>}){
 const [open,setOpen]=useState(false),[tab,setTab]=useState("Betting Odds");
 const dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{if(open&&dialog.current&&!dialog.current.open)dialog.current.showModal()},[open]);
 const matching=games.filter(g=>g.away_team_id===player.team_id||g.home_team_id===player.team_id);
 const matches=(g:Game)=>g.player_details?.find(r=>r.player_id===player.player_id&&r.team_id===player.team_id);
 const recent=history?.recent??matching.map(matches).find(Boolean)?.recent??[];
 return <><button type="button" className="font-bold text-cyan-200 underline-offset-4 hover:underline focus-visible:underline" onClick={()=>{setTab("Betting Odds");setOpen(true)}}>{player.player}</button>
 {open&&<dialog ref={dialog} onClose={()=>setOpen(false)} aria-label={player.player+" player details"} className="m-auto max-h-[85vh] w-[calc(100%-1.5rem)] max-w-4xl overflow-y-auto rounded-[28px] border border-cyan-300/25 bg-[#0b1020] p-0 text-left text-white shadow-2xl backdrop:bg-black/70">
 <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-white/10 bg-[#0b1020] p-5"><div><h2 className="text-2xl font-black text-pink-200">{player.player}</h2><p className="mt-1 text-sm font-bold text-slate-400">{teamName??player.team??"Team unavailable"}{player.position?" · "+player.position:""}</p></div><button type="button" aria-label="Close player details" onClick={()=>dialog.current?.close()} className="rounded-full border border-white/10 p-2 hover:border-pink-300/50"><X size={20}/></button></div>
 <div className="flex flex-wrap justify-center gap-2 border-b border-white/10 p-4">{["Betting Odds","Season Averages","Recent Games","Vs Opponent"].map(t=><button key={t} type="button" aria-pressed={tab===t} onClick={()=>setTab(t)} className={"rounded-xl border px-3 py-2 text-xs font-black uppercase "+(tab===t?"border-cyan-300/50 bg-cyan-300/15 text-cyan-100":"border-white/10 text-slate-400")}>{t}</button>)}</div>
 <div className="space-y-5 p-5">
 {tab==="Season Averages"?<div className="grid grid-cols-2 gap-2 sm:grid-cols-3"><Metric label="Games" v={value(player.games)}/>{stats.map(k=><Metric key={k} label={statLabels[k]+" / Game"} v={value(player[k+"_per_game"])}/>)}</div>:tab==="Recent Games"?<Recent rows={recent} teamNames={teamNames}/>:!matching.length?<p className="text-sm text-slate-400">No matching game on this slate.</p>:matching.map(g=>{
 const detail=matches(g);const scorer=g.scorers?.find(r=>r.player_id===player.player_id&&r.team_id===player.team_id);
 const unique=scorer&&g.scorers?.filter(r=>r.player===scorer.player).length===1;
 const picks=unique?(g.picks??[]).filter(p=>p.category==="Anytime Goal Scorer"&&p.label===scorer.player+" to score"):[];
 const pick=picks.length===1?picks[0]:undefined;
 return <section key={g.game_id} className="rounded-2xl border border-white/10 p-4"><h3 className="font-black">{g.away_team} @ {g.home_team}</h3><p className="mb-3 text-xs text-slate-400">{g.game_date}{detail?.availability?" · "+detail.availability:""}</p>
 {tab==="Vs Opponent"?detail?.opponent_stats?.games?<div className="grid grid-cols-2 gap-2 sm:grid-cols-3"><Metric label="Games vs Opponent" v={value(detail.opponent_stats.games)}/>{stats.map(k=><Metric key={k} label={statLabels[k]+" / Game"} v={value(detail.opponent_stats?.[k])}/>)}</div>:<p className="text-sm text-slate-400">No verified appearances against this opponent.</p>:<><div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-3"><Metric label="Anytime Goal Projection" v={percent(detail?.scoring_probability??pick?.probability)}/><Metric label="Historical Goal Chance" v={percent(detail?.historical_scoring_probability??scorer?.probability)}/><Metric label="Best Quoted Scorer Odds" v={price(pick?.odds??scorer?.odds)}/></div><Props props={detail?.props??[]}/><p className="mt-3 text-xs text-slate-400">Model estimates use observed regulation appearances; missing samples and unconfirmed lineups are not treated as zero.</p></>}</section>;
 })}
 </div></dialog>}</>;
}
