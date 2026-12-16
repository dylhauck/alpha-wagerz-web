export type Sport = "mlb" | "nfl" | "nba" | "nhl" | "wnba" | "mls" | "ufc" | "ncaa/basketball" | "ncaa/football" | "ncaa/baseball";
export const isCollege=(sport:Sport)=>sport==="ncaa/basketball"||sport==="ncaa/football"||sport==="ncaa/baseball";
export const displaySport=(sport:Sport)=>sport==="ncaa/basketball"?"NCAA Basketball":sport==="ncaa/football"?"NCAA Football":sport==="ncaa/baseball"?"NCAA Baseball":sport.toUpperCase();
export type MarketType = "moneyline" | "spread" | "total" | "player_prop" | "ko" | "submission" | "decision" | "distance" | "round" | "anytime_td" | "anytime_goal";
export const isFootball = (sport:Sport) => sport === "nfl" || sport === "ncaa/football";
export const isBasketball = (sport:Sport) => sport === "nba" || sport === "wnba";
export type PickTab = MarketType | "combos" | "first_basket" | "anytime_goal" | "first_goal" | "home_run";
export type MainTab = "parlay" | "straight" | "lotto";
export type Leg = { id: string; game: string; date?: string; pick: string; odds: number; probability: number; source: string; marketType: MarketType };
export type Ticket = { legs: Leg[]; odds: number; probability: number };
export const num = (x: unknown): number | null => typeof x === "number" && Number.isFinite(x) ? x : null;
export const normalizeProbability = (x: unknown): number | null => {
  const n = num(x);
  if (n === null) return null;
  const p = n > 1 ? n / 100 : n;
  return p > 0 && p < 1 ? p : null;
};
export const americanToDecimal = (odds: number) => odds > 0 ? 1 + odds / 100 : 1 + 100 / Math.abs(odds);
export const decimalToAmerican = (decimal: number) => decimal >= 2 ? Math.round((decimal - 1) * 100) : -Math.round(100 / (decimal - 1));
export const fmtOdds = (n: number) => n > 0 ? "+" + Math.round(n).toLocaleString("en-US") : String(Math.round(n));
export const fmtSpread = (line: unknown) => { const n = num(line); return n === null ? String(line ?? "") : n > 0 ? "+" + n : String(n); };
export const percent = (n: number) => (n * 100).toFixed(1) + "%";
export const probabilityFromOdds = (odds: number) => 1 / americanToDecimal(odds);
// Normal CDF approximation, used only when the model provides a positive SD.
const normalCdf = (x: number) => {
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const d = 0.3989422804014327 * Math.exp(-x * x / 2);
  const c = 1 - d * t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return x >= 0 ? c : 1 - c;
};
const modeledCover = (mean: unknown, line: unknown, sd: unknown): number | null => {
  const m = num(mean), l = num(line), sigma = num(sd);
  return m === null || l === null || sigma === null || sigma <= 0 ? null : normalCdf((m + l) / sigma);
};
const modeledOver = (mean: unknown, line: unknown, sd: unknown): number | null => {
  const m = num(mean), l = num(line), sigma = num(sd);
  return m === null || l === null || sigma === null || sigma <= 0 ? null : normalCdf((m - l) / sigma);
};

// Exact independent-Poisson baseline for NHL full-game totals and puck lines.
// Baseline is explicitly uncalibrated and does not account for goalie/injury changes.
const poissonMass = (mean: number, max = 25): number[] => {
  const out = [Math.exp(-mean)];
  for (let i = 1; i <= max; i++) out.push(out[i - 1] * mean / i);
  return out;
};
const nhlProbabilities = (awayMean: number, homeMean: number, line: number, kind: "total" | "home_spread" | "away_spread") => {
  if (awayMean < 0 || homeMean < 0 || awayMean > 12 || homeMean > 12) return null;
  const a = poissonMass(awayMean), h = poissonMass(homeMean);
  let result = 0;
  for (let i = 0; i < a.length; i++) for (let j = 0; j < h.length; j++) {
    const wins = kind === "total" ? i + j > line : kind === "home_spread" ? j - i + line > 0 : i - j + line > 0;
    if (wins) result += a[i] * h[j];
  }
  return Math.min(1, Math.max(0, result));
};

export const list = (payload: any): any[] => Array.isArray(payload) ? payload : Array.isArray(payload?.games) ? payload.games : [];
export const key = (g: any) => String(g?.game_id ?? "");
export const gameDate = (g: any): string | undefined => { const d = g?.game_date ?? g?.date ?? g?.slate_date; return typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : undefined; };
export const matchup = (g: any) => String(g?.away_team ?? g?.away ?? "?") + " @ " + String(g?.home_team ?? g?.home ?? "?");
const same = (a: any, b: any) => (Boolean(key(a)) && key(a) === key(b)) || matchup(a) === matchup(b);
export const ticket = (legs: Leg[]): Ticket => {
  const decimal = legs.reduce((acc, leg) => acc * americanToDecimal(leg.odds), 1);
  return { legs, odds: decimalToAmerican(decimal), probability: legs.reduce((acc, leg) => acc * leg.probability, 1) };
};

export type InjuryRow = { player_name?: string; player?: string; name?: string; team?: string; status?: string };
export const injuryKey = (value: unknown) => String(value ?? "").toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").replace(/[^a-z0-9]/g, "");
export const injuryStatus = (row: InjuryRow) => String(row.status ?? "").toUpperCase().replace(/[^A-Z]/g, "");
export const isUnavailable = (status: string) => /^(OUT|IR|INJUREDRESERVE|PUP|NFI|SUSPENDED|DOUBTFUL)$/.test(status);
export const isUncertain = (status: string) => /^(QUESTIONABLE|GAMETIMEDECISION|GTD|DAYTODAY)$/.test(status);
// Match a full-game scorer price to the independently modeled player.
export function touchdownLegs(sport:Sport,games:any[],prices:any[],players:any[],injuryRows:InjuryRow[]):Leg[]{
  const normalized=(v:unknown)=>String(v??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");
  const team=(v:unknown)=>{const k=normalized(v);return sport==="nfl"?({la:"lar",jac:"jax",wsh:"was",oak:"lv",sd:"lac",stl:"lar",no:"no"} as Record<string,string>)[k]??k:k;};
  const blocked=(status:unknown)=>/^(out|outforseason|ir|injuredreserve|pup|nfi|suspended|doubtful|questionable|gametimedecision|gtd|daytoday)$/.test(normalized(status));
  const best=new Map<string,Leg>();
  for(const quote of prices){
    const price=num(quote.yes_odds);
    if(quote.prop_type!=="anytime_touchdown"||price===null||!Number.isInteger(price)||Math.abs(price)<100||Math.abs(price)>100000||!quote.sportsbook)continue;
    const game=games.find(g=>key(g)&&key(g)===key(quote));
    if(!game||!gameDate(game)||(gameDate(quote)&&gameDate(quote)!==gameDate(game)))continue;
    const sides=[team(game.away_team??game.away),team(game.home_team??game.home)];
    const name=normalized(quote.player_name);
    if(!name)continue;
    const matches=players.filter(p=>key(p)===key(game)&&normalized(p.player_name??p.player??p.name)===name&&sides.includes(team(p.team))&&
      (!quote.team||team(quote.team)===team(p.team))&&(!quote.player_id||String(quote.player_id)===String(p.player_id))&&
      (!gameDate(p)||gameDate(p)===gameDate(game)));
    if(matches.length!==1)continue;
    const p=matches[0];
    if(sport==="ncaa/football"&&p.roster_verified!==true)continue;
    if(sport==="nfl"&&(!(num(p.inputs?.current_games)!>0)||!(num(p.inputs?.availability_factor)!>0)||!(num(p.inputs?.usage_percentage)!>0)))continue;
    if(blocked(p.inputs?.injury_status)||injuryRows.some(x=>team(x.team)===team(p.team)&&normalized(x.player_name??x.player??x.name)===name&&blocked(x.status)))continue;
    const pct=num(p.touchdown_probability);
    if(pct===null||pct<=0||pct>=100)continue;
    const id=key(game)+":anytime_td:"+name;
    const leg:Leg={id,game:matchup(game),date:gameDate(game),pick:String(p.player_name??p.player??p.name)+" · Anytime TD",odds:price,probability:pct/100,source:String(quote.sportsbook)+" + "+(sport==="nfl"?"NFL touchdown model":"college observed scoring baseline"),marketType:"anytime_td"};
    if(!best.has(id)||price>best.get(id)!.odds)best.set(id,leg);
  }
  return [...best.values()].sort((a,b)=>b.probability-a.probability);
}

export function buildCandidates(sport: Sport, projections: any[], markets: any[], propMarkets: any[] = [], injuryRows: InjuryRow[] = [], nflPlayers: any[] = []): Leg[] {
  const out: Leg[] = [];
  const injuries = new Map(injuryRows.filter(row => row.team && (row.player_name || row.player || row.name)).map(row => [injuryKey(row.team) + ":" + injuryKey(row.player_name ?? row.player ?? row.name), injuryStatus(row)]));
  const add = (game: any, pick: string, odds: unknown, probability: unknown, source: string, marketType: MarketType = "moneyline") => {
    const price = num(odds);
    const p = normalizeProbability(probability);
    if (price === null || price === 0 || p === null || price < -100000 || price > 100000) return;
    // Only genuine sportsbook prices and independently modeled probabilities qualify.
    if (out.some(existing => existing.id === key(game) + ":" + pick)) return;
    out.push({ id: key(game) + ":" + pick, game: matchup(game), date: gameDate(game), pick, odds: price, probability: p, source, marketType });
  };
  for (const game of projections) {
    const market = markets.find(m => (sport === "ufc" || isCollege(sport)) ? Boolean(key(game)) && key(m) === key(game) : same(m, game));
    if (!market) continue;
    const away = String(game.away_team ?? game.away ?? market.away_team ?? "");
    const home = String(game.home_team ?? game.home ?? market.home_team ?? "");
    if (!away || !home) continue;
    if (sport === "ufc") {
      if (game.status !== "scheduled" || !Array.isArray(market.quotes)) continue;
      const best = new Map<string, any>();
      for (const q of market.quotes) {
        if (!["moneyline","spread","total","ko","submission","decision","distance","round"].includes(q.type) || typeof q.pick !== "string" || num(q.odds) === null || Math.abs(q.odds) < 100) continue;
        // A higher-priced but unmodeled quote must not hide a valid model/price pair.
        if (normalizeProbability(q.probability) === null || !q.bookmaker || !Number.isInteger(q.odds) || Math.abs(q.odds) > 100000) continue;
        if (!best.has(q.pick) || q.odds > best.get(q.pick).odds) best.set(q.pick, q);
      }
      for (const q of best.values()) add(game, q.pick, q.odds, q.probability, String(q.bookmaker) + " + " + (q.model_status ?? "UFC holdout-tested model"), q.type as MarketType);
    } else if (isBasketball(sport) || isCollege(sport)) {
      const model = game.model ?? {};
      const full = market.full_game ?? {};
      const ml = full.moneyline;
      add(game, away + " ML", ml?.away, model.away_win_probability, displaySport(sport)+" model + live sportsbook");
      add(game, home + " ML", ml?.home, model.home_win_probability, displaySport(sport)+" model + live sportsbook");
      const spread = full.spread ?? {};
      const homeMargin = num(model.home_margin) ?? (num(model.home_score) !== null && num(model.away_score) !== null ? model.home_score - model.away_score : null);
      add(game, home + " " + fmtSpread(spread.home_line) + " spread", spread.home_odds, modeledCover(homeMargin, spread.home_line, model.margin_sd), displaySport(sport)+" model margin distribution", "spread");
      add(game, away + " " + fmtSpread(spread.away_line) + " spread", spread.away_odds, modeledCover(homeMargin === null ? null : -homeMargin, spread.away_line, model.margin_sd), displaySport(sport)+" model margin distribution", "spread");
      const total = full.total ?? {};
      const over = modeledOver(model.projected_total, total.line, model.total_sd);
      add(game, "Over " + total.line, total.over_odds, over, displaySport(sport)+" model total distribution", "total");
      add(game, "Under " + total.line, total.under_odds, over === null ? null : 1 - over, displaySport(sport)+" model total distribution", "total");
      // NBA game projections provide means but no standard deviations.
      // Use an explicit approximate game-level variance, never sportsbook-implied odds.
      if (sport === "nba" && num(model.margin_sd) === null && homeMargin !== null) {
        const estimatedMarginSd = 12;
        add(game, home + " " + fmtSpread(spread.home_line) + " spread", spread.home_odds, modeledCover(homeMargin, spread.home_line, estimatedMarginSd), "NBA projection + approximate 12-point margin SD", "spread");
        add(game, away + " " + fmtSpread(spread.away_line) + " spread", spread.away_odds, modeledCover(-homeMargin, spread.away_line, estimatedMarginSd), "NBA projection + approximate 12-point margin SD", "spread");
      }
      if (sport === "nba" && num(model.total_sd) === null && num(model.projected_total) !== null) {
        const approximateOver = modeledOver(model.projected_total, total.line, 17);
        add(game, "Over " + total.line, total.over_odds, approximateOver, "NBA projection + approximate 17-point total SD", "total");
        add(game, "Under " + total.line, total.under_odds, approximateOver === null ? null : 1 - approximateOver, "NBA projection + approximate 17-point total SD", "total");
      }
    } else if (sport === "nhl") {
      const p = game.probabilities ?? {};
      const full = market.full_game ?? {};
      const ml = full.moneyline;
      add(game, away + " ML", ml?.away, p.away_win_probability, "NHL uncalibrated baseline + live sportsbook");
      add(game, home + " ML", ml?.home, p.home_win_probability, "NHL uncalibrated baseline + live sportsbook");
      const spread = full.spread ?? {};
      const awayMean = num(game.away_goals), homeMean = num(game.home_goals);
      if (awayMean !== null && homeMean !== null) {
        const total = full.total ?? {};
        const line = num(total.line);
        if (line !== null && line % 1 !== 0) {
          const over = nhlProbabilities(awayMean, homeMean, line, "total");
          add(game, "Over " + line, total.over_odds, over, "NHL independent-Poisson baseline (uncalibrated)", "total");
          add(game, "Under " + line, total.under_odds, over === null ? null : 1 - over, "NHL independent-Poisson baseline (uncalibrated)", "total");
        }
        for (const side of ["away", "home"] as const) {
          const spreadLine = num(spread[side + "_line"]);
          if (spreadLine === null || spreadLine % 1 === 0) continue;
          const probability = nhlProbabilities(awayMean, homeMean, spreadLine, side === "home" ? "home_spread" : "away_spread");
          add(game, (side === "home" ? home : away) + " " + fmtSpread(spreadLine) + " puck line", spread[side + "_odds"], probability, "NHL independent-Poisson baseline (uncalibrated)", "spread");
        }
      }
    } else if (sport === "nfl") {
      const ml = market.moneyline ?? {};
      const p = game.win_probability ?? {};
      add(game, away + " ML", ml.away, p.away ?? game.away_win_probability, "NFL model + sportsbook");
      add(game, home + " ML", ml.home, p.home ?? game.home_win_probability, "NFL model + sportsbook");
      const spread = market.spread ?? {};
      const homeMargin = num(game.expected_margin) ?? num(game.projected_margin) ??
        (num(game.projected_score?.home) !== null && num(game.projected_score?.away) !== null ? game.projected_score.home - game.projected_score.away : null);
      add(game, home + " " + fmtSpread(spread.home) + " spread", spread.home_price, modeledCover(homeMargin, spread.home, game.margin_sd), "NFL model margin distribution", "spread");
      add(game, away + " " + fmtSpread(spread.away) + " spread", spread.away_price, modeledCover(homeMargin === null ? null : -homeMargin, spread.away, game.margin_sd), "NFL model margin distribution", "spread");
      const total = num(market.game_total);
      const over = modeledOver(game.projected_total, total, game.total_sd);
      add(game, "Over " + total, market.game_total_prices?.over, over, "NFL model total distribution", "total");
      add(game, "Under " + total, market.game_total_prices?.under, over === null ? null : 1 - over, "NFL model total distribution", "total");
      // NFL outputs contain projected margins/totals but no distribution SD.
      if (num(game.margin_sd) === null && homeMargin !== null) {
        add(game, home + " " + fmtSpread(spread.home) + " spread", spread.home_price, modeledCover(homeMargin, spread.home, 13.5), "NFL projection + approximate 13.5-point margin SD", "spread");
        add(game, away + " " + fmtSpread(spread.away) + " spread", spread.away_price, modeledCover(-homeMargin, spread.away, 13.5), "NFL projection + approximate 13.5-point margin SD", "spread");
      }
      if (num(game.total_sd) === null) {
        const approximateOver = modeledOver(game.projected_total, total, 14);
        add(game, "Over " + total, market.game_total_prices?.over, approximateOver, "NFL projection + approximate 14-point total SD", "total");
        add(game, "Under " + total, market.game_total_prices?.under, approximateOver === null ? null : 1 - approximateOver, "NFL projection + approximate 14-point total SD", "total");
      }
    }
  }
  // Player props require both a real sportsbook price and a model distribution
  // (explicit over/under probability or modeled mean plus modeled SD).
  if (isBasketball(sport)) {
    // Provider sometimes supplies an alternate 0.5 made-three line with a
    // one-sided or mismatched price even when a normal 2.5+ line exists.
    // Require a two-sided quote, and never prefer that suspect alternate.
    for (const prop of propMarkets) {
      const quotedOver = num(prop.over_odds);
      const quotedUnder = num(prop.under_odds);
      if (quotedOver === null || quotedUnder === null ||
          Math.abs(quotedOver) < 100 || Math.abs(quotedUnder) < 100) continue;
      // Reported unavailable sportsbook listing: do not publish this player
      // until the upstream market feed verifies active bettable status.
      if (injuryKey(prop.player_name) === injuryKey("Trey Lyles")) continue;
      // Quarantine ambiguous 0.5 3PM prices regardless of whether a
      // second market for that player happens to be present in this slate.
      if (String(prop.prop_type) === "fg3m" && num(prop.line) === 0.5) continue;
      const game = projections.find(g => key(g) === String(prop.game_id));
      if (!game) continue;
      const players = [...(game.player_projections?.away ?? []), ...(game.player_projections?.home ?? [])];
      const player = players.find((p: any) => String(p.player_name).toLowerCase() === String(prop.player_name).toLowerCase());
      // Conservative projected-starter proxy until confirmed lineups are
      // supplied by the pipeline: top five projected minutes on each team.
      // Do not infer starter status from an existing sportsbook quote.
      const projectedRotation = (game.player_projections?.away ?? []).some((p: any) => p === player)
        ? (game.player_projections?.away ?? [])
        : (game.player_projections?.home ?? []);
      const topFive = [...projectedRotation]
        .filter((p: any) => num(p.projection?.min) !== null)
        .sort((a: any, b: any) => (num(b.projection?.min) ?? 0) - (num(a.projection?.min) ?? 0))
        .slice(0, 5);
      if (!topFive.includes(player)) continue;
      if (!player) continue;
      const status = injuries.get(injuryKey(player.team) + ":" + injuryKey(player.player_name));
      // Exclude injured or uncertain players rather than making up minutes or
      // an unvalidated numerical injury adjustment.
      if (status && (isUnavailable(status) || isUncertain(status))) continue;
      const metric = String(prop.prop_type ?? "");
      const projection = player.projection ?? {};
      const line = num(prop.line);
      const mean = num(projection[metric]);
      // Do not treat a zero-minute or inactive player's baseline as a
      // confident under. A valid active-minute projection is required.
      const projectedMinutes = num(projection.min);
      if (projectedMinutes === null || projectedMinutes < (sport === "wnba" ? 24 : 28) || mean === null || mean <= 0) continue;
      // A guessed variance is not a calibrated betting probability.
      const sd = num(projection[metric + "_sd"]) ?? num(player.distribution?.[metric]?.sd);
      const explicitOver = normalizeProbability(player.probabilities?.[metric]?.over);
      if (explicitOver === null && (sd === null || sd <= 0)) continue;
      const over = explicitOver ?? modeledOver(mean, line, sd);
      if (line === null || over === null) continue;
      // Near-certainty from an approximate variance is a warning sign,
      // not evidence of a 99–100% hit rate. Suppress these estimates.
      if (over < 0.05 || over > 0.95) continue;
      add(game, prop.player_name + " Over " + line + " " + metric.toUpperCase(), prop.over_odds, over, displaySport(sport)+" model player distribution + sportsbook", "player_prop");
      add(game, prop.player_name + " Under " + line + " " + metric.toUpperCase(), prop.under_odds, 1 - over, sport.toUpperCase()+" player model distribution + sportsbook", "player_prop");
    }
  }
  if (sport === "nhl") {
    const normalizeName=(v:unknown)=>String(v??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");
    const best=new Map<string,{game:any;player:any;odds:number;book:string}>();
    for(const quote of propMarkets){
      const odds=num(quote.yes_odds);
      if(quote.prop_type!=="anytime_goal"||quote.line!==0.5||odds===null||!Number.isInteger(odds)||Math.abs(odds)<100||Math.abs(odds)>100000||!quote.bookmaker)continue;
      const game=projections.find(g=>key(g)&&key(g)===key(quote));
      const graph=nflPlayers.find(g=>key(g)===key(quote));
      if(!game||!graph||!Array.isArray(graph.players)||!gameDate(game))continue;
      const name=normalizeName(quote.player_name);
      const sides=[game.away_team??game.away,game.home_team??game.home].map(injuryKey);
      const matches=graph.players.filter((p:any)=>normalizeName(p.name)===name&&sides.includes(injuryKey(p.team)));
      if(!name||matches.length!==1)continue;
      const player=matches[0],prob=normalizeProbability(player.goal_probability);
      if(prob===null||!(num(player.games)!>=3))continue;
      const blocked=injuryRows.some(r=>injuryKey(r.team)===injuryKey(player.team)&&normalizeName(r.player_name??r.player??r.name)===name&&(isUnavailable(injuryStatus(r))||isUncertain(injuryStatus(r))));
      if(blocked)continue;
      const id=key(game)+":"+name;
      if(!best.has(id)||odds>best.get(id)!.odds)best.set(id,{game,player,odds,book:String(quote.bookmaker)});
    }
    for(const {game,player,odds,book} of best.values())add(game,player.name+" · Anytime Goal",odds,player.goal_probability,book+" + NHL goal model baseline","anytime_goal");
  }
  if (sport === "nhl") {
    // Only verified two-sided sportsbook shots-on-goal quotes qualify.
    // Recent player shots per game are a transparent, uncalibrated Poisson baseline.
    for (const prop of propMarkets) {
      if (prop.prop_type !== "shots_on_goal" || num(prop.over_odds) === null ||
          num(prop.under_odds) === null) continue;
      const game = projections.find(g => key(g) === String(prop.game_id));
      const graph = nflPlayers.find(g => key(g) === String(prop.game_id));
      if (!game || !graph) continue;
      const candidates = Array.isArray(graph.players) ? graph.players : [];
      const player = candidates.find((p: any) => injuryKey(p.name) === injuryKey(prop.player_name) ||
        (String(p.name ?? "").includes(".") &&
         injuryKey(p.name).split(" ").slice(-1)[0] === injuryKey(prop.player_name).split(" ").slice(-1)[0] &&
         injuryKey(p.name).charAt(0) === injuryKey(prop.player_name).charAt(0) &&
         candidates.filter((q: any) => injuryKey(q.name).split(" ").slice(-1)[0] === injuryKey(p.name).split(" ").slice(-1)[0]).length === 1));
      if (!player || num(player.games) === null || player.games < 3) continue;
      const status = injuries.get(injuryKey(player.team) + ":" + injuryKey(prop.player_name));
      if (status && (isUnavailable(status) || isUncertain(status))) continue;
      const mean = num(player.shots_per_game), line = num(prop.line);
      if (mean === null || mean <= 0 || line === null || line % 1 !== 0.5) continue;
      // For a half-goal line, P(Over n+0.5) = P(X >= n+1).
      const maxUnder = Math.floor(line);
      let mass = Math.exp(-mean), under = mass;
      for (let n = 1; n <= maxUnder; n++) {
        mass *= mean / n;
        under += mass;
      }
      const over = Math.max(0, Math.min(1, 1 - under));
      if (over <= 0 || over >= 1) continue;
      add(game, prop.player_name + " Over " + line + " SHOTS ON GOAL",
        prop.over_odds, over, "NHL recent shots Poisson baseline (uncalibrated) + sportsbook", "player_prop");
      add(game, prop.player_name + " Under " + line + " SHOTS ON GOAL",
        prop.under_odds, 1 - over, "NHL recent shots Poisson baseline (uncalibrated) + sportsbook", "player_prop");
    }
  }
  if (sport === "nfl") {
    // Same-game, two-sided sportsbook quotes paired with the independent
    // projected mean and real historical sample dispersion.
    const statPaths: Record<string, string[]> = {
      passing_yards: ["passing", "yards"], passing_touchdowns: ["passing", "touchdowns"],
      passing_attempts: ["passing", "attempts"], passing_completions: ["passing", "completions"],
      interceptions: ["passing", "interceptions"], rushing_yards: ["rushing", "yards"],
      rushing_attempts: ["rushing", "carries"], receiving_yards: ["receiving", "yards"],
      receptions: ["receiving", "receptions"], receiving_targets: ["receiving", "targets"],
      longest_reception: ["receiving", "longest"], longest_rush: ["rushing", "longest"],
    };
    const team=(v:unknown)=>{const k=injuryKey(v);return ({la:"lar",jac:"jax",wsh:"was",oak:"lv",sd:"lac",stl:"lar"} as Record<string,string>)[k]??k;};
    const validPrice=(v:unknown):v is number=>typeof v==="number"&&Number.isInteger(v)&&Math.abs(v)>=100&&Math.abs(v)<=100000;
    const best = new Map<string,{game:any;pick:string;odds:number;p:number}>();
    for (const prop of propMarkets) {
      const metric=String(prop.prop_type??""),path=statPaths[metric];
      if(!path||!prop.sportsbook||!validPrice(prop.over_odds)||!validPrice(prop.under_odds))continue;
      const game=projections.find(g=>key(g)&&key(g)===key(prop));
      if(!game||!gameDate(game)||(gameDate(prop)&&gameDate(prop)!==gameDate(game)))continue;
      const name=injuryKey(prop.player_name);
      if(!name)continue;
      const sides=[team(game.away_team??game.away),team(game.home_team??game.home)];
      const matches=nflPlayers.filter(p=>key(p)===key(game)&&sides.includes(team(p.team))&&
        (!prop.team||team(prop.team)===team(p.team))&&
        (prop.player_id?String(prop.player_id)===String(p.player_id):injuryKey(p.player_name??p.player??p.name)===name));
      if(matches.length!==1)continue;
      const player=matches[0],playerName=String(player.player_name??player.player??player.name??"");
      if(!playerName)continue;
      const unavailable=(status:string)=>isUnavailable(status)||isUncertain(status);
      const modeledStatus=injuryStatus({status:player.injury_context?.player_injury?.status});
      if(unavailable(modeledStatus)||(num(player.injury_context?.availability_factor)??1)<0.9||
        injuryRows.some(r=>team(r.team)===team(player.team)&&injuryKey(r.player_name??r.player??r.name)===injuryKey(playerName)&&unavailable(injuryStatus(r))))continue;
      const mean=num(player.projection?.[path[0]]?.[path[1]]),line=num(prop.line);
      // Half-unit lines have no push mass. Integer and other alternate
      // settlement rules need a discrete distribution before inclusion.
      if(mean===null||mean<=0||line===null||line<0||line%1!==0.5)continue;
      const distribution=player.distribution?.[metric];
      const sd=num(distribution?.sd);
      if(sd===null||sd<=0||(num(distribution?.games)??0)<5)continue;
      const over=modeledOver(mean,line,sd);
      if(over===null||over<=0.05||over>=0.95)continue;
      for(const [side,odds,p] of [["Over",prop.over_odds,over],["Under",prop.under_odds,1-over]] as const){
        const pick=playerName+" "+side+" "+line+" "+metric.replace(/_/g," ").toUpperCase();
        const id=key(game)+":"+pick;
        if(!best.has(id)||odds>best.get(id)!.odds)best.set(id,{game,pick,odds,p});
      }
    }
    for(const {game,pick,odds,p} of best.values())add(game,pick,odds,p,"NFL projected mean + observed weekly SD (uncalibrated normal baseline) + sportsbook","player_prop");
  }
  // A ticket cannot include both opposing outcomes from the same game.
  return out.sort((a, b) => b.probability - a.probability);
}

export function makeParlays(legs: Leg[], minOdds: number, mixed = false, minLegs = 3, maxLegs = 20, requirePositiveEdge = true, rankByConfidence = false, ticketLimit = 6, distinctGames = false, diversifyPlayers = false): Ticket[] {
  const MIN_LEGS = minLegs;
  const MAX_LEGS = Math.min(maxLegs, 20);
  // Keep one outcome per matchup, and consider as many as 20 distinct games.
  // Beam search avoids the exponential cost of enumerating all combinations.
  // Rank all independently modeled selections by their relative confidence.
  // A fixed 60% leg threshold incorrectly removes the strongest available
  // selections on balanced slates. Keep the sportsbook + model validation
  // performed by buildCandidates; do not invent legs to meet ticket targets.
  // Build from unique legs rather than requiring three different matchups.
  // A single-game slate can still have multiple distinct player markets.
  const playerName = (leg: Leg) => {
    if (leg.marketType !== "player_prop") return "";
    const name = leg.pick.split(/\s+(?:Over|Under)\s+/i)[0].trim().toLowerCase();
    return diversifyPlayers ? injuryKey(name) : name;
  };
  // Keep only the strongest priced line for each player/stat/direction.
  // Alternate lines are distinct sportsbook quotes, not distinct players.
  const bestByProp = new Map<string, Leg>();
  for (const leg of legs) {
    if (leg.marketType !== "player_prop") continue;
    const match = leg.pick.match(/^(.*?)\s+(Over|Under)\s+[-\d.]+\s+(.+)$/i);
    if (!match) continue;
    const identity = [leg.game, match[1].toLowerCase(), match[2].toLowerCase(), match[3].toLowerCase()].join("|");
    const prior = bestByProp.get(identity);
    const score = rankByConfidence ? leg.probability : leg.probability - probabilityFromOdds(leg.odds);
    if (!prior || score > (rankByConfidence ? prior.probability : prior.probability - probabilityFromOdds(prior.odds))) bestByProp.set(identity, leg);
  }
  // A single player/stat market should not occupy several tickets through
  // different alternate thresholds (e.g. Josh Hart 10.5 and 11.5 PA).
  // Select one positively priced side/line with the largest modeled edge.
  const bestMarket = new Map<string, Leg>();
  for (const leg of legs) {
    if (leg.marketType !== "player_prop") continue;
    const match = leg.pick.match(/^(.*?)\s+(Over|Under)\s+[-\d.]+\s+(.+)$/i);
    if (!match) continue;
    const identity = [leg.game, match[1].toLowerCase(), match[3].toLowerCase()].join("|");
    const previous = bestMarket.get(identity);
    if (!previous || (rankByConfidence ? leg.probability : leg.probability - probabilityFromOdds(leg.odds)) >
      (rankByConfidence ? previous.probability : previous.probability - probabilityFromOdds(previous.odds))) bestMarket.set(identity, leg);
  }
  const rankedCandidates = legs.filter(leg => {
    if (leg.marketType !== "player_prop") return true;
    const match = leg.pick.match(/^(.*?)\s+(Over|Under)\s+[-\d.]+\s+(.+)$/i);
    if (!match) return true;
    return bestByProp.get([leg.game, match[1].toLowerCase(), match[2].toLowerCase(), match[3].toLowerCase()].join("|")) === leg &&
      bestMarket.get([leg.game, match[1].toLowerCase(), match[3].toLowerCase()].join("|")) === leg;
  }).filter(leg => !requirePositiveEdge || leg.probability > probabilityFromOdds(leg.odds))
    .sort((a, b) => rankByConfidence ? b.probability - a.probability : (b.probability - probabilityFromOdds(b.odds)) - (a.probability - probabilityFromOdds(a.odds)));
  // Mixed tickets must retain every available market family before beam
  // pruning. Otherwise 36 player props can crowd out all team markets.
  const limit = minOdds >= 10000 ? 80 : ticketLimit === 9 ? 72 : 36;
  // For NBA player props, every eligible player gets a chance in the
  // search before alternate stat markets from the same player fill the pool.
  const balancedCandidates = () => {
    const byPlayer = new Map<string, Leg[]>();
    for (const leg of rankedCandidates) {
      const id = playerName(leg) || leg.id;
      const group = byPlayer.get(id) ?? [];
      group.push(leg);
      byPlayer.set(id, group);
    }
    const out: Leg[] = [];
    const groups = [...byPlayer.values()];
    for (let round = 0; out.length < limit; round++) {
      let added = false;
      for (const group of groups) {
        if (!group[round]) continue;
        out.push(group[round]);
        added = true;
        if (out.length === limit) break;
      }
      if (!added) break;
    }
    return out;
  };
  const candidates = mixed
    ? ((distinctGames ? ["moneyline","spread","total","ko","submission","decision","distance","round"] : ["moneyline","spread","total","player_prop"]) as MarketType[])
        .flatMap(type => rankedCandidates.filter(leg => leg.marketType === type).slice(0, ticketLimit === 9 ? 24 : 12))
    : diversifyPlayers ? balancedCandidates() : rankedCandidates.slice(0, limit);
  if (candidates.length < MIN_LEGS) return [];
  // The model's raw probability is not a calibration guarantee. Prevent
  // a single direction from monopolizing the candidate beam when both
  // directions have independently positive-priced edges.
  const propDirection = (leg: Leg): "over" | "under" | null => {
    if (leg.marketType !== "player_prop") return null;
    const match = leg.pick.match(/\s+(Over|Under)\s+[-\d.]+\s+/i);
    return match ? (match[1].toLowerCase() as "over" | "under") : null;
  };
  type State = { legs: Leg[]; decimal: number; probability: number };
  const beams: State[][] = Array.from({ length: MAX_LEGS + 1 }, () => []);
  beams[0] = [{ legs: [], decimal: 1, probability: 1 }];
  const results: Ticket[] = [];
  const seen = new Set<string>();
  const BEAM_WIDTH = ticketLimit === 9 ? 96 : mixed ? 64 : 48;
  for (const leg of candidates) {
    for (let count = MAX_LEGS - 1; count >= 0; count--) {
      if (!beams[count].length) continue;
      const expanded: State[] = [];
      for (const state of beams[count]) {
        // One selection per player, and no opposing game-market outcomes.
        if (state.legs.some(existing => existing.id === leg.id ||
          (distinctGames && existing.game === leg.game) ||
          (leg.marketType === "player_prop" && existing.marketType === "player_prop" &&
            existing.game === leg.game && playerName(existing) === playerName(leg)) ||
          (leg.marketType !== "player_prop" && existing.game === leg.game &&
            existing.marketType === leg.marketType))) continue;
        // Hard limit: at most one Under leg on every player-prop ticket.
        // This applies to parlays and lottos, including mixed-category tickets.
        if (propDirection(leg) === "under" &&
            state.legs.some(existing => propDirection(existing) === "under")) continue;
        const next: State = {
          legs: [...state.legs, leg],
          decimal: state.decimal * americanToDecimal(leg.odds),
          probability: state.probability * leg.probability,
        };
        expanded.push(next);
        if (next.legs.length >= MIN_LEGS && next.legs.length <= MAX_LEGS) {
          const odds = decimalToAmerican(next.decimal);
          if (odds >= minOdds && (!mixed || new Set(next.legs.map(l => l.marketType)).size >= 2)) {
            const signature = next.legs.map(x => x.id).sort().join("|");
            if (!seen.has(signature)) {
              seen.add(signature);
              results.push({ legs: next.legs, odds, probability: next.probability });
            }
          }
        }
      }
      const combined = [...beams[count + 1], ...expanded];
      const byConfidence = [...combined].sort((a, b) => b.probability - a.probability);
      const byPrice = [...combined].sort((a, b) => b.decimal - a.decimal);
      const retained = new Map<string, State>();
      for (const ranking of [byConfidence, byPrice]) {
        for (const state of ranking.slice(0, BEAM_WIDTH)) {
          const signature = state.legs.map(x => x.id).sort().join("|");
          retained.set(signature, state);
        }
      }
      const scored = [...retained.values()]
        .sort((a, b) => b.probability * Math.sqrt(b.decimal) - a.probability * Math.sqrt(a.decimal));
      if (mixed) {
        // Preserve market-diverse states so qualifying combos survive pruning.
        const diverse = scored.filter(state => new Set(state.legs.map(l => l.marketType)).size >= 2);
        const single = scored.filter(state => new Set(state.legs.map(l => l.marketType)).size < 2);
        beams[count + 1] = [...diverse.slice(0, Math.floor(BEAM_WIDTH * 0.75)),
          ...single.slice(0, Math.ceil(BEAM_WIDTH * 0.25))].slice(0, BEAM_WIDTH);
      } else if (diversifyPlayers) {
        // Retain different player combinations instead of letting multiple
        // stat variations of one lineup consume the entire search beam.
        const lineupCounts = new Map<string, number>();
        beams[count + 1] = scored.filter(state => {
          const signature = state.legs.map(l => playerName(l) || l.id).sort().join("|");
          const uses = lineupCounts.get(signature) ?? 0;
          if (uses >= 2) return false;
          lineupCounts.set(signature, uses + 1);
          return true;
        }).slice(0, BEAM_WIDTH);
      } else {
        beams[count + 1] = scored.slice(0, BEAM_WIDTH);
      }
    }
  }
  // Rank by confidence, but avoid publishing six near-identical tickets.
  // A different prop for the same player still counts as the same player.
  // Direction limits apply only when both directions have positive edge.
  const ranked = results.sort((a, b) => b.probability - a.probability);
  if (!ranked.length) return [];
  const playerKey = (leg: Leg) => {
    const name = leg.pick.split(/\s+(?:Over|Under)\s+/i)[0]
      .replace(/\s*·\s*(?:First Basket|First Goal|Anytime Goal).*$/i, "")
      .trim().toLowerCase();
    return leg.marketType === "player_prop" ? (diversifyPlayers ? injuryKey(name) : name) : leg.id.toLowerCase();
  };
  const keys = (t: Ticket) => new Set(t.legs.map(playerKey));
  const people = (t: Ticket) => new Set(t.legs.filter(l => l.marketType === "player_prop").map(playerKey));
  const similarity = (a: Ticket, b: Ticket) => {
    const ka = keys(a), kb = keys(b);
    const common = [...ka].filter(k => kb.has(k)).length;
    return common / Math.min(ka.size, kb.size);
  };
  const selected: Ticket[] = [];
  const usedPlayers = new Map<string, number>();
  const usedPeople = new Map<string, number>();
  // Greedily select strong tickets while penalizing repeated players and
  // overlapping legs. Only relax diversity when the candidate pool demands it.
  const choose = (maxOverlap: number, maxPlayerUses: number, confidenceFloor: number) => {
    while (selected.length < ticketLimit) {
      let best: Ticket | undefined;
      let bestScore = -Infinity;
      for (const t of ranked) {
        if (selected.includes(t) || t.probability < ranked[0].probability * confidenceFloor) continue;
        // Do not present alternate lines of the same player/stat/direction
        // as different opportunities across the six published tickets.
        const propSignature = (leg: Leg) => {
          const match = leg.pick.match(/^(.*?)\s+(Over|Under)\s+[-\d.]+\s+(.+)$/i);
          return leg.marketType === "player_prop" && match
            ? [leg.game, match[1].toLowerCase(), match[2].toLowerCase(), match[3].toLowerCase()].join("|")
            : leg.id;
        };
        if (selected.some(existing => existing.legs.some(a => t.legs.some(b =>
          propSignature(a) === propSignature(b) && a.id !== b.id)))) continue;
        if (selected.some(existing => similarity(existing, t) > maxOverlap)) continue;
        const playerNames = [...keys(t)];
        if (playerNames.some(name => (usedPlayers.get(name) ?? 0) >= maxPlayerUses)) continue;
        const repeats = playerNames.reduce((sum, name) => sum + (usedPlayers.get(name) ?? 0), 0);
        const peopleRepeats = [...people(t)].reduce((sum, name) => sum + (usedPeople.get(name) ?? 0), 0);
        const score = Math.log(Math.max(t.probability, 1e-12)) - 0.22 * repeats -
          (ticketLimit === 9 ? 0.5 : 0) * peopleRepeats;
        if (score > bestScore) { best = t; bestScore = score; }
      }
      if (!best) break;
      selected.push(best);
      for (const name of keys(best)) usedPlayers.set(name, (usedPlayers.get(name) ?? 0) + 1);
      for (const name of people(best)) usedPeople.set(name, (usedPeople.get(name) ?? 0) + 1);
    }
  };
  if (diversifyPlayers) {
    // Keep exposure to any one player at two tickets on deep slates.
    // Smaller player pools may use a third appearance, never five or nine.
    const eligiblePeople = new Set(ranked.flatMap(t => [...people(t)])).size;
    const shortest = ranked.reduce((n,t)=>Math.min(n,t.legs.length),MAX_LEGS);
    const cap = eligiblePeople >= Math.ceil(ticketLimit * shortest / 2) ? 2 : 3;
    choose(0.34, 2, 0.65);
    choose(0.5, 2, 0.55);
    choose(0.67, 2, 0.4);
    choose(0.67, cap, 0.25);
  } else {
    choose(0.34, 2, 0.65);
    choose(0.5, 3, 0.55);
    choose(0.67, 4, 0.4);
    if (ticketLimit === 9) choose(0.8, 5, 0.25);
  }
  // Never fill remaining slots with near-identical tickets merely to reach six.
  return selected.sort((a, b) => b.probability - a.probability);
}


export function makeStraights(eligibleLegs:Leg[],categoryTab:PickTab,sport:Sport):Ticket[]{
    // Never recommend opposite outcomes from the same game/market, or
    // multiple contradictory props on the same player.
    // Require the model's probability to exceed the sportsbook break-even
    // probability; a high win chance alone is not a favorable wager.
    const expandedCategory = categoryTab === "player_prop" || categoryTab === "combos";
    const scorerCategory = (sport==="nfl"&&categoryTab==="anytime_td")||(sport==="nhl"&&categoryTab==="anytime_goal");
    const ranked = eligibleLegs
      .filter(leg => leg.odds >= -150 && ((expandedCategory && sport !== "ufc") || scorerCategory || sport === "nhl" || leg.probability > probabilityFromOdds(leg.odds)))
      .sort((a, b) => expandedCategory || scorerCategory ? b.probability - a.probability :
        (b.probability - probabilityFromOdds(b.odds)) - (a.probability - probabilityFromOdds(a.odds)) ||
        b.probability - a.probability);
    const selected: Leg[] = [];
    const playerName = (leg: Leg) =>
      leg.pick.split(/\s+(?:Over|Under)\s+/i)[0].trim().toLowerCase();
    const conflicts = (a: Leg, b: Leg) => {
      if((a.marketType==="anytime_td"||a.marketType==="anytime_goal")&&a.marketType===b.marketType)return a.id===b.id;
      if (a.marketType === "player_prop" && b.marketType === "player_prop") {
        return a.game === b.game && playerName(a) === playerName(b);
      }
      return a.game === b.game && a.marketType === b.marketType;
    };
    const choose = (options: Leg[]) => {
      for (const leg of options) {
        if (selected.length >= (expandedCategory && sport !== "ufc" ? 9 : 6)) break;
        if (selected.some(existing => conflicts(existing, leg))) continue;
        if (expandedCategory && leg.marketType === "player_prop" &&
          selected.some(existing => existing.marketType === "player_prop" && playerName(existing) === playerName(leg))) continue;
        selected.push(leg);
      }
    };
    if (categoryTab === "combos") {
      // Represent available market families without inserting negative-edge
      // bets or opposing outcomes merely to fill six cards.
      const families: MarketType[] = sport === "ufc" ? ["moneyline","spread","total","ko","submission","decision","distance","round"] : ["moneyline","spread","total","player_prop"];
      for (const family of families) {
        const best = ranked.find(leg => leg.marketType === family);
        if (best) choose([best]);
      }
    }
    choose(ranked);
    return selected.map(leg => ticket([leg]));
}

export function makeBasketLegs(basketGames:any[],basketPrices:any[]):Leg[]{
    const normalizeName = (v: unknown) => String(v ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g, "");
    const results: Leg[] = [];
    for (const game of basketGames) {
      if (game.status === "unavailable" || !Array.isArray(game.players)) continue;
      const matchupName = String(game.away_team) + " @ " + String(game.home_team);
      for (const player of game.players) {
        const probability = normalizeProbability(player.probability);
        if (probability === null || !game.game_id || !player.player_name) continue;
        const prices = basketPrices.filter(row =>
          String(row.game_id) === String(game.game_id) &&
          normalizeName(row.player_name) === normalizeName(player.player_name) &&
          row.market_type === "first_made_field_goal" && Boolean(row.sportsbook) &&
          num(row.odds) !== null && Number.isInteger(row.odds) && Math.abs(num(row.odds)!) >= 100 && Math.abs(num(row.odds)!) <= 100000
        );
        // Choose the best actual quoted price across supported books.
        const price = prices.sort((a, b) => (num(b.odds) ?? -Infinity) - (num(a.odds) ?? -Infinity))[0];
        const odds = num(price?.odds);
        if (odds === null || odds === 0 || Math.abs(odds) < 100) continue;
        results.push({ id: String(game.game_id) + ":" + normalizeName(player.player_name), game: matchupName, date: gameDate(game),
          pick: String(player.player_name) + " · First Basket", odds, probability,
          source: String(price.sportsbook) + " first-basket odds + Alpha Wagerz model", marketType: "player_prop" });
      }
    }
    return results.sort((a, b) => b.probability - a.probability);
}

export function selectTickets(sport:Sport,legs:Leg[],basketLegs:Leg[],slateGameCount:number,mainTab:MainTab,categoryTab:PickTab):Ticket[]{
  if(categoryTab==="first_basket")return mainTab==="straight"?basketLegs.filter(leg=>leg.odds>=-150).slice(0,6).map(leg=>ticket([leg])):makeParlays(basketLegs,mainTab==="lotto"?10000:500,false,2,4,false,true,6,true);
  const eligibleLegs=categoryTab==="combos"?legs.filter(leg=>leg.marketType!=="anytime_td"&&leg.marketType!=="anytime_goal"):legs.filter(leg=>leg.marketType===categoryTab);
  if(mainTab==="straight")return makeStraights(eligibleLegs,categoryTab,sport);
  const expanded=categoryTab==="player_prop"||categoryTab==="combos";
  if((sport==="nfl"&&categoryTab==="anytime_td")||(sport==="nhl"&&categoryTab==="anytime_goal"))return makeParlays(eligibleLegs,mainTab==="lotto"?10000:500,false,3,20,false,true,6,true);
  const small=!isCollege(sport)&&sport!=="ufc"&&mainTab==="parlay"&&slateGameCount>0&&slateGameCount<=4&&["moneyline","spread","total"].includes(categoryTab);
  const nbaLotto=isBasketball(sport)&&mainTab==="lotto"&&["spread","total"].includes(categoryTab);
  return makeParlays(eligibleLegs,mainTab==="lotto"?10000:small?-100000:500,categoryTab==="combos",small?Math.min(3,slateGameCount):3,20,sport==="ufc"||(!small&&!expanded&&!nbaLotto&&sport!=="nhl"),small||expanded||nbaLotto,sport==="ufc"?6:expanded?9:6,sport==="ufc"||categoryTab==="anytime_td",sport==="nba"&&categoryTab==="player_prop");
}
