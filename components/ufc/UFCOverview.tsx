"use client";

import { useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";

type Fighter = { name: string; rating?: number; wins?: number; losses?: number; stats?: Record<string, number | null>; height?: string; reach?: string; stance?: string };
type History = { date: string; result: string; opponent: string; method?: string };
type Quote = { type: string; pick?: string; odds?: number; probability?: number | null };
type Fight = { id: string; fighter_a: string; fighter_b: string; weight_class?: string; status?: string; win_probability_a?: number | null; win_probability_b?: number | null; method_probabilities?: Record<string, number>; history?: string[]; comparison?: (Fighter | null)[]; head_to_head?: History[]; markets?: Quote[]; method_model_status?: string; scheduled_rounds?: number; scheduled_time?: string; availability_report?: {reason?:string;source?:string;status?:string} };
type Event = { id: string; name?: string; date: string; fights?: Fight[] };
type Feed = { updated_at?: string; events: Event[] };
const pct = (n: number | null | undefined) => typeof n === "number" && Number.isFinite(n) ? (n * 100).toFixed(1) + "%" : "Unavailable";
const dateCT = (d: string) => { if (/^\d{4}-\d{2}-\d{2}$/.test(d)) return new Intl.DateTimeFormat("en-US", {dateStyle:"medium", timeZone:"UTC"}).format(new Date(d)) + " · Start time unavailable"; const t = new Date(d); return Number.isNaN(t.valueOf()) ? "Time unavailable" : new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", dateStyle: "medium", timeStyle: "short" }).format(t) + " CT"; };

export default function UFCOverview({ view = "current" }: { view?: "current" | "next" | "projections" }) {
  const [feed, setFeed] = useState<Feed | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    fetch("/data/ufc/events.json", { cache: "no-store" })
      .then(r => { if (!r.ok) throw Error("feed missing"); return r.json(); })
      .then((data: Feed) => { if (!Array.isArray(data.events)) throw Error("invalid feed"); setFeed(data); })
      .catch(() => setError(true));
  }, []);
  const events = useMemo(() => (feed?.events ?? []).filter(e => new Date(e.date).getTime() >= Date.now() - 24 * 3600000).sort((a,b) => Date.parse(a.date) - Date.parse(b.date)), [feed]);
  const selected = view === "next" ? events[1] : events[0];
  return <AppShell><main className="mx-auto max-w-7xl space-y-6 p-4 md:p-8 text-white">
    <header><h1 className="text-3xl font-black text-pink-400">UFC {view === "next" ? "Next Slate" : view === "projections" ? "Projections" : "Slate Summary"}</h1><p className="mt-2 text-cyan-300">Fight projections • Matchup history • Method of victory</p></header>
    {selected ? <><section className="rounded-xl border border-cyan-400/30 bg-slate-900/80 p-5"><h2 className="text-xl font-bold">{selected.name ?? "UFC Event"}</h2><p className="text-slate-300">{dateCT(selected.date)}</p></section>
      <div className="flex gap-3 overflow-x-auto pb-2">{(selected.fights ?? []).map(f => <a href={`#fight-${f.id}`} key={f.id} className="shrink-0 rounded-lg border border-cyan-400/30 bg-slate-900 px-4 py-2 text-sm hover:border-pink-400">{f.fighter_a} vs {f.fighter_b}</a>)}</div>
      <div className="grid gap-5 lg:grid-cols-2">{(selected.fights ?? []).map(f => <article id={`fight-${f.id}`} key={f.id} className="rounded-xl border border-cyan-400/25 bg-slate-900/80 p-5">
        <p className="text-xs uppercase tracking-widest text-cyan-300">{f.weight_class ?? "Weight class unavailable"} · {f.status ?? "Scheduled"}{f.scheduled_rounds ? " · "+f.scheduled_rounds+" rounds" : ""}</p>{f.availability_report?.reason&&<p className="mt-2 text-sm text-amber-300">{f.availability_report.reason}{f.availability_report.source&&<> · <a className="underline" href={f.availability_report.source} target="_blank" rel="noreferrer">Source</a></>}</p>}
        <h3 className="mt-2 text-xl font-bold">{f.fighter_a} <span className="text-pink-400">vs</span> {f.fighter_b}</h3>
        <div className="mt-4 grid grid-cols-2 gap-4"><div><p className="text-slate-400">Win probability</p><p className="text-2xl font-bold text-cyan-300">{pct(f.win_probability_a)}</p></div><div><p className="text-slate-400">Win probability</p><p className="text-2xl font-bold text-pink-400">{pct(f.win_probability_b)}</p></div></div>
        <h4 className="mt-5 font-semibold text-cyan-300">Fighter Comparison</h4>
        {f.comparison?.some(Boolean) ? <div className="mt-2 overflow-x-auto"><table className="w-full text-sm"><thead><tr><th className="text-left text-cyan-300">{f.fighter_a}</th><th>Metric</th><th className="text-right text-pink-400">{f.fighter_b}</th></tr></thead><tbody>{[["Alpha rating",f.comparison[0]?.rating,f.comparison[1]?.rating],["Wins",f.comparison[0]?.wins,f.comparison[1]?.wins],["Losses",f.comparison[0]?.losses,f.comparison[1]?.losses],...["strikes","takedowns","knockdowns","submission_attempts"].map(k=>["Net "+k.replace(/_/g," "),f.comparison?.[0]?.stats?.[k],f.comparison?.[1]?.stats?.[k]])].map(([label,a,b])=><tr key={String(label)} className="border-t border-white/10"><td className="py-2 text-cyan-300">{typeof a==="number"?a.toFixed(1):"—"}</td><td className="text-center text-slate-400">{label}</td><td className="text-right text-pink-300">{typeof b==="number"?b.toFixed(1):"—"}</td></tr>)}</tbody></table></div>:<p className="text-sm text-slate-400">Historical comparisons unavailable.</p>}
        <h4 className="mt-5 font-semibold text-cyan-300">Market Projections</h4>
        {f.markets?.some(q=>q.pick && typeof q.odds==="number")?<div className="mt-2 overflow-x-auto"><table className="w-full text-sm"><thead><tr><th className="text-left">Selection</th><th>Odds</th><th>Model</th><th>Margin Edge</th></tr></thead><tbody>{f.markets.filter(q=>q.pick&&typeof q.odds==="number").map((q,i)=>{const odds=q.odds!;const implied=odds>0?100/(odds+100):Math.abs(odds)/(Math.abs(odds)+100);return <tr key={i} className="border-t border-white/10"><td className="py-2">{q.pick}</td><td className="text-center">{odds>0?"+"+odds:odds}</td><td className="text-center">{pct(q.probability)}</td><td className="text-center">{typeof q.probability==="number"?((q.probability-implied)*100).toFixed(1)+" pp":"—"}</td></tr>})}</tbody></table></div>:<p className="text-sm text-slate-400">No matched sportsbook quotes.</p>}
        <h4 className="mt-5 font-semibold">Method of Victory</h4>{f.method_model_status&&<p className="text-xs text-slate-400">{f.method_model_status}</p>}{f.method_probabilities && Object.keys(f.method_probabilities).length ? Object.entries(f.method_probabilities).map(([method,p]) => <div key={method} className="mt-2"><div className="flex justify-between text-sm"><span>{method}</span><span>{pct(p)}</span></div><div className="h-2 rounded bg-slate-700"><div className="h-2 rounded bg-gradient-to-r from-cyan-400 to-pink-400" style={{width: `${Math.max(0,Math.min(100,p*100))}%`}} /></div></div>) : <p className="text-sm text-slate-400">Verified method probabilities unavailable.</p>}
        <h4 className="mt-5 font-semibold text-cyan-300">Head-to-Head</h4>{f.head_to_head?.length?<div className="mt-2 space-y-1">{f.head_to_head.map((h,i)=><p key={i} className="rounded-lg bg-slate-800 p-2 text-sm">{h.date} · {f.fighter_a} {h.result} · {h.method??"Method unavailable"}</p>)}</div>:<p className="text-sm text-slate-400">No previous meeting in collected history.</p>}
        <h4 className="mt-5 font-semibold">Fight &amp; Matchup History</h4>{f.history?.length ? <ul className="mt-2 space-y-1 text-sm text-slate-300">{f.history.map((h,i)=><li key={i}>{h}</li>)}</ul> : <p className="text-sm text-slate-400">Verified history unavailable.</p>}
      </article>)}</div></> : <section className="rounded-xl border border-cyan-400/30 bg-slate-900 p-6 text-slate-300">{error ? "Verified UFC data feed is not yet available." : feed ? "No confirmed UFC event available for this slate." : "Loading verified UFC events…"}</section>}
    </main></AppShell>;
}
