"use client";
import { useEffect, useMemo, useState } from "react";
import PlayersPagination from "@/components/PlayersPagination";
import {ChevronDown,Search,Trophy} from "lucide-react";

type Fighter = { id:string; name:string; weight_class?:string; rating:number; wins:number; losses:number; other:number; last_fight?:string; stats?:Record<string,number|null>; physical?: {height_in?:number|null;reach_in?:number|null;dob?:string|null;stance?:string|null} };
const selectClass="h-11 w-full min-w-0 appearance-none truncate rounded-xl border border-white/10 bg-slate-950/60 py-2 pl-4 pr-10 text-sm font-bold text-white outline-none transition [color-scheme:dark] hover:border-cyan-300/30 focus:border-cyan-300/50";
const columns=[["name","Fighter"],["weight_class","Division"],["wins","Record"],["rating","Alpha Rating"],["height_in","Height (in)"],["reach_in","Reach (in)"],["stance","Stance"],["strikes","Net Strikes"],["takedowns","Net Takedowns"],["knockdowns","Net Knockdowns"],["submission_attempts","Net Sub Attempts"],["last_fight","Last Fight"]] as const;
type SortKey=(typeof columns)[number][0];
const value=(f:Fighter,k:SortKey):string|number|null|undefined=>k==="height_in"||k==="reach_in"||k==="stance"?f.physical?.[k]:k==="strikes"||k==="takedowns"||k==="knockdowns"||k==="submission_attempts"?f.stats?.[k]:f[k];
type Official = {division:string;rank:number;name:string;url:string};
export default function UFCFighters({ rankings=false }: { rankings?:boolean }) {
  const [official,setOfficial]=useState<Official[]>([]);
  const [officialDate,setOfficialDate]=useState("");
  const [officialMode,setOfficialMode]=useState(true);
  const [rows,setRows]=useState<Fighter[]>([]);
  const [status,setStatus]=useState("Loading UFC data…");
  const [query,setQuery]=useState("");
  const [division,setDivision]=useState("");
  const [sort,setSort]=useState<SortKey>("rating");
  const [desc,setDesc]=useState(true);
  const [page,setPage]=useState(1);
  useEffect(()=>setPage(1),[query,division,sort,desc,officialMode]);
  useEffect(()=>{
    let active=true;
    fetch("/data/ufc/"+(rankings?"rankings":"fighters")+".json",{cache:"no-store"})
      .then(r=>{if(!r.ok)throw Error("missing");return r.json()})
      .then(d=>{const list=rankings?d.rankings:d.fighters;if(!Array.isArray(list))throw Error("invalid");if(active){setRows(list);setStatus(list.length?"":"No historical fighters available.")}})
      .catch(()=>{if(active)setStatus("UFC fighter data unavailable.")});
    return ()=>{active=false};
  },[rankings]);
  useEffect(()=>{if(!rankings)return;let active=true;fetch("/data/ufc/official_rankings.json",{cache:"no-store"}).then(r=>{if(!r.ok)throw Error("missing");return r.json()}).then(d=>{if(active&&Array.isArray(d.rankings)){setOfficial(d.rankings);setOfficialDate(d.updated_at??"")}}).catch(()=>{});return()=>{active=false}},[rankings]);
  const divisions=useMemo(()=>Array.from(new Set(rows.map(r=>r.weight_class).filter((s):s is string=>Boolean(s)))).sort(),[rows]);
  const filtered=useMemo(()=>rows.filter(r=>(!division||r.weight_class===division)&&r.name.toLowerCase().includes(query.toLowerCase())).sort((a,b)=>{const x=value(a,sort),y=value(b,sort);if(x==null)return y==null?0:1;if(y==null)return -1;const cmp=typeof x==="number"&&typeof y==="number"?x-y:String(x).localeCompare(String(y));return desc?-cmp:cmp}),[rows,query,division,sort,desc]);
  const stat=(v:number|null|undefined)=>typeof v==="number"&&Number.isFinite(v)?v.toFixed(1):"—";
  return <main className="space-y-5 pb-16 text-white">
    <section className="glass rounded-3xl p-6 text-center"><h1 className="text-3xl font-black neon-text sm:text-5xl">UFC {rankings?"Rankings":"Fighters"}</h1><div className="mt-3 flex items-center justify-center gap-2 text-sm font-bold text-slate-400"><Trophy size={16} className="text-cyan-300"/>{rankings?"Official UFC rankings and Alpha Ratings":"Historical fight records and net statistics per 15 minutes"}</div></section>
    {rankings&&<div className="flex flex-wrap justify-center gap-2">{[true,false].map(mode=><button key={String(mode)} onClick={()=>setOfficialMode(mode)} className={"rounded-xl border px-4 py-2 text-xs font-black uppercase "+(officialMode===mode?"border-cyan-400 text-cyan-300":"border-white/10 text-slate-400")}>{mode?"Official UFC":"Alpha Ratings"}</button>)}</div>}
    {rankings&&officialMode?<section className="glass space-y-4 rounded-3xl p-4 sm:p-6"><p className="text-cyan-300">Official UFC rankings {officialDate?"· Updated "+officialDate.slice(0,10):""}</p>{official.length?<div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">{Array.from(new Set(official.map(r=>r.division))).map(d=><article key={d} className="rounded-2xl border border-white/10 bg-[#0b1325]/70 p-4"><h2 className="mb-3 text-lg font-bold text-pink-400">{d}</h2>{official.filter(r=>r.division===d).sort((a,b)=>a.rank-b.rank).map(r=><div key={r.rank+":"+r.name} className="flex gap-4 border-t border-white/10 py-2 text-sm"><span className="w-16 text-cyan-300">{r.rank===0?"Champion":r.rank}</span><span>{r.name}</span></div>)}</article>)}</div>:<p className="text-slate-400">Official rankings feed unavailable.</p>}</section>:<><section className="glass rounded-3xl p-6"><div className="mx-auto grid w-full max-w-4xl grid-cols-1 items-center gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_220px_220px]">
      <div className="relative min-w-0 sm:col-span-2 lg:col-span-1"><Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"/><input aria-label="Search fighters" placeholder="Search fighters" value={query} onChange={e=>setQuery(e.target.value)} className="h-11 w-full rounded-xl border border-white/10 bg-slate-950/60 py-2 pl-11 pr-4 text-sm font-bold text-white outline-none transition focus:border-cyan-300/50"/></div>
      <div className="relative min-w-0"><select aria-label="Weight class" value={division} onChange={e=>setDivision(e.target.value)} className={selectClass} title={division||"All Divisions"}><option value="">All Divisions</option>{divisions.map(d=><option key={d} value={d}>{d}</option>)}</select><ChevronDown size={16} aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"/></div>
      <div className="relative min-w-0"><select aria-label="Sort fighters" value={sort} onChange={e=>{const k=e.target.value as SortKey;setSort(k);setDesc(!["name","weight_class","stance"].includes(k))}} className={selectClass}>{columns.map(([k,title])=><option key={k} value={k}>{title}</option>)}</select><ChevronDown size={16} aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"/></div>
    </div><div className="mt-4 flex justify-center"><div className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-4 py-2 text-xs font-black uppercase tracking-wider text-cyan-200">{filtered.length.toLocaleString()} Fighters</div></div></section>
    {status?<section className="glass rounded-3xl p-6 text-center text-slate-400">{status}</section>:<section className="glass rounded-3xl p-4"><h2 className="mb-4 text-xl font-black">{rankings?"Alpha Fighter Ratings":"Fighter Statistics"}</h2><div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#0b1325]/70"><table className="w-full min-w-[1100px] whitespace-nowrap text-left text-sm"><thead className="bg-[#091120] text-slate-400"><tr>{columns.map(([k,h])=><th key={k} className="px-4 py-3 text-[10px] font-black uppercase tracking-wider"><button onClick={()=>{if(sort===k)setDesc(!desc);else{setSort(k);setDesc(!["name","weight_class","stance"].includes(k))}}} className={sort===k?"text-cyan-200":"text-slate-500 hover:text-cyan-200"}>{h} {sort===k?(desc?"↓":"↑"):"↕"}</button></th>)}</tr></thead><tbody>{filtered.slice((page-1)*25,page*25).map(f=><tr key={f.id} className="border-t border-white/10 transition hover:bg-cyan-300/[0.035]"><td className="p-3 font-bold">{f.name}</td><td className="p-3">{f.weight_class??"—"}</td><td className="p-3">{f.wins}-{f.losses}-{f.other}</td><td className="p-3 text-pink-300">{stat(f.rating)}</td><td className="p-3">{stat(f.physical?.height_in)}</td><td className="p-3">{stat(f.physical?.reach_in)}</td><td className="p-3">{f.physical?.stance??"—"}</td>{["strikes","takedowns","knockdowns","submission_attempts"].map(k=><td key={k} className="p-3">{stat(f.stats?.[k])}</td>)}<td className="p-3">{f.last_fight??"—"}</td></tr>)}</tbody></table>{!filtered.length&&<p className="p-4 text-slate-400">No matching fighters.</p>}</div>{filtered.length>25&&<PlayersPagination sport="UFC" page={page} totalPages={Math.ceil(filtered.length/25)} totalPlayers={filtered.length} onPageChange={setPage}/>}</section>}
    </>}
  </main>
}
