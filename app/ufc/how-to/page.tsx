import { AppShell } from "@/components/AppShell";

const sections = [
  ["Slate Summary","Current Slate shows the first upcoming UFC event; Next Slate shows the following event. Select a fight in the ticker to jump to its projection and history."],
  ["Fighters and Rankings","Search by name or filter by division. Records and recent net performance statistics reflect the historical fights collected by Alpha Wagerz. Alpha ratings are not official UFC rankings."],
  ["Projections","Win probabilities are generated from historical opponent-adjusted ratings and recent performance only when the model passes its holdout check. Method estimates are conditional on a winner and may be uncalibrated."],
  ["Markets and Margin Edge","Moneylines describe the winner. Total rounds describe fight duration. Method markets distinguish KO/TKO, submission and decision. A market without a verified quote or supported model probability is unavailable. A probability edge is the model probability minus the quoted break-even probability."],
  ["Alpha Picks","Straight bets use -150 or better; parlays require +500 or higher and lottos require +10,000 or higher. UFC tickets allow only one outcome per fight. Displayed combined prices are estimates from individual quotes, not a confirmed sportsbook ticket."],
  ["Fight changes","Cards are subject to change. A removed matchup is not proof of an injury. Always verify the final card and actual sportsbook terms. Predictions are estimates, not guarantees."]
];
export default function Page() {
  return <AppShell><main className="mx-auto max-w-7xl space-y-6 p-4 text-white md:p-8">
    <header><h1 className="text-3xl font-black text-pink-400">UFC How To</h1><p className="mt-2 text-cyan-300">Understand the Alpha Wagerz UFC analytics platform</p></header>
    <div className="grid gap-4 md:grid-cols-2">{sections.map(([title,body])=><section key={title} className="rounded-xl border border-cyan-400/25 bg-slate-900/80 p-5"><h2 className="text-xl font-bold text-cyan-300">{title}</h2><p className="mt-3 leading-relaxed text-slate-300">{body}</p></section>)}</div>
    <p className="text-center font-bold text-pink-400">FollowTheAlpha🐺</p>
  </main></AppShell>;
}
