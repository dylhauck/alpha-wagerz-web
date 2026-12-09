"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";

type Stat = Record<string, string | number | null | undefined>;
type Player = Stat & { player: string; player_id: string; team_id: string };
type Scorer = Player & { probability?: number | null; odds?: number | null };
type Game = {
  game_id: string;
  game_date: string;
  away_team_id: string;
  home_team_id: string;
  away_team: string;
  home_team: string;
  scorers?: Scorer[];
  picks?: { category: string; label: string; odds: number; probability: number }[];
};
const stats = [["games","Games"],["goals","Goals"],["assists","Assists"],["shots","Shots"],["shots_on_target","Shots on Target"],["minutes","Minutes"]] as const;
const percent = (v: unknown) => typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 1 ? (v * 100).toFixed(1) + "%" : "Unavailable";
const price = (v: unknown) => typeof v === "number" && Number.isFinite(v) && Math.abs(v) >= 100 ? (v > 0 ? "+" : "") + v : "Unavailable";

function Metric({label,value}:{label:string;value:string|number}) {
  return <div className="rounded-xl border border-white/10 bg-white/[0.035] p-3"><div className="text-[10px] font-black uppercase tracking-wide text-slate-400">{label}</div><div className="mt-1 text-base font-black text-white">{value}</div></div>;
}

export default function SoccerPlayerDetails({player,teamName,games}:{player:Player;teamName?:string;games:Game[]}) {
  const [open,setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (open && dialog.current && !dialog.current.open) dialog.current.showModal();
  }, [open]);

  const matching = games.filter(g => g.away_team_id === player.team_id || g.home_team_id === player.team_id);
  return <>
    <button type="button" className="font-bold text-cyan-200 underline-offset-4 hover:underline focus-visible:underline" onClick={()=>setOpen(true)}>{player.player}</button>
    {open && <dialog ref={dialog} onClose={()=>setOpen(false)} aria-label={player.player+" player props"} className="m-auto max-h-[85vh] w-[calc(100%-1.5rem)] max-w-3xl overflow-y-auto rounded-[28px] border border-cyan-300/25 bg-[#0b1020] p-0 text-left text-white shadow-2xl backdrop:bg-black/70">
      <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-white/10 bg-[#0b1020] p-5">
        <div><h2 className="text-2xl font-black text-pink-200">{player.player}</h2><p className="mt-1 text-sm font-bold text-slate-400">{teamName ?? player.team ?? "Team unavailable"}{player.position ? " · "+player.position : ""}</p></div>
        <button type="button" aria-label="Close player props" onClick={()=>dialog.current?.close()} className="rounded-full border border-white/10 p-2 hover:border-pink-300/50"><X size={20}/></button>
      </div>
      <div className="space-y-5 p-5">
        <section><h3 className="mb-3 text-xs font-black uppercase tracking-widest text-cyan-200">Player Statistics</h3><div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{stats.map(([key,label])=><Metric key={key} label={label} value={player[key]??"Unavailable"}/>)}</div></section>
        <section><h3 className="mb-3 text-xs font-black uppercase tracking-widest text-cyan-200">Anytime Goal Scorer · Betting Odds &amp; Projections</h3>
          {!matching.length && <p className="text-sm text-slate-400">No matching game on this slate.</p>}
          {matching.map(g=>{
            const scorers=g.scorers??[];
            const scorer=scorers.find(r=>r.player_id===player.player_id && r.team_id===player.team_id);
            // The model emits picks with a name label rather than player ID. Only join an unambiguous name.
            const unique=scorer && scorers.filter(r=>r.player===scorer.player).length===1;
            const picks=unique?(g.picks??[]).filter(p=>p.category==="Anytime Goal Scorer" && p.label===scorer.player+" to score"):[];
            const pick=picks.length===1?picks[0]:undefined;
            return <div key={g.game_id} className="mb-3 rounded-2xl border border-white/10 p-4">
              <p className="font-black">{g.away_team} @ {g.home_team}</p><p className="mb-3 text-xs text-slate-400">{g.game_date}</p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3"><Metric label="Sportsbook Odds" value={price(pick?.odds??scorer?.odds)}/><Metric label="Alpha Projection" value={percent(pick?.probability)}/><Metric label="Historical Scoring Chance" value={percent(scorer?.probability)}/></div>
              {!scorer && <p className="mt-3 text-xs text-slate-400">No verified scorer record for this player and matchup.</p>}
            </div>;
          })}
          <p className="text-xs text-slate-400">Only published, roster-matched odds and model projections are shown. Historical scoring chance is not the matchup-adjusted projection.</p>
        </section>
      </div>
    </dialog>}
  </>;
}
