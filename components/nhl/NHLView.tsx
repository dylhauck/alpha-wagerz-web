"use client";
import { MostConfidentBet } from "@/components/projections/MostConfidentBet";


import { useEffect, useMemo, useState } from "react";

type Game = {
  game_id: number; date: string; start_time_utc?: string;
  away: string; home: string; away_name: string; home_name: string;
  away_logo?: string; home_logo?: string; venue?: string;
};
type GoalPlayer = {
  player_id: string; name: string; team: string; position?: string; games: number;
  goals_per_game: number; shots_per_game: number; goal_probability: number;
  expected_goals: number;
};
type Goalie = { player_id: string; name: string; team: string; games: number; saves: number; shots_against: number; goals_against: number; save_percentage: number | null; goals_against_per_appearance: number };
type Team = { team: string; games: number; wins: number; goals_for_per_game: number; goals_against_per_game: number };
type Player = { player_id: string; name: string; team: string; position: string; games: number; goals: number; assists: number; points: number; shots: number; goals_per_game: number; shots_per_game: number };
type Projection = { game_id: number; away: string; home: string; away_goals: number | null; home_goals: number | null; sample_games: number; probabilities?: { away_win_probability: number; home_win_probability: number; away_puck_line_plus_1_5_probability: number; home_puck_line_minus_1_5_probability: number; calibrated: boolean; method: string } | null };
type PeriodProbabilities = {
  away_win_probability:number; home_win_probability:number; tie_probability:number;
  away_moneyline_probability:number; home_moneyline_probability:number;
  goal_difference_min:number; goal_difference_probabilities:number[]; total_goal_probabilities:number[];
};
type PeriodProjection = {away_goals:number|null; home_goals:number|null; sample_games:number; probabilities?:PeriodProbabilities|null};
type HistorySeason = "current" | "last" | "three";
type RecentResult = {game_id:number;date:string;away:string;home:string;away_score:number;home_score:number};
type History = { game_id: number; recent_form?:Record<string,RecentResult[]>; players: Array<{ player_id: string; player: string; team: string; opponent: string; position: string; games: number; goals: number; assists: number; points: number; shots: number; goals_per_game: number; shots_per_game: number }>; seasons?: Record<HistorySeason, History["players"]> };
type Mode = "summary" | "players" | "teams" | "projections" | "injuries" | "how-to";
const files = ["slate", "anytime_goals", "matchup_history", "players", "teams", "projections", "period_projections", "injuries", "live_team_markets"] as const;
type Data = Record<(typeof files)[number], any>;
function pctColor(value: number, low: number, high: number) {
  const t = high > low ? Math.max(0, Math.min(1, (value - low) / (high - low))) : 0.5;
  const colors = [[190,18,60],[234,88,12],[234,179,8],[132,204,22],[5,163,93]];
  const x = t * (colors.length - 1), i = Math.min(3, Math.floor(x)), f = x - i;
  return `rgb(${colors[i].map((v,j) => Math.round(v + (colors[i+1][j]-v)*f)).join(",")})`;
}
function Panel({ children }: { children: React.ReactNode }) {
  return <section className="rounded-3xl border border-cyan-300/20 bg-slate-900/65 p-5 shadow-xl sm:p-7">{children}</section>;
}
function Title({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-4 text-xl font-black text-white">{children}</h2>;
}
function Table({ heads, rows, fixedColumns = false }: { heads: string[]; rows: React.ReactNode[][]; fixedColumns?: boolean }) {
  return <div className="overflow-x-auto"><table className={`w-full min-w-[600px] border-separate border-spacing-y-2 text-sm ${fixedColumns ? "table-fixed" : ""}`}>{fixedColumns&&<colgroup>{["8%","24%","12%","17%","13%","13%","13%"].map((width,i)=><col key={i} style={{width}} />)}</colgroup>}
    <thead><tr>{heads.map(h=><th key={h} className="px-3 py-3 text-left text-[11px] font-black uppercase tracking-wider text-slate-400">{h}</th>)}</tr></thead>
    <tbody>{rows.map((row,i)=><tr key={i} className="bg-white/[0.045]">{row.map((cell,j)=><td key={j} className="px-3 py-3 font-semibold text-slate-200">{cell}</td>)}</tr>)}</tbody>
  </table>{!rows.length&&<p className="py-8 text-center text-sm text-slate-400">No verified data available.</p>}</div>;
}
export default function NHLView({ mode, next = false }: { mode: Mode; next?: boolean }) {
  const [data,setData]=useState<Partial<Data>>({});
  const [selected,setSelected]=useState<number|null>(null);
  const [tab,setTab]=useState<"goals"|"history">("goals");
  const [historySeason,setHistorySeason]=useState<HistorySeason>("three");
  const [historyPosition,setHistoryPosition]=useState("ALL");
  const [goalPosition,setGoalPosition]=useState("ALL");
  const [projectionPeriod,setProjectionPeriod]=useState("Full Game");
  const [loading,setLoading]=useState(true);
  useEffect(()=>{
    let alive=true;
    setLoading(true);
    const base=`/data/nhl/${next?"next/":""}`;
    Promise.all(files.map(async name=>{
      try {
        const response=await fetch(`${base}${name}.json`,{cache:"no-store"});
        return [name,response.ok?await response.json():null] as const;
      } catch {return [name,null] as const;}
    })).then(results=>{
      if(!alive)return;
      const values=Object.fromEntries(results) as Partial<Data>;
      setData(values);
      const games=(values.slate?.games||[]) as Game[];
      setSelected(games[0]?.game_id??null);
      setLoading(false);
    });
    return ()=>{alive=false;};
  },[next]);
  const games=(data.slate?.games||[]) as Game[];
  const active=games.find(g=>g.game_id===selected)||games[0];
  const players=(data.players?.players||[]) as Player[];
  const goalies=(data.players?.goalies||[]) as Goalie[];
  const teams=(data.teams?.teams||[]) as Team[];
  const projections=(data.projections?.games||[]) as Projection[];
  const goals=(data.anytime_goals?.games||[]).find((g:{game_id:number})=>g.game_id===active?.game_id)?.players as GoalPlayer[]|undefined;
  const historyGame=(data.matchup_history?.games||[]).find((g:History)=>g.game_id===active?.game_id) as History|undefined;
  const history=historyGame?.seasons?.[historySeason] ?? (historySeason==="three"?historyGame?.players:undefined) ?? [];
  const playerPositions=useMemo(()=>new Map(players.map(p=>[String(p.player_id),p.position?.toUpperCase()||""])),[players]);
  const goalPositionOf=(p:{player_id:string;position?:string})=>{
    const raw=String(p.position||playerPositions.get(String(p.player_id))||"").trim().toUpperCase();
    if(raw==="L"||raw==="LEFT WING"||raw==="LEFT WINGER")return "LW";
    if(raw==="R"||raw==="RIGHT WING"||raw==="RIGHT WINGER")return "RW";
    if(raw==="CENTER"||raw==="CENTRE")return "C";
    if(raw==="DEFENSE"||raw==="DEFENSEMAN"||raw==="DEFENCEMAN")return "D";
    return raw;
  };
  const visibleGoals=(goals||[]).filter(p=>goalPosition==="ALL"||goalPositionOf(p)===goalPosition);
  const range=useMemo(()=>({min:Math.min(...(goals||[]).map(p=>p.goal_probability)),max:Math.max(...(goals||[]).map(p=>p.goal_probability))}),[goals]);
  const date=next?"Next Slate":"Current Slate";
  return <main className="space-y-5 pb-16 text-white">
    {loading?<Panel><p className="text-center text-slate-400">Loading NHL data…</p></Panel>:mode==="summary"?<>
      <div className="mb-4 flex justify-center"><div className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-5 py-2 text-center text-xs font-black uppercase tracking-[0.2em] text-cyan-200">{games.length} NHL Games Loaded For {date}</div></div>
      <section className="glass rounded-3xl p-4">
        <div className="mb-4"><div className="table-scroll mt-2 pb-2">
          <div className="flex min-w-max gap-2">
            {games.map(g=><button key={g.game_id} type="button" onClick={()=>{setSelected(g.game_id);setTab("goals");}}
              className={`min-w-[150px] shrink-0 rounded-xl border bg-slate-950/80 px-3 py-2 transition ${active?.game_id===g.game_id?"border-cyan-300/70 bg-cyan-300/15 shadow-[0_0_20px_rgba(35,216,255,0.25)]":"border-white/10 bg-white/[0.035] hover:border-pink-300/40"}`}>
              <div className="flex items-center justify-center gap-2">
                {([["away",g.away,g.away_logo],["home",g.home,g.home_logo]] as const).map(([side,abbr,logo],index)=>
                  <div key={side} className="contents">
                    {index===1&&<span className="text-xs font-black text-slate-400">@</span>}
                    <div className="relative flex h-11 w-11 items-center justify-center">
                      <div className="absolute inset-0 rounded-xl bg-white/50 blur-xl"/>
                      <div className="relative z-10 flex h-10 w-10 items-center justify-center rounded-xl border border-white/50 bg-white/45 shadow-[0_0_24px_rgba(255,255,255,0.35)]">
                        <img src={logo||`https://assets.nhle.com/logos/nhl/svg/${abbr}_light.svg`} alt={`${abbr} logo`} width={30} height={30} className="h-[30px] w-[30px] object-contain"
                          onError={e=>{const img=e.currentTarget; if(img.dataset.fallback!=="1"){img.dataset.fallback="1";img.src=`https://a.espncdn.com/i/teamlogos/nhl/500/${abbr.toLowerCase()}.png`;}else{img.style.display="none";}}}/>
                      </div>
                    </div>
                  </div>
                )}
              </div>
              <div className="mt-2 text-center text-sm font-black tracking-wide text-white">
                {g.start_time_utc?new Date(g.start_time_utc).toLocaleTimeString("en-US",{timeZone:"America/Chicago",hour:"numeric",minute:"2-digit"}):"TBD"} CT
              </div>
            </button>)}
          </div>
        </div></div>
        {active&&<div className="rounded-3xl border border-cyan-300/15 bg-white/[0.035] p-5 text-center">
          <div className="text-xs font-black uppercase tracking-[0.3em] text-cyan-200/70">NHL Slate Summary</div>
          <h2 className="mx-auto mt-2 pb-2 text-3xl font-black leading-tight neon-text sm:text-5xl">{active.away} @ {active.home}</h2>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm font-bold text-slate-400">
            <span className="flex items-center gap-2"><span aria-hidden="true">▦</span>{active.date || data.slate?.date || "Date TBD"}</span>
            <span className="flex items-center gap-2"><span aria-hidden="true">◷</span>{active.start_time_utc ? new Date(active.start_time_utc).toLocaleString("en-US",{timeZone:"America/Chicago",weekday:"short",month:"short",day:"numeric",hour:"numeric",minute:"2-digit"}) : "Time TBD"} CT</span>
            <span className="flex items-center gap-2"><span aria-hidden="true">⌖</span>{active.venue || "Venue TBD"}</span>
          </div>
          <div className="mt-5 grid gap-4 xl:grid-cols-[1fr_auto_1fr] xl:items-center">
            {([["away",active.away,active.away_name,active.away_logo],["home",active.home,active.home_name,active.home_logo]] as const).map(([side,abbr,name,logo],index)=>
              <div key={side} className="contents">
                {index===1&&<div className="hidden items-center justify-center xl:flex"><div className="rounded-full border border-cyan-300/25 bg-cyan-300/10 px-5 py-3 text-xl font-black text-white">@</div></div>}
                <div className={`flex items-center gap-4 rounded-3xl border border-white/10 bg-white/[0.035] p-5 ${side==="home"?"justify-end text-right":""}`}>
                  {side==="away"&&<img src={logo||`https://assets.nhle.com/logos/nhl/svg/${abbr}_light.svg`} alt={`${name||abbr} logo`} width={78} height={78} className="h-[78px] w-[78px] object-contain"/>}
                  <div className={side==="home"?"text-right":"text-left"}><div className="text-xl font-black text-white sm:text-2xl">{name||abbr}</div><div className="mt-1 text-sm font-bold text-slate-400">{(()=>{const team=teams.find(t=>t.team===abbr);return team && Number.isFinite(team.wins) && Number.isFinite(team.games) ? `${team.wins}-${Math.max(0,team.games-team.wins)}` : "—";})()}</div></div>
                  {side==="home"&&<img src={logo||`https://assets.nhle.com/logos/nhl/svg/${abbr}_light.svg`} alt={`${name||abbr} logo`} width={78} height={78} className="h-[78px] w-[78px] object-contain"/>}
                </div>
              </div>
            )}
          </div>
        </div>}
        {!games.length&&<p className="py-8 text-center text-slate-400">No games scheduled or NHL slate data has not been generated.</p>}
      </section>
      {active&&<section className="glass overflow-hidden rounded-3xl">
        <div className="px-5 py-4">
          <div className="text-[11px] font-black uppercase tracking-[0.18em] text-cyan-200/70">{tab==="goals"?"Anytime Goal Probability":"Matchup History"}</div>
          <h2 className="mt-1 text-lg font-black text-white">{tab==="history"?"Matchup History":`${active.away} Players vs ${active.home}`}</h2>
          <div className="mt-3 flex justify-center"><div className="flex rounded-xl border border-white/10 bg-slate-950/70 p-1">
        {[["goals","Anytime Goal Graph"],["history","Matchup History"]].map(([key,label])=><button key={key} onClick={()=>setTab(key as "goals"|"history")}
          className={`rounded-lg px-5 py-2.5 text-xs font-black uppercase tracking-wider ${tab===key?"border border-cyan-300/50 bg-cyan-300/15 text-cyan-100":"text-slate-500"}`}>{label}</button>)}
      </div></div>
        {tab==="goals"&&<div className="mt-2 flex flex-wrap justify-center gap-2">
          {["ALL","C","LW","RW","D"].map(position=><button key={position} type="button" onClick={()=>setGoalPosition(position)} aria-pressed={goalPosition===position}
            className={`rounded-xl border px-5 py-2.5 text-xs font-black uppercase tracking-wider transition ${goalPosition===position?"border-cyan-300/60 bg-cyan-300/20 text-cyan-100":"border-white/10 bg-slate-950/60 text-slate-500 hover:border-white/30 hover:text-white"}`}>{position}</button>)}
        </div>}
        </div>
        <div className="border-t border-white/10 p-3">
        {tab==="goals"?<>
          <div className="grid gap-3">
            {[active.away,active.home].map(team=>{
              const teamPlayers=visibleGoals.filter(p=>p.team?.toUpperCase()===team.toUpperCase());
              return <section key={team} className="overflow-hidden rounded-2xl border border-cyan-300/20 bg-slate-950/30">
                <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <div className="flex items-center gap-3">
                    <img src={`https://assets.nhle.com/logos/nhl/svg/${team}_light.svg`} alt="" width={32} height={32} className="h-8 w-8 object-contain"/>
                    <div>
                      <h3 className="text-base font-black text-white">{team} Anytime Goal Rankings</h3>
                      <p className="mt-1 text-xs font-bold uppercase tracking-[0.18em] text-slate-500">{teamPlayers.length} players loaded</p>
                    </div>
                  </div>
                  {teamPlayers.length>0&&<div className="rounded-xl border border-emerald-300/25 bg-emerald-400/10 px-4 py-2">
                    <div className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-200">Top Target</div>
                    <div className="mt-1 text-sm font-black text-white">{[...teamPlayers].sort((a,b)=>b.goal_probability-a.goal_probability)[0].name}</div>
                  </div>}
                </div>
                <Table fixedColumns heads={["Rank","Player","Team","Anytime Goal %","Goals/G","Shots/G","Sample"]} rows={teamPlayers.map((p,i)=>[
                  i+1,p.name,p.team,<span key={p.player_id} className="inline-block min-w-[84px] rounded-lg px-3 py-2 text-center font-black text-white" style={{backgroundColor:pctColor(p.goal_probability,range.min,range.max)}}>{p.goal_probability.toFixed(1)}%</span>,
                  p.goals_per_game.toFixed(2),p.shots_per_game.toFixed(2),`${p.games} GP`
                ])}/>
              </section>;
            })}
          </div></>:<div className="grid gap-3">
          <div><h3 className="mb-3 text-center text-sm font-black uppercase tracking-wide text-cyan-200">Recent Team Form</h3><div className="grid gap-4 lg:grid-cols-2">{([ [active.away,active.away_name,active.away_logo],[active.home,active.home_name,active.home_logo] ] as const).map(([team,name,logo])=><section key={team} className="rounded-2xl border border-white/10 p-4"><h4 className="mb-3 flex items-center justify-center gap-2 text-sm font-black"><img src={logo||`https://assets.nhle.com/logos/nhl/svg/${team}_light.svg`} alt="" className="h-7 w-7 object-contain"/>{name||team}</h4>{(historyGame?.recent_form?.[team]??[]).length?<div className="space-y-2">{(historyGame?.recent_form?.[team]??[]).map(r=>{const win=team===r.away?r.away_score>r.home_score:r.home_score>r.away_score;return <div key={r.game_id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-slate-950/40 p-3 text-sm font-bold"><span className="text-xs text-slate-400">{r.date}</span><span className="flex items-center gap-2"><img src={`https://assets.nhle.com/logos/nhl/svg/${r.away}_light.svg`} alt="" className="h-6 w-6"/>{r.away}<span className="whitespace-nowrap text-cyan-200">{r.away_score} – {r.home_score}</span>{r.home}<img src={`https://assets.nhle.com/logos/nhl/svg/${r.home}_light.svg`} alt="" className="h-6 w-6"/></span><span className={"rounded-md px-2 py-1 text-xs "+(win?"bg-emerald-400/15 text-emerald-300":"bg-pink-400/15 text-pink-300")}>{win?"W":"L"}</span></div>})}</div>:<p className="text-center text-sm text-slate-400">No verified recent results available.</p>}</section>)}</div><p className="mt-3 text-center text-xs text-slate-500">Up to five completed games per team before the matchup date.</p></div>
          {([["Away Players",active.away,active.home,active.away_logo],["Home Players",active.home,active.away,active.home_logo]] as const).map(([side,team,opponent,logo])=>{
            const rows=history.filter(p=>p.team===team&&(historyPosition==="ALL"||goalPositionOf(p)===historyPosition));
            const buttonClass=(selected:boolean)=>`rounded-xl border px-3 py-2 text-xs font-black uppercase tracking-wider transition ${selected?"border-cyan-300/60 bg-cyan-300/20 text-cyan-100":"border-white/10 bg-slate-950/60 text-slate-400 hover:border-white/30 hover:text-white"}`;
            return <section key={team} className="overflow-hidden rounded-2xl border border-cyan-300/20 bg-slate-950/30">
              <div className="border-b border-white/10 bg-white/[0.035] px-4 py-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <img src={logo||`https://assets.nhle.com/logos/nhl/svg/${team}_light.svg`} alt="" className="h-11 w-11 object-contain"/>
                    <div><div className="text-xs font-black uppercase tracking-[0.18em] text-cyan-200">{side}</div><h3 className="text-lg font-black text-white">{team} Players vs {opponent}</h3></div>
                  </div>
                  <div className="flex flex-wrap gap-2">{([["current","Current Season"],["last","Last Season"],["three","Last 3 Seasons"]] as const).map(([key,label])=><button key={key} type="button" aria-pressed={historySeason===key} onClick={()=>setHistorySeason(key)} className={buttonClass(historySeason===key)}>{label}</button>)}</div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">{["ALL","C","LW","RW","D"].map(position=><button key={position} type="button" aria-pressed={historyPosition===position} onClick={()=>setHistoryPosition(position)} className={buttonClass(historyPosition===position)}>{position}</button>)}</div>
              </div>
              <Table heads={["Player","Pos","GP","Goals","Assists","Points","Shots","Goals/G","Shots/G"]} rows={rows.map(p=>[p.player,goalPositionOf(p),p.games,p.goals,p.assists,p.points,p.shots,p.goals_per_game.toFixed(2),p.shots_per_game.toFixed(2)])}/>
            </section>;
          })}
        </div>}

        </div>
      </section>}
    </>:mode==="players"?<><Panel><Title>NHL Skater Statistics</Title><p className="mb-3 text-xs text-slate-400">Completed games in the current historical sample. GP is observed appearances, not full-season totals.</p><Table heads={["Player","Team","Pos","GP","Goals","Assists","Points","Shots","Goals/G","Shots/G"]} rows={players.map(p=>[p.name,p.team,p.position,p.games,p.goals,p.assists,p.points,p.shots,p.goals_per_game.toFixed(2),p.shots_per_game.toFixed(2)])}/></Panel><Panel><Title>NHL Goaltenders</Title><p className="mb-3 text-xs text-amber-200/80">Historical appearances only; these are not confirmed starters for the upcoming slate.</p><Table heads={["Goalie","Team","GP","Saves","Shots Against","Goals Against","Save %","GA/Appearance"]} rows={goalies.map(g=>[g.name,g.team,g.games,g.saves,g.shots_against,g.goals_against,g.save_percentage==null?"—":(g.save_percentage*100).toFixed(1)+"%",g.goals_against_per_appearance.toFixed(2)])}/></Panel></>
    :mode==="teams"?<Panel><Title>NHL Team Statistics</Title><Table heads={["Team","GP","Wins","Goals For/G","Goals Against/G"]} rows={teams.map(t=>[t.team,t.games,t.wins,t.goals_for_per_game.toFixed(2),t.goals_against_per_game.toFixed(2)])}/></Panel>
    :mode==="projections"?<>      <section className="glass rounded-3xl p-4">
        <div className="mb-4"><div className="table-scroll mt-2 pb-2">
          <div className="flex min-w-max gap-2">
            {games.map(g=><button key={g.game_id} type="button" onClick={()=>{setSelected(g.game_id);setTab("goals");}}
              className={`min-w-[150px] shrink-0 rounded-xl border bg-slate-950/80 px-3 py-2 transition ${active?.game_id===g.game_id?"border-cyan-300/70 bg-cyan-300/15 shadow-[0_0_20px_rgba(35,216,255,0.25)]":"border-white/10 bg-white/[0.035] hover:border-pink-300/40"}`}>
              <div className="flex items-center justify-center gap-2">
                {([["away",g.away,g.away_logo],["home",g.home,g.home_logo]] as const).map(([side,abbr,logo],index)=>
                  <div key={side} className="contents">
                    {index===1&&<span className="text-xs font-black text-slate-400">@</span>}
                    <div className="relative flex h-11 w-11 items-center justify-center">
                      <div className="absolute inset-0 rounded-xl bg-white/50 blur-xl"/>
                      <div className="relative z-10 flex h-10 w-10 items-center justify-center rounded-xl border border-white/50 bg-white/45 shadow-[0_0_24px_rgba(255,255,255,0.35)]">
                        <img src={logo||`https://assets.nhle.com/logos/nhl/svg/${abbr}_light.svg`} alt={`${abbr} logo`} width={30} height={30} className="h-[30px] w-[30px] object-contain"
                          onError={e=>{const img=e.currentTarget; if(img.dataset.fallback!=="1"){img.dataset.fallback="1";img.src=`https://a.espncdn.com/i/teamlogos/nhl/500/${abbr.toLowerCase()}.png`;}else{img.style.display="none";}}}/>
                      </div>
                    </div>
                  </div>
                )}
              </div>
              <div className="mt-2 text-center text-sm font-black tracking-wide text-white">
                {g.start_time_utc?new Date(g.start_time_utc).toLocaleTimeString("en-US",{timeZone:"America/Chicago",hour:"numeric",minute:"2-digit"}):"TBD"} CT
              </div>
            </button>)}
          </div>
        </div></div>
      </section>
<div className="mb-5 flex flex-wrap justify-center gap-3">{["Full Game","1st Period","2nd Period","3rd Period"].map(period=><button key={period} type="button" onClick={()=>setProjectionPeriod(period)} className={`rounded-xl border px-4 py-2 text-sm font-black transition ${projectionPeriod===period?"border-cyan-300/70 bg-cyan-300/15 text-cyan-100":"border-white/10 bg-white/5 text-slate-300 hover:border-pink-300/40"}`}>{period}</button>)}</div>
      <Panel>
        {(()=>{
          const full=projections.find(p=>p.game_id===active?.game_id);
          const live=(data.live_team_markets?.games||[]).find((g:{game_id:number})=>String(g.game_id)===String(active?.game_id));
          const market=(projectionPeriod==="Full Game"?live?.full_game:live?.periods?.[projectionPeriod])||{};
          const ml=market.moneyline as {away?:number;home?:number}|undefined;
          const spread=market.spread as {away_line?:number;home_line?:number;away_odds?:number;home_odds?:number}|undefined;
          const bookTotal=market.total?.line as number|undefined;
          const teamTotals=market.team_totals as {away?:number;home?:number}|undefined;
          const oddsText=(n:number|undefined)=>n==null?"Unavailable":(n>0?"+":"")+n;
          const lineText=(n:number|undefined)=>n==null?"Unavailable":(n>0?"+":"")+n;
          const implied=(n:number|undefined)=>n==null||!Number.isFinite(n)||Math.abs(n)<100?null:n<0?-n/(-n+100):100/(n+100);
          const percent=(n:number|null|undefined)=>n==null?"Unavailable":(n*100).toFixed(1)+"%";
          const diff=(a:number|null|undefined,b:number|null|undefined)=>a==null||b==null?"Unavailable":(a-b>0?"+":"")+(a-b).toFixed(2);

          const period=((data.period_projections?.games||[]) as Array<{game_id:number;periods:Record<string,PeriodProjection>}>).find(p=>p.game_id===active?.game_id)?.periods?.[projectionPeriod];
          const isFull=projectionPeriod==="Full Game";
          const pp=isFull?null:period?.probabilities;
          const awayML=isFull?full?.probabilities?.away_win_probability:pp?.away_moneyline_probability;
          const homeML=isFull?full?.probabilities?.home_win_probability:pp?.home_moneyline_probability;
          const edge=(p:number|null|undefined,price:number|undefined)=>{const q=implied(price);return p==null||q==null?null:p-q;};
          const edgeText=(p:number|null|undefined,price:number|undefined)=>{const e=edge(p,price);return e==null?"Unavailable":isFull?e.toFixed(3):(e>=0?"+":"")+(e*100).toFixed(1)+" pp";};
          const periodProbability=(distribution:number[]|undefined,predicate:(index:number)=>boolean)=>Array.isArray(distribution)&&distribution.length?Math.max(0,Math.min(1,distribution.reduce((sum,p,index)=>sum+(predicate(index)?p:0),0))):null;
          const awayCover=pp&&spread?.away_line!=null?periodProbability(pp.goal_difference_probabilities,i=>i+pp.goal_difference_min+spread.away_line!>0):null;
          const homeCover=pp&&spread?.home_line!=null?periodProbability(pp.goal_difference_probabilities,i=>-(i+pp.goal_difference_min)+spread.home_line!>0):null;
          const overProb=pp&&bookTotal!=null?periodProbability(pp.total_goal_probabilities,i=>i>bookTotal):null;
          const underProb=pp&&bookTotal!=null?periodProbability(pp.total_goal_probabilities,i=>i<bookTotal):null;
          const awayGoals=projectionPeriod==="Full Game"?full?.away_goals:period?.away_goals;
          const homeGoals=projectionPeriod==="Full Game"?full?.home_goals:period?.home_goals;
          const total=awayGoals!=null&&homeGoals!=null?awayGoals+homeGoals:null;
          const margin=awayGoals!=null&&homeGoals!=null?homeGoals-awayGoals:null;
          const fmt=(n:number|null|undefined)=>n==null?"—":n.toFixed(2);
          const teamAway=active?.away||"Away",teamHome=active?.home||"Home";
          const periodMLPick=[{team:teamAway,price:ml?.away,p:awayML},{team:teamHome,price:ml?.home,p:homeML}]
            .map(x=>({...x,edge:edge(x.p,x.price)})).filter(x=>x.edge!=null&&x.edge>0).sort((a,b)=>b.edge!-a.edge!)[0];
          const periodCandidates=[
            {label:teamAway+" ML",probability:implied(ml?.away)!=null?pp?.away_win_probability:null},
            {label:teamHome+" ML",probability:implied(ml?.home)!=null?pp?.home_win_probability:null},
            {label:teamAway+" "+lineText(spread?.away_line),probability:implied(spread?.away_odds)!=null?awayCover:null},
            {label:teamHome+" "+lineText(spread?.home_line),probability:implied(spread?.home_odds)!=null?homeCover:null},
            {label:"OVER "+bookTotal,probability:implied(market.total?.over_odds)!=null?overProb:null},
            {label:"UNDER "+bookTotal,probability:implied(market.total?.under_odds)!=null?underProb:null},
          ];
          const box="flex min-w-0 flex-col rounded-2xl border border-white/10 bg-white/[0.035] p-4";
          const heading="mb-3 text-[11px] font-black uppercase tracking-wide text-slate-400";
          return <>
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-black text-white">{active?active.away_name+" @ "+active.home_name:"NHL Game Projections"}</h2>
                <p className="mt-1 text-xs font-bold text-slate-400">{active?.venue||"Venue unavailable"} · {active?.start_time_utc?new Date(active.start_time_utc).toLocaleTimeString("en-US",{timeZone:"America/Chicago",hour:"numeric",minute:"2-digit"})+" CT":"Time TBD"}</p>
              </div>

            <div className="shrink-0"><MostConfidentBet candidates={isFull?(full?.probabilities?[
                {label:`${teamAway} ML`,probability:full.probabilities.away_win_probability},
                {label:`${teamHome} ML`,probability:full.probabilities.home_win_probability},
                {label:`${teamAway} +1.5`,probability:full.probabilities.away_puck_line_plus_1_5_probability},
                {label:`${teamHome} -1.5`,probability:full.probabilities.home_puck_line_minus_1_5_probability},
              ]:[]):periodCandidates} note={isFull?"Uncalibrated Poisson baseline from observed goals. Overtime ties split evenly. No goalie/injury adjustments or sportsbook payout inputs; use cautiously.":"Period scoring baseline; confidence is outright win probability, excluding pushes. Period ties are not overtime wins."} /></div>
            </div>

            <div className="mb-4 grid gap-3 md:grid-cols-3">
              <div className="rounded-2xl border border-cyan-300/15 bg-cyan-400/10 p-4">
                <div className={heading}>Projected Score</div>
                <p className="font-black text-white">{teamAway}: {fmt(awayGoals)}</p>
                <p className="mt-1 font-black text-white">{teamHome}: {fmt(homeGoals)}</p>
              </div>
              <div className="rounded-2xl border border-pink-300/15 bg-pink-300/10 p-4">
                <div className={heading}>Win Probability</div>
                {isFull&&full?.probabilities?<>
                  <p className="font-black text-white">{teamAway}: {percent(full.probabilities.away_win_probability)}</p>
                  <p className="mt-1 font-black text-white">{teamHome}: {percent(full.probabilities.home_win_probability)}</p>
                </>:pp?<>
                  <p className="font-black text-white">{teamAway}: {percent(pp.away_win_probability)}</p>
                  <p className="mt-1 font-black text-white">{teamHome}: {percent(pp.home_win_probability)}</p>
                  <p className="mt-1 text-xs font-bold text-slate-300">Tie: {percent(pp.tie_probability)}</p>
                </>:<p className="text-sm font-bold text-slate-400">Insufficient data for probability estimate</p>}
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.055] p-4">
                <div className={heading}>Projected Total</div>
                <p className="text-3xl font-black text-white">{fmt(total)}</p>
                <p className="mt-1 text-xs font-black text-cyan-200">Book total: {bookTotal==null?"Unavailable":bookTotal}</p>
              </div>
            </div>
            <div className="mt-4 grid gap-3 lg:grid-cols-2">
              <div className={box}>
                <div className={heading} title={isFull?undefined:"Two-way period moneyline probabilities are conditional on no tie; ties push."}>Moneyline{!isFull&&<span className="ml-2 normal-case tracking-normal text-slate-500">Tie void</span>}</div>
                <div className="flex flex-1 flex-col rounded-xl border border-pink-300/20 bg-pink-300/[0.045] p-4">
                  <div className="grid min-h-[190px] gap-3 md:grid-cols-2">
                  {[teamAway,teamHome].map((team,index)=><div key={team} className="min-w-0 rounded-xl border border-white/10 bg-black/20 p-4">
                    <div className="mb-3 flex items-center gap-3"><img src={team===teamAway?active?.away_logo:active?.home_logo} alt="" width={34} height={34} className="h-[34px] w-[34px] shrink-0 object-contain"/><p className="text-lg font-black text-white">{team} ML {oddsText(index===0?ml?.away:ml?.home)}</p></div>
                    <div className="grid grid-cols-3 gap-2">
                      {[["Market Prob.",percent(implied(index===0?ml?.away:ml?.home))],["Alpha Prob.",percent(index===0?awayML:homeML)],["Margin Edge",edgeText(index===0?awayML:homeML,index===0?ml?.away:ml?.home)]].map(([label,value])=><div key={label} className="rounded-xl border border-white/10 bg-slate-950/40 p-3"><p className="text-[10px] font-black uppercase tracking-widest text-slate-500">{label}</p><p className="mt-1 break-words text-xs font-black text-white sm:text-sm">{value}</p></div>)}
                    </div>
                  </div>)}
                  </div>
                <div className="mt-auto pt-3"><div className="rounded-xl border border-pink-300/25 bg-pink-300/10 px-4 py-3 text-center"><p className="text-[10px] font-black uppercase tracking-widest text-pink-200/75">Alpha Pick</p><p className="mt-1 text-xl font-black text-pink-200">{isFull?(ml?.away!=null&&ml?.home!=null&&full?.probabilities?((full.probabilities.away_win_probability>=full.probabilities.home_win_probability?teamAway:teamHome)+" ML "+oddsText(full.probabilities.away_win_probability>=full.probabilities.home_win_probability?ml.away:ml.home)):"Unavailable — no sportsbook line"):(periodMLPick?periodMLPick.team+" ML "+oddsText(periodMLPick.price):"No qualifying selection")}</p></div></div>
                </div>
              </div>
              <div className={box}>
                <div className={heading}>Puck Line / Spread</div>
                <div className="flex flex-1 flex-col rounded-xl border border-cyan-300/20 bg-cyan-300/[0.045] p-4">
                  <div className="grid min-h-[190px] gap-3 md:grid-cols-2">
                    <div className="rounded-xl border border-white/10 bg-slate-950/40 p-3">
                      <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Sportsbook Spread</p>
                      {([teamAway,teamHome] as string[]).map(team=><div key={team} className="mt-3 flex items-center gap-2"><img src={team===teamAway?active?.away_logo:active?.home_logo} alt="" width={30} height={30} className="h-[30px] w-[30px] shrink-0 object-contain"/><p className="text-sm font-black text-white">{team} {lineText(team===teamAway?spread?.away_line:spread?.home_line)}</p>{!isFull&&<span className="ml-auto text-xs font-bold text-cyan-200">{percent(team===teamAway?awayCover:homeCover)}</span>}</div>)}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {([["Alpha Score",teamAway+" "+fmt(awayGoals)+" · "+teamHome+" "+fmt(homeGoals)],["Alpha Margin",margin==null?"Unavailable":(margin>=0?teamHome:teamAway)+" by "+fmt(Math.abs(margin))],["Market Margin",spread?.home_line==null?"Unavailable":(spread.home_line<0?teamHome:teamAway)+" by "+fmt(Math.abs(spread.home_line))],["Margin Edge",spread?.home_line==null||margin==null?"Unavailable":diff(margin,-spread.home_line)]] as [string,string][]).map(([label,value])=><div key={label} className="rounded-xl border border-white/10 bg-slate-950/40 p-3"><p className="text-[10px] font-black uppercase tracking-widest text-slate-500">{label}</p><p className="mt-1 text-sm font-black text-white">{value}</p></div>)}
                    </div>
                  </div>
                  <div className="mt-auto pt-3"><div className="rounded-xl border border-pink-300/25 bg-pink-300/10 px-4 py-3 text-center"><p className="text-[10px] font-black uppercase tracking-widest text-pink-200/75">Alpha Pick</p><p className="mt-1 text-xl font-black text-pink-200">{spread?.home_line!=null&&margin!=null?(margin+spread.home_line>=0?teamHome+" "+lineText(spread.home_line):teamAway+" "+lineText(spread.away_line)):"Unavailable — no sportsbook line"}</p></div></div>
                </div>
              </div>
              <div className={box+" lg:col-span-2"}>
                <div className={heading}>Over / Under</div>{!isFull&&pp&&bookTotal!=null&&<p className="mb-3 text-xs font-bold text-cyan-200">Over: {percent(overProb)} · Under: {percent(underProb)}{Number.isInteger(bookTotal)&&" · Push: "+percent(periodProbability(pp.total_goal_probabilities,i=>i===bookTotal))}</p>}
                <div className="grid gap-3 sm:grid-cols-3">
                  {([["Sportsbook Line",bookTotal==null?"Unavailable":String(bookTotal)],["Alpha Projection",fmt(total)],["Difference",diff(total,bookTotal)]] as [string,string][]).map(([label,value])=><div key={label} className="rounded-xl border border-white/10 bg-slate-950/40 p-3"><p className="text-[10px] font-black uppercase tracking-widest text-slate-500">{label}</p><p className="mt-1 text-sm font-black text-white">{value}</p></div>)}
                </div>
                <div className="mt-3 rounded-xl border border-pink-300/25 bg-pink-300/10 px-4 py-3 text-center"><p className="text-[10px] font-black uppercase tracking-widest text-pink-200/75">Alpha Pick</p><p className="mt-1 text-xl font-black text-pink-200">{bookTotal!=null&&total!=null?(total>=bookTotal?"OVER ":"UNDER ")+bookTotal:"Unavailable — no sportsbook line"}</p></div>
              </div>
              <div className={box+" lg:col-span-2"}>
                <div className={heading}>Team Totals</div>
                <div className="grid gap-3 lg:grid-cols-2">
                  {([[teamAway,awayGoals],[teamHome,homeGoals]] as [string,number|null|undefined][]).map(([team,goals])=><div key={team} className="rounded-xl border border-white/10 bg-white/[0.025] p-3">
                    <div className="mb-3 flex items-center gap-3"><img src={team===teamAway?active?.away_logo:active?.home_logo} alt="" width={40} height={40} className="h-10 w-10 shrink-0 object-contain"/><p className="text-xl font-black text-white">{team}</p></div>
                    <div className="grid grid-cols-3 gap-2">
                      {([["Sportsbook Line",(team===teamAway?teamTotals?.away:teamTotals?.home)==null?"Unavailable":String(team===teamAway?teamTotals?.away:teamTotals?.home)],["Alpha Projection",fmt(goals)],["Difference",diff(goals,team===teamAway?teamTotals?.away:teamTotals?.home)]] as [string,string][]).map(([label,value])=><div key={label} className="rounded-xl border border-white/10 bg-slate-950/40 p-3"><p className="text-[10px] font-black uppercase tracking-widest text-slate-500">{label}</p><p className="mt-1 text-sm font-black text-white">{value}</p></div>)}
                    </div>
                    <div className="mt-3 rounded-xl border border-pink-300/25 bg-pink-300/10 px-4 py-3 text-center"><p className="text-[10px] font-black uppercase tracking-widest text-pink-200/75">Alpha Pick</p><p className="mt-1 text-xl font-black text-pink-200">{(team===teamAway?teamTotals?.away:teamTotals?.home)!=null&&goals!=null?(goals>=(team===teamAway?teamTotals!.away!:teamTotals!.home!)?"OVER ":"UNDER ")+(team===teamAway?teamTotals!.away:teamTotals!.home):"Unavailable — no sportsbook line"}</p></div>
                  </div>)}
                </div>
              </div>
            </div>
          </>;
        })()}
      </Panel></>
    :mode==="injuries"?<Panel><Title>NHL Injury Report</Title><p className="text-sm text-amber-200">{data.injuries?.message||"Verified NHL injury data unavailable. No injury statuses have been assumed."}</p></Panel>
    :<Panel><Title>How to Read NHL Projections</Title><p className="space-y-3 text-sm leading-7 text-slate-300">Anytime goal percentage is currently a Poisson estimate blending observed recent goals per game and shots-based scoring opportunity, adjusted by the opponent's recent goals allowed. The heatmap is relative to players in the selected matchup. These are preliminary estimates, not verified market probabilities. Matchup history uses completed NHL games; unavailable data is shown as unavailable, never as zero. Confirm starting goaltenders, player availability, and line assignments before betting.</p></Panel>}
  </main>;
}
