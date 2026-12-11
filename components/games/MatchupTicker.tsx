"use client";
import {useState,type ReactNode} from "react";

export type TickerGame={id:string;away:string;home:string;caption:string;awayLogo?:string;homeLogo?:string;awayCode?:string;homeCode?:string};
export function TickerLogoGlow({children}:{children:ReactNode}){
 return <div className="relative flex h-11 w-11 items-center justify-center"><div className="absolute inset-0 rounded-xl bg-white/50 blur-xl"/><div className="relative z-10 flex h-10 w-10 items-center justify-center rounded-xl border border-white/50 bg-white/45 shadow-[0_0_24px_rgba(255,255,255,0.35)]">{children}</div></div>;
}
export function TickerLogo({name,code,src,size=28,fallbackSrc}:{name:string;code?:string;src?:string;size?:number;fallbackSrc?:string}){
 return <LogoImage key={JSON.stringify([src,fallbackSrc,name])} name={name} code={code} src={src} size={size} fallbackSrc={fallbackSrc}/>;
}
function LogoImage({name,code,src,size,fallbackSrc}:{name:string;code?:string;src?:string;size:number;fallbackSrc?:string}){
 const [failed,setFailed]=useState<string[]>([]);
 const image=[src,fallbackSrc].find((v):v is string=>!!v&&!failed.includes(v));
 return image?<img src={image} alt={name} title={name} width={size} height={size} className="shrink-0 object-contain" style={{width:size,height:size}} onError={()=>setFailed(prev=>prev.includes(image)?prev:[...prev,image])}/>:<span title={name} style={{width:size,height:size}} className="grid shrink-0 place-items-center rounded-full bg-white/10 text-xs font-black text-white">{code??name.slice(0,3).toUpperCase()}</span>;
}
export function MatchupTicker({games,selected,onSelect,renderLogo,combat=false,plain=false,soccer=false,logoSize=28}:{games:TickerGame[];selected?:string;onSelect?:(id:string)=>void;renderLogo?:(game:TickerGame,side:"away"|"home")=>ReactNode;combat?:boolean;plain?:boolean;soccer?:boolean;logoSize?:number}){
 if(!games.length)return null;
 return <div className={soccer?"":"mb-4"}><div className={soccer?"table-scroll overflow-x-auto pb-2":"table-scroll mt-2 pb-2"}><div className="flex min-w-max gap-2">{games.map(g=>{
  const active=selected===g.id;
  const cls=combat?"flex w-[164px] shrink-0 flex-col items-center justify-center rounded-xl border px-3 py-2 text-center transition sm:w-[176px] "+(active?"border-cyan-300/70 bg-cyan-300/15 shadow-[0_0_20px_rgba(35,216,255,0.25)]":"border-white/10 bg-slate-950/80 hover:border-pink-300/40"):
    (plain?"min-w-[145px] rounded-xl border px-4 py-2 text-xs font-black uppercase tracking-wide transition ":soccer?"min-w-[150px] rounded-xl border px-3 py-2 ":"min-w-[150px] rounded-xl border bg-slate-950/80 px-3 py-2 transition ")+(active?"border-cyan-300/70 bg-cyan-300/15 shadow-[0_0_20px_rgba(35,216,255,0.25)]":soccer?"border-white/10 bg-slate-950/80 hover:border-pink-300/40":"border-white/10 bg-white/[0.035] hover:border-pink-300/40");
  const logo=(side:"away"|"home")=>renderLogo?renderLogo(g,side):plain?<TickerLogo name={g[side]} code={side==="away"?g.awayCode:g.homeCode} src={side==="away"?g.awayLogo:g.homeLogo} size={44}/>:<TickerLogoGlow><TickerLogo name={g[side]} code={side==="away"?g.awayCode:g.homeCode} src={side==="away"?g.awayLogo:g.homeLogo} size={logoSize}/></TickerLogoGlow>;
  const body=combat?<><div className="w-full break-words text-xs font-black leading-tight text-cyan-100">{g.away}</div><div className="my-0.5 text-[9px] font-black uppercase leading-none text-slate-500">VS</div><div className="w-full break-words text-xs font-black leading-tight text-pink-100">{g.home}</div><div className="mt-1.5 text-xs font-bold text-slate-400">{g.caption}</div></>:<><div className="flex items-center justify-center gap-2">{logo("away")}<span className="text-xs font-black text-slate-400">@</span>{logo("home")}</div><div className={soccer?"mt-2 text-sm font-black text-white":plain?"mt-2 text-center":"mt-2 text-center text-sm font-black tracking-wide text-white"}>{g.caption}</div></>;
  return onSelect?<button type="button" key={g.id} aria-label={g.away+" "+(combat?"versus":"at")+" "+g.home+" · "+g.caption} aria-pressed={active} className={cls} onClick={()=>onSelect(g.id)}>{body}</button>:<div key={g.id} className={cls} title={g.away+" @ "+g.home}>{body}</div>;
 })}</div></div></div>;
}
