"use client";

import { useEffect, useMemo, useState } from "react";
import GamblyButton from "@/components/GamblyButton";

import { type Sport,type MarketType,type PickTab,type MainTab,type Leg,type Ticket,type InjuryRow,isCollege,displaySport,isFootball,isBasketball,num,normalizeProbability,fmtOdds,percent,probabilityFromOdds,list,key,gameDate,ticket,injuryKey,injuryStatus,isUnavailable,isUncertain,touchdownLegs,buildCandidates,makeParlays,makeStraights,makeBasketLegs,selectTickets } from "@/lib/alphaPickEngine";

export function PickCard({ ticket: t, index, category, sport, showGambly = true, graded = false, renderMatchup }: { ticket: Ticket & {status?:string;legs:(Leg & {status?:string})[]}; index: number; category: "parlay" | "straight" | "lotto"; sport: Sport; showGambly?: boolean; graded?: boolean; renderMatchup?: (leg:Leg)=>React.ReactNode }) {
  // Multiplying leg probabilities and decimal odds is not a valid joint
  // model or confirmed sportsbook quote for a same-game parlay.
  const hasSameGameLegs = new Set(t.legs.map(leg => leg.game)).size < t.legs.length;
  const tdTicket=t.legs.some(l=>l.marketType==="anytime_td"||l.marketType==="anytime_goal");
  const accent = category === "lotto" ? "text-fuchsia-200 border-fuchsia-400/25 bg-fuchsia-400/10" : category === "straight" ? "text-emerald-200 border-emerald-400/25 bg-emerald-400/10" : "text-cyan-200 border-cyan-400/25 bg-cyan-400/10";
  const resultTone=(v?:string)=>v==="win"?" !border-emerald-400/50 !bg-emerald-950/80 !bg-none":v==="loss"?" !border-red-500/50 !bg-red-950/80 !bg-none":"";
  const mark=(v?:string)=>v==="win"?"✓ Correct":v==="loss"?"✕ Incorrect":v==="push"?"Push":v==="void"?"Void":"Ungraded";
  return <article className={"group relative flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#121d30] via-[#0c1525] to-[#0a1020] shadow-[0_12px_35px_rgba(0,0,0,0.18)] transition duration-200 hover:-translate-y-0.5 hover:border-cyan-300/25 hover:shadow-[0_18px_45px_rgba(0,0,0,0.3)]"+(graded?resultTone(t.status):"")}>
    <div className="h-[2px] bg-gradient-to-r from-cyan-400/80 via-fuchsia-400/60 to-transparent" />
    <div className="flex items-start justify-between gap-3 border-b border-white/[0.07] px-5 py-4">
      <div>
        <p className="text-[10px] font-black uppercase tracking-[0.22em] text-slate-400">Alpha Selection {String(index + 1).padStart(2, "0")}</p>
        <p className="mt-1 text-lg font-black text-white">{t.legs.length === 1 ? "Straight Bet" : t.legs.length + "-Leg " + (category === "lotto" ? "Lotto" : "Parlay")}</p>
      </div>
      <div className="text-right">
        <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{hasSameGameLegs || (tdTicket&&t.legs.length>1) ? "Indicative Odds" : "Total Odds"}</p>
        <span className="mt-1 inline-block rounded-lg border border-fuchsia-300/25 bg-fuchsia-300/10 px-3 py-1 text-lg font-black tabular-nums text-fuchsia-200">{fmtOdds(t.odds)}</span>
      </div>
    </div>
    <div className="flex-1 px-5 py-2">
      {t.legs.map((leg, i) => <div key={leg.id} className={"flex items-start gap-3 py-3 " + (i ? "border-t border-white/[0.07]" : "")+(graded?resultTone((leg as Leg & {status?:string}).status):"")}>
        <span className={"mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-[11px] font-black " + accent}>{graded?((leg as Leg & {status?:string}).status==="win"?"✓":(leg as Leg & {status?:string}).status==="loss"?"✕":"–"):String(i + 1).padStart(2, "0")}</span>
        <div className="min-w-0 flex-1">
          <div className="text-[11px] font-bold uppercase tracking-wide text-slate-400">{renderMatchup?renderMatchup(leg):leg.game}</div>
          <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <p className="text-[15px] font-extrabold leading-snug text-white">{leg.pick}</p>
            <span className="text-sm font-black tabular-nums text-cyan-200">{fmtOdds(leg.odds)}</span>
          </div>
          <p className="mt-1 text-xs text-slate-400">Model estimate <span className="font-bold tabular-nums text-slate-200">{percent(leg.probability)}</span></p>{graded&&<p className={"mt-1 text-xs font-black "+((leg as Leg & {status?:string}).status==="win"?"text-emerald-300":(leg as Leg & {status?:string}).status==="loss"?"text-red-300":"text-slate-300")}>{mark((leg as Leg & {status?:string}).status)}</p>}
        </div>
      </div>)}
    </div>
    <div className="mt-auto flex items-center justify-between gap-3 border-t border-white/10 bg-white/[0.025] px-5 py-4">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{hasSameGameLegs ? "Joint Estimate Unavailable" : t.legs.length === 1 ? "Modeled Probability" : "Combined Model Estimate"}</p>
        <p className="mt-1 text-xl font-black tabular-nums text-white">{hasSameGameLegs ? "—" : percent(t.probability)}</p>
      </div>
      <span className={"rounded-full border px-3 py-1 text-[10px] font-black uppercase tracking-wider " + accent}>{graded?mark(t.status):category === "lotto" ? "High Risk" : category === "straight" ? "Straight" : "Parlay"}</span>
    </div>
    {!graded&&showGambly&&!isCollege(sport)&&!tdTicket&&!t.legs.some(l=>l.pick.endsWith(" · First Basket"))&&<GamblyButton key={JSON.stringify([sport,t.legs.map(l=>[l.id,l.date,l.pick,l.odds])])} sport={sport} legs={t.legs} />}
  </article>;
}

export function alphaPickTabs(sport:Sport):{id:PickTab;label:string}[]{
 return [
    { id: "moneyline", label: "Moneylines" },
    { id: "spread", label: "Spreads" },
    { id: "total", label: sport === "ufc" ? "Total Rounds" : "Over / Unders" },
    ...(sport === "ufc" ? ([{id:"ko",label:"KO/TKO"},{id:"submission",label:"Submission"},{id:"decision",label:"Decision"},{id:"distance",label:"Fight Distance"},{id:"round",label:"Round Betting"}] as {id:PickTab;label:string}[]) : [{id:"player_prop" as const,label:"Player Props"}]),
    { id: "combos", label: "Combos" },
    ...(isBasketball(sport) ? [{id:"first_basket" as const,label:"First Basket"}] : []),
    ...(sport==="nhl" ? [{id:"anytime_goal" as const,label:"Anytime Goal Scorer"}] : []),

    ...(sport === "mlb" || sport === "ncaa/baseball" ? [{ id: "home_run" as const, label: "Home Runs" }] : []),
    ...(sport === "nfl" || sport === "ncaa/football" ? [{ id: "anytime_td" as const, label: "Anytime TD Scorers" }] : []),
  ];
}

export default function AlphaPicks({ sport, next = false }: { sport: Sport; next?: boolean }) {
  const [legs, setLegs] = useState<Leg[]>([]);
  const [slateGameCount, setSlateGameCount] = useState(0);
  const [basketGames, setBasketGames] = useState<any[]>([]);
  const [basketPrices, setBasketPrices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("");
  const [mainTab, setMainTab] = useState<MainTab>("parlay");
  const [parlayTab, setParlayTab] = useState<PickTab>("moneyline");
  const [straightTab, setStraightTab] = useState<PickTab>("moneyline");
  const [lottoTab, setLottoTab] = useState<PickTab>("moneyline");
  useEffect(() => {
    let active = true;
    const paths: Record<Sport, [string, string]> = {
      nba: ["/data/nba/betting_projections.json", "/data/nba/live_team_markets.json"],
      nhl: ["/data/nhl/projections.json", "/data/nhl/live_team_markets.json"],
      nfl: ["/data/nfl/game_projections.json", "/data/nfl/market.json"],
      mlb: ["/data/mlb/game_projections.json", "/data/mlb/market_lines.json"],
      wnba: ["/data/wnba/betting_projections.json", "/data/wnba/live_team_markets.json"],
      mls: ["/data/mls/game_projections.json", "/data/mls/market.json"],
      ufc: ["/data/ufc/game_projections.json", "/data/ufc/market.json"],
      "ncaa/basketball": ["/data/ncaa/basketball/betting_projections.json","/data/ncaa/basketball/live_team_markets.json"],
      "ncaa/football": ["/data/ncaa/football/betting_projections.json","/data/ncaa/football/live_team_markets.json"],
      "ncaa/baseball": ["/data/ncaa/baseball/betting_projections.json","/data/ncaa/baseball/live_team_markets.json"],
    };
    setLoading(true);
    Promise.all([...paths[sport], ...(isBasketball(sport) ? [`/data/${sport}/player_prop_markets.json`, `/data/${sport}/first_basket.json`, `/data/${sport}/first_basket_markets.json`] : sport === "nfl" ? ["/data/nfl/player_props.json", "/data/nfl/player_projections.json"] : sport === "nhl" ? ["/data/nhl/player_prop_markets.json", "/data/nhl/anytime_goals.json"] : []), ...(sport === "nfl" ? ["/data/nfl/touchdown_projections.json"] : sport === "ncaa/football" ? ["/data/ncaa/football/player_props.json","/data/ncaa/football/touchdown_projections.json"] : []), ...(sport === "ufc" ? [] : ["/data/" + sport + "/injuries.json"])].map(async path => {
      if (sport === "mlb") path = path.replace("/data/mlb/", next ? "/data/tomorrow/" : "/data/");
      else if (next) path = path.replace(`/data/${sport}/`, `/data/${sport}/next/`);
      const res = await fetch(path, { cache: "no-store" });
      if (!res.ok) { if (path.includes("player_prop") || path.includes("player_projections") || path.includes("first_basket") || path.includes("injuries") || path.includes("touchdown_projections") || path.includes("anytime_goals")) return {}; throw new Error("Missing " + path); }
      return res.json();
    })).then(async (payloads) => {
      const [p, m] = payloads;
      const props = isBasketball(sport) || sport === "nfl" || sport === "nhl" ? payloads[2] : {};
      const baskets = isBasketball(sport) ? payloads[3] : {};
      const basketOdds = isBasketball(sport) ? payloads[4] : {};
      const injuryData = sport === "ufc" ? {} : payloads[payloads.length - 1];
      const injuryRows: InjuryRow[] = Array.isArray(injuryData?.injuries) ? injuryData.injuries : [];
      if (!active) return;
      // The NFL/NHL projection files do not always carry dates. Resolve
      // them from the same slate, using only exact game IDs.
      const projections = list(p);
      let slateGames: any[] = [];
      if (sport !== "ufc" && projections.some(g => !gameDate(g))) {
        try { const res = await fetch(sport==="mlb" ? (next?"/data/tomorrow/all_games.json":"/data/all_games.json") : `/data/${sport}/${next ? "next/" : ""}slate.json`, {cache:"no-store"}); if (res.ok) slateGames = list(await res.json()); } catch { /* Do not substitute an assumed date. */ }
      }
      if (!active) return;
      const datedGames = projections.map(g => ({...g, game_date:gameDate(g) ?? gameDate(slateGames.find(row=>key(row) && key(row)===key(g))) ?? (typeof p?.slate_date === "string" ? p.slate_date : undefined)}));
      const candidates = buildCandidates(sport, datedGames, list(m), Array.isArray(props?.props) ? props.props : [], injuryRows, sport === "nfl" && Array.isArray(payloads[3]?.players) ? payloads[3].players : sport === "nhl" && Array.isArray(payloads[3]?.games) ? payloads[3].games : []);
      if(isFootball(sport)){
        const tdPrices=sport==="nfl"?props:payloads[payloads.length-3];
        const tdModels=payloads[payloads.length-2];
        candidates.push(...touchdownLegs(sport,datedGames,Array.isArray(tdPrices?.props)?tdPrices.props:[],Array.isArray(tdModels?.players)?tdModels.players:[],injuryRows));
      }
      setLegs(candidates);
      setSlateGameCount(list(p).length);
      const injuryLookup = new Map(injuryRows.filter(row => row.team).map(row => [injuryKey(row.team) + ":" + injuryKey(row.player_name ?? row.player ?? row.name), injuryStatus(row)]));
      setBasketGames(Array.isArray(baskets?.games) ? baskets.games.map((game: any) => ({
        ...game, game_date: gameDate(game) ?? gameDate(datedGames.find(g=>key(g)===key(game))), players: (game.players ?? []).filter((player: any) => {
          const status = injuryLookup.get(injuryKey(player.team) + ":" + injuryKey(player.player_name));
          return !status || (!isUnavailable(status) && !isUncertain(status));
        }),
      })) : []);
      setBasketPrices(Array.isArray(basketOdds?.props) ? basketOdds.props : []);
      setStatus(candidates.length ? "" : "No verified sportsbook odds and model-probability pairs are available for this slate.");
    }).catch(() => {
      if (active) { setLegs([]); setSlateGameCount(0); setBasketGames([]); setBasketPrices([]); setStatus("Selected slate projection or sportsbook data is unavailable."); }
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [sport, next]);
  const categoryTab = mainTab === "parlay" ? parlayTab : mainTab === "straight" ? straightTab : lottoTab;
  const eligibleLegs = useMemo(() => categoryTab === "combos" ? legs.filter(leg=>leg.marketType!=="anytime_td"&&leg.marketType!=="anytime_goal") : legs.filter(leg => leg.marketType === categoryTab), [legs, categoryTab]);
  const straights = useMemo(() => makeStraights(eligibleLegs,categoryTab,sport),[eligibleLegs,categoryTab,sport]);
  // Only calculate the visible bet type. Previously every category click
  // synchronously ran BOTH expensive beam searches, blocking tab switching.
  // Run the bounded search after React has painted the newly selected tab.
  // A synchronous useMemo search blocked the click handler/render for props
  // and combos, even when only one bet type was active.
  const [computedTickets, setComputedTickets] = useState<{
    signature: string; tickets: Ticket[];
  }>({ signature: "", tickets: [] });
  const expandedParlayCategory = categoryTab === "player_prop" || categoryTab === "combos";
  const smallSlateTeamParlay = !isCollege(sport) && sport !== "ufc" && mainTab === "parlay" && slateGameCount > 0 && slateGameCount <= 4 &&
    (categoryTab === "moneyline" || categoryTab === "spread" || categoryTab === "total");
  const nbaTeamLotto = isBasketball(sport) && mainTab === "lotto" &&
    (categoryTab === "spread" || categoryTab === "total");
  const searchSignature = sport + "|" + mainTab + "|" + categoryTab + "|" + slateGameCount;
  useEffect(() => {
    setComputedTickets({ signature: "", tickets: [] });
    if (mainTab === "straight" || categoryTab === "first_basket") return;
    const handle = window.setTimeout(() => {
      const tickets = ((sport==="nfl"&&categoryTab==="anytime_td")||(sport==="nhl"&&categoryTab==="anytime_goal")) ? selectTickets(sport,legs,[],slateGameCount,mainTab,categoryTab) : makeParlays(
        eligibleLegs, mainTab === "lotto" ? 10000 : smallSlateTeamParlay ? -100000 : 500,
        categoryTab === "combos", smallSlateTeamParlay ? Math.min(3, slateGameCount) : 3, 20,
        sport === "ufc" || (!smallSlateTeamParlay && !expandedParlayCategory && !nbaTeamLotto && sport !== "nhl"),
        smallSlateTeamParlay || expandedParlayCategory || nbaTeamLotto,
        sport === "ufc" ? 6 : expandedParlayCategory ? 9 : 6,
        sport === "ufc" || categoryTab === "anytime_td"
      );
      setComputedTickets({ signature: searchSignature, tickets });
    }, 0);
    return () => window.clearTimeout(handle);
  }, [legs, eligibleLegs, mainTab, categoryTab, sport, searchSignature, smallSlateTeamParlay, slateGameCount, expandedParlayCategory, nbaTeamLotto]);
  const parlays = mainTab === "parlay" && computedTickets.signature === searchSignature
    ? computedTickets.tickets : [];
  const lottos = mainTab === "lotto" && computedTickets.signature === searchSignature
    ? computedTickets.tickets : [];
  // First-basket combinations use 2–4 distinct games. The source has
  // modeled probabilities but NO sportsbook first-basket odds.
  // Show projections only, never invent parlay prices or claim eligibility.
  const basketLegs = useMemo(() => makeBasketLegs(basketGames,basketPrices),[basketGames,basketPrices]);
  const basketTickets = useMemo(() => categoryTab !== "first_basket" ? [] : selectTickets(sport,[],basketLegs,slateGameCount,mainTab,categoryTab),[sport,basketLegs,mainTab,categoryTab,slateGameCount]);
  const section = mainTab === "parlay"
    ? { title: "Most Confident Parlays", subtitle: (expandedParlayCategory && sport !== "ufc" ? "Nine" : "Six") + " highest-confidence qualifying tickets per market", tickets: parlays, category: "parlay" as const, threshold: smallSlateTeamParlay ? "No minimum odds · " + Math.min(3, slateGameCount) + "–20 legs" : "+500 minimum · 3–20 legs" }
    : mainTab === "straight"
    ? { title: "Most Confident Straight Bets", subtitle: (expandedParlayCategory && sport !== "ufc" ? "Nine" : "Six") + " highest-confidence qualifying straight bets per market", tickets: straights, category: "straight" as const, threshold: "-150 or better · 1 leg" }
    : { title: "Lotto Parlays", subtitle: (expandedParlayCategory && sport !== "ufc" ? "Nine" : "Six") + " highest-confidence qualifying long shots per market", tickets: lottos, category: "lotto" as const, threshold: "+10,000 minimum · 3–20 legs" };
  const pickTabs = alphaPickTabs(sport);
  return <main className="mx-auto max-w-7xl space-y-9 px-3 pb-20 sm:px-5">
    <header className="pt-1 text-center">
      <h1 className="text-4xl font-black tracking-tight sm:text-5xl">
        <span className="bg-gradient-to-r from-cyan-400 via-sky-200 to-fuchsia-400 bg-clip-text text-transparent">{displaySport(sport)}</span>{" "}
        <span className="bg-gradient-to-r from-white via-pink-100 to-pink-400 bg-clip-text text-transparent">Alpha Picks</span>
      </h1>
      <p className="mt-3 text-sm font-semibold text-slate-400">🏆 {next ? "Future Slate" : "Next Slate"} · Model-Ranked Selections</p>
      <div role="tablist" aria-label="Alpha Picks categories" className="mt-6 flex flex-wrap items-center justify-center gap-2">
        {([{ id: "parlay", label: "Parlays" }, { id: "straight", label: "Straight Bets" }, { id: "lotto", label: "Lottos" }] as const).map(tab => <button key={tab.id} type="button" role="tab" aria-selected={mainTab === tab.id} onClick={() => setMainTab(tab.id)} className={"rounded-xl border px-5 py-2.5 text-xs font-extrabold uppercase tracking-wide transition sm:text-sm " + (mainTab === tab.id ? "border-cyan-300/60 bg-cyan-300/15 text-cyan-100" : "border-white/10 bg-[#0b1020] text-slate-400 hover:border-white/25 hover:text-white")}>{tab.label}</button>)}
      </div>
    </header>
    {loading ? <p className="rounded-2xl border border-white/10 p-8 text-center text-slate-400">Loading sportsbook and projection data…</p> : <>
      {status && <p className="rounded-xl border border-white/10 p-4 text-center text-slate-300">{status}</p>}
      <div role="tablist" aria-label={mainTab + " market categories"} className="flex flex-wrap justify-center gap-2">
        {pickTabs.map(tab => <button key={tab.id} type="button" role="tab" aria-selected={categoryTab === tab.id} onClick={() => {
          if (mainTab === "parlay") setParlayTab(tab.id);
          else if (mainTab === "straight") setStraightTab(tab.id);
          else setLottoTab(tab.id);
        }} className={"rounded-xl border px-4 py-2 text-xs font-bold transition sm:text-sm " + (categoryTab === tab.id ? "border-fuchsia-300/50 bg-fuchsia-300/15 text-fuchsia-100" : "border-white/10 bg-slate-900/50 text-slate-400 hover:text-white")}>{tab.label}</button>)}
      </div>
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <h2 className="text-2xl font-black tracking-tight text-white sm:text-3xl">{section.title} · {pickTabs.find(tab => tab.id === categoryTab)?.label ?? "Moneyline"}</h2>
            <p className="mt-1 text-sm text-slate-400">{section.subtitle}</p>
          </div>

        </div>
        {categoryTab === "first_basket" && isBasketball(sport) ? (basketTickets.length
          ? <div className="grid items-stretch gap-5 md:grid-cols-2 xl:grid-cols-3">{basketTickets.map((t, i) => <PickCard key={"basket" + mainTab + i} ticket={t} index={i} category={section.category} sport={sport} />)}</div>
          : <p className="rounded-2xl border border-white/10 p-6 text-center text-sm text-slate-400">No first-basket selections meet the verified odds and ticket requirements for this slate.</p>) : ["first_goal", "home_run"].includes(categoryTab) ? <p className="rounded-2xl border border-white/10 bg-white/[0.035] p-6 text-center text-sm text-slate-400">This scorer market requires matching player-level model probabilities and verified sportsbook odds. No eligible priced selections are currently available. The category will remain empty rather than display invented odds.</p> : section.tickets.length ? <div className="grid items-stretch gap-5 md:grid-cols-2 xl:grid-cols-3">{section.tickets.map((t, i) => <PickCard key={mainTab + categoryTab + i} ticket={t} index={i} category={section.category} sport={sport} />)}</div> :
          <p className="rounded-2xl border border-white/10 bg-white/[0.035] p-6 text-sm text-slate-400">{categoryTab==="anytime_td"&&mainTab!=="straight"?"Anytime TD tickets require at least three distinct games with qualifying priced scorers. ":""}No qualifying {pickTabs.find(tab => tab.id === categoryTab)?.label.toLowerCase()} {mainTab === "parlay" ? "parlay" : mainTab === "straight" ? "straight" : "lotto"} picks are available from verified sportsbook prices and model probabilities for this slate. No picks were fabricated.</p>}
      </section>
    </>}
  </main>;
}
