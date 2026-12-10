// Shared filter colors for international sports, matching the existing team and Alpha Picks views.
export type InternationalFilterTone = "season" | "mode" | "position" | "division" | "market";
export function internationalFilter(active:boolean,tone:InternationalFilterTone="mode"):string {
 const selected={
  season:"border-pink-400/60 bg-pink-500/20 text-pink-100",
  mode:"border-cyan-300/60 bg-cyan-300/15 text-cyan-100",
  position:"border-white/50 bg-white/15 text-white",
  division:"border-purple-400/60 bg-purple-500/20 text-purple-100",
  market:"border-fuchsia-300/50 bg-fuchsia-300/15 text-fuchsia-100"
 };
 return "rounded-xl border px-4 py-2 text-xs font-black uppercase tracking-wide transition disabled:opacity-35 disabled:cursor-not-allowed "+(active?selected[tone]:"border-white/10 bg-slate-950/40 text-slate-400 hover:border-cyan-300/35 hover:text-cyan-100");
}
