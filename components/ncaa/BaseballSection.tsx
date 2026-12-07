"use client";
import {useEffect,useMemo,useState} from "react";
import Image from "next/image";
import Link from "next/link";
import {AppShell} from "@/components/AppShell";
import AlphaPicks from "@/components/AlphaPicks";
import SportHowToPage from "@/components/how-to/SportHowToPage";

type Row=Record<string,any>;
type Column={key:string;label:string;digits?:number};
const root="/data/ncaa/baseball";
const batting:Column[]=[{key:"player_name",label:"Hitter"},{key:"team_name",label:"Team"},{key:"position",label:"Pos"},{key:"games",label:"GP"},{key:"ab",label:"AB"},{key:"h",label:"H"},{key:"avg",label:"AVG",digits:3},{key:"obp",label:"OBP",digits:3},{key:"slg",label:"SLG",digits:3},{key:"ops",label:"OPS",digits:3},{key:"hr",label:"HR"},{key:"hr_g",label:"HR/G",digits:2},{key:"hr_game_pct",label:"Games With HR %",digits:1},{key:"rbi",label:"RBI"},{key:"r",label:"R"},{key:"sb",label:"SB"}];
const pitching:Column[]=[{key:"player_name",label:"Pitcher"},{key:"team_name",label:"Team"},{key:"games",label:"GP"},{key:"ip",label:"IP"},{key:"era",label:"ERA",digits:2},{key:"whip",label:"WHIP",digits:2},{key:"so",label:"K"},{key:"so_g",label:"K/G",digits:2},{key:"k9",label:"K/9",digits:2},{key:"hr9",label:"HR/9",digits:2},{key:"h",label:"H"},{key:"bb",label:"BB"},{key:"er",label:"ER"}];
const teamCols:Column[]=[{key:"team_name",label:"Team"},{key:"games",label:"GP"},{key:"wins",label:"W"},{key:"losses",label:"L"},{key:"ties",label:"T"},{key:"win_pct",label:"Win %",digits:3},{key:"rs_g",label:"RS/G",digits:2},{key:"ra_g",label:"RA/G",digits:2},{key:"diff_g",label:"Run Diff/G",digits:2}];
const titles:Record<string,string>={slate:"Slate Summary",hitters:"Hitters",pitchers:"Pitchers",teams:"Teams",weather:"Weather Report",projections:"Projections","injury-report":"Injury Report","how-to":"How To"};
const button=(active:boolean)=>`rounded-xl border px-4 py-2 text-xs font-black uppercase tracking-wide transition ${active?"border-cyan-300/60 bg-cyan-300/15 text-cyan-100":"border-white/10 bg-slate-950/60 text-slate-400 hover:border-white/30"}`;
const fmt=(v:unknown,d?:number)=>typeof v==="number"&&Number.isFinite(v)?d===undefined?String(v):v.toFixed(d):v==null||v===""?"—":String(v);
function useFeed(path:string){const [data,setData]=useState<Row|null>(null),[loading,setLoading]=useState(true),[failed,setFailed]=useState(false);useEffect(()=>{let active=true;setLoading(true);setFailed(false);setData(null);fetch(path,{cache:"no-store"}).then(r=>{if(!r.ok)throw Error("Unavailable");return r.json()}).then(v=>{if(active)setData(v)}).catch(()=>{if(active)setFailed(true)}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[path]);return{data,loading,failed}}
function Table({rows,columns,defaultKey}:{rows:Row[];columns:Column[];defaultKey:string}){
 const [search,setSearch]=useState(""),[page,setPage]=useState(0),[sort,setSort]=useState({key:defaultKey,desc:true});
 const sorted=useMemo(()=>rows.filter(r=>[r.player_name,r.team_name,r.team,r.position].some(v=>String(v??"").toLowerCase().includes(search.trim().toLowerCase()))).sort((a,b)=>{const av=sort.key==="ip"?a.outs:a[sort.key],bv=sort.key==="ip"?b.outs:b[sort.key];if(av==null)return bv==null?0:1;if(bv==null)return -1;const d=typeof av==="number"&&typeof bv==="number"?av-bv:String(av).localeCompare(String(bv));return sort.desc?-d:d}),[rows,search,sort]);
 const pages=Math.max(1,Math.ceil(sorted.length/25)),current=Math.min(page,pages-1);
 return <><div className="mx-auto my-5 flex max-w-sm flex-col items-center gap-3"><input aria-label="Search players or teams" placeholder="Search…" value={search} onChange={e=>{setSearch(e.target.value);setPage(0)}} className="w-full rounded-xl border border-white/10 bg-slate-950/60 px-4 py-3 text-sm font-bold text-white"/><span className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-4 py-2 text-xs font-black uppercase text-cyan-200">{sorted.length.toLocaleString()} Records Loaded</span></div>
 {!sorted.length?<p className="p-5 text-center text-slate-400">No matching verified records.</p>:<><div className="table-scroll overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b border-cyan-300/20">{columns.map(c=><th key={c.key} className="whitespace-nowrap px-3 py-3 text-center"><button className="text-xs font-black uppercase text-cyan-200" onClick={()=>{setSort(s=>({key:c.key,desc:s.key===c.key?!s.desc:true}));setPage(0)}}>{c.label}{sort.key===c.key?(sort.desc?" ▼":" ▲"):""}</button></th>)}</tr></thead><tbody>{sorted.slice(current*25,current*25+25).map((r,i)=><tr key={`${r.player_id??r.team_id}-${r.team_id}-${i}`} className="border-b border-white/5 hover:bg-white/5">{columns.map(c=><td key={c.key} className="whitespace-nowrap px-3 py-3 text-center font-bold text-slate-200">{c.key==="team_name"&&r.logo?<span className="inline-flex items-center gap-2"><img alt="" className="h-8 w-8 object-contain" src={r.logo}/>{r.team_name}</span>:fmt(r[c.key],c.digits)}</td>)}</tr>)}</tbody></table></div><nav aria-label="Statistics pagination" className="mt-4 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-4 sm:flex-row">
 <div className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">Showing {current*25+1}-{Math.min((current+1)*25,sorted.length)} of {sorted.length}</div>
 <div className="flex flex-wrap items-center justify-center gap-3">
  <button type="button" className="rounded-xl border border-cyan-300/20 bg-cyan-300/10 px-4 py-2 text-xs font-black uppercase tracking-[0.12em] text-cyan-100 transition hover:bg-cyan-300/15 disabled:cursor-not-allowed disabled:opacity-35" disabled={current===0} onClick={()=>setPage(Math.max(0,current-1))}>Previous</button>
  <div className="min-w-[110px] text-center text-xs font-black uppercase tracking-[0.12em] text-slate-300">Page {current+1} of {pages}</div>
  <button type="button" className="rounded-xl border border-cyan-300/20 bg-cyan-300/10 px-4 py-2 text-xs font-black uppercase tracking-[0.12em] text-cyan-100 transition hover:bg-cyan-300/15 disabled:cursor-not-allowed disabled:opacity-35" disabled={current===pages-1} onClick={()=>setPage(Math.min(pages-1,current+1))}>Next</button>
 </div>
</nav></>}</>
}
function Stats({view}:{view:string}){const {data,loading,failed}=useFeed(`${root}/${view==="teams"?"team_stats":view}.json`);const [last,setLast]=useState(false);const [totals,setTotals]=useState(false);const year=String(last?data?.last_season??"":data?.current_season??"");const rows:Row[]=view==="teams"?(data?.teams??[]).filter((r:Row)=>r.seasons?.[year]).map((r:Row)=>({...r,...r.seasons[year],...(totals?{rs_g:r.seasons[year].runs,ra_g:r.seasons[year].allowed,diff_g:r.seasons[year].runs-r.seasons[year].allowed}:{})})):(data?.players??[]).filter((r:Row)=>String(r.season)===year);const cols=view==="hitters"?batting:view==="pitchers"?pitching:totals?teamCols.map(c=>({...c,label:c.label.replace("/G","")})):teamCols;
 return <section className="glass rounded-3xl p-5"><div className="flex w-full justify-center text-center"><h1 className="mx-auto max-w-full text-3xl font-black neon-text sm:text-5xl">NCAA Baseball {titles[view]}</h1></div><p className="mt-3 text-center text-sm font-bold text-slate-400">{year||"Season"} · Observed college box scores</p><div className="mt-5 flex flex-wrap justify-center gap-2"><button className={button(!last)} onClick={()=>setLast(false)}>Current Season</button><button className={button(last)} onClick={()=>setLast(true)}>Last Season</button></div>{view==="teams"&&<div className="mt-2 flex flex-wrap justify-center gap-2"><button className={button(!totals)} onClick={()=>setTotals(false)}>Per Game</button><button className={button(totals)} onClick={()=>setTotals(true)}>Totals</button></div>}{loading?<Message>Loading historical statistics…</Message>:failed?<Message>Verified college baseball statistics have not been published.</Message>:!data?.available_seasons?.includes(Number(year))?<Message>This season is not available from the archive.</Message>:<Table key={view+year+totals} rows={rows} columns={cols} defaultKey={view==="hitters"?"hr":view==="pitchers"?"so":"win_pct"}/>}</section>
}
function Message({children}:{children:React.ReactNode}){return <div className="p-8 text-center text-sm font-bold text-slate-400">{children}</div>}
function gameTime(g:Row){if(g.time_tbd)return "TBD";const d=new Date(g.game_datetime_utc);return Number.isFinite(d.valueOf())?d.toLocaleTimeString("en-US",{timeZone:"America/Chicago",hour:"numeric",minute:"2-digit"})+" CT":"TBD"}
function Logo({src}:{src?:string}){return src?<img src={src} alt="" className="h-11 w-11 shrink-0 object-contain"/>:<span className="h-11 w-11"/>}
function BaseballEmptySlate({next}:{next:boolean}) {
  return (
    <div className="mx-auto flex w-full max-w-[1480px] items-center justify-center px-4 pb-16 pt-8 sm:px-6">
      <div className="relative w-full max-w-[1170px] overflow-hidden rounded-[24px] border border-cyan-400/35 bg-[#07101f]/80 px-6 py-12 shadow-[0_0_70px_rgba(34,211,238,0.06)] backdrop-blur-sm md:px-12 md:py-14">
        {/* Background glows */}
        <div
          className="pointer-events-none absolute -right-32 -top-32 h-[420px] w-[420px] rounded-full bg-pink-500/[0.07] blur-[110px]"
          aria-hidden="true"
        />

        <div
          className="pointer-events-none absolute -bottom-40 -left-32 h-[420px] w-[420px] rounded-full bg-cyan-400/[0.07] blur-[110px]"
          aria-hidden="true"
        />

        {/* Top gradient accent */}
        <div
          className="pointer-events-none absolute inset-x-16 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/70 to-pink-400/70"
          aria-hidden="true"
        />

        <div className="relative z-10 flex flex-col items-center text-center">
          {/* Baseball + calendar */}
          <div className="relative mb-6 flex h-[92px] w-[112px] items-center justify-center">
            <div
              className="absolute inset-0 rounded-full bg-gradient-to-r from-cyan-400/20 to-pink-400/20 blur-2xl"
              aria-hidden="true"
            />

            <svg
              viewBox="0 0 120 100"
              className="relative h-[92px] w-[112px]"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              {/* Calendar */}
              <rect
                x="49"
                y="16"
                width="57"
                height="54"
                rx="8"
                stroke="url(#calendarGradient)"
                strokeWidth="4"
              />

              <path
                d="M49 33H106"
                stroke="url(#calendarGradient)"
                strokeWidth="4"
              />

              <path
                d="M63 10V23"
                stroke="#8B8CFF"
                strokeWidth="5"
                strokeLinecap="round"
              />

              <path
                d="M91 10V23"
                stroke="#FF65C7"
                strokeWidth="5"
                strokeLinecap="round"
              />

              <rect
                x="61"
                y="42"
                width="8"
                height="8"
                rx="1.5"
                fill="#57DFFF"
              />

              <rect
                x="76"
                y="42"
                width="8"
                height="8"
                rx="1.5"
                fill="#B68CFF"
              />

              <rect
                x="91"
                y="42"
                width="8"
                height="8"
                rx="1.5"
                fill="#FF65C7"
              />

              {/* Baseball */}
              <circle
                cx="43"
                cy="62"
                r="27"
                fill="#07101F"
                stroke="url(#baseballGradient)"
                strokeWidth="4"
              />

              <path
                d="M29 40C36 47 39 54 39 62C39 70 36 77 29 84"
                stroke="#57DFFF"
                strokeWidth="2.5"
                strokeLinecap="round"
              />

              <path
                d="M57 40C50 47 47 54 47 62C47 70 50 77 57 84"
                stroke="#FF65C7"
                strokeWidth="2.5"
                strokeLinecap="round"
              />

              {/* Baseball stitches */}
              <path
                d="M32 46L27 47M35 52L30 54M37 59L32 61M37 66L32 64M35 73L30 71M32 79L27 77"
                stroke="#57DFFF"
                strokeWidth="2"
                strokeLinecap="round"
              />

              <path
                d="M54 46L59 47M51 52L56 54M49 59L54 61M49 66L54 64M51 73L56 71M54 79L59 77"
                stroke="#FF65C7"
                strokeWidth="2"
                strokeLinecap="round"
              />

              <defs>
                <linearGradient
                  id="calendarGradient"
                  x1="49"
                  y1="16"
                  x2="106"
                  y2="70"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop stopColor="#49DFFF" />
                  <stop offset="0.5" stopColor="#9B87FF" />
                  <stop offset="1" stopColor="#FF62C5" />
                </linearGradient>

                <linearGradient
                  id="baseballGradient"
                  x1="16"
                  y1="35"
                  x2="70"
                  y2="89"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop stopColor="#42DFFF" />
                  <stop offset="0.5" stopColor="#8B8CFF" />
                  <stop offset="1" stopColor="#FF62C5" />
                </linearGradient>
              </defs>
            </svg>
          </div>

          {/* Section label */}
          <div className="mb-3 text-[12px] font-black uppercase tracking-[0.42em] text-cyan-300 md:text-[13px]">
            NCAA Baseball {next?"Next":"Current"} Slate
          </div>

          {/* Main title */}
          <h2 className="bg-gradient-to-r from-cyan-200 via-white to-pink-300 bg-clip-text text-[34px] font-black uppercase leading-none tracking-[-0.035em] text-transparent sm:text-[44px] md:text-[56px] lg:text-[64px]">
            No Games Scheduled
          </h2>

          {/* Divider */}
          <div className="my-7 flex w-full max-w-[600px] items-center gap-4">
            <div className="h-px flex-1 bg-gradient-to-r from-transparent to-cyan-400/80" />

            <div className="flex items-center gap-2 text-[15px]">
              <span className="text-cyan-300">★</span>
              <span className="text-purple-300">★</span>
              <span className="text-pink-300">★</span>
            </div>

            <div className="h-px flex-1 bg-gradient-to-l from-transparent to-pink-400/80" />
          </div>

          {/* Message */}
          <div className="max-w-[700px] text-[15px] font-semibold leading-7 text-slate-300 md:text-[17px]">
            <p>{next?"No upcoming games scheduled in the available schedule.":"No Games Scheduled Today."}</p>

            <p className="text-slate-400">
              Check back when the next games are scheduled.
            </p>
          </div>

          {/* Home button */}
          <Link
            href="/"
            className="group mt-9 inline-flex h-[52px] items-center justify-center gap-3 rounded-xl border border-cyan-400/40 bg-cyan-400/[0.06] px-8 text-[12px] font-black uppercase tracking-[0.28em] text-cyan-100 transition-all duration-200 hover:border-cyan-300/70 hover:bg-cyan-400/[0.12] hover:shadow-[0_0_30px_rgba(34,211,238,0.12)]"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-[18px] w-[18px] text-cyan-300"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 11.5L12 4l9 7.5" />
              <path d="M5.5 10v10h13V10" />
              <path d="M9.5 20v-6h5v6" />
            </svg>

            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}

function Matchups({next,view}:{next:boolean;view:string}){const folder=root+(next?"/next":"");const slate=useFeed(`${folder}/slate.json`),projections=useFeed(`${folder}/betting_projections.json`),markets=useFeed(`${folder}/live_team_markets.json`);const [id,setId]=useState("");const games:Row[]=Array.isArray(slate.data?.games)?slate.data.games:[];const selected=games.find(g=>g.game_id===id)??games[0];const hitters=useFeed(`${root}/hitters.json`),pitchers=useFeed(`${root}/pitchers.json`);const [mode,setMode]=useState<"hitters"|"pitchers"|"history"|"hr">("hitters");const model=projections.data?.games?.find((g:Row)=>g.game_id===selected?.game_id)?.model;const market=markets.data?.games?.find((g:Row)=>g.game_id===selected?.game_id)?.full_game;
 if(view==="slate"&&!slate.loading&&!slate.failed&&Array.isArray(slate.data?.games)&&games.length===0)return <BaseballEmptySlate next={next}/>;
 return <section className="glass rounded-3xl p-5"><div className="flex w-full flex-col items-center text-center"><h1 className="mx-auto max-w-full text-3xl font-black neon-text sm:text-5xl">NCAA Baseball {titles[view]}</h1><div className="mt-3 inline-flex rounded-full border border-cyan-300/20 bg-cyan-300/10 px-5 py-2 text-xs font-black uppercase tracking-wider text-cyan-200">{games.length} Games Loaded For {next?"Next":"Current"} Slate</div></div>{slate.loading?<Message>Loading NCAA Baseball slate…</Message>:(slate.failed||!Array.isArray(slate.data?.games))?<Message>Verified NCAA Baseball schedule has not been published.</Message>:!selected?<Message>No games returned for this slate.{slate.data?.checked_through&&next?` Schedule checked through ${slate.data.checked_through}.`:""}</Message>:<><div className="table-scroll mt-4 overflow-x-auto"><div className="flex min-w-max gap-2">{games.map(g=><button key={g.game_id} onClick={()=>setId(g.game_id)} className={button(g.game_id===selected.game_id)+" min-w-[145px]"}><div className="flex items-center justify-center gap-2"><Logo src={g.away_logo}/>@<Logo src={g.home_logo}/></div><div className="mt-2 text-center">{gameTime(g)}</div></button>)}</div></div><div className="mt-5 rounded-3xl border border-cyan-300/15 bg-white/[0.035] p-5 text-center"><h2 className="text-2xl font-black neon-text sm:text-4xl">{selected.away_name} @ {selected.home_name}</h2><p className="mt-2 text-sm font-bold text-slate-400">{gameTime(selected)} · {selected.venue??"Venue TBD"}</p></div>
 {view==="projections"?<><div className="mt-5 grid gap-4 md:grid-cols-3">{[{title:"Moneylines",a:market?.moneyline?.away,h:market?.moneyline?.home,desc:model?.away_win_probability==null?"—":`${fmt(model.away_win_probability,1)}% / ${fmt(model.home_win_probability,1)}%`},{title:"Run Lines",a:market?.spread?.away_line,h:market?.spread?.home_line,desc:model?.home_margin==null?"—":`Projected home margin ${fmt(model.home_margin,2)}`},{title:"Game Total",a:market?.total?.line,h:null,desc:`Projected runs ${fmt(model?.projected_total,2)}`}].map(x=><div key={x.title} className="rounded-2xl border border-white/10 bg-slate-950/50 p-5 text-center"><div className="font-black text-cyan-200">{x.title}</div><div className="mt-3 text-lg font-bold text-white">{fmt(x.a)}{x.h!=null?` / ${fmt(x.h)}`:""}</div><div className="mt-3 text-sm text-slate-400">{x.desc}</div></div>)}</div><p className="mt-4 text-center text-xs text-slate-400">First five innings, first inning, team totals and player markets require verified college-specific lines and models.</p></>:<><div className="mt-5 flex flex-wrap justify-center gap-2">{([["hitters","Hitters"],["pitchers","Pitchers"],["hr","Home Run Graph"],["history","Matchup History"]] as const).map(([v,l])=><button key={v} className={button(mode===v)} onClick={()=>setMode(v)}>{l}</button>)}</div>{mode==="history"||mode==="hr"?<Message>{mode==="hr"?"Verified game-specific home run projections are not yet published.":"Verified opponent and probable-pitcher matchup history is not yet published."}</Message>:String(selected.season)!==String((mode==="hitters"?hitters:pitchers).data?.current_season)?<Message>Season-matched statistics unavailable.</Message>:<>{["away","home"].map(side=><div key={side} className="mt-5 rounded-2xl border border-white/10 p-4"><h3 className="text-center text-lg font-black text-white">{selected[side+"_name"]} · Recorded Season {mode==="hitters"?"Hitters":"Pitchers"}</h3><p className="text-center text-xs text-slate-400">Historical team assignment; not a confirmed starting lineup.</p><Table rows={((mode==="hitters"?hitters:pitchers).data?.players??[]).filter((r:Row)=>r.team_id===selected[side+"_team_id"]&&String(r.season)===String(selected.season))} columns={mode==="hitters"?batting:pitching} defaultKey={mode==="hitters"?"hr":"so"}/></div>)}</>}</>}</>}</section>
}
function Info({view,next}:{view:string;next:boolean}){const folder=root+(next?"/next":"");const {data,loading,failed}=useFeed(`${folder}/${view==="injury-report"?"injuries":"weather"}.json`);return <section className="glass rounded-3xl p-6"><div className="flex w-full justify-center text-center"><h1 className="mx-auto max-w-full text-3xl font-black neon-text sm:text-5xl">NCAA Baseball {titles[view]}</h1></div>{loading?<Message>Loading verified data…</Message>:failed||data?.status==="unavailable"?<Message>{view==="injury-report"?"No verified college baseball injury reports are available. Player availability is unconfirmed.":"Verified college stadium weather is not yet available."}</Message>:<Message>No verified records reported.</Message>}</section>}
export default function BaseballSection({next,view}:{next:boolean;view:string}){const {data}=useFeed(`${root}${next?"/next":""}/slate.json`);const slateDate=typeof data?.slate_date==="string"?new Date(data.slate_date+"T12:00:00Z"):null;const date=(slateDate&&Number.isFinite(slateDate.valueOf())?slateDate:new Date()).toLocaleDateString("en-US",{timeZone:"America/Chicago",weekday:"long",month:"long",day:"numeric",year:"numeric"});return <AppShell><div className="mb-3 flex flex-col items-center pt-8"><div className="flex h-[92px] w-full items-center justify-center overflow-hidden"><Image src="/follow-alpha.png" alt="Follow The Alpha" width={640} height={180} priority className="h-auto w-[560px] max-w-full object-contain"/></div><div className="-mt-2 text-center text-xs font-bold uppercase tracking-[0.3em] text-slate-400">{date}</div></div>{view==="how-to"?<SportHowToPage sport="NCAA Baseball"/>:view==="alpha-picks"?<AlphaPicks sport="ncaa/baseball" next={next}/>:view==="hitters"||view==="pitchers"||view==="teams"?<Stats view={view}/>:view==="slate"||view==="projections"?<Matchups next={next} view={view}/>:<Info next={next} view={view}/>}</AppShell>}
