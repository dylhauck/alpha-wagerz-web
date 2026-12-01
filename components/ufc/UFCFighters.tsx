"use client";
import { useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";

type Fighter = { id:string; name:string; weight_class?:string; rating:number; wins:number; losses:number; other:number; last_fight?:string; stats?:Record<string,number|null>; physical?: {height_in?:number|null;reach_in?:number|null;dob?:string|null;stance?:string|null} };
type Official = {division:string;rank:number;name:string;url:string};
export default function UFCFighters({ rankings=false }: { rankings?:boolean }) {
  const [official,setOfficial]=useState<Official[]>([]);
  const [officialDate,setOfficialDate]=useState("");
  const [officialMode,setOfficialMode]=useState(true);
  const [rows,setRows]=useState<Fighter[]>([]);
  const [status,setStatus]=useState("Loading UFC data…");
  const [query,setQuery]=useState("");
  const [division,setDivision]=useState("");
  const [sort,setSort]=useState<"rating"|"wins"|"name">("rating");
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
  const filtered=useMemo(()=>rows.filter(r=>(!division||r.weight_class===division)&&r.name.toLowerCase().includes(query.toLowerCase())).sort((a,b)=>sort==="name"?a.name.localeCompare(b.name):b[sort]-a[sort]),[rows,query,division,sort]);
  const stat=(v:number|null|undefined)=>typeof v==="number"&&Number.isFinite(v)?v.toFixed(1):"—";
  return <AppShell><main className="mx-auto max-w-7xl space-y-5 p-4 text-white md:p-8">
    <h1 className="text-3xl font-black text-pink-400">UFC {rankings?"Rankings":"Fighters"}</h1>
    <p className="text-cyan-300">{rankings?"Alpha historical Elo ratings — not official UFC rankings":"UFC recorded fight results and recent net statistics per 15 minutes"}</p>
    {rankings&&<div className="flex gap-2">{[true,false].map(mode=><button key={String(mode)} onClick={()=>setOfficialMode(mode)} className={"rounded-xl border px-4 py-2 "+(officialMode===mode?"border-cyan-400 text-cyan-300":"border-white/10 text-slate-400")}>{mode?"Official UFC":"Alpha Ratings"}</button>)}</div>}
    {rankings&&officialMode?<section className="space-y-4"><p className="text-cyan-300">Official UFC rankings {officialDate?"· Updated "+officialDate.slice(0,10):""}</p>{official.length?<div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">{Array.from(new Set(official.map(r=>r.division))).map(d=><article key={d} className="rounded-xl border border-cyan-400/25 bg-slate-900/80 p-4"><h2 className="mb-3 text-lg font-bold text-pink-400">{d}</h2>{official.filter(r=>r.division===d).sort((a,b)=>a.rank-b.rank).map(r=><div key={r.rank+":"+r.name} className="flex gap-4 border-t border-white/10 py-2 text-sm"><span className="w-16 text-cyan-300">{r.rank===0?"Champion":r.rank}</span><span>{r.name}</span></div>)}</article>)}</div>:<p className="text-slate-400">Official rankings feed unavailable.</p>}</section>:<><div className="flex flex-wrap gap-3">
      <input aria-label="Search fighters" placeholder="Search fighters" value={query} onChange={e=>setQuery(e.target.value)} className="rounded-lg border border-cyan-400/30 bg-slate-900 p-2"/>
      <select aria-label="Weight class" value={division} onChange={e=>setDivision(e.target.value)} className="rounded-lg border border-cyan-400/30 bg-slate-900 p-2"><option value="">All divisions</option>{divisions.map(d=><option key={d}>{d}</option>)}</select>
      <select aria-label="Sort fighters" value={sort} onChange={e=>setSort(e.target.value as typeof sort)} className="rounded-lg border border-cyan-400/30 bg-slate-900 p-2"><option value="rating">Alpha rating</option><option value="wins">Wins</option><option value="name">Name</option></select>
    </div>
    {status?<p className="text-slate-300">{status}</p>:<div className="overflow-x-auto rounded-xl border border-cyan-400/25"><table className="w-full whitespace-nowrap text-left text-sm"><thead className="bg-slate-900 text-cyan-300"><tr>{["Fighter","Division","Record (cached)","Alpha rating","Height (in)","Reach (in)","Stance","Net strikes","Net takedowns","Net knockdowns","Net sub attempts","Last fight"].map(h=><th key={h} className="p-3">{h}</th>)}</tr></thead><tbody>{filtered.map(f=><tr key={f.id} className="border-t border-white/10"><td className="p-3 font-bold">{f.name}</td><td className="p-3">{f.weight_class??"—"}</td><td className="p-3">{f.wins}-{f.losses}-{f.other}</td><td className="p-3 text-pink-300">{stat(f.rating)}</td><td className="p-3">{stat(f.physical?.height_in)}</td><td className="p-3">{stat(f.physical?.reach_in)}</td><td className="p-3">{f.physical?.stance??"—"}</td>{["strikes","takedowns","knockdowns","submission_attempts"].map(k=><td key={k} className="p-3">{stat(f.stats?.[k])}</td>)}<td className="p-3">{f.last_fight??"—"}</td></tr>)}</tbody></table>{!filtered.length&&<p className="p-4 text-slate-400">No matching fighters.</p>}</div>}
    </>}
  </main></AppShell>
}
