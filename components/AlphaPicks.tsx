"use client";

import { useEffect, useMemo, useState } from "react";
import GamblyButton from "@/components/GamblyButton";

type Sport = "mlb" | "nfl" | "nba" | "nhl" | "wnba" | "mls" | "ufc" | "ncaa/basketball" | "ncaa/football" | "ncaa/baseball";
const isCollege=(sport:Sport)=>sport==="ncaa/basketball"||sport==="ncaa/football"||sport==="ncaa/baseball";
const displaySport=(sport:Sport)=>sport==="ncaa/basketball"?"NCAA Basketball":sport==="ncaa/football"?"NCAA Football":sport==="ncaa/baseball"?"NCAA Baseball":sport.toUpperCase();
type MarketType = "moneyline" | "spread" | "total" | "player_prop" | "ko" | "submission" | "decision" | "distance" | "round" | "anytime_td";
const isFootball = (sport:Sport) => sport === "nfl" || sport === "ncaa/football";
const isBasketball = (sport:Sport) => sport === "nba" || sport === "wnba";
type PickTab = MarketType | "combos" | "first_basket" | "anytime_goal" | "first_goal" | "home_run";
type MainTab = "parlay" | "straight" | "lotto";
type Leg = { id: string; game: string; date?: string; pick: string; odds: number; probability: number; source: string; marketType: MarketType };
type Ticket = { legs: Leg[]; odds: number; probability: number };
const num = (x: unknown): number | null => typeof x === "number" && Number.isFinite(x) ? x : null;
const normalizeProbability = (x: unknown): number | null => {
  const n = num(x);
  if (n === null) return null;
  const p = n > 1 ? n / 100 : n;
  return p > 0 && p < 1 ? p : null;
};
const americanToDecimal = (odds: number) => odds > 0 ? 1 + odds / 100 : 1 + 100 / Math.abs(odds);
const decimalToAmerican = (decimal: number) => decimal >= 2 ? Math.round((decimal - 1) * 100) : -Math.round(100 / (decimal - 1));
const fmtOdds = (n: number) => n > 0 ? "+" + Math.round(n).toLocaleString("en-US") : String(Math.round(n));
const fmtSpread = (line: unknown) => { const n = num(line); return n === null ? String(line ?? "") : n > 0 ? "+" + n : String(n); };
const percent = (n: number) => (n * 100).toFixed(1) + "%";
const probabilityFromOdds = (odds: number) => 1 / americanToDecimal(odds);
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

const list = (payload: any): any[] => Array.isArray(payload) ? payload : Array.isArray(payload?.games) ? payload.games : [];
const key = (g: any) => String(g?.game_id ?? "");
const gameDate = (g: any): string | undefined => { const d = g?.game_date ?? g?.date ?? g?.slate_date; return typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : undefined; };
const matchup = (g: any) => String(g?.away_team ?? g?.away ?? "?") + " @ " + String(g?.home_team ?? g?.home ?? "?");
const same = (a: any, b: any) => (Boolean(key(a)) && key(a) === key(b)) || matchup(a) === matchup(b);
const ticket = (legs: Leg[]): Ticket => {
  const decimal = legs.reduce((acc, leg) => acc * americanToDecimal(leg.odds), 1);
  return { legs, odds: decimalToAmerican(decimal), probability: legs.reduce((acc, leg) => acc * leg.probability, 1) };
};

type InjuryRow = { player_name?: string; player?: string; name?: string; team?: string; status?: string };
const injuryKey = (value: unknown) => String(value ?? "").toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").replace(/[^a-z0-9]/g, "");
const injuryStatus = (row: InjuryRow) => String(row.status ?? "").toUpperCase().replace(/[^A-Z]/g, "");
const isUnavailable = (status: string) => /^(OUT|IR|INJUREDRESERVE|PUP|NFI|SUSPENDED|DOUBTFUL)$/.test(status);
const isUncertain = (status: string) => /^(QUESTIONABLE|GAMETIMEDECISION|GTD|DAYTODAY)$/.test(status);
// Match a full-game scorer price to the independently modeled player.
function touchdownLegs(sport:Sport,games:any[],prices:any[],players:any[],injuryRows:InjuryRow[]):Leg[]{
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

function buildCandidates(sport: Sport, projections: any[], markets: any[], propMarkets: any[] = [], injuryRows: InjuryRow[] = [], nflPlayers: any[] = []): Leg[] {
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
    // NFL player-prop projections live in a separate file, not inside game projections.
    // Match verified sportsbook prices to independent player means; never infer odds.
    const statPaths: Record<string, string[]> = {
      passing_yards: ["passing", "yards"], passing_touchdowns: ["passing", "touchdowns"],
      passing_attempts: ["passing", "attempts"], passing_completions: ["passing", "completions"],
      interceptions: ["passing", "interceptions"], rushing_yards: ["rushing", "yards"],
      rushing_attempts: ["rushing", "carries"], receiving_yards: ["receiving", "yards"],
      receptions: ["receiving", "receptions"], longest_reception: ["receiving", "longest"],
    };
    const projectionRows = nflPlayers;
    for (const prop of propMarkets) {
      const metric = String(prop.prop_type ?? "");
      const path = statPaths[metric];
      if (!path) continue;
      const game = projections.find(g => key(g) === String(prop.game_id));
      if (!game) continue;
      const player = projectionRows.find((p: any) =>
        key(p) === key(game) &&
        injuryKey(p.player_name ?? p.player ?? p.name) === injuryKey(prop.player_name));
      if (!player) continue;
      const status = injuries.get(injuryKey(player.team) + ":" + injuryKey(prop.player_name));
      if (status && (isUnavailable(status) || isUncertain(status))) continue;
      const mean = num(player.projection?.[path[0]]?.[path[1]]);
      const line = num(prop.line);
      if (mean === null || mean <= 0 || line === null) continue;
      // Approximate dispersion is explicitly labeled, not sportsbook-derived.
      // Require a genuine model distribution, not guessed dispersion.
      const sd = num(player.distribution?.[metric]?.sd);
      if (sd === null || sd <= 0) continue;
      const over = modeledOver(mean, line, sd);
      if (over === null || over <= 0.05 || over >= 0.95) continue;
      if (num(prop.over_odds) !== null && num(prop.under_odds) !== null) {
        add(game, prop.player_name + " Over " + line + " " + metric.replace(/_/g, " ").toUpperCase(),
          prop.over_odds, over, "NFL model player distribution + sportsbook", "player_prop");
        add(game, prop.player_name + " Under " + line + " " + metric.replace(/_/g, " ").toUpperCase(),
          prop.under_odds, 1 - over, "NFL model player distribution + sportsbook", "player_prop");
      }
    }
  }
  // A ticket cannot include both opposing outcomes from the same game.
  return out.sort((a, b) => b.probability - a.probability);
}

function makeParlays(legs: Leg[], minOdds: number, mixed = false, minLegs = 3, maxLegs = 20, requirePositiveEdge = true, rankByConfidence = false, ticketLimit = 6, distinctGames = false): Ticket[] {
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
  const playerName = (leg: Leg) => leg.marketType === "player_prop"
    ? leg.pick.split(/\s+(?:Over|Under)\s+/i)[0].trim().toLowerCase() : "";
  // Keep only the strongest priced line for each player/stat/direction.
  // Alternate lines are distinct sportsbook quotes, not distinct players.
  const bestByProp = new Map<string, Leg>();
  for (const leg of legs) {
    if (leg.marketType !== "player_prop") continue;
    const match = leg.pick.match(/^(.*?)\\s+(Over|Under)\\s+[-\\d.]+\\s+(.+)$/i);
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
    const match = leg.pick.match(/^(.*?)\\s+(Over|Under)\\s+[-\\d.]+\\s+(.+)$/i);
    if (!match) continue;
    const identity = [leg.game, match[1].toLowerCase(), match[3].toLowerCase()].join("|");
    const previous = bestMarket.get(identity);
    if (!previous || (rankByConfidence ? leg.probability : leg.probability - probabilityFromOdds(leg.odds)) >
      (rankByConfidence ? previous.probability : previous.probability - probabilityFromOdds(previous.odds))) bestMarket.set(identity, leg);
  }
  const rankedCandidates = legs.filter(leg => {
    if (leg.marketType !== "player_prop") return true;
    const match = leg.pick.match(/^(.*?)\\s+(Over|Under)\\s+[-\\d.]+\\s+(.+)$/i);
    if (!match) return true;
    return bestByProp.get([leg.game, match[1].toLowerCase(), match[2].toLowerCase(), match[3].toLowerCase()].join("|")) === leg &&
      bestMarket.get([leg.game, match[1].toLowerCase(), match[3].toLowerCase()].join("|")) === leg;
  }).filter(leg => !requirePositiveEdge || leg.probability > probabilityFromOdds(leg.odds))
    .sort((a, b) => rankByConfidence ? b.probability - a.probability : (b.probability - probabilityFromOdds(b.odds)) - (a.probability - probabilityFromOdds(a.odds)));
  // Mixed tickets must retain every available market family before beam
  // pruning. Otherwise 36 player props can crowd out all team markets.
  const candidates = mixed
    ? ((distinctGames ? ["moneyline","spread","total","ko","submission","decision","distance","round"] : ["moneyline","spread","total","player_prop"]) as MarketType[])
        .flatMap(type => rankedCandidates.filter(leg => leg.marketType === type).slice(0, ticketLimit === 9 ? 24 : 12))
    : rankedCandidates.slice(0, minOdds >= 10000 ? 80 : ticketLimit === 9 ? 72 : 36);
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
    const name = leg.pick.split(/\\s+(?:Over|Under)\\s+/i)[0]
      .replace(/\\s*·\\s*(?:First Basket|First Goal|Anytime Goal).*$/i, "")
      .trim().toLowerCase();
    return leg.marketType === "player_prop" ? name : leg.id.toLowerCase();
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
          const match = leg.pick.match(/^(.*?)\\s+(Over|Under)\\s+[-\\d.]+\\s+(.+)$/i);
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
  choose(0.34, 2, 0.65);
  choose(0.5, 3, 0.55);
  choose(0.67, 4, 0.4);
  if (ticketLimit === 9) choose(0.8, 5, 0.25);
  // Never fill remaining slots with near-identical tickets merely to reach six.
  return selected.sort((a, b) => b.probability - a.probability);
}

export function PickCard({ ticket: t, index, category, sport, showGambly = true }: { ticket: Ticket; index: number; category: "parlay" | "straight" | "lotto"; sport: Sport; showGambly?: boolean }) {
  // Multiplying leg probabilities and decimal odds is not a valid joint
  // model or confirmed sportsbook quote for a same-game parlay.
  const hasSameGameLegs = new Set(t.legs.map(leg => leg.game)).size < t.legs.length;
  const tdTicket=t.legs.some(l=>l.marketType==="anytime_td");
  const accent = category === "lotto" ? "text-fuchsia-200 border-fuchsia-400/25 bg-fuchsia-400/10" : category === "straight" ? "text-emerald-200 border-emerald-400/25 bg-emerald-400/10" : "text-cyan-200 border-cyan-400/25 bg-cyan-400/10";
  return <article className="group relative flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#121d30] via-[#0c1525] to-[#0a1020] shadow-[0_12px_35px_rgba(0,0,0,0.18)] transition duration-200 hover:-translate-y-0.5 hover:border-cyan-300/25 hover:shadow-[0_18px_45px_rgba(0,0,0,0.3)]">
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
      {t.legs.map((leg, i) => <div key={leg.id} className={"flex items-start gap-3 py-3 " + (i ? "border-t border-white/[0.07]" : "")}>
        <span className={"mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-[11px] font-black " + accent}>{String(i + 1).padStart(2, "0")}</span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">{leg.game}</p>
          <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <p className="text-[15px] font-extrabold leading-snug text-white">{leg.pick}</p>
            <span className="text-sm font-black tabular-nums text-cyan-200">{fmtOdds(leg.odds)}</span>
          </div>
          <p className="mt-1 text-xs text-slate-400">Model estimate <span className="font-bold tabular-nums text-slate-200">{percent(leg.probability)}</span></p>
        </div>
      </div>)}
    </div>
    <div className="mt-auto flex items-center justify-between gap-3 border-t border-white/10 bg-white/[0.025] px-5 py-4">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{hasSameGameLegs ? "Joint Estimate Unavailable" : t.legs.length === 1 ? "Modeled Probability" : "Combined Model Estimate"}</p>
        <p className="mt-1 text-xl font-black tabular-nums text-white">{hasSameGameLegs ? "—" : percent(t.probability)}</p>
      </div>
      <span className={"rounded-full border px-3 py-1 text-[10px] font-black uppercase tracking-wider " + accent}>{category === "lotto" ? "High Risk" : category === "straight" ? "Straight" : "Parlay"}</span>
    </div>
    {showGambly&&!isCollege(sport)&&!tdTicket&&<GamblyButton key={JSON.stringify([sport,t.legs.map(l=>[l.id,l.date,l.pick,l.odds])])} sport={sport} legs={t.legs} />}
  </article>;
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
      if (next) path = path.replace(`/data/${sport}/`, `/data/${sport}/next/`);
      const res = await fetch(path, { cache: "no-store" });
      if (!res.ok) { if (path.includes("player_prop") || path.includes("first_basket") || path.includes("injuries") || path.includes("touchdown_projections")) return {}; throw new Error("Missing " + path); }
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
        try { const res = await fetch(`/data/${sport}/${next ? "next/" : ""}slate.json`, {cache:"no-store"}); if (res.ok) slateGames = list(await res.json()); } catch { /* Do not substitute an assumed date. */ }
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
      if (active) { setLegs([]); setSlateGameCount(0); setBasketGames([]); setBasketPrices([]); setStatus("Current slate projection or sportsbook data is unavailable."); }
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [sport, next]);
  const categoryTab = mainTab === "parlay" ? parlayTab : mainTab === "straight" ? straightTab : lottoTab;
  const eligibleLegs = useMemo(() => categoryTab === "combos" ? legs.filter(leg=>leg.marketType!=="anytime_td") : legs.filter(leg => leg.marketType === categoryTab), [legs, categoryTab]);
  const straights = useMemo(() => {
    // Never recommend opposite outcomes from the same game/market, or
    // multiple contradictory props on the same player.
    // Require the model's probability to exceed the sportsbook break-even
    // probability; a high win chance alone is not a favorable wager.
    const expandedCategory = categoryTab === "player_prop" || categoryTab === "combos";
    const ranked = eligibleLegs
      .filter(leg => leg.odds >= -150 && ((expandedCategory && sport !== "ufc") || sport === "nhl" || leg.probability > probabilityFromOdds(leg.odds)))
      .sort((a, b) => expandedCategory ? b.probability - a.probability :
        (b.probability - probabilityFromOdds(b.odds)) - (a.probability - probabilityFromOdds(a.odds)) ||
        b.probability - a.probability);
    const selected: Leg[] = [];
    const playerName = (leg: Leg) =>
      leg.pick.split(/\s+(?:Over|Under)\s+/i)[0].trim().toLowerCase();
    const conflicts = (a: Leg, b: Leg) => {
      if(a.marketType==="anytime_td"&&b.marketType==="anytime_td")return a.id===b.id;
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
  }, [eligibleLegs, categoryTab, sport]);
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
      const tickets = makeParlays(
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
  }, [eligibleLegs, mainTab, categoryTab, sport, searchSignature, smallSlateTeamParlay, slateGameCount, expandedParlayCategory, nbaTeamLotto]);
  const parlays = mainTab === "parlay" && computedTickets.signature === searchSignature
    ? computedTickets.tickets : [];
  const lottos = mainTab === "lotto" && computedTickets.signature === searchSignature
    ? computedTickets.tickets : [];
  // First-basket combinations use 2–4 distinct games. The source has
  // modeled probabilities but NO sportsbook first-basket odds.
  // Show projections only, never invent parlay prices or claim eligibility.
  const basketLegs = useMemo(() => {
    const normalizeName = (v: unknown) => String(v ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
    const results: Leg[] = [];
    for (const game of basketGames) {
      if (game.status === "unavailable" || !Array.isArray(game.players)) continue;
      const matchupName = String(game.away_team) + " @ " + String(game.home_team);
      for (const player of game.players) {
        const probability = normalizeProbability(player.probability);
        if (probability === null) continue;
        const prices = basketPrices.filter(row =>
          String(row.game_id) === String(game.game_id) &&
          normalizeName(row.player_name) === normalizeName(player.player_name) &&
          (!row.market_type || row.market_type === "first_made_field_goal") &&
          num(row.odds) !== null && Math.abs(num(row.odds)!) >= 100
        );
        // Choose the best actual quoted price across supported books.
        const price = prices.sort((a, b) => (num(b.odds) ?? -Infinity) - (num(a.odds) ?? -Infinity))[0];
        const odds = num(price?.odds);
        if (odds === null || odds === 0 || Math.abs(odds) < 100) continue;
        results.push({ id: String(game.game_id) + ":" + String(player.player_id), game: matchupName, date: gameDate(game),
          pick: String(player.player_name) + " · First Basket", odds, probability,
          source: String(price.sportsbook) + " first-basket odds + Alpha Wagerz model", marketType: "player_prop" });
      }
    }
    return results.sort((a, b) => b.probability - a.probability);
  }, [basketGames, basketPrices]);
  const basketTickets = useMemo(() => categoryTab !== "first_basket" ? [] : mainTab === "straight"
    ? basketLegs.filter(leg => leg.odds >= -150).slice(0, 6).map(leg => ticket([leg]))
    : makeParlays(basketLegs, mainTab === "lotto" ? 10000 : 500, false, 2, 4),
    [basketLegs, mainTab, categoryTab]);
  const section = mainTab === "parlay"
    ? { title: "Most Confident Parlays", subtitle: (expandedParlayCategory && sport !== "ufc" ? "Nine" : "Six") + " highest-confidence qualifying tickets per market", tickets: parlays, category: "parlay" as const, threshold: smallSlateTeamParlay ? "No minimum odds · " + Math.min(3, slateGameCount) + "–20 legs" : "+500 minimum · 3–20 legs" }
    : mainTab === "straight"
    ? { title: "Most Confident Straight Bets", subtitle: (expandedParlayCategory && sport !== "ufc" ? "Nine" : "Six") + " highest-confidence qualifying straight bets per market", tickets: straights, category: "straight" as const, threshold: "-150 or better · 1 leg" }
    : { title: "Lotto Parlays", subtitle: (expandedParlayCategory && sport !== "ufc" ? "Nine" : "Six") + " highest-confidence qualifying long shots per market", tickets: lottos, category: "lotto" as const, threshold: "+10,000 minimum · 3–20 legs" };
  const pickTabs: { id: PickTab; label: string }[] = [
    { id: "moneyline", label: "Moneylines" },
    { id: "spread", label: "Spreads" },
    { id: "total", label: sport === "ufc" ? "Total Rounds" : "Over / Unders" },
    ...(sport === "ufc" ? ([{id:"ko",label:"KO/TKO"},{id:"submission",label:"Submission"},{id:"decision",label:"Decision"},{id:"distance",label:"Fight Distance"},{id:"round",label:"Round Betting"}] as {id:PickTab;label:string}[]) : [{id:"player_prop" as const,label:"Player Props"}]),
    { id: "combos", label: "Combos" },
    ...(sport === "wnba" ? [{id:"first_basket" as const,label:"First Basket"}] : []),

    ...(sport === "mlb" || sport === "ncaa/baseball" ? [{ id: "home_run" as const, label: "Home Runs" }] : []),
    ...(sport === "nfl" || sport === "ncaa/football" ? [{ id: "anytime_td" as const, label: "Anytime TD Scorers" }] : []),
  ];
  return <main className="mx-auto max-w-7xl space-y-9 px-3 pb-20 sm:px-5">
    <header className="pt-1 text-center">
      <h1 className="text-4xl font-black tracking-tight sm:text-5xl">
        <span className="bg-gradient-to-r from-cyan-400 via-sky-200 to-fuchsia-400 bg-clip-text text-transparent">{displaySport(sport)}</span>{" "}
        <span className="bg-gradient-to-r from-white via-pink-100 to-pink-400 bg-clip-text text-transparent">Alpha Picks</span>
      </h1>
      <p className="mt-3 text-sm font-semibold text-slate-400">🏆 {next ? "Next Slate" : "Current Slate"} · Model-Ranked Selections</p>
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
          : <p className="rounded-2xl border border-white/10 p-6 text-center text-sm text-slate-400">No first-basket selections meet this category’s price and model criteria on the current slate.</p>) : ["anytime_goal", "first_goal", "home_run"].includes(categoryTab) ? <p className="rounded-2xl border border-white/10 bg-white/[0.035] p-6 text-center text-sm text-slate-400">This scorer market requires matching player-level model probabilities and verified sportsbook odds. No eligible priced selections are currently available. The category will remain empty rather than display invented odds.</p> : section.tickets.length ? <div className="grid items-stretch gap-5 md:grid-cols-2 xl:grid-cols-3">{section.tickets.map((t, i) => <PickCard key={mainTab + categoryTab + i} ticket={t} index={i} category={section.category} sport={sport} />)}</div> :
          <p className="rounded-2xl border border-white/10 bg-white/[0.035] p-6 text-sm text-slate-400">{categoryTab==="anytime_td"&&mainTab!=="straight"?"Anytime TD tickets require at least three distinct games with qualifying priced scorers. ":""}No qualifying {pickTabs.find(tab => tab.id === categoryTab)?.label.toLowerCase()} {mainTab === "parlay" ? "parlay" : mainTab === "straight" ? "straight" : "lotto"} picks are available from verified sportsbook prices and model probabilities for this slate. No picks were fabricated.</p>}
      </section>
    </>}
  </main>;
}
