"use client";
import {useEffect,useMemo,useState} from "react";
import Image from "next/image";
import {AppShell} from "@/components/AppShell";
import SportHowToPage from "@/components/how-to/SportHowToPage";
import {internationalFilter} from "@/lib/internationalFilters";
import {excludedCompetition,competitionName,basketballGender} from "@/lib/internationalCompetitions";
type Row=Record<string,any>;
const labels:Record<string,string>={slate:"Slate Summary",teams:"Teams",projections:"Projections","alpha-picks":"Alpha Picks","how-to":"How To"};
const periods=["Full Game","Q1","Q2","Q3","Q4","1H","2H"];
const button=(on:boolean)=>"rounded-xl border px-4 py-2 text-xs font-black uppercase tracking-wide transition "+(on?"border-cyan-300/60 bg-cyan-300/15 text-cyan-100":"border-white/10 bg-slate-950/60 text-slate-400 hover:border-white/30");
const fmt=(v:any,d=1)=>typeof v==="number"&&Number.isFinite(v)?v.toFixed(d):"Unavailable";
const odds=(v:any)=>typeof v==="number"?v>0?"+"+v.toLocaleString("en-US"):String(v):"Unavailable";
const time=(g:Row)=>new Date(g.game_datetime_utc).toLocaleTimeString("en-US",{timeZone:"America/Chicago",hour:"numeric",minute:"2-digit"})+" CT";
const date=(s:string)=>new Date(s+"T12:00:00Z").toLocaleDateString("en-US",{timeZone:"America/Chicago",weekday:"long",month:"long",day:"numeric",year:"numeric"});
function Grade({value}:{value?:string}){return value?<span className={"ml-2 font-black "+(value==="win"?"text-green-400":value==="loss"?"text-red-700":"text-slate-400")}>{value==="win"?"✓":value==="loss"?"✕":value==="push"?"Push":"Pending"}</span>:null}
function Empty({message,title}:{message:string;title:string}){return <div className="relative mx-auto mt-8 max-w-[1170px] overflow-hidden rounded-[24px] border border-cyan-400/35 bg-[#07101f]/80 px-6 py-14 text-center"><div className="mb-6 text-6xl">🏀</div><h2 className="bg-gradient-to-r from-cyan-200 via-white to-pink-300 bg-clip-text text-4xl font-black uppercase text-transparent">{title}</h2><div className="my-7 text-cyan-300">★ <span className="text-purple-300">★</span> <span className="text-pink-300">★</span></div><p className="text-sm font-bold text-slate-400">{message}</p></div>}
function TeamLogo({team,name}:{team?:Row;name:string}){
 const [failed,setFailed]=useState(false);
 const src=typeof team?.logo==="string"&&team.logo.startsWith("https://")?team.logo:null;
 useEffect(()=>setFailed(false),[src]);
 return src&&!failed?<img src={src} alt={name} loading="lazy" onError={()=>setFailed(true)} className="h-10 w-10 shrink-0 object-contain"/>:<span aria-label={name} className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-slate-900 text-xs font-black text-cyan-200">{name.split(/\s+/).map(w=>w[0]).join("").slice(0,3).toUpperCase()}</span>;
}
function TeamStanding({team,year}:{team?:Row;year:number}){
 const record=team?.seasons?.[year];
 return record?<div className="text-xs text-slate-400">{record.wins}–{record.losses} · {fmt(record.win_pct)}% · Observed rank {record.observed_rank??"—"}</div>:null;
}
function Teams({data,league}:{data:Row;league:string}){
 const [last,setLast]=useState(false),[totals,setTotals]=useState(false),[search,setSearch]=useState(""),[page,setPage]=useState(0),[sort,setSort]=useState({key:"win_pct",desc:true});
 const year=last?data.last_season:data.current_season;
 const columns=[["team_name","Team"],["league","League"],["observed_rank","Rank"],["games","GP"],["wins","W"],["losses","L"],["win_pct","Win %"],[totals?"points":"points_g",totals?"PTS":"PTS/G"],[totals?"allowed":"allowed_g",totals?"PA":"PA/G"]];
 const rows=useMemo(()=>((data.teams??[]) as Row[]).filter(t=>(league==="All"||t.league===league)&&t.seasons?.[year]?.games>0&&t.team_name.toLowerCase().includes(search.toLowerCase())).map(t=>({...t,...t.seasons[year]})).sort((a,b)=>{const x=a[sort.key],y=b[sort.key];const n=typeof x==="number"&&typeof y==="number"?x-y:String(x??"").localeCompare(String(y??""));return sort.desc?-n:n}),[data,league,year,search,sort]);
 const pages=Math.max(1,Math.ceil(rows.length/25)),p=Math.min(page,pages-1);
 return <><p className="mt-3 text-center text-sm font-bold text-slate-400">{year} · Observed calendar-year rankings (not official standings)</p><div className="my-4 flex flex-wrap justify-center gap-2"><button className={internationalFilter(!last,"season")} onClick={()=>{setLast(false);setPage(0)}}>Current Season</button><button className={internationalFilter(last,"season")} onClick={()=>{setLast(true);setPage(0)}}>Last Season</button></div><div className="flex justify-center gap-2"><button className={internationalFilter(!totals,"mode")} onClick={()=>setTotals(false)}>Per Game</button><button className={internationalFilter(totals,"mode")} onClick={()=>setTotals(true)}>Totals</button></div><div className="mx-auto my-5 flex max-w-sm flex-col items-center gap-3"><input aria-label="Search teams" placeholder="Search…" value={search} onChange={e=>{setSearch(e.target.value);setPage(0)}} className="w-full rounded-xl border border-white/10 bg-slate-950/60 px-4 py-3 text-sm font-bold text-white"/><span className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-4 py-2 text-xs font-black uppercase text-cyan-200">{rows.length} Teams Loaded</span></div><div className="table-scroll overflow-x-auto"><table className="w-full text-sm"><thead><tr>{columns.map(([k,l])=><th key={k} className="whitespace-nowrap p-3"><button className="text-xs font-black uppercase text-cyan-200" onClick={()=>{setSort(s=>({key:k,desc:s.key===k?!s.desc:true}));setPage(0)}}>{l}{sort.key===k?(sort.desc?" ▼":" ▲"):""}</button></th>)}</tr></thead><tbody>{rows.slice(p*25,p*25+25).map(t=><tr key={t.team_id} className="border-b border-white/5">{columns.map(([k])=><td key={k} className="whitespace-nowrap p-3 text-center font-bold text-slate-200">{k==="team_name"?<span className="flex items-center gap-2"><TeamLogo team={t} name={t.team_name}/>{t.team_name}</span>:k==="win_pct"?fmt(t[k],1)+"%":typeof t[k]==="number"?fmt(t[k],k.endsWith("_g")?2:0):t[k]??"—"}</td>)}</tr>)}</tbody></table></div><nav className="mt-4 flex flex-wrap items-center justify-center gap-3 border-t border-white/10 pt-4"><button className={button(false)} disabled={p===0} onClick={()=>setPage(p-1)}>Previous</button><span className="text-xs font-black uppercase text-slate-300">Page {p+1} of {pages}</span><button className={button(false)} disabled={p===pages-1} onClick={()=>setPage(p+1)}>Next</button></nav></>
}
function Picks({groups}:{groups:Row}){
 const [type,setType]=useState("straight"),[kind,setKind]=useState("moneyline");
 const tickets:Row[]=groups[type+":"+kind]??[];
 return <><div className="my-4 flex flex-wrap justify-center gap-2">{[["straight","Straight Bets"],["parlay","Parlays"],["lotto","Lottos"]].map(([k,l])=><button key={k} className={internationalFilter(type===k,"mode")} onClick={()=>setType(k)}>{l}</button>)}</div><div className="flex flex-wrap justify-center gap-2">{[["moneyline","Moneylines"],["spread","Spreads"],["total","Over / Unders"],["combos","Combos"]].map(([k,l])=><button key={k} className={internationalFilter(kind===k,"market")} onClick={()=>setKind(k)}>{l}</button>)}</div>{!tickets.length?<Empty title="No Qualifying Picks" message="No verified model and sportsbook combination meets the selection requirements."/>:<div className="mt-5 grid gap-4 lg:grid-cols-2">{tickets.map((t,i)=><article key={i} className="rounded-2xl border border-cyan-300/20 bg-slate-950/60 p-5"><div className="flex justify-between font-black text-cyan-200"><span>{type==="straight"?"Straight Bet":t.legs.length+" Legs"}<Grade value={t.grade}/></span><span>{odds(t.odds)}</span></div>{t.legs.map((l:Row)=><div key={l.id} className="mt-3 border-t border-white/10 pt-3"><div className="text-xs text-slate-400">{l.game} · {l.league}</div><div className="flex justify-between font-bold text-white"><span>{l.pick}<Grade value={l.grade}/></span><span>{odds(l.odds)} · {fmt(l.probability*100)}%</span></div></div>)}<p className="mt-3 text-xs font-bold text-slate-400">Model probability {fmt(t.probability*100)}%{type!=="straight"?" · Indicative combined odds":""}</p></article>)}</div>}</>
}
function Games({games,view,teams,year}:{games:Row[];view:string;teams:Row[];year:number}){
 const [id,setId]=useState("");const [period,setPeriod]=useState("Full Game");const g=games.find(x=>x.game_id===id)??games[0];
 if(!g)return <Empty title="No Games Scheduled" message="No verified games returned for this slate and league."/>;
 const team=(id:string)=>teams.find(t=>t.team_id===id);
 const m=g.projections?.[period]??{},market=g.markets?.[period]??{},ml=market.moneyline??{},sp=market.spread??{},tot=market.total??{};
 const score=g.result?.[period];const actual=Array.isArray(score)?{away_runs:score[0],home_runs:score[1]}:null;
 const grade=(v:number)=>v>0?"win":v<0?"loss":"push";
 const valid=(v:any)=>typeof v==="number"&&Number.isFinite(v);
 return <><div className="mt-3 text-center"><span className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-5 py-2 text-xs font-black uppercase text-cyan-200">{games.length} Games Loaded</span></div><div className="table-scroll mt-5 overflow-x-auto"><div className="flex min-w-max gap-2">{games.map(x=><button key={x.game_id} className={button(x.game_id===g.game_id)+" min-w-[150px]"} onClick={()=>setId(x.game_id)}><div className="flex items-center justify-center gap-2"><TeamLogo team={team(x.away_team_id)} name={x.away_name}/><span>@</span><TeamLogo team={team(x.home_team_id)} name={x.home_name}/></div><div>{x.away_name} @ {x.home_name}</div><div className="mt-2 text-xs">{time(x)}</div></button>)}</div></div><div className="mt-5 rounded-3xl border border-cyan-300/15 bg-white/[0.035] p-5 text-center"><div className="text-xs font-black uppercase text-cyan-200">{g.league} · {date(g.game_date)} · {time(g)}</div><h2 className="mt-3 text-2xl font-black neon-text sm:text-4xl">{g.away_name} @ {g.home_name}</h2><div className="mt-4 grid grid-cols-2 gap-3">{(["away","home"] as const).map(side=><div key={side} className="flex flex-col items-center gap-2"><TeamLogo team={team(g[side+"_team_id"])} name={g[side+"_name"]}/><span className="font-bold">{g[side+"_name"]}</span><TeamStanding team={team(g[side+"_team_id"])} year={year}/></div>)}</div><div className="mt-4 text-3xl font-black text-white">{fmt(m.away_score)} – {fmt(m.home_score)}</div><p className="text-xs text-slate-400">Projected score</p>{actual&&<p className="mt-3 font-black text-cyan-200">Final: {actual.away_runs} – {actual.home_runs}</p>}</div><div className="my-4 flex flex-wrap justify-center gap-2">{periods.map(p=><button key={p} className={internationalFilter(period===p,"mode")} onClick={()=>setPeriod(p)}>{p}</button>)}</div><div className="mt-5 grid gap-4 md:grid-cols-3">{[{title:"Moneylines",lines:[{name:g.away_name,price:ml.away,detail:valid(m.away_win_probability)?fmt(m.away_win_probability)+"%":"Unavailable",grade:actual&&valid(ml.away)?grade(actual.away_runs-actual.home_runs):undefined},{name:g.home_name,price:ml.home,detail:valid(m.home_win_probability)?fmt(m.home_win_probability)+"%":"Unavailable",grade:actual&&valid(ml.home)?grade(actual.home_runs-actual.away_runs):undefined}]},{title:"Spreads",lines:[{name:g.away_name+" "+(valid(sp.away_line)?odds(sp.away_line):""),price:sp.away_odds,detail:"Margin "+fmt(m.away_margin),grade:actual&&valid(sp.away_line)?grade(actual.away_runs-actual.home_runs+sp.away_line):undefined},{name:g.home_name+" "+(valid(sp.home_line)?odds(sp.home_line):""),price:sp.home_odds,detail:"Margin "+fmt(m.home_margin),grade:actual&&valid(sp.home_line)?grade(actual.home_runs-actual.away_runs+sp.home_line):undefined}]},{title:"Game Total",lines:[{name:"Over "+(tot.line??""),price:tot.over_odds,detail:"Projected "+fmt(m.projected_total),grade:actual&&valid(tot.line)?grade(actual.away_runs+actual.home_runs-tot.line):undefined},{name:"Under "+(tot.line??""),price:tot.under_odds,detail:"Projected "+fmt(m.projected_total),grade:actual&&valid(tot.line)?grade(tot.line-actual.away_runs-actual.home_runs):undefined}]}].map(card=><article key={card.title} className="rounded-2xl border border-white/10 bg-slate-950/50 p-5"><h3 className="text-center font-black text-cyan-200">{card.title}</h3>{card.lines.map(l=><div key={l.name} className="mt-3 border-t border-white/10 pt-3"><div className="flex justify-between gap-2 text-sm font-bold text-white"><span>{l.name}<Grade value={l.grade}/></span><span>{odds(l.price)}</span></div><div className="text-xs text-slate-400">{l.detail}</div></div>)}</article>)}</div>{view==="slate"&&<div className="mt-5 grid gap-4 md:grid-cols-3">{[["Recent Form · "+g.away_name,g.recent_form?.[g.away_team_id]??[]],["Matchup History",g.history??[]],["Recent Form · "+g.home_name,g.recent_form?.[g.home_team_id]??[]]].map(([title,rows])=><section key={String(title)} className="rounded-2xl border border-white/10 p-4"><h3 className="text-center font-black text-cyan-200">{String(title)}</h3>{(rows as Row[]).length?(rows as Row[]).map(x=><div key={x.game_id} className="mt-3 border-t border-white/10 pt-2 text-sm"><div>{x.game_date}</div><div>{x.away_name} {x.scores?.["Full Game"]?.[0]} – {x.scores?.["Full Game"]?.[1]} {x.home_name}</div></div>):<p className="mt-3 text-center text-slate-400">Unavailable</p>}</section>)}</div>}{view==="slate"&&<p className="mt-5 text-center text-sm font-bold text-slate-400">Independent historical scoring model · {m.validation_samples??0} historical validation samples</p>}</>
}
export default function InternationalBasketball({section,slate}:{section:string;slate:"current"|"next"|"previous"}){
 const [data,setData]=useState<Row|null>(null),[failed,setFailed]=useState(false),[league,setLeague]=useState("All"),[gender,setGender]=useState("All");
 useEffect(()=>{let active=true;fetch("/data/international/basketball/feed.json",{cache:"no-store"}).then(r=>{if(!r.ok)throw Error("Unavailable");return r.json()}).then(v=>{if(active)setData(v)}).catch(()=>{if(active)setFailed(true)});return()=>{active=false}},[]);
 const registry=new Map<string,{name:string;gender:string}>();
 const bySlug=new Map<string,string>();
 for(const [slug,raw] of Object.entries(data?.leagues??{})){
  const v=raw as Row;if(!v?.name||excludedCompetition(slug)||excludedCompetition(v.name))continue;
  const name=competitionName(v.name),sex=basketballGender(v.name,slug,v.gender),key=sex+":"+name;
  registry.set(key,{name,gender:sex});bySlug.set(slug,key);
 }
 // Country is a presentation filter only; preserve independent competition models.
 const countryFor=(name:string)=>{
  const country=name.split(/\s+-\s+/)[0].trim();
  const aliases:Record<string,string>={"Republic of Korea":"South Korea","Korea Republic":"South Korea","Korea, Republic of":"South Korea","Turkey":"Türkiye","Turkiye":"Türkiye","Czech Republic":"Czechia"};
  const canonical=Object.entries(aliases).find(([k])=>k.toLowerCase()===country.toLowerCase())?.[1]??country;
  return name.includes(" - ")?canonical:/^international\b/i.test(name)?"International":name;
 };
 const options=Array.from(new Set(Array.from(registry.values()).filter(v=>gender==="All"||v.gender===gender).map(v=>countryFor(v.name)))).sort((a,b)=>a.localeCompare(b));
 const keyFor=(g:Row)=>bySlug.get(g.league_slug)??basketballGender(g.league,g.league_slug,g.gender)+":"+competitionName(g.league);
 const valid=(g:Row)=>!excludedCompetition(g.league)&&(!g.league_slug||!excludedCompetition(g.league_slug))&&registry.has(keyFor(g));
 const match=(g:Row)=>{const meta=registry.get(keyFor(g));return valid(g)&&!!meta&&(gender==="All"||meta.gender===gender)&&(league==="All"||countryFor(meta.name)===league);};
 const clean=(g:Row)=>({...g,league:registry.get(keyFor(g))?.name??competitionName(g.league),gender:registry.get(keyFor(g))?.gender??basketballGender(g.league,g.league_slug,g.gender)});
 const games:Row[]=(data?.[slate]??[]).filter(match).map(clean).sort((a:Row,b:Row)=>a.game_datetime_utc.localeCompare(b.game_datetime_utc));
 const filteredData=data?{...data,teams:(data.teams??[]).filter(match).map(clean)}:null;
 const sourceGroups=data?.picks?.[slate]??{};
 const pickKey=league==="All"?gender:league;
 const allowedIds=new Set(games.map(g=>String(g.game_id)));
 // Use the canonical archive, or existing phase archives until the next update.
 // Never reconstruct, combine legs, or change archived odds in the browser.
 const eligibleKey=(k:string)=>{
  const meta=registry.get(bySlug.get(k)??k);
  return !!meta&&(gender==="All"||meta.gender===gender)&&(league==="All"||countryFor(meta.name)===league);
 };
 const groups:Record<string,Row[]>={};
 const countryKey="Country:"+gender+":"+league;
 const keys=league==="All"&&Object.hasOwn(sourceGroups,pickKey)?[pickKey]:league!=="All"&&Object.hasOwn(sourceGroups,countryKey)?[countryKey]:Object.keys(sourceGroups).filter(eligibleKey);
 for(const k of keys)for(const [category,tickets] of Object.entries(sourceGroups[k]??{})){
  const bucket=groups[category]??(groups[category]=[]);
  for(const ticket of tickets as Row[]){
   if(!Array.isArray(ticket.legs)||!ticket.legs.every((l:Row)=>allowedIds.has(String(l.game_id))))continue;
   const signature=(t:Row)=>JSON.stringify(t.legs.map((l:Row)=>l.id).sort());
   if(bucket.length<6&&!bucket.some(t=>signature(t)===signature(ticket)))bucket.push(ticket);
  }
 }
 const currentDate=new Date().toLocaleDateString("en-US",{timeZone:"America/Chicago",weekday:"long",month:"long",day:"numeric",year:"numeric"});
 return <AppShell><div className="mb-3 flex flex-col items-center pt-8"><div className="flex h-[92px] w-full items-center justify-center overflow-hidden"><Image src="/follow-alpha.png" alt="Follow The Alpha" width={640} height={180} priority className="h-auto w-[560px] max-w-full object-contain"/></div><div className="-mt-2 text-center text-xs font-bold uppercase tracking-[0.3em] text-slate-400" suppressHydrationWarning>{currentDate}</div></div>{section==="how-to"?<SportHowToPage sport="International Basketball"/>:<section className="glass rounded-3xl p-5"><div className="flex w-full justify-center text-center"><h1 className="mx-auto max-w-full text-center text-3xl font-black neon-text sm:text-5xl">International Basketball {labels[section]??"Slate Summary"}</h1></div><div className="my-5 flex flex-wrap justify-center gap-2">{["All","Men","Women"].map(l=><button key={l} className={internationalFilter(l===gender,"position")} onClick={()=>{setGender(l);setLeague("All")}}>{l==="All"?"All Genders":l}</button>)}</div><div className="my-5 flex flex-wrap justify-center gap-2"><button className={internationalFilter(league==="All","division")} onClick={()=>setLeague("All")}>All</button>{options.map(country=><button key={country} className={internationalFilter(country===league,"division")} onClick={()=>setLeague(country)}>{country}</button>)}</div>{failed?<Empty title="Data Unavailable" message="The international basketball feed has not been published."/>:!data?<p className="p-8 text-center text-slate-400">Loading verified data…</p>:section==="teams"?<Teams data={filteredData??data} league="All"/>:section==="alpha-picks"?<Picks groups={groups}/>:<Games games={games} view={section} teams={data.teams??[]} year={data.current_season}/>}</section>}</AppShell>
}
