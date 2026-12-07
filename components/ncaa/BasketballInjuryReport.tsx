"use client";

import { useEffect, useMemo, useState } from "react";

type Team = { id: string | number; abbr: string; name: string; logo?: string };
type Game = {
  game_id: string | number;
  away_team_id?: string | number;
  home_team_id?: string | number;
  away_team: string;
  home_team: string;
  away_abbr?: string;
  home_abbr?: string;
  game_datetime_utc?: string;
  time_tbd?: boolean;
};
type Injury = {
  team_id?: string | number;
  team: string;
  player_id?: string | number | null;
  player_name: string;
  position?: string;
  status: string;
  detail?: string;
  injury?: string;
  estimated_return_date?: string;
  report_date?: string;
  source?: string;
  game_id?: string | number;
  previous_game_date?: string;
  previous_opponent_id?: string | number;
};
type Report = {
  generated_at?: string;
  status?: string;
  injuries?: Injury[];
  previous_injuries?: Injury[];
  coverage?: { sources?: { public_availability?: { reported_teams_by_game?: Record<string, string[]> } } };
};
const norm = (value: unknown) => String(value ?? "").trim().toUpperCase();

function findTeam(teams: Team[], id: string | number | undefined, abbr: string) {
  if (id != null && String(id)) return teams.find(t => String(t.id) === String(id));
  const matches = teams.filter(t => norm(t.abbr) === norm(abbr));
  return matches.length === 1 ? matches[0] : undefined;
}

function belongs(row: Injury, id: string | number | undefined, abbr: string, teams: Team[]) {
  if (row.team_id != null && id != null) return String(row.team_id) === String(id);
  const resolved = findTeam(teams, row.team_id, row.team);
  const target = findTeam(teams, id, abbr);
  return Boolean(resolved && target && String(resolved.id) === String(target.id));
}

function TeamLogo({ team, abbr, size = 44 }: { team?: Team; abbr: string; size?: number }) {
  return team?.logo
    ? <img src={team.logo} alt={team.name} width={size} height={size} className="shrink-0 object-contain"/>
    : <span className="flex shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-black text-white" style={{width:size,height:size}}>{abbr}</span>;
}

function GlowLogo({ team, abbr }: { team?: Team; abbr: string }) {
  return <div className="relative flex h-11 w-11 items-center justify-center">
    <div className="absolute inset-0 rounded-xl bg-white/50 blur-xl"/>
    <div className="relative z-10 flex h-10 w-10 items-center justify-center rounded-xl border border-white/50 bg-white/45 shadow-[0_0_24px_rgba(255,255,255,0.35)]">
      <TeamLogo team={team} abbr={abbr} size={28}/>
    </div>
  </div>;
}

function gameTime(game: Game) {
  if (game.time_tbd || !game.game_datetime_utc) return "TBD";
  const dt = new Date(game.game_datetime_utc);
  return Number.isFinite(dt.valueOf()) ? dt.toLocaleTimeString("en-US",{timeZone:"America/Chicago",hour:"numeric",minute:"2-digit"})+" CT" : "TBD";
}

function updated(value?: string) {
  if (!value) return "Unavailable";
  const dt = new Date(value);
  return Number.isFinite(dt.valueOf()) ? dt.toLocaleString("en-US",{timeZone:"America/Chicago",month:"short",day:"numeric",year:"numeric",hour:"numeric",minute:"2-digit",timeZoneName:"short"}) : "Unavailable";
}

function statusOrder(status?: string) {
  const s = norm(status);
  return s.includes("OUT") || s.includes("INJURED RESERVE") ? 0 : s.includes("DOUBTFUL") ? 1 : s.includes("QUESTIONABLE") ? 2 : s.includes("DAY-TO-DAY") ? 3 : s.includes("PROBABLE") ? 4 : 5;
}

function statusClass(status?: string) {
  switch (statusOrder(status)) {
    case 0: return "border-red-400/30 bg-red-500/10 text-red-300";
    case 1: return "border-orange-400/30 bg-orange-500/10 text-orange-300";
    case 2:
    case 3: return "border-amber-300/30 bg-amber-400/10 text-amber-200";
    case 4: return "border-emerald-300/30 bg-emerald-400/10 text-emerald-200";
    default: return "border-white/10 bg-white/[0.04] text-slate-300";
  }
}

function SummaryBox({ label, value, tone = "cyan" }: { label: string; value: number | null; tone?: "cyan"|"red"|"amber" }) {
  return <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-4">
    <div className="text-[10px] font-black uppercase tracking-[0.16em] text-slate-500">{label}</div>
    <div className={"mt-2 text-2xl font-black "+(tone==="red"?"text-red-300":tone==="amber"?"text-amber-200":"text-cyan-200")}>{value ?? "—"}</div>
  </div>;
}

function InjuryTable({ team, abbr, rows, available, all = false, teams = [], previous = false }: { team?: Team; abbr: string; rows: Injury[]; available: boolean; all?: boolean; teams?: Team[]; previous?: boolean }) {
  return <section className="glass overflow-hidden rounded-3xl">
    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 p-5">
      <div className="flex items-center gap-3">{!all&&<TeamLogo team={team} abbr={abbr}/>}<h2 className="text-xl font-black text-white">{previous ? (all?"All Teams":team?.name||abbr)+" — Previous Game Report" : all?"All Teams":team?.name||abbr}</h2></div>
      <div className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-4 py-2 text-xs font-black uppercase tracking-[0.14em] text-cyan-200">{available?rows.length+" "+(previous?"Previously Reported":rows.length===1?"Injury":"Injuries"):"Unavailable"}</div>
    </div>
    {previous&&<p className="border-b border-white/10 px-5 py-3 text-xs font-bold text-amber-200">Historical availability only — not the status for the upcoming game.</p>}
    {!available?<div className="p-6 text-sm text-slate-400">Injury report data is currently unavailable.</div>:!rows.length?<div className="p-6 text-sm text-slate-400">No injuries currently listed. Player availability is not confirmed.</div>:
      <div className="table-scroll overflow-x-auto"><table className="w-full min-w-[610px] text-left">
        <thead className="bg-white/[0.04]"><tr className="border-b border-white/10 text-[10px] font-black uppercase tracking-[0.14em] text-slate-500">
          {["Player",...(all?["Team"]:[]),"Pos","Status","Injury","Est. Return","Reported"].map(label=><th key={label} className="whitespace-nowrap px-4 py-3">{label}</th>)}
        </tr></thead>
        <tbody>{rows.map((row,index)=><tr key={String(row.team_id??row.team)+"-"+String(row.player_id??row.player_name)+"-"+index} className="border-b border-white/[0.06] last:border-b-0">
          <td className="px-4 py-4 font-black text-white">{row.player_name}</td>
          {all&&<td className="px-4 py-4 text-sm font-bold text-slate-300"><span className="flex items-center gap-2"><TeamLogo team={findTeam(teams,row.team_id,row.team)} abbr={row.team} size={28}/>{findTeam(teams,row.team_id,row.team)?.name||row.team}</span></td>}
          <td className="px-4 py-4 text-sm font-bold text-slate-300">{row.position||"—"}</td>
          <td className="px-4 py-4"><span className={"inline-flex rounded-full border px-3 py-1 text-[10px] font-black uppercase tracking-[0.12em] "+statusClass(row.status)}>{row.status||"Unknown"}</span></td>
          <td className="px-4 py-4 text-sm font-bold text-slate-300">{row.detail||row.injury||"—"}</td>
          <td className="px-4 py-4 text-sm font-bold text-slate-300">{row.estimated_return_date||"—"}</td>
          <td className="px-4 py-4 text-sm font-bold text-slate-300" title={row.source}>{(previous?row.previous_game_date:row.report_date)?.slice(0,10)||"—"}</td>
        </tr>)}</tbody>
      </table></div>}
  </section>;
}

export default function BasketballInjuryReport({ next, sport = "basketball" }: { next: boolean; sport?: "basketball"|"football" }) {
  const root="/data/ncaa/"+sport;
  const name=sport==="football"?"NCAA Football":"NCAA Basketball";
  const [report,setReport] = useState<Report|null>(null);
  const [games,setGames] = useState<Game[]>([]);
  const [teams,setTeams] = useState<Team[]>([]);
  const [selectedId,setSelectedId] = useState("");
  const [all,setAll] = useState(false);
  const [search,setSearch] = useState("");
  const [loading,setLoading] = useState(true);

  useEffect(()=>{
    let active=true;
    const folder=root+(next?"/next":"");
    const load=async(path:string)=>{
      try {
        const res=await fetch(path,{cache:"no-store"});
        return res.ok?await res.json():null;
      } catch { return null; }
    };
    setLoading(true);setSelectedId("");setAll(false);setSearch("");
    Promise.all([load(folder+"/injuries.json"),load(folder+"/slate.json"),load(root+"/teams.json")]).then(([inj,slate,teamData])=>{
      if(!active)return;
      const list:Game[]=Array.isArray(slate?.games)?slate.games:[];
      setReport(inj);
      setGames(list);
      setTeams(Array.isArray(teamData)?teamData:Array.isArray(teamData?.teams)?teamData.teams:[]);
      setSelectedId(list.length?String(list[0].game_id):"");
      setAll(!list.length);
      setLoading(false);
    });
    return()=>{active=false};
  },[next,root]);

  const available=Array.isArray(report?.injuries)&&report?.status!=="unavailable";
  const rows=useMemo(()=>[...(report?.injuries??[])].sort((a,b)=>statusOrder(a.status)-statusOrder(b.status)||a.player_name.localeCompare(b.player_name)),[report]);
  const selected=games.find(g=>String(g.game_id)===selectedId)??games[0];
  const away=selected?.away_abbr||selected?.away_team||"";
  const home=selected?.home_abbr||selected?.home_team||"";
  const awayTeam=findTeam(teams,selected?.away_team_id,away);
  const homeTeam=findTeam(teams,selected?.home_team_id,home);
  const forGame=(r:Injury)=>r.game_id==null||String(r.game_id)===String(selected?.game_id);
  const awayRows=selected?rows.filter(r=>forGame(r)&&belongs(r,selected.away_team_id,away,teams)):[];
  const homeRows=selected?rows.filter(r=>forGame(r)&&belongs(r,selected.home_team_id,home,teams)):[];
  const coveredTeams=report?.coverage?.sources?.public_availability?.reported_teams_by_game?.[String(selected?.game_id)]??[];
  const past=sport==="football"&&Array.isArray(report?.previous_injuries)?report.previous_injuries:[];
  const awayPast=selected&&!awayRows.length&&!coveredTeams.includes(String(selected.away_team_id))?past.filter(r=>belongs(r,selected.away_team_id,away,teams)):[];
  const homePast=selected&&!homeRows.length&&!coveredTeams.includes(String(selected.home_team_id))?past.filter(r=>belongs(r,selected.home_team_id,home,teams)):[];
  const allMode=all||!selected;
  const summary=allMode?rows:[...awayRows,...homeRows];
  const filtered=rows.filter(r=>[r.player_name,r.team,findTeam(teams,r.team_id,r.team)?.name,r.status,r.detail].some(v=>norm(v).includes(norm(search))));
  const count=(order:number)=>available?summary.filter(r=>statusOrder(r.status)===order).length:null;
  const sources=[...new Set([...rows,...past].map(r=>r.source).filter(Boolean))].join(", ");

  if(loading)return <section className="glass rounded-3xl p-8 text-center text-slate-400">Loading {name} injury reports...</section>;

  return <div className="space-y-5">
    <div className="flex flex-col items-center justify-center gap-3 text-center">
      <h1 className="text-3xl font-black neon-text">{name} Injury Report</h1>
      <div className="rounded-full border border-cyan-300/25 bg-cyan-300/10 px-5 py-2 text-center text-xs font-black uppercase tracking-[0.2em] text-cyan-200">{available?rows.length+" "+name+" Injuries Loaded":"Injury Data Unavailable"}</div>
    </div>
    <section className="glass rounded-3xl p-4">
      <div className="table-scroll mt-2 pb-2 overflow-x-auto"><div className="flex min-w-max gap-2">
        {games.map(g=>{
          const a=g.away_abbr||g.away_team,h=g.home_abbr||g.home_team;
          const active=!allMode&&String(g.game_id)===String(selected?.game_id);
          return <button key={String(g.game_id)} type="button" aria-pressed={active} onClick={()=>{setSelectedId(String(g.game_id));setAll(false)}} className={"min-w-[150px] rounded-xl border px-3 py-2 transition "+(active?"border-cyan-300/70 bg-cyan-300/15 shadow-[0_0_20px_rgba(35,216,255,0.25)]":"border-white/10 bg-slate-950/80 hover:border-pink-300/40")}>
            <div className="flex items-center justify-center gap-2"><GlowLogo team={findTeam(teams,g.away_team_id,a)} abbr={a}/><span className="text-xs font-black text-slate-400">@</span><GlowLogo team={findTeam(teams,g.home_team_id,h)} abbr={h}/></div>
            <div className="mt-2 text-center text-sm font-black text-white">{gameTime(g)}</div>
          </button>;
        })}
        <button type="button" aria-pressed={allMode} onClick={()=>setAll(true)} className={"min-w-[150px] rounded-xl border px-4 py-2 text-sm font-black uppercase transition "+(allMode?"border-cyan-300/70 bg-cyan-300/15 text-cyan-100":"border-white/10 bg-slate-950/80 text-slate-400 hover:border-pink-300/40")}>All Teams</button>
      </div></div>
    </section>
    <section className="glass rounded-3xl p-5">
      <div className="text-center">
        <div className="text-xs font-black uppercase tracking-[0.3em] text-cyan-200/70">{name} Injury Report</div>
        <h2 className="mx-auto mt-2 pb-2 text-3xl font-black leading-tight neon-text sm:text-5xl">{allMode?"All Teams":away+" @ "+home}</h2>
        <p className="mt-1 text-sm font-bold text-slate-400">{allMode?"Reported injuries across all teams":"Current injury status for the selected matchup"}</p>
        <p className="mt-2 text-xs text-slate-500">Last updated: {updated(report?.generated_at)}</p>
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-4"><SummaryBox label="Total Injuries" value={available?summary.length:null}/><SummaryBox label="Out" value={count(0)} tone="red"/><SummaryBox label="Doubtful" value={count(1)} tone="amber"/><SummaryBox label="Questionable" value={count(2)} tone="amber"/></div>
    </section>
    {allMode?<><div className="flex justify-center"><input type="search" aria-label="Search injuries" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search player or team..." className="w-full max-w-sm rounded-xl border border-white/10 bg-slate-950/60 px-4 py-3 text-sm text-white outline-none focus:border-cyan-300/50"/></div><InjuryTable all abbr="" rows={filtered} available={available} teams={teams}/></>:
      <div className="grid gap-5 2xl:grid-cols-2"><InjuryTable team={awayTeam} abbr={away} rows={awayRows} available={available}/><InjuryTable team={homeTeam} abbr={home} rows={homeRows} available={available}/></div>}
    {sport==="football"&&(allMode?past.length>0:awayPast.length+homePast.length>0)&&<div className={allMode?"space-y-5":"grid gap-5 2xl:grid-cols-2"}>
      {allMode?<InjuryTable all previous abbr="" rows={past.filter(r=>[r.player_name,r.team,findTeam(teams,r.team_id,r.team)?.name,r.status,r.detail].some(v=>norm(v).includes(norm(search))))} available teams={teams}/>:
        <>{awayPast.length>0&&<InjuryTable previous team={awayTeam} abbr={away} rows={awayPast} available/>}{homePast.length>0&&<InjuryTable previous team={homeTeam} abbr={home} rows={homePast} available/>}</>}
    </div>}
    <div className="pb-4 text-center text-xs text-slate-500">{sources?"Injury information sourced from "+sources+". ":""}Reported availability only; unlisted players are not confirmed healthy. Player availability may change before {sport==="football"?"kickoff":"tipoff"}.</div>
  </div>;
}
