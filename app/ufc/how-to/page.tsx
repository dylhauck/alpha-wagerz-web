
const sections = [
  ["Slate Summary","Current Slate shows the first upcoming UFC event; Next Slate shows the following event. Select a fight in the ticker to switch to its projection and history."],
  ["Fighters and Rankings","Search by name or filter by division. Records and recent net performance statistics reflect the historical fights collected by Alpha Wagerz. Alpha ratings are not official UFC rankings."],
  ["Projections","Win probabilities are generated from historical opponent-adjusted ratings and recent performance only when the model passes its holdout check. Method estimates are conditional on a winner and may be uncalibrated."],
  ["Markets and Margin Edge","Moneylines describe the winner. Total rounds describe fight duration. Method markets distinguish KO/TKO, submission and decision. A market without a verified quote or supported model probability is unavailable. A probability edge is the model probability minus the quoted break-even probability."],
  ["Alpha Picks","Straight bets use -150 or better; parlays require +500 or higher and lottos require +10,000 or higher. UFC tickets allow only one outcome per fight. Displayed combined prices are estimates from individual quotes, not a confirmed sportsbook ticket."],
  ["Fight changes","Cards are subject to change. A removed matchup is not proof of an injury. Always verify the final card and actual sportsbook terms. Predictions are estimates, not guarantees."]
];
export default function Page() {
  return <main className="space-y-5 pb-16 text-white">
    <section className="glass rounded-3xl px-6 py-8 text-center"><div className="text-xs font-black uppercase tracking-[0.3em] text-cyan-200/70">Alpha Wagerz UFC</div><h1 className="mt-2 text-3xl font-black neon-text sm:text-5xl">How To Use Alpha Wagerz</h1><p className="mt-3 text-sm font-bold text-slate-400">Understand the UFC analytics platform</p></section>
    <div className="grid gap-4 md:grid-cols-2">{sections.map(([title,body])=><section key={title} className="glass rounded-3xl p-6"><h2 className="text-xl font-bold text-cyan-300">{title}</h2><p className="mt-3 leading-relaxed text-slate-300">{body}</p></section>)}</div>
    <p className="text-center font-bold text-pink-400">FollowTheAlpha🐺</p>
  </main>;
}
