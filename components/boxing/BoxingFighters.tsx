"use client";
import { useEffect, useMemo, useState } from "react";
import PlayersPagination from "@/components/PlayersPagination";
import {Search,Trophy} from "lucide-react";

type Fighter = { id:string; name:string; gender?:RankingGender|null; weight_class?:string; rating:number|null; career_rating?:number|null; career_record?:{wins:number;losses:number;draws:number;no_contests?:number}; career_stats?:{last_fight?:string}; wins:number|null; losses:number|null; other:number|null; last_fight?:string; stats?:Record<string,number|null>; physical?: {height_in?:number|null;reach_in?:number|null;dob?:string|null;stance?:string|null} };
const weightClasses = ["Super Heavyweight","Light Heavyweight","Super Middleweight","Super Welterweight","Super Lightweight","Super Featherweight","Super Bantamweight","Super Flyweight","Light Flyweight","Minimumweight","Cruiserweight","Bridgerweight", "Strawweight", "Flyweight", "Bantamweight", "Featherweight", "Lightweight", "Welterweight", "Middleweight", "Heavyweight", "Catch Weight", "Open Weight"] as const;
function cleanDivision(raw?: string): string {
  const text = (raw ?? "").trim().replace(/[’‘]/g, "'").replace(/\s+/g, " ");
  if (!text) return "Unknown";
  const lower = text.toLowerCase();
  const match = weightClasses.find(name => new RegExp("\\b" + name.toLowerCase().replace(/ /g, "\\s*") + "\\b", "i").test(lower));
  if (match) return (/\bwomen(?:'s|s)?\b/i.test(text) ? "Women's " : "") + match;
  return text.replace(/\s*(?:title\s*)?bout\s*$/i, "").trim() || "Unknown";
}
const columns=[["name","Fighter"],["weight_class","Division"],["wins","Record"],["rating","Alpha Rating"],["height_in","Height (in)"],["reach_in","Reach (in)"],["stance","Stance"],["last_fight","Last Fight"]] as const;
type SortKey=(typeof columns)[number][0];
const value=(f:Fighter,k:SortKey):string|number|null|undefined=>k==="wins"?(f.career_record?.wins??f.wins):k==="rating"?(f.rating??f.career_rating):k==="last_fight"?(f.career_stats?.last_fight??f.last_fight):k==="weight_class"?cleanDivision(f.weight_class):k==="height_in"||k==="reach_in"||k==="stance"?f.physical?.[k]:f[k];
type RankingGender = "men" | "women" | "unclassified";
const divisionOrder = ["Pound-for-Pound","Minimumweight","Light Flyweight","Super Flyweight","Super Bantamweight","Super Featherweight","Super Lightweight","Super Welterweight","Super Middleweight","Cruiserweight","Bridgerweight","Strawweight","Flyweight","Bantamweight","Featherweight","Lightweight","Welterweight","Middleweight","Light Heavyweight","Heavyweight","Catch Weight","Open Weight"];
function rankingDivision(raw?: string): string {
  if (/pound[\s-]*for[\s-]*pound/i.test(raw ?? "")) return "Pound-for-Pound";
  return cleanDivision(raw).replace(/^(?:Women's|Men's)\s+/i, "");
}
function rankingGender(raw?: string): RankingGender | null {
  const normalized = (raw ?? "").replace(/[’‘]/g, "'");
  if (/\bwomen(?:'s|s)?\b/i.test(normalized)) return "women";
  if (/\bmen(?:'s|s)?\b/i.test(normalized)) return "men";
  const d = rankingDivision(raw);
  return divisionOrder.includes(d) && !["Pound-for-Pound","Strawweight","Catch Weight","Open Weight"].includes(d) ? "men" : null;
}
function historicalGender(fighter: Fighter): RankingGender | null {
  // New feeds classify across the full career rather than just the last bout.
  return fighter.gender === undefined ? rankingGender(fighter.weight_class) : fighter.gender;
}
const filterInactive = "border-white/10 bg-slate-950/40 text-slate-400 hover:border-cyan-300/35 hover:text-cyan-100";
function filterPill(selected:boolean, category:"source"|"gender"|"division") {
  const colors = {source:"border-pink-400/60 bg-pink-500/20 text-pink-100",gender:"border-cyan-300/60 bg-cyan-300/15 text-cyan-100",division:"border-purple-400/60 bg-purple-500/20 text-purple-100"};
  return "rounded-xl border px-4 py-2.5 text-xs font-black uppercase tracking-wide transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/50 " + (selected ? colors[category] : filterInactive);
}
function GenderButtons({gender,onGender,includeUnclassified=false}:{gender:RankingGender;onGender:(gender:RankingGender)=>void;includeUnclassified?:boolean}) {
  const genders: {value:RankingGender;label:string}[] = [{value:"men",label:"Men's"},{value:"women",label:"Women's"}];
  if(includeUnclassified)genders.push({value:"unclassified",label:"Unclassified"});
  return <div role="group" aria-label="Gender" className="flex flex-wrap justify-center gap-2">{genders.map(g=><button type="button" key={g.value} aria-pressed={gender===g.value} onClick={()=>onGender(g.value)} className={filterPill(gender===g.value,"gender")}>{g.label}</button>)}</div>;
}
function orderedDivisions(values: string[]) {
  return [...new Set(values)].sort((a,b) => {
    const ai = divisionOrder.indexOf(a), bi = divisionOrder.indexOf(b);
    return (ai < 0 ? 999 : ai) - (bi < 0 ? 999 : bi) || a.localeCompare(b);
  });
}
function RankingFilters({gender, division, divisions, onGender, onDivision, includeUnclassified=false}: {
  gender: RankingGender; division: string; divisions: string[]; includeUnclassified?:boolean;
  onGender: (gender: RankingGender) => void; onDivision: (division: string) => void;
}) {
  return <section className="glass rounded-3xl p-4 sm:p-5">
    <div className="flex flex-col items-center gap-3">
      <div className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Gender</div>
      <GenderButtons gender={gender} onGender={onGender} includeUnclassified={includeUnclassified}/>
    </div>
    <div className="mt-4 flex flex-col items-center gap-3 border-t border-white/10 pt-4">
      <div className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Division</div>
      <div role="group" aria-label="Division" className="flex flex-wrap justify-center gap-2">{["",...divisions].map(d=><button type="button" key={d||"all"} aria-pressed={division===d} onClick={()=>onDivision(d)} className={filterPill(division===d,"division")}>{d||"All Divisions"}</button>)}</div>
    </div>
  </section>
}
const rankingBodies = ["WBC","WBA","IBF","WBO"] as const;
type RankingBody = typeof rankingBodies[number];
type Official = {body:RankingBody;gender?:RankingGender;division:string;rank:number;name:string;url:string;provider_id?:string|number;month?:string};
export default function BoxingFighters({ rankings=false }: { rankings?:boolean }) {
  const [official,setOfficial]=useState<Official[]>([]);
  const [officialMode,setOfficialMode]=useState(true);
  const [body,setBody]=useState<RankingBody>("WBC");
  const [gender,setGender]=useState<RankingGender>("men");
  const [rankingClass,setRankingClass]=useState("");
  const [rows,setRows]=useState<Fighter[]>([]);
  const [status,setStatus]=useState("Loading Boxing data…");
  const [query,setQuery]=useState("");
  const [sort,setSort]=useState<SortKey>("rating");
  const [desc,setDesc]=useState(true);
  const [page,setPage]=useState(1);
  useEffect(()=>setPage(1),[query,sort,desc,officialMode,gender,rankingClass,body]);
  useEffect(()=>{
    let active=true;
    fetch("/data/international/boxing/"+(rankings?"rankings":"fighters")+".json",{cache:"no-store"})
      .then(r=>{if(!r.ok)throw Error("missing");return r.json()})
      .then(d=>{const list=rankings?d.rankings:d.fighters;if(!Array.isArray(list))throw Error("invalid");if(active){setRows(list);setStatus(list.length?"":"No historical fighters available.")}})
      .catch(()=>{if(active)setStatus("Boxing fighter data unavailable.")});
    return ()=>{active=false};
  },[rankings]);
  useEffect(()=>{if(!rankings)return;let active=true;fetch("/data/international/boxing/official_rankings.json",{cache:"no-store"}).then(r=>{if(!r.ok)throw Error("missing");return r.json()}).then(d=>{if(active&&Array.isArray(d.rankings)){setOfficial(d.rankings)}}).catch(()=>{});return()=>{active=false}},[rankings]);
  const bodyRows=useMemo(()=>official.filter(r=>r.body===body),[official,body]);
  const rankingDivisions=useMemo(()=>orderedDivisions(rankings&&officialMode?bodyRows.filter(r=>(r.gender??rankingGender(r.division))===gender).map(r=>rankingDivision(r.division)):rows.filter(r=>(historicalGender(r)??"unclassified")===gender).map(r=>rankingDivision(r.weight_class))),[rankings,officialMode,bodyRows,rows,gender]);
  const visibleOfficial=useMemo(()=>bodyRows.filter(r=>(r.gender??rankingGender(r.division))===gender&&(!rankingClass||rankingDivision(r.division)===rankingClass)&&(rankingDivision(r.division)!=="Pound-for-Pound"||r.rank!==0)&&r.name.toLowerCase().includes(query.trim().toLowerCase())),[bodyRows,gender,rankingClass,query]);
  const officialGroups=useMemo(()=>orderedDivisions(visibleOfficial.map(r=>rankingDivision(r.division))),[visibleOfficial]);
  const officialFighterCount=useMemo(()=>new Set(visibleOfficial.map(r=>r.provider_id!=null?String(r.provider_id):r.name.trim().toLowerCase())).size,[visibleOfficial]);
  const filtered=useMemo(()=>rows.filter(r=>(historicalGender(r)??"unclassified")===gender&&(!rankingClass||rankingDivision(r.weight_class)===rankingClass)&&r.name.toLowerCase().includes(query.trim().toLowerCase())).sort((a,b)=>{const x=value(a,sort),y=value(b,sort);if(x==null)return y==null?0:1;if(y==null)return -1;const cmp=typeof x==="number"&&typeof y==="number"?x-y:String(x).localeCompare(String(y));return desc?-cmp:cmp}),[rows,query,sort,desc,gender,rankingClass]);
  const stat=(v:number|null|undefined)=>typeof v==="number"&&Number.isFinite(v)?v.toFixed(1):"—";
  return <main className="space-y-5 pb-16 text-white">
    <section className="glass rounded-3xl p-6 text-center"><h1 className="text-3xl font-black neon-text sm:text-5xl">Boxing {rankings?"Rankings":"Fighters"}</h1><div className="mt-3 flex items-center justify-center gap-2 text-sm font-bold text-slate-400"><Trophy size={16} className="text-cyan-300"/>{rankings?"Official Boxing rankings and Alpha Ratings":"Professional boxing fighters and verified tracked results"}</div></section>
    {rankings&&<div className="flex flex-wrap justify-center gap-2">{[true,false].map(mode=><button key={String(mode)} onClick={()=>{setOfficialMode(mode);setGender("men");setRankingClass("")}} aria-pressed={officialMode===mode} className={filterPill(officialMode===mode,"source")}>{mode?"Official Boxing":"Alpha Ratings"}</button>)}</div>}
    {rankings&&officialMode&&<div role="group" aria-label="Sanctioning body" className="flex flex-wrap justify-center gap-2">{rankingBodies.map(b=><button key={b} type="button" aria-pressed={body===b} onClick={()=>{setBody(b);setRankingClass("")}} className={filterPill(body===b,"source")}>{b}</button>)}</div>}
    <RankingFilters includeUnclassified={!rankings&&rows.some(r=>historicalGender(r)==null)} gender={gender} division={rankingClass} divisions={rankingDivisions} onGender={g=>{setGender(g);setRankingClass("")}} onDivision={setRankingClass}/>
    <section className="glass rounded-3xl p-6">
      <div className="relative mx-auto w-full max-w-md"><Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"/><input aria-label="Search fighters" placeholder="Search fighters" value={query} onChange={e=>setQuery(e.target.value)} className="h-11 w-full rounded-xl border border-white/10 bg-slate-950/60 py-2 pl-11 pr-4 text-sm font-bold text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-300/50"/></div>
      <div className="mt-4 flex justify-center"><div className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-4 py-2 text-xs font-black uppercase tracking-wider text-cyan-200">{(rankings&&officialMode?officialFighterCount:filtered.length).toLocaleString()} Fighters</div></div>
    </section>
    {rankings&&officialMode?<section className="glass rounded-3xl p-3 sm:p-5">
      {visibleOfficial.length?<div className={"grid w-full gap-4 "+(rankingClass||officialGroups.length===1?"grid-cols-1":"lg:grid-cols-2 xl:grid-cols-3")}>
        {officialGroups.map(d=><article key={d} className="min-w-0 w-full overflow-hidden rounded-2xl border border-white/10 bg-[#0b1325]/70">
          <h2 className="border-b border-white/10 bg-slate-950/40 px-5 py-4 text-xl font-black text-pink-400 sm:px-6">{d}</h2>
          <table className="w-full border-collapse text-left text-sm">
            <thead className="border-b border-white/10 bg-[#091120]">
              <tr><th scope="col" className="w-24 px-4 py-3 text-center text-[11px] font-black uppercase tracking-wider text-slate-400 sm:w-32">Rank</th><th scope="col" className="px-4 py-3 text-[11px] font-black uppercase tracking-wider text-slate-400 sm:px-6">Fighter</th></tr>
            </thead>
            <tbody>{visibleOfficial.filter(r=>rankingDivision(r.division)===d).sort((a,b)=>a.rank-b.rank).map(r=>
              <tr key={r.rank+":"+r.name} className={"border-b border-white/[0.07] transition last:border-b-0 hover:bg-cyan-300/[0.05] "+(r.rank===0||(d==="Pound-for-Pound"&&r.rank===1)?"bg-pink-500/[0.08]":"even:bg-white/[0.025]")}>
                <td className="px-3 py-3 text-center font-black tabular-nums text-cyan-300">{r.rank===0||(d==="Pound-for-Pound"&&r.rank===1)?<span className="inline-block whitespace-nowrap rounded-lg border border-pink-400/30 bg-pink-500/15 px-2 py-1 text-[10px] uppercase tracking-wide text-pink-200">{d==="Pound-for-Pound"?"#1 P4P":"Champion"}</span>:r.rank}</td>
                <td className="break-words px-4 py-3 font-bold text-white sm:px-6">{r.name}</td>
              </tr>
            )}</tbody>
          </table>
        </article>)}
      </div>:<p className="py-6 text-center text-slate-400">{bodyRows.length?"No matching fighters for this selection.":body+" rankings feed unavailable."}</p>}
    </section>:<>
    {status?<section className="glass rounded-3xl p-6 text-center text-slate-400">{status}</section>:<section className="glass rounded-3xl p-4"><h2 className="mb-4 text-xl font-black">{rankings?"Alpha Fighter Ratings":"Fighter Statistics"}</h2><div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#0b1325]/70"><table className="w-full min-w-[1100px] whitespace-nowrap text-left text-sm"><thead className="bg-[#091120] text-slate-400"><tr>{columns.map(([k,h])=><th key={k} className="px-4 py-3 text-[10px] font-black uppercase tracking-wider"><button onClick={()=>{if(sort===k)setDesc(!desc);else{setSort(k);setDesc(!["name","weight_class","stance"].includes(k))}}} className={sort===k?"text-cyan-200":"text-slate-500 hover:text-cyan-200"}>{h} {sort===k?(desc?"↓":"↑"):"↕"}</button></th>)}</tr></thead><tbody>{filtered.slice((page-1)*25,page*25).map(f=><tr key={f.id} className="border-t border-white/10 transition hover:bg-cyan-300/[0.035]"><td className="p-3 font-bold">{f.name}</td><td className="p-3">{cleanDivision(f.weight_class)}</td><td className="p-3">{f.career_record?<>{f.career_record.wins}-{f.career_record.losses}-{f.career_record.draws}{f.career_record.no_contests?" ("+f.career_record.no_contests+" NC)":""}</>:f.wins!=null&&f.losses!=null&&f.other!=null?<>{f.wins}-{f.losses}-{f.other} <span className="text-xs text-slate-400">tracked</span></>:"Not reported"}</td><td className="p-3 text-pink-300">{f.rating!=null?stat(f.rating):f.career_rating!=null?<>{stat(f.career_rating)} <span className="text-xs text-slate-400">est.</span></>:"Not rated"}</td><td className="p-3">{stat(f.physical?.height_in)}</td><td className="p-3">{stat(f.physical?.reach_in)}</td><td className="p-3">{f.physical?.stance??"—"}</td><td className="p-3">{f.career_stats?.last_fight??f.last_fight??"—"}</td></tr>)}</tbody></table>{!filtered.length&&<p className="p-4 text-slate-400">No matching fighters.</p>}</div>{filtered.length>25&&<PlayersPagination sport="UFC" page={page} totalPages={Math.ceil(filtered.length/25)} totalPlayers={filtered.length} onPageChange={setPage}/>}</section>}
    </>}
  </main>
}
