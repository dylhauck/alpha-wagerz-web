"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";

type Stat=Record<string,string|number|null|undefined>;
type Player=Stat & {player:string;player_id:string;team_id:string};
export type RecentMatch={game_id:string;game_date:string;opponent_id?:string|null;goals?:number|null;assists?:number|null;shots?:number|null;shots_on_target?:number|null;minutes?:number|null;saves?:number|null};
export type PlayerHistory={player_id:string;team_id:string;recent:RecentMatch[]};
export type PlayerProp={stat:string;line:number;bookmaker:string;over?:number|null;under?:number|null;projection?:number|null;over_probability?:number|null;under_probability?:number|null;samples?:number;model?:string};
export type GamePlayer=PlayerHistory & {player:string;availability?:string;unavailable?:boolean;opponent_id?:string;opponent_stats?:Record<string,number|null>;props?:PlayerProp[];display_props?:PlayerProp[];scoring_probability?:number|null;historical_scoring_probability?:number|null};
type Game={game_id:string;game_date:string;away_team_id:string;home_team_id:string;away_team:string;home_team:string;scorers?: (Player & {probability?:number|null;odds?:number|null})[];picks?:{category:string;label:string;odds:number;probability:number}[];player_details?:GamePlayer[];markets?:unknown};
const statLabels:Record<string,string>={goals:"Goals",assists:"Assists",score_or_assist:"To Score or Assist",score_and_assist:"To Score and Assist",shots:"Shots",shots_on_target:"Shots on Target",minutes:"Minutes",saves:"Saves",yellow_cards:"Yellow Cards",red_cards:"Red Cards"};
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
// Odds-API.io names these selections, but the quote alone does not establish a roster or team.
export function quotedPlayers(game:Game){
 const full=(game.markets as Record<string,unknown>|undefined)?.["Full Game"] as {scorers?:unknown[];player_props?:unknown[]}|undefined;
 const groups=new Map<string,{name:string;quotes:PlayerProp[]}>();
 const norm=(s:string)=>s.normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");
 const validPrice=(n:unknown)=>typeof n==="number"&&Number.isFinite(n)&&Math.abs(n)>=100;
 const put=(r:Record<string,unknown>,q:PlayerProp)=>{
  if(typeof r.player!=="string"||!r.player.trim()||!/\p{L}/u.test(r.player)||/^(?:no\s*goalscorer|none|own\s*goal|other|any other player)$/i.test(r.player.trim())||!q.bookmaker)return;
  const key=norm(r.player),row=groups.get(key)??{name:r.player,quotes:[]};
  const same=row.quotes.filter(b=>b.stat===q.stat&&b.line===q.line&&b.bookmaker===q.bookmaker);
  if(!same.length)row.quotes.push(q);
  groups.set(key,row);
 };
 for(const raw of Array.isArray(full?.scorers)?full.scorers:[]){
  if(!raw||typeof raw!=="object")continue;const r=raw as Record<string,unknown>;
  if(typeof r.bookmaker==="string"&&validPrice(r.odds))put(r,{stat:"goals",line:.5,bookmaker:r.bookmaker,over:r.odds as number});
 }
 for(const raw of Array.isArray(full?.player_props)?full.player_props:[]){
  if(!raw||typeof raw!=="object")continue;const r=raw as Record<string,unknown>;
  if(typeof r.stat==="string"&&typeof r.line==="number"&&Number.isFinite(r.line)&&typeof r.bookmaker==="string"&&(validPrice(r.over)||validPrice(r.under)))put(r,{stat:r.stat,line:r.line,bookmaker:r.bookmaker,over:validPrice(r.over)?r.over as number:null,under:validPrice(r.under)?r.under as number:null});
 }
 return [...groups.values()].sort((a,b)=>a.name.localeCompare(b.name));
}
export function SoccerQuotedPlayers({game}:{game:Game}){
 const [search,setSearch]=useState("");
 const rows=quotedPlayers(game);
 if(!rows.length)return null;
 const matches=rows.filter(r=>r.name.toLowerCase().includes(search.toLowerCase()));
 return <div className="mt-5 rounded-2xl border border-white/10 p-4"><h3 className="text-center text-sm font-black uppercase tracking-wide text-cyan-200">Sportsbook-listed Player Odds</h3><p className="my-2 text-center text-xs text-slate-400">Roster identity and model projections are not verified for these quotes.</p><input aria-label="Search sportsbook-listed players" placeholder="Search quoted players..." value={search} onChange={e=>setSearch(e.target.value)} className="mx-auto my-3 block w-full max-w-xs rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2 text-sm"/><div className="grid max-h-64 grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3">{matches.map(r=><div key={r.name} className="rounded-xl border border-white/10 p-2 text-center text-xs"><SoccerPlayerDetails player={{player:r.name,player_id:"",team_id:""}} games={[game]} quotedGameId={game.game_id} quotedProps={r.quotes}/></div>)}</div></div>;
}
const requiredPropLines:[string,number[]][]=[["goals",[.5]],["assists",[.5]],["score_or_assist",[.5]],["score_and_assist",[.5]],["shots_on_target",[.5,1.5,2.5]],["shots",[.5,1.5,2.5]]];
function propTitle(q:PlayerProp){
 if(q.line===.5){
  if(q.stat==="goals")return "To Score (Anytime Goal Scorer)";
  if(q.stat==="assists")return "To Assist";
  if(q.stat==="score_or_assist")return "To Score or Assist";
  if(q.stat==="score_and_assist")return "To Score and Assist";
 }
 const label=statLabels[q.stat]??q.stat;
 return label+" · "+(q.line%1===.5?(q.line+.5)+"+":q.line);
}
function Props({props,showRequired=false}:{props:PlayerProp[];showRequired?:boolean}){
 const unique=new Map<string,PlayerProp[]>();
 for(const q of props){const key=q.stat+":"+q.line;unique.set(key,[...(unique.get(key)??[]),q]);}
 if(showRequired)for(const [stat,lines] of requiredPropLines)for(const line of lines){
  const key=stat+":"+line;if(!unique.has(key))unique.set(key,[{stat,line,bookmaker:""}]);
 }
 const order=requiredPropLines.map(([stat])=>stat);
 const rank=(stat:string)=>order.includes(stat)?order.indexOf(stat):order.length;
 const sorted=[...unique.entries()].sort(([,a],[,b])=>rank(a[0].stat)-rank(b[0].stat)||a[0].stat.localeCompare(b[0].stat)||a[0].line-b[0].line);
 return sorted.length?<div className="space-y-3">{sorted.map(([key,quotes])=>{const q=quotes.find(v=>typeof v.over_probability==="number")??quotes[0];const books=quotes.filter(b=>b.bookmaker&&(price(b.over)!=="—"||price(b.under)!=="—"));const binary=q.line===.5&&["goals","assists","score_or_assist","score_and_assist"].includes(q.stat);return <div key={key} className="rounded-xl border border-white/10 p-3">
 <div className="font-black text-cyan-100">{propTitle(q)}</div>
 <div className="my-2 grid grid-cols-2 gap-2 sm:grid-cols-4"><Metric label="Alpha Projection" v={q.stat.startsWith("score_")?percent(q.projection):value(q.projection)}/><Metric label={binary?"Alpha Yes":"Alpha Over"} v={percent(q.over_probability)}/><Metric label={binary?"Alpha No":"Alpha Under"} v={percent(q.under_probability)}/><Metric label="Observed Samples" v={value(q.samples)}/></div>
 {books.length?<div className="table-scroll overflow-x-auto"><table className="w-full text-center text-xs"><thead><tr><th className="py-2 text-left text-slate-400">Sportsbook</th><th className="text-slate-400">{binary?"Yes":"Over"}</th><th className="text-slate-400">{binary?"No":"Under"}</th></tr></thead><tbody>{books.map((b,i)=><tr key={b.bookmaker+i} className="border-t border-white/10"><td className="py-2 text-left">{b.bookmaker}</td><td>{price(b.over)}</td><td>{price(b.under)}</td></tr>)}</tbody></table></div>:<p className="text-xs text-slate-400">No verified sportsbook quote.</p>}
 {q.model&&<p className="mt-2 text-xs text-slate-500">{q.model}</p>}
 </div>})}</div>:<p className="text-sm text-slate-400">No verified player prop quotes for this matchup.</p>;
}
export default function SoccerPlayerDetails({player,teamName,games,history,teamNames={},quotedGameId,quotedProps}:{player:Player;teamName?:string;games:Game[];history?:PlayerHistory;teamNames?:Record<string,string>;quotedGameId?:string;quotedProps?:PlayerProp[]}){
 const [open,setOpen]=useState(false),[tab,setTab]=useState("Betting Odds");
 const dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{if(open&&dialog.current&&!dialog.current.open)dialog.current.showModal()},[open]);
 const matching=games.filter(g=>quotedGameId?g.game_id===quotedGameId:g.away_team_id===player.team_id||g.home_team_id===player.team_id);
 const matches=(g:Game)=>g.player_details?.find(r=>r.player_id===player.player_id&&r.team_id===player.team_id);
 const recent=history?.recent??matching.map(matches).find(Boolean)?.recent??[];
 return <><button type="button" className="font-bold text-cyan-200 underline-offset-4 hover:underline focus-visible:underline" onClick={()=>{setTab("Betting Odds");setOpen(true)}}>{player.player}</button>
 {open&&<dialog ref={dialog} onClose={()=>setOpen(false)} aria-label={player.player+" player details"} className="m-auto max-h-[85vh] w-[calc(100%-1.5rem)] max-w-4xl overflow-y-auto rounded-[28px] border border-cyan-300/25 bg-[#0b1020] p-0 text-left text-white shadow-2xl backdrop:bg-black/70">
 <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-white/10 bg-[#0b1020] p-5"><div><h2 className="text-2xl font-black text-pink-200">{player.player}</h2><p className="mt-1 text-sm font-bold text-slate-400">{quotedGameId?"Sportsbook-listed player · roster unverified":teamName??player.team??"Team unavailable"}{player.position?" · "+player.position:""}</p></div><button type="button" aria-label="Close player details" onClick={()=>dialog.current?.close()} className="rounded-full border border-white/10 p-2 hover:border-pink-300/50"><X size={20}/></button></div>
 <div className="flex flex-wrap justify-center gap-2 border-b border-white/10 p-4">{(quotedGameId?["Betting Odds"]:["Betting Odds","Season Averages","Recent Games","Vs Opponent"]).map(t=><button key={t} type="button" aria-pressed={tab===t} onClick={()=>setTab(t)} className={"rounded-xl border px-3 py-2 text-xs font-black uppercase "+(tab===t?"border-cyan-300/50 bg-cyan-300/15 text-cyan-100":"border-white/10 text-slate-400")}>{t}</button>)}</div>
 <div className="space-y-5 p-5">
 {tab==="Season Averages"?<div className="grid grid-cols-2 gap-2 sm:grid-cols-3"><Metric label="Games" v={value(player.games)}/>{stats.map(k=><Metric key={k} label={statLabels[k]+" / Game"} v={value(player[k+"_per_game"])}/>)}</div>:tab==="Recent Games"?<Recent rows={recent} teamNames={teamNames}/>:!matching.length?<p className="text-sm text-slate-400">No matching game on this slate.</p>:matching.map(g=>{
 const detail=matches(g);const scorer=g.scorers?.find(r=>r.player_id===player.player_id&&r.team_id===player.team_id);
 const unique=scorer&&g.scorers?.filter(r=>r.player===scorer.player).length===1;
 const picks=unique?(g.picks??[]).filter(p=>p.category==="Anytime Goal Scorer"&&p.label===scorer.player+" to score"):[];
 const pick=picks.length===1?picks[0]:undefined;
 return <section key={g.game_id} className="rounded-2xl border border-white/10 p-4"><h3 className="font-black">{g.away_team} @ {g.home_team}</h3><p className="mb-3 text-xs text-slate-400">{g.game_date}{detail?.availability?" · "+detail.availability:""}</p>
 {tab==="Vs Opponent"?detail?.opponent_stats?.games?<div className="grid grid-cols-2 gap-2 sm:grid-cols-3"><Metric label="Games vs Opponent" v={value(detail.opponent_stats.games)}/>{stats.map(k=><Metric key={k} label={statLabels[k]+" / Game"} v={value(detail.opponent_stats?.[k])}/>)}</div>:<p className="text-sm text-slate-400">No verified appearances against this opponent.</p>:<><div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-3"><Metric label={typeof scorer?.graph_probability==="number"?(scorer.graph_basis==="historical"?"Historical Graph Estimate":"Anytime Goal Graph Estimate"):"Anytime Goal Projection"} v={percent(scorer?.graph_probability??detail?.scoring_probability??pick?.probability)}/><Metric label="Historical Goal Chance" v={percent(detail?.historical_scoring_probability??scorer?.probability)}/><Metric label="Best Quoted Scorer Odds" v={price(pick?.odds??scorer?.odds)}/></div><Props props={quotedGameId?quotedProps??[]:detail?.display_props??detail?.props??[]} showRequired={!quotedGameId}/><p className="mt-3 text-xs text-slate-400">{typeof scorer?.graph_samples==="number"?`Graph based on ${scorer.graph_samples} observed appearances${scorer.graph_scope==="club competitions"?" across club competitions":""}. `:""}Model estimates use observed regulation appearances; missing samples and unconfirmed lineups are not treated as zero. Odds on games already started are captured pregame quotes, not live prices.</p></>}</section>;
 })}
 </div></dialog>}</>;
}
