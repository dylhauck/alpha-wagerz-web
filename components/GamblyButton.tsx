"use client";
import {useEffect,useRef,useState} from "react";
import {safeShareUrl,type GamblyLeg,type GamblyResult} from "@/lib/gambly";

// Reserve the tab during the original user gesture, before the asynchronous
// Gambly request. Mobile browsers may block window.open after an await.
function reserveTab(): Window | null {
  try {
    const tab = window.open("about:blank", "_blank");
    if (!tab) return null;
    try { tab.opener = null; } catch { tab.close(); return null; }
    return tab;
  } catch { return null; }
}
function navigateTab(tab: Window | null, url: string): boolean {
  try {
    if (!tab || tab.closed) return false;
    tab.location.replace(url);
    return true;
  } catch { return false; }
}
function closeTab(tab: Window | null) {
  try { if (tab && !tab.closed) tab.close(); } catch { /* Browser owns the tab. */ }
}

export default function GamblyButton({sport,legs}:{sport:string;legs:GamblyLeg[]}){
  const [result,setResult]=useState<GamblyResult|null>(null);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const controller=useRef<AbortController|null>(null);
  useEffect(()=>()=>controller.current?.abort(),[]);
  const unavailable=legs.some(l=>!l.date);
  async function prepare(){
    if(controller.current || unavailable)return;
    const tab=reserveTab();
    let navigated=false;
    if(tab) {
      try {
        tab.document.title="Opening Gambly";
        tab.document.body.textContent="Preparing your Gambly ticket…";
      } catch { /* The tab can still be navigated. */ }
    }
    const abort=new AbortController();controller.current=abort;
    setBusy(true);setError("");
    try{
      const response=await fetch("/api/gambly",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({sport,legs:legs.map(({game,pick,date,marketType,odds})=>({game,pick,date,marketType,odds}))}),signal:abort.signal});
      const payload=await response.json();
      if(!response.ok)throw Error(typeof payload.error==="string"?payload.error:"Gambly unavailable.");
      const url=safeShareUrl(payload.url);
      if(!url)throw Error("Gambly returned an invalid link.");
      if(!abort.signal.aborted){
        setResult({...payload,url});
        navigated=navigateTab(tab,url);
      }
    }catch(e){if(!abort.signal.aborted)setError(e instanceof Error?e.message:"Gambly unavailable.");}
    finally{
      if(!navigated)closeTab(tab);
      if(!abort.signal.aborted){controller.current=null;setBusy(false);}
    }
  }
  const style="block w-full rounded-xl border border-cyan-300/35 bg-cyan-300/10 px-4 py-2.5 text-center text-xs font-black uppercase tracking-wider text-cyan-100 transition hover:bg-cyan-300/20 disabled:cursor-not-allowed disabled:opacity-50";
  return <div className="border-t border-white/10 px-5 py-3">
    {result ? <>
      <a href={result.url} target="_blank" rel="noopener noreferrer" className={style} onClick={event=>{
        event.stopPropagation();
        if(event.button!==0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)return;
        const url=safeShareUrl(result.url);
        if(!url){event.preventDefault();return;}
        const tab=reserveTab();
        if(navigateTab(tab,url))event.preventDefault();
        else closeTab(tab); // Let the native target=_blank link handle blocked popups.
      }}>Open in Gambly ↗</a>
      <details className="mt-2 text-[11px] text-slate-400">
        <summary className="cursor-pointer">{result.fullBooks} of {result.books.length} returned books matched all {result.legCount} legs. Review selections and current odds.</summary>
        <div className="mt-2 space-y-2">{result.books.map((b,i)=><div key={i}><p className="font-bold text-slate-200">{b.book} · {b.matched}/{b.requested}</p>{b.selections.map((s,j)=><p key={j} className="break-words">{s}</p>)}</div>)}</div>
      </details>
    </> : <button type="button" onClick={event=>{event.stopPropagation();void prepare();}} disabled={busy || unavailable} className={style}>{busy?"Preparing Gambly link…":"Open in Gambly ↗"}</button>}
    {unavailable && <p className="mt-1 text-[11px] text-slate-400">Matchup date unavailable.</p>}
    {error && <p role="status" className="mt-1 text-[11px] text-slate-400">{error}</p>}
  </div>;
}
