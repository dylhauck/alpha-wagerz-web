"use client";
import Link from "next/link";
import {MatchupTicker} from "@/components/games/MatchupTicker";

export type PreviousView = "Projections" | "Alpha Picks";
export const previousTab = (active:boolean, market=false) => "rounded-xl border px-4 py-2 text-xs font-black uppercase tracking-wide transition "+(active?(market?"border-fuchsia-300/50 bg-fuchsia-300/15 text-fuchsia-100":"border-cyan-300/50 bg-cyan-300/15 text-cyan-100"):"border-white/10 bg-slate-950/60 text-slate-400 hover:text-white");
export function PreviousTabs({view,onChange,base}:{view:PreviousView;onChange?:(view:PreviousView)=>void;base?:string}){
 return <div role="group" aria-label="Previous slate categories" className="flex flex-wrap justify-center gap-2">{(["Projections","Alpha Picks"] as const).map(v=>onChange?<button type="button" key={v} aria-pressed={v===view} className={previousTab(v===view)} onClick={()=>onChange(v)}>{v}</button>:<Link key={v} href={(base??"")+(v==="Alpha Picks"?"/alpha-picks":"")} aria-current={v===view?"page":undefined} className={previousTab(v===view)}>{v}</Link>)}</div>;
}
export function PreviousPerformance({statuses}:{statuses:readonly (string|null|undefined)[]}){
 const wins=statuses.filter(s=>s==="win").length,losses=statuses.filter(s=>s==="loss").length;
 const ungraded=statuses.filter(s=>!["win","loss","push","void"].includes(s??"")).length;
 return <div className="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="Performance summary">{[["Correct",wins],["Incorrect",losses],["Ungraded",ungraded],["Hit rate",wins+losses?(100*wins/(wins+losses)).toFixed(1)+"%":"—"]].map(([label,value])=><div key={label} className="glass rounded-2xl p-4 text-center"><div className="text-xs font-black uppercase tracking-widest text-slate-400">{label}</div><div className="mt-2 text-2xl font-black tabular-nums text-cyan-100">{value}</div></div>)}</div>;
}
export function PreviousHowTo({sport}:{sport:string}){
 return <section className="glass rounded-3xl p-6 sm:p-8 space-y-5"><h1 className="neon-text text-center text-3xl font-black sm:text-5xl">{sport} Previous Slate · How To</h1><div className="grid gap-4 md:grid-cols-2">{[
 ["Projections","Select a matchup to review its archived pregame model selections and final results. Use the game segment buttons, where available, to review all markets for the full game, quarters, halves or periods."],
 ["Alpha Picks","Select Straight Bets, Parlays or Lottos, then the market category. Review the original archived tickets, individual leg results and ticket result."],
 ["Performance summary","Correct and Incorrect count graded projections for the slate or tickets in the selected Alpha Picks category. Hit rate is Correct divided by Correct plus Incorrect. Pushes and voids are excluded."],
 ["Settlement","Ungraded means an outcome has not been verified or the market is not supported by settlement data. Historical selections are not generated again from final scores."]
 ].map(([title,body])=><article key={title} className="rounded-2xl border border-white/10 bg-slate-950/50 p-5"><h2 className="font-black text-cyan-200">{title}</h2><p className="mt-2 text-sm leading-relaxed text-slate-300">{body}</p></article>)}</div></section>;
}
export type PreviousMatch={id:string;away:string;home:string;time?:string;score?:string;awayLogo?:string;homeLogo?:string;awayCode?:string;homeCode?:string};
export function PreviousTicker({games,selected,onSelect,sport}:{games:PreviousMatch[];selected?:string;onSelect?:(id:string)=>void;sport?:string}){
 if(!games.length)return null;
 return <section className={sport==="mls"?"glass rounded-3xl px-5 py-4":"glass rounded-3xl p-4"}><MatchupTicker soccer={sport==="mls"} logoSize={sport==="nhl"?30:28} games={games.map(g=>({...g,caption:g.score??g.time??"Result unavailable"}))} selected={selected} onSelect={onSelect} combat={sport==="ufc"||sport==="boxing"} plain={sport==="ncaa-baseball"}/></section>;
}
