"use client";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import PlayersPagination from "@/components/PlayersPagination";
import {Check,ChevronDown,Search,Trophy} from "lucide-react";

type Fighter = { id:string; name:string; gender?:RankingGender|null; weight_class?:string; rating:number; wins:number; losses:number; other:number; last_fight?:string; stats?:Record<string,number|null>; physical?: {height_in?:number|null;reach_in?:number|null;dob?:string|null;stance?:string|null} };
type FilterOption = { value: string; label: string };
function FighterFilter({ label, value, options, onChange }: { label: string; value: string; options: FilterOption[]; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const id = useId();
  const selected = options.findIndex(option => option.value === value);
  const close = (restore = false) => { setOpen(false); if (restore) trigger.current?.focus(); };
  const show = () => { setActive(Math.max(0, selected)); setOpen(true); };
  const choose = (next: string) => { onChange(next); close(true); };
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);
  useEffect(() => {
    if (!open) return;
    list.current?.focus();
  }, [open]);
  useEffect(() => {
    if (open) list.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: "nearest" });
  }, [open, active]);
  return (
    <div ref={root} className="relative min-w-0" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) close(); }}>
      <button ref={trigger} type="button" aria-label={label + ": " + (options[selected]?.label ?? label)} aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? id : undefined}
        onClick={() => open ? close() : show()}
        onKeyDown={event => { if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); show(); } }}
        className={`flex h-11 w-full items-center justify-between gap-3 rounded-xl border bg-[#080f20] px-4 text-left text-sm font-bold text-white outline-none transition focus-visible:ring-2 focus-visible:ring-cyan-300/50 ${open ? "border-cyan-300/60 shadow-[0_0_18px_rgba(34,211,238,0.12)]" : "border-white/10 hover:border-cyan-300/40"}`}>
        <span className="min-w-0 truncate">{options[selected]?.label ?? label}</span>
        <ChevronDown size={16} aria-hidden="true" className={`shrink-0 text-cyan-300 transition-transform ${open ? "rotate-180" : ""}`}/>
      </button>
      {open && (
        <div ref={list} id={id} role="listbox" aria-label={label} aria-activedescendant={options[active] ? id + "-" + active : undefined} tabIndex={-1}
          onKeyDown={event => {
            if (event.key === "Escape") { event.preventDefault(); close(true); }
            else if (event.key === "Tab") { close(); }
            else if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
              event.preventDefault();
              setActive(index => event.key === "Home" ? 0 : event.key === "End" ? options.length - 1 : (index + (event.key === "ArrowDown" ? 1 : -1) + options.length) % options.length);
            } else if (event.key === "Enter" || event.key === " ") {
              event.preventDefault(); if (options[active]) choose(options[active].value);
            } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
              const index = options.findIndex(option => option.label.toLowerCase().startsWith(event.key.toLowerCase()));
              if (index >= 0) { event.preventDefault(); setActive(index); }
            }
          }}
          className="absolute left-0 right-0 top-full z-50 mt-2 max-h-72 overflow-y-auto overscroll-contain rounded-xl border border-cyan-300/25 bg-[#0b1426] p-1.5 shadow-[0_12px_32px_rgba(0,0,0,0.65)] outline-none [scrollbar-color:#334155_transparent]">
          {options.map((option, index) => (
            <div key={option.value} id={id + "-" + index} role="option" aria-selected={option.value === value} data-active={active === index}
              onMouseMove={() => setActive(index)} onMouseDown={event => event.preventDefault()} onClick={() => choose(option.value)}
              className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors ${option.value === value ? "bg-cyan-300/10 text-cyan-200" : "text-slate-300"} ${active === index ? "bg-white/[0.08] ring-1 ring-inset ring-cyan-300/25" : ""}`}>
              <span className="min-w-0 break-words">{option.label}</span>
              {option.value === value && <Check size={15} className="shrink-0 text-cyan-300" aria-hidden="true"/>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const weightClasses = ["Light Heavyweight", "Strawweight", "Flyweight", "Bantamweight", "Featherweight", "Lightweight", "Welterweight", "Middleweight", "Heavyweight", "Catch Weight", "Open Weight"] as const;
function cleanDivision(raw?: string): string {
  const text = (raw ?? "").trim().replace(/[’‘]/g, "'").replace(/\s+/g, " ");
  if (!text) return "Unknown";
  const lower = text.toLowerCase();
  const match = weightClasses.find(name => new RegExp("\\b" + name.toLowerCase().replace(/ /g, "\\s*") + "\\b", "i").test(lower));
  if (match) return (/\bwomen(?:'s|s)?\b/i.test(text) ? "Women's " : "") + match;
  return text.replace(/\s*(?:title\s*)?bout\s*$/i, "").trim() || "Unknown";
}
const columns=[["name","Fighter"],["weight_class","Division"],["wins","Record"],["rating","Alpha Rating"],["height_in","Height (in)"],["reach_in","Reach (in)"],["stance","Stance"],["strikes","Net Strikes"],["takedowns","Net Takedowns"],["knockdowns","Net Knockdowns"],["submission_attempts","Net Sub Attempts"],["last_fight","Last Fight"]] as const;
type SortKey=(typeof columns)[number][0];
const value=(f:Fighter,k:SortKey):string|number|null|undefined=>k==="weight_class"?cleanDivision(f.weight_class):k==="height_in"||k==="reach_in"||k==="stance"?f.physical?.[k]:k==="strikes"||k==="takedowns"||k==="knockdowns"||k==="submission_attempts"?f.stats?.[k]:f[k];
type RankingGender = "men" | "women";
const divisionOrder = ["Pound-for-Pound","Strawweight","Flyweight","Bantamweight","Featherweight","Lightweight","Welterweight","Middleweight","Light Heavyweight","Heavyweight","Catch Weight","Open Weight"];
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
function GenderButtons({gender,onGender}:{gender:RankingGender;onGender:(gender:RankingGender)=>void}) {
  const genders: {value:RankingGender;label:string}[] = [{value:"men",label:"Men's"},{value:"women",label:"Women's"}];
  return <div role="group" aria-label="Gender" className="flex flex-wrap justify-center gap-2">{genders.map(g=><button type="button" key={g.value} aria-pressed={gender===g.value} onClick={()=>onGender(g.value)} className={filterPill(gender===g.value,"gender")}>{g.label}</button>)}</div>;
}
function orderedDivisions(values: string[]) {
  return [...new Set(values)].sort((a,b) => {
    const ai = divisionOrder.indexOf(a), bi = divisionOrder.indexOf(b);
    return (ai < 0 ? 999 : ai) - (bi < 0 ? 999 : bi) || a.localeCompare(b);
  });
}
function RankingFilters({gender, division, divisions, onGender, onDivision}: {
  gender: RankingGender; division: string; divisions: string[];
  onGender: (gender: RankingGender) => void; onDivision: (division: string) => void;
}) {
  return <section className="glass rounded-3xl p-4 sm:p-5">
    <div className="flex flex-col items-center gap-3">
      <div className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Gender</div>
      <GenderButtons gender={gender} onGender={onGender}/>
    </div>
    <div className="mt-4 flex flex-col items-center gap-3 border-t border-white/10 pt-4">
      <div className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Division</div>
      <div role="group" aria-label="Ranking division" className="flex flex-wrap justify-center gap-2">{["",...divisions].map(d=><button type="button" key={d||"all"} aria-pressed={division===d} onClick={()=>onDivision(d)} className={filterPill(division===d,"division")}>{d||"All Divisions"}</button>)}</div>
    </div>
  </section>
}
type Official = {division:string;rank:number;name:string;url:string};
export default function UFCFighters({ rankings=false }: { rankings?:boolean }) {
  const [official,setOfficial]=useState<Official[]>([]);
  const [officialMode,setOfficialMode]=useState(true);
  const [gender,setGender]=useState<RankingGender>("men");
  const [rankingClass,setRankingClass]=useState("");
  const [rows,setRows]=useState<Fighter[]>([]);
  const [status,setStatus]=useState("Loading UFC data…");
  const [query,setQuery]=useState("");
  const [division,setDivision]=useState("");
  const [sort,setSort]=useState<SortKey>("rating");
  const [desc,setDesc]=useState(true);
  const [page,setPage]=useState(1);
  useEffect(()=>setPage(1),[query,division,sort,desc,officialMode,gender,rankingClass]);
  useEffect(()=>{
    let active=true;
    fetch("/data/ufc/"+(rankings?"rankings":"fighters")+".json",{cache:"no-store"})
      .then(r=>{if(!r.ok)throw Error("missing");return r.json()})
      .then(d=>{const list=rankings?d.rankings:d.fighters;if(!Array.isArray(list))throw Error("invalid");if(active){setRows(list);setStatus(list.length?"":"No historical fighters available.")}})
      .catch(()=>{if(active)setStatus("UFC fighter data unavailable.")});
    return ()=>{active=false};
  },[rankings]);
  useEffect(()=>{if(!rankings)return;let active=true;fetch("/data/ufc/official_rankings.json",{cache:"no-store"}).then(r=>{if(!r.ok)throw Error("missing");return r.json()}).then(d=>{if(active&&Array.isArray(d.rankings)){setOfficial(d.rankings)}}).catch(()=>{});return()=>{active=false}},[rankings]);
  const divisions=useMemo(()=>Array.from(new Set(rows.filter(r=>historicalGender(r)===gender).map(r=>cleanDivision(r.weight_class)))).sort(),[rows,gender]);
  const rankingDivisions=useMemo(()=>orderedDivisions(officialMode?official.filter(r=>rankingGender(r.division)===gender).map(r=>rankingDivision(r.division)):rows.filter(r=>historicalGender(r)===gender).map(r=>rankingDivision(r.weight_class))),[officialMode,official,rows,gender]);
  const visibleOfficial=useMemo(()=>official.filter(r=>rankingGender(r.division)===gender&&(!rankingClass||rankingDivision(r.division)===rankingClass)&&(rankingDivision(r.division)!=="Pound-for-Pound"||r.rank!==0)&&r.name.toLowerCase().includes(query.trim().toLowerCase())),[official,gender,rankingClass,query]);
  const officialGroups=useMemo(()=>orderedDivisions(visibleOfficial.map(r=>rankingDivision(r.division))),[visibleOfficial]);
  const officialFighterCount=useMemo(()=>new Set(visibleOfficial.map(r=>r.url?.match(/\/athlete\/([^/?#]+)/i)?.[1]?.toLowerCase()||r.name.trim().toLowerCase())).size,[visibleOfficial]);
  const filtered=useMemo(()=>rows.filter(r=>historicalGender(r)===gender&&(!rankings||!rankingClass||rankingDivision(r.weight_class)===rankingClass)&&(!division||cleanDivision(r.weight_class)===division)&&r.name.toLowerCase().includes(query.trim().toLowerCase())).sort((a,b)=>{const x=value(a,sort),y=value(b,sort);if(x==null)return y==null?0:1;if(y==null)return -1;const cmp=typeof x==="number"&&typeof y==="number"?x-y:String(x).localeCompare(String(y));return desc?-cmp:cmp}),[rows,query,division,sort,desc,rankings,gender,rankingClass]);
  const stat=(v:number|null|undefined)=>typeof v==="number"&&Number.isFinite(v)?v.toFixed(1):"—";
  return <main className="space-y-5 pb-16 text-white">
    <section className="glass rounded-3xl p-6 text-center"><h1 className="text-3xl font-black neon-text sm:text-5xl">UFC {rankings?"Rankings":"Fighters"}</h1><div className="mt-3 flex items-center justify-center gap-2 text-sm font-bold text-slate-400"><Trophy size={16} className="text-cyan-300"/>{rankings?"Official UFC rankings and Alpha Ratings":"Historical fight records and net statistics per 15 minutes"}</div></section>
    {rankings&&<div className="flex flex-wrap justify-center gap-2">{[true,false].map(mode=><button key={String(mode)} onClick={()=>{setOfficialMode(mode);setGender("men");setRankingClass("");setDivision("")}} aria-pressed={officialMode===mode} className={filterPill(officialMode===mode,"source")}>{mode?"Official UFC":"Alpha Ratings"}</button>)}</div>}
    {!rankings&&<section className="glass rounded-3xl p-4 sm:p-5"><GenderButtons gender={gender} onGender={g=>{setGender(g);setDivision("");setRankingClass("")}}/></section>}
    {rankings&&<RankingFilters gender={gender} division={rankingClass} divisions={rankingDivisions} onGender={g=>{setGender(g);setRankingClass("");setDivision("")}} onDivision={setRankingClass}/>}
    {rankings&&<section className="glass rounded-3xl p-6">
      <div className="relative mx-auto w-full max-w-md"><Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"/><input aria-label="Search fighters" placeholder="Search fighters" value={query} onChange={e=>setQuery(e.target.value)} className="h-11 w-full rounded-xl border border-white/10 bg-slate-950/60 py-2 pl-11 pr-4 text-sm font-bold text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-300/50"/></div>
      <div className="mt-4 flex justify-center"><div className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-4 py-2 text-xs font-black uppercase tracking-wider text-cyan-200">{(officialMode?officialFighterCount:filtered.length).toLocaleString()} Fighters</div></div>
    </section>}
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
      </div>:<p className="py-6 text-center text-slate-400">{official.length?"No matching fighters for this selection.":"Official rankings feed unavailable."}</p>}
    </section>:<>{!rankings&&<section className="glass relative z-20 !overflow-visible rounded-3xl p-6"><div className="mx-auto grid w-full max-w-4xl grid-cols-1 items-center gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_220px_220px]">
      <div className="relative min-w-0 sm:col-span-2 lg:col-span-1"><Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"/><input aria-label="Search fighters" placeholder="Search fighters" value={query} onChange={e=>setQuery(e.target.value)} className="h-11 w-full rounded-xl border border-white/10 bg-slate-950/60 py-2 pl-11 pr-4 text-sm font-bold text-white outline-none transition focus:border-cyan-300/50"/></div>
      <FighterFilter label="Weight class" value={division} onChange={setDivision} options={[{value:"",label:"All Divisions"},...divisions.map(d=>({value:d,label:d}))]}/>
      <FighterFilter label="Sort fighters" value={sort} options={columns.map(([key,title])=>({value:key,label:title}))} onChange={next=>{const k=next as SortKey;setSort(k);setDesc(!["name","weight_class","stance"].includes(k))}}/>
    </div><div className="mt-4 flex justify-center"><div className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-4 py-2 text-xs font-black uppercase tracking-wider text-cyan-200">{filtered.length.toLocaleString()} Fighters</div></div></section>}
    {status?<section className="glass rounded-3xl p-6 text-center text-slate-400">{status}</section>:<section className="glass rounded-3xl p-4"><h2 className="mb-4 text-xl font-black">{rankings?"Alpha Fighter Ratings":"Fighter Statistics"}</h2><div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#0b1325]/70"><table className="w-full min-w-[1100px] whitespace-nowrap text-left text-sm"><thead className="bg-[#091120] text-slate-400"><tr>{columns.map(([k,h])=><th key={k} className="px-4 py-3 text-[10px] font-black uppercase tracking-wider"><button onClick={()=>{if(sort===k)setDesc(!desc);else{setSort(k);setDesc(!["name","weight_class","stance"].includes(k))}}} className={sort===k?"text-cyan-200":"text-slate-500 hover:text-cyan-200"}>{h} {sort===k?(desc?"↓":"↑"):"↕"}</button></th>)}</tr></thead><tbody>{filtered.slice((page-1)*25,page*25).map(f=><tr key={f.id} className="border-t border-white/10 transition hover:bg-cyan-300/[0.035]"><td className="p-3 font-bold">{f.name}</td><td className="p-3">{cleanDivision(f.weight_class)}</td><td className="p-3">{f.wins}-{f.losses}-{f.other}</td><td className="p-3 text-pink-300">{stat(f.rating)}</td><td className="p-3">{stat(f.physical?.height_in)}</td><td className="p-3">{stat(f.physical?.reach_in)}</td><td className="p-3">{f.physical?.stance??"—"}</td>{["strikes","takedowns","knockdowns","submission_attempts"].map(k=><td key={k} className="p-3">{stat(f.stats?.[k])}</td>)}<td className="p-3">{f.last_fight??"—"}</td></tr>)}</tbody></table>{!filtered.length&&<p className="p-4 text-slate-400">No matching fighters.</p>}</div>{filtered.length>25&&<PlayersPagination sport="UFC" page={page} totalPages={Math.ceil(filtered.length/25)} totalPlayers={filtered.length} onPageChange={setPage}/>}</section>}
    </>}
  </main>
}
