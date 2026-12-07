"use client";
import { MostConfidentBet, normalOutcomeProbability } from "@/components/projections/MostConfidentBet";
import { noVigMoneyline, nonPushPointLine, validAmerican } from "@/components/ncaa/marketMath";


import { useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { NFLTeamLogo } from "@/components/nfl/NFLTeamLogo";


type NFLTeam = {
  abbr?: string;
  name?: string;
  logo?: string;
};

type NFLGame = {
  game_id?: string | number;
  game?: string;
  away_team?: string;
  home_team?: string;
  away_abbr?: string;
  home_abbr?: string;
  game_datetime?: string;
  game_datetime_utc?: string;
  game_date?: string;
  game_time?: string;
  venue?: string;
};

type ProjectionGame = {
  game_id?: string | number;
  away_team?: string;
  home_team?: string;

  away_projection?: {
    projected_points?: number;
  };

  home_projection?: {
    projected_points?: number;
  };

  projected_score?: {
    away?: number;
    home?: number;
  };

  away_projected_points?: number;
  home_projected_points?: number;
  projected_away_points?: number;
  projected_home_points?: number;

  projected_total?: number;
  margin_sd?: number;
  total_sd?: number;

  expected_margin?: number;
  projected_margin?: number;

  projected_winner?: string;

  projection_confidence?: number;
  confidence?: number;

  win_probability?: {
    away?: number;
    home?: number;
  };

  away_win_probability?: number;
  home_win_probability?: number;
};

type MarketGame = {
  game_id?: string | number;
  event_id?: string | number;
  away_team?: string;
  home_team?: string;

  moneyline?: {
    away?: number;
    home?: number;
    away_implied_probability?: number;
    home_implied_probability?: number;
    away_no_vig_probability?: number;
    home_no_vig_probability?: number;
  };

  spread?: {
    away?: number;
    home?: number;
    away_price?: number;
    home_price?: number;
    raw_spread_line?: number;
  };

  game_total?: number;

  game_total_prices?: {
    over?: number;
    under?: number;
  };

  team_totals?: {
    away?: number;
    home?: number;
    source?: string;
  };

  available_markets?: string[];

  source?: {
    provider?: string;
    sportsbook?: string;
    sportsbook_key?: string;
    last_update?: string;
  };
};

type PickTone = "cyan" | "pink" | "neutral";

const TEAM_ROOT = "/data/ncaa/football";

function getGames<T>(payload: any): T[] {
  if (Array.isArray(payload)) {
    return payload;
  }

  for (const key of ["games", "projections", "data"]) {
    if (Array.isArray(payload?.[key])) {
      return payload[key];
    }
  }

  return [];
}

function num(value: unknown) {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return null;
  }

  const n = Number(value);

  return Number.isFinite(n)
    ? n
    : null;
}

function fmt(value: unknown, digits = 1) {
  const n = num(value);
  return n === null ? "—" : n.toFixed(digits);
}

function signed(value: unknown, digits = 1) {
  const n = num(value);

  if (n === null) {
    return "—";
  }

  return `${n > 0 ? "+" : ""}${n.toFixed(digits)}`;
}

function percent(value: unknown) {
  const n = num(value);

  if (n === null) {
    return "—";
  }

  const normalized = n <= 1 ? n * 100 : n;
  return `${normalized.toFixed(1)}%`;
}

function odds(value: unknown) {
  const n = num(value);

  if (n === null) {
    return "—";
  }

  const rounded = Math.round(n);
  return rounded > 0 ? `+${rounded}` : String(rounded);
}

function normalizeTeam(value?: string) { return String(value || "").trim().toUpperCase(); }

function sameTeam(a?: string, b?: string) {
  return normalizeTeam(a) === normalizeTeam(b);
}

function sameGame(a: { game_id?: string | number; away_team?: string; home_team?: string }, b: { game_id?: string | number; away_team?: string; home_team?: string }) {
  return a.game_id != null && b.game_id != null && String(a.game_id) === String(b.game_id);
}

function formatGameCardTime(game?: NFLGame) {
  if (!game) {
    return "TBD";
  }

  if (game.game_time) {
    const [hourString, minuteString] = game.game_time.split(":");
    const hour = Number(hourString);
    const minute = Number(minuteString);

    if (Number.isFinite(hour) && Number.isFinite(minute)) {
      const period = hour >= 12 ? "PM" : "AM";
      const displayHour = hour % 12 || 12;

      return `${displayHour}:${String(minute).padStart(2, "0")} ${period} CT`;
    }
  }

  const raw = game.game_datetime_utc || game.game_datetime;

  if (!raw) {
    return "TBD";
  }

  const date = new Date(raw);

  if (Number.isNaN(date.getTime())) {
    return "TBD";
  }

  return date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/Chicago",
  }) + " CT";
}

function NFLLogoGlow({
  team,
  teams,
}: {
  team: string;
  teams: NFLTeam[];
}) {
  return (
    <div className="relative flex h-11 w-11 items-center justify-center">
      <div className="absolute inset-0 rounded-xl bg-white/50 blur-xl" />
      <div className="relative z-10 flex h-10 w-10 items-center justify-center rounded-xl border border-white/50 bg-white/45 shadow-[0_0_24px_rgba(255,255,255,0.35)]">
        <NFLTeamLogo team={team} teams={teams} size={28} />
      </div>
    </div>
  );
}

function GameSelector({
  games,
  teams,
  selectedId,
  onSelect,
}: {
  games: NFLGame[];
  teams: NFLTeam[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  return (
    <section className="glass rounded-3xl px-5 py-4">
      <div className="table-scroll mt-2 pb-2">
        <div className="flex min-w-max gap-2">
          {games.map((game, index) => {
            const id = String(
              game.game_id ??
                `${game.away_team}-${game.home_team}-${index}`,
            );

            const active = id === selectedId;
            const away = game.away_abbr || game.away_team || "AWAY";
            const home = game.home_abbr || game.home_team || "HOME";

            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelect(id)}
                className={`min-w-[150px] rounded-xl border bg-slate-950/80 px-3 py-2 transition ${
                  active
                    ? "border-cyan-300/70 bg-cyan-300/15 shadow-[0_0_20px_rgba(35,216,255,0.25)]"
                    : "border-white/10 bg-white/[0.035] hover:border-pink-300/40"
                }`}
              >
                <div className="flex items-center justify-center gap-2">
                  <NFLLogoGlow team={away} teams={teams} />
                  <span className="text-xs font-black text-slate-400">@</span>
                  <NFLLogoGlow team={home} teams={teams} />
                </div>

                <div className="mt-2 text-center text-sm font-black tracking-wide text-white">
                  {formatGameCardTime(game)}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function TeamProjection({
  team,
  teams,
  points,
  winProbability,
  side,
}: {
  team: string;
  teams: NFLTeam[];
  points: unknown;
  winProbability: unknown;
  side: "away" | "home";
}) {
  const home = side === "home";

  return (
    <div
      className={`flex items-center gap-4 ${
        home ? "justify-end text-right" : ""
      }`}
    >
      {!home ? (
        <NFLTeamLogo team={team} teams={teams} size={64} />
      ) : null}

      <div>
        <div className="text-[10px] font-black uppercase tracking-[0.18em] text-slate-500">
          {home ? "Home" : "Away"}
        </div>

        <div className="mt-1 text-xl font-black text-white">{team}</div>

        <div className="mt-1 text-4xl font-black neon-text">
          {fmt(points)}
        </div>

        <div className="mt-1 text-sm font-bold text-slate-400">
          Win {percent(winProbability)}
        </div>
      </div>

      {home ? (
        <NFLTeamLogo team={team} teams={teams} size={64} />
      ) : null}
    </div>
  );
}

function StatCell({
  label,
  value,
  subtext,
}: {
  label: string;
  value: string;
  subtext?: string;
}) {
  return (
    <div className="rounded-xl border border-white/[0.07] bg-black/20 p-3">
      <div className="text-[9px] font-black uppercase tracking-[0.15em] text-slate-500">
        {label}
      </div>
      <div className="mt-1 text-base font-black text-white">{value}</div>
      {subtext ? (
        <div className="mt-1 text-[11px] font-bold text-slate-500">
          {subtext}
        </div>
      ) : null}
    </div>
  );
}

function PickBadge({
  pick,
  tone,
}: {
  pick: string;
  tone: PickTone;
}) {
  const classes =
    tone === "pink"
      ? "border-pink-300/25 bg-pink-300/10 text-pink-200"
      : tone === "cyan"
        ? "border-cyan-300/25 bg-cyan-300/10 text-cyan-200"
        : "border-white/10 bg-white/[0.04] text-slate-300";

  return (
    <div className={`rounded-xl border p-4 text-center ${classes}`}>
      <div className="text-[9px] font-black uppercase tracking-[0.2em] opacity-70">
        Alpha Pick
      </div>
      <div className="mt-1 text-xl font-black">{pick}</div>
    </div>
  );
}

function MarketSection({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="glass rounded-3xl p-5 sm:p-6">
      <div className="mb-5">
        <div className="text-xs font-black uppercase tracking-[0.24em] text-cyan-200/70">
          {eyebrow}
        </div>
        <h2 className="mt-1 text-2xl font-black text-white">{title}</h2>
        <p className="mt-1 text-sm text-slate-400">{description}</p>
      </div>
      {children}
    </section>
  );
}

function GameTotalCard({
  line,
  projection,
  overPrice,
  underPrice,
  sportsbook,
}: {
  line: number | null;
  projection: number | null;
  overPrice: number | null;
  underPrice: number | null;
  sportsbook: string;
}) {
  const difference =
    line !== null && projection !== null ? projection - line : null;

  const pick =
    line === null
      ? "NO LINE"
      : projection === null
        ? "NO PROJECTION"
        : difference === 0
          ? "PASS"
          : difference! > 0
            ? `OVER ${fmt(line)}`
            : `UNDER ${fmt(line)}`;

  const tone: PickTone =
    pick.startsWith("OVER")
      ? "cyan"
      : pick.startsWith("UNDER")
        ? "pink"
        : "neutral";

  return (
    <div className="rounded-2xl border border-violet-300/20 bg-violet-400/[0.045] p-5">
      <div className="grid gap-3 sm:grid-cols-4">
        <StatCell
          label="Sportsbook Line"
          value={line === null ? "—" : fmt(line)}
        />
        <StatCell
          label="Alpha Projection"
          value={projection === null ? "—" : fmt(projection)}
        />
        <StatCell
          label="Difference"
          value={difference === null ? "—" : signed(difference)}
        />
        <StatCell
          label="O / U Odds"
          value={
            overPrice === null && underPrice === null
              ? "—"
              : `O ${odds(overPrice)} / U ${odds(underPrice)}`
          }
        />
      </div>

      <div className="mt-3">
        <PickBadge pick={pick} tone={tone} />
      </div>
    </div>
  );
}

function TeamTotalCard({
  team,
  teams,
  line,
  projection,
  sportsbook,
}: {
  team: string;
  teams: NFLTeam[];
  line: number | null;
  projection: number | null;
  sportsbook: string;
}) {
  const difference =
    line !== null && projection !== null ? projection - line : null;

  const pick =
    line === null
      ? "NO LINE"
      : projection === null
        ? "NO PROJECTION"
        : difference === 0
          ? "PASS"
          : difference! > 0
            ? `OVER ${fmt(line)}`
            : `UNDER ${fmt(line)}`;

  const tone: PickTone =
    pick.startsWith("OVER")
      ? "cyan"
      : pick.startsWith("UNDER")
        ? "pink"
        : "neutral";

  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-5">
      <div className="mb-4 flex items-center gap-3">
        <NFLTeamLogo team={team} teams={teams} size={40} />
        <div>
          <div className="text-[10px] font-black uppercase tracking-[0.17em] text-slate-500">
            Team Total
          </div>
          <div className="text-xl font-black text-white">{team}</div>
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-3">
        <StatCell
          label="Sportsbook Line"
          value={line === null ? "—" : fmt(line)}
        />
        <StatCell
          label="Alpha Projection"
          value={projection === null ? "—" : fmt(projection)}
        />
        <StatCell
          label="Difference"
          value={difference === null ? "—" : signed(difference)}
        />
      </div>

      <div className="mt-3">
        <PickBadge pick={pick} tone={tone} />
      </div>
    </div>
  );
}

function SpreadCard({
  away,
  home,
  teams,
  awaySpread,
  homeSpread,
  awayPrice,
  homePrice,
  awayPoints,
  homePoints,
  sportsbook,
}: {
  away: string;
  home: string;
  teams: NFLTeam[];
  awaySpread: number | null;
  homeSpread: number | null;
  awayPrice: number | null;
  homePrice: number | null;
  awayPoints: number | null;
  homePoints: number | null;
  sportsbook: string;
}) {
  const projectedHomeMargin =
    awayPoints !== null && homePoints !== null
      ? homePoints - awayPoints
      : null;

  const marketHomeMargin =
    awaySpread !== null
      ? awaySpread
      : homeSpread !== null
        ? -homeSpread
        : null;

  const marginEdge =
    projectedHomeMargin !== null && marketHomeMargin !== null
      ? projectedHomeMargin - marketHomeMargin
      : null;

  let pick = "NO LINE";
  let tone: PickTone = "neutral";

  if (
    awaySpread !== null &&
    homeSpread !== null &&
    projectedHomeMargin !== null &&
    marketHomeMargin !== null
  ) {
    if (Math.abs(projectedHomeMargin - marketHomeMargin) < 0.0001) {
      pick = "PASS";
    } else if (projectedHomeMargin > marketHomeMargin) {
      pick = `${home} ${signed(homeSpread)}`;
      tone = "pink";
    } else {
      pick = `${away} ${signed(awaySpread)}`;
      tone = "cyan";
    }
  }

  return (
    <div className="rounded-2xl border border-cyan-300/20 bg-cyan-300/[0.04] p-5">
      <div className="grid min-h-[190px] gap-3 md:grid-cols-2">
        <div className="rounded-xl border border-white/[0.07] bg-black/20 p-4">
          <div className="text-[10px] font-black uppercase tracking-[0.17em] text-slate-500">
            Sportsbook Spread
          </div>

          <div className="mt-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <NFLTeamLogo team={away} teams={teams} size={30} />
              <span className="font-black text-white">
                {away} {awaySpread === null ? "—" : signed(awaySpread)}
              </span>
            </div>
            <span className="text-sm font-black text-slate-400">
              {odds(awayPrice)}
            </span>
          </div>

          <div className="mt-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <NFLTeamLogo team={home} teams={teams} size={30} />
              <span className="font-black text-white">
                {home} {homeSpread === null ? "—" : signed(homeSpread)}
              </span>
            </div>
            <span className="text-sm font-black text-slate-400">
              {odds(homePrice)}
            </span>
          </div>

        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          <StatCell
            label="Alpha Score"
            value={`${away} ${fmt(awayPoints)} • ${home} ${fmt(homePoints)}`}
          />
          <StatCell
            label="Alpha Margin"
            value={
              projectedHomeMargin === null
                ? "—"
                : projectedHomeMargin > 0
                  ? `${home} by ${fmt(projectedHomeMargin)}`
                  : projectedHomeMargin < 0
                    ? `${away} by ${fmt(Math.abs(projectedHomeMargin))}`
                    : "PICK"
            }
          />
          <StatCell
            label="Market Margin"
            value={
              marketHomeMargin === null
                ? "—"
                : marketHomeMargin > 0
                  ? `${home} by ${fmt(marketHomeMargin)}`
                  : marketHomeMargin < 0
                    ? `${away} by ${fmt(Math.abs(marketHomeMargin))}`
                    : "PICK"
            }
          />
          <StatCell
            label="Margin Edge"
            value={marginEdge === null ? "—" : signed(marginEdge)}
          />
        </div>
      </div>

      <div className="mt-3">
        <PickBadge pick={pick} tone={tone} />
      </div>
    </div>
  );
}

function MoneylineCard({
  away,
  home,
  teams,
  awayOdds,
  homeOdds,
  awayMarketProbability,
  homeMarketProbability,
  allowPick = true,
  awayModelProbability,
  homeModelProbability,
  sportsbook,
}: {
  away: string;
  home: string;
  teams: NFLTeam[];
  awayOdds: number | null;
  homeOdds: number | null;
  awayMarketProbability: number | null;
  homeMarketProbability: number | null;
  allowPick?: boolean;
  awayModelProbability: number | null;
  homeModelProbability: number | null;
  sportsbook: string;
}) {
  const awayModel =
    awayModelProbability === null
      ? null
      : awayModelProbability > 1
        ? awayModelProbability / 100
        : awayModelProbability;

  const homeModel =
    homeModelProbability === null
      ? null
      : homeModelProbability > 1
        ? homeModelProbability / 100
        : homeModelProbability;

  const awayEdge =
    awayModel !== null && awayMarketProbability !== null
      ? awayModel - awayMarketProbability
      : null;

  const homeEdge =
    homeModel !== null && homeMarketProbability !== null
      ? homeModel - homeMarketProbability
      : null;

  let pick = "NO LINE";
  let tone: PickTone = "neutral";

  // Alpha's moneyline pick is the team the MODEL predicts to win.
  // Sportsbook odds and probability edge are displayed for context only;
  // they do not determine Alpha's selection.
  if (!allowPick && validAmerican(awayOdds) && validAmerican(homeOdds)) pick = "PASS";
  if (allowPick && awayModel !== null && homeModel !== null && validAmerican(awayOdds) && validAmerican(homeOdds)) {
    if (Math.abs(awayModel - homeModel) < 0.0001) {
      pick = "PASS";
    } else if (awayModel > homeModel) {
      pick =
        awayOdds !== null
          ? `${away} ML ${odds(awayOdds)}`
          : `${away} ML`;
      tone = "cyan";
    } else {
      pick =
        homeOdds !== null
          ? `${home} ML ${odds(homeOdds)}`
          : `${home} ML`;
      tone = "pink";
    }
  }

  return (
    <div className="rounded-2xl border border-pink-300/20 bg-pink-300/[0.04] p-5">
      <div className="grid min-h-[190px] gap-3 md:grid-cols-2">
        {[
          {
            team: away,
            line: awayOdds,
            market: awayMarketProbability,
            model: awayModel,
            edge: awayEdge,
          },
          {
            team: home,
            line: homeOdds,
            market: homeMarketProbability,
            model: homeModel,
            edge: homeEdge,
          },
        ].map((row) => (
          <div
            key={row.team}
            className="rounded-xl border border-white/[0.07] bg-black/20 p-4"
          >
            <div className="flex items-center gap-3">
              <NFLTeamLogo team={row.team} teams={teams} size={34} />
              <div className="text-lg font-black text-white">
                {row.team} ML {odds(row.line)}
              </div>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2">
              <StatCell
                label="Market Prob."
                value={percent(row.market)}
              />
              <StatCell
                label="Alpha Prob."
                value={percent(row.model)}
              />
              <StatCell
                label="Margin Edge"
                value={
                  row.edge === null
                    ? "—"
                    : `${row.edge > 0 ? "+" : ""}${(row.edge * 100).toFixed(1)}%`
                }
              />
            </div>
          </div>
        ))}
      </div>

      <div className="mt-3">
        <PickBadge pick={pick} tone={tone} />
      </div>
    </div>
  );
}

export default function CollegeFootballProjectionsPage() {
  const pathname=usePathname();
  const next=pathname.startsWith("/ncaa/football/next");
  const root=TEAM_ROOT+(next?"/next":"");
  const SLATE_PATH=root+"/slate.json";
  const PROJECTION_PATH=root+"/game_projections.json";
  const MARKET_PATH=root+"/market.json";
  const PAGE_TITLE=next?"Next Slate":"Current Slate";
  const [games, setGames] = useState<NFLGame[]>([]);
  const [projections, setProjections] = useState<ProjectionGame[]>([]);
  const [markets, setMarkets] = useState<MarketGame[]>([]);
  const [periodMarkets, setPeriodMarkets] = useState<Array<{game_id?:string|number;away_team?:string;home_team?:string;periods?:Record<string,{moneyline?:{away?:number;home?:number};spread?:{away_line?:number;home_line?:number;away_odds?:number;home_odds?:number};total?:{line?:number;over_odds?:number;under_odds?:number};team_totals?:{away?:number;home?:number}}>}>>([]);
  const [teams, setTeams] = useState<NFLTeam[]>([]);
  const [selectedGameId, setSelectedGameId] = useState("");
  const [projectionPeriod, setProjectionPeriod] = useState("Full Game");
  const [periodGames, setPeriodGames] = useState<Array<{game_id:string|number;away:string;home:string;periods:Record<string,{away_points:number|null;home_points:number|null;away_win_probability?:number|null;home_win_probability?:number|null;sample_games:number;margin_sd?:number;total_sd?:number;validation_samples?:number}>}>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadPage() {
      setLoading(true);

      try {
        const [slateRes, projectionRes, marketRes, teamsRes, periodRes, periodMarketRes] =
          await Promise.all([
            fetch(SLATE_PATH, { cache: "no-store" }),
            fetch(PROJECTION_PATH, { cache: "no-store" }),
            fetch(MARKET_PATH, { cache: "no-store" }),
            fetch(TEAM_ROOT+"/teams.json", { cache: "no-store" }),
            fetch(root+"/period_projections.json", { cache: "no-store" }),
            fetch(root+"/period_markets.json", { cache: "no-store" }),
          ]);

        const slatePayload = slateRes.ok ? await slateRes.json() : {};
        const projectionPayload = projectionRes.ok
          ? await projectionRes.json()
          : {};
        const marketPayload = marketRes.ok ? await marketRes.json() : {};
        const teamsPayload = teamsRes.ok ? await teamsRes.json() : [];
        const periodPayload = periodRes.ok ? await periodRes.json() : {};
        const periodMarketPayload = periodMarketRes.ok ? await periodMarketRes.json() : {};

        if (cancelled) {
          return;
        }

        const loadedGames = getGames<NFLGame>(slatePayload);

        setGames(loadedGames);
        setPeriodGames(Array.isArray(periodPayload.games) ? periodPayload.games : []);
        setPeriodMarkets(Array.isArray(periodMarketPayload.games) ? periodMarketPayload.games : []);
        setProjections(getGames<ProjectionGame>(projectionPayload));
        setMarkets(getGames<MarketGame>(marketPayload));
        setTeams(
          Array.isArray(teamsPayload)
            ? teamsPayload
            : Array.isArray(teamsPayload?.teams)
              ? teamsPayload.teams
              : [],
        );

        if (loadedGames.length) {
          setSelectedGameId(
            String(
              loadedGames[0].game_id ??
                `${loadedGames[0].away_team}-${loadedGames[0].home_team}-0`,
            ),
          );
        }
      } catch {
        if (!cancelled) {
          setGames([]);
          setProjections([]);
          setMarkets([]);
          setTeams([]);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadPage();

    return () => {
      cancelled = true;
    };
  }, []);

  const selectedGame = useMemo(() => {
    if (!games.length) {
      return null;
    }

    return (
      games.find((game, index) => {
        const id = String(
          game.game_id ?? `${game.away_team}-${game.home_team}-${index}`,
        );
        return id === selectedGameId;
      }) || games[0]
    );
  }, [games, selectedGameId]);

  const selectedProjection = useMemo(() => {
    if (!selectedGame) {
      return null;
    }

    return (
      projections.find((row) => sameGame(row, selectedGame)) ||
      projections.find(
        (row) =>
          sameTeam(row.away_team, selectedGame.away_team) &&
          sameTeam(row.home_team, selectedGame.home_team),
      ) ||
      null
    );
  }, [projections, selectedGame]);

  const selectedMarket = useMemo(() => {
    if (!selectedGame) {
      return null;
    }

    return (
      markets.find((row) => sameGame(row, selectedGame)) ||
      markets.find(
        (row) =>
          sameTeam(row.away_team, selectedGame.away_team) &&
          sameTeam(row.home_team, selectedGame.home_team),
      ) ||
      null
    );
  }, [markets, selectedGame]);

  if (loading) {
    return (
      <section className="glass rounded-3xl p-8 text-center text-slate-400">
        Loading Alpha projections...
      </section>
    );
  }

  if (!selectedGame) {
    return (
      <section className="glass rounded-3xl p-8 text-center">
        <div className="text-lg font-black text-white">
          No NFL Projection Data
        </div>
        <div className="mt-2 text-sm text-slate-400">
          NCAA Football slate and projection data have not been generated yet.
        </div>
      </section>
    );
  }

  const away =
    selectedGame.away_abbr ||
    selectedGame.away_team ||
    selectedProjection?.away_team ||
    "AWAY";

  const home =
    selectedGame.home_abbr ||
    selectedGame.home_team ||
    selectedProjection?.home_team ||
    "HOME";

  const awayPoints =
    num(
      selectedProjection?.away_projection?.projected_points ??
        selectedProjection?.projected_score?.away ??
        selectedProjection?.away_projected_points ??
        selectedProjection?.projected_away_points,
    );

  const homePoints =
    num(
      selectedProjection?.home_projection?.projected_points ??
        selectedProjection?.projected_score?.home ??
        selectedProjection?.home_projected_points ??
        selectedProjection?.projected_home_points,
    );

  const projectedTotal =
    num(selectedProjection?.projected_total) ??
    (awayPoints !== null && homePoints !== null
      ? awayPoints + homePoints
      : null);

  const projectedMargin =
    num(
      selectedProjection?.expected_margin ??
        selectedProjection?.projected_margin,
    ) ??
    (awayPoints !== null && homePoints !== null
      ? homePoints - awayPoints
      : null);

  const awayWin =
    num(
      selectedProjection?.win_probability?.away ??
        selectedProjection?.away_win_probability,
    );

  const homeWin =
    num(
      selectedProjection?.win_probability?.home ??
        selectedProjection?.home_win_probability,
    );

  const sportsbook =
    selectedMarket?.source?.sportsbook || "Sportsbook";

  const totalLine = num(selectedMarket?.game_total);
  const awayTeamTotal = num(selectedMarket?.team_totals?.away);
  const homeTeamTotal = num(selectedMarket?.team_totals?.home);

  const awaySpread = num(selectedMarket?.spread?.away);
  const homeSpread = num(selectedMarket?.spread?.home);
  const awaySpreadPrice = num(selectedMarket?.spread?.away_price);
  const homeSpreadPrice = num(selectedMarket?.spread?.home_price);

  const awayMoneyline = num(selectedMarket?.moneyline?.away);
  const homeMoneyline = num(selectedMarket?.moneyline?.home);

  const fullMarketProbability = noVigMoneyline(awayMoneyline, homeMoneyline);

  const periodGame = periodGames.find(g => String(g.game_id) === selectedGameId) || periodGames.find(g => sameTeam(g.away, away) && sameTeam(g.home, home));
  const periodStats = periodGame?.periods?.[projectionPeriod];
  const isPeriod = projectionPeriod !== "Full Game";
  const periodAway = num(periodStats?.away_points);
  const periodHome = num(periodStats?.home_points);
  const shownAway = isPeriod ? periodAway : awayPoints;
  const shownHome = isPeriod ? periodHome : homePoints;
  const shownTotal = isPeriod ? (periodAway !== null && periodHome !== null ? periodAway + periodHome : null) : projectedTotal;
  const shownMargin = isPeriod ? (periodAway !== null && periodHome !== null ? periodHome - periodAway : null) : projectedMargin;
  const shownAwayWin = isPeriod ? num(periodStats?.away_win_probability) : awayWin;
  const shownHomeWin = isPeriod ? num(periodStats?.home_win_probability) : homeWin;
  const periodMarketGame = periodMarkets.find(g => String(g.game_id) === selectedGameId) || periodMarkets.find(g => sameTeam(g.away_team, away) && sameTeam(g.home_team, home));
  const periodKey = projectionPeriod === "1st Half" ? "1H" : projectionPeriod === "2nd Half" ? "2H" : projectionPeriod;
  const periodMarket = periodMarketGame?.periods?.[periodKey];
  const periodMoneyline = periodMarket?.moneyline;
  const periodSpread = periodMarket?.spread;
  const periodTotal = periodMarket?.total;
  const periodTeamTotals = periodMarket?.team_totals;
  const shownTotalLine = isPeriod ? num(periodTotal?.line) : totalLine;
  const shownAwayTeamTotal = isPeriod ? num(periodTeamTotals?.away) : awayTeamTotal;
  const shownHomeTeamTotal = isPeriod ? num(periodTeamTotals?.home) : homeTeamTotal;
  const shownAwaySpread = isPeriod ? num(periodSpread?.away_line) : awaySpread;
  const shownHomeSpread = isPeriod ? num(periodSpread?.home_line) : homeSpread;
  const shownAwayMoneyline = isPeriod ? num(periodMoneyline?.away) : awayMoneyline;
  const shownHomeMoneyline = isPeriod ? num(periodMoneyline?.home) : homeMoneyline;
  const shownMarketProbability = isPeriod ? noVigMoneyline(shownAwayMoneyline, shownHomeMoneyline) : fullMarketProbability;
  const shownAwayMarketProbability = shownMarketProbability?.away ?? null;
  const shownHomeMarketProbability = shownMarketProbability?.home ?? null;
  const shownAwaySpreadPrice = isPeriod ? num(periodSpread?.away_odds) : awaySpreadPrice;
  const shownHomeSpreadPrice = isPeriod ? num(periodSpread?.home_odds) : homeSpreadPrice;
  const shownOverPrice = isPeriod ? num(periodTotal?.over_odds) : num(selectedMarket?.game_total_prices?.over);
  const shownUnderPrice = isPeriod ? num(periodTotal?.under_odds) : num(selectedMarket?.game_total_prices?.under);
  const shownMarginSd = isPeriod ? periodStats?.margin_sd : selectedProjection?.margin_sd;
  const shownTotalSd = isPeriod ? periodStats?.total_sd : selectedProjection?.total_sd;
  const validatedPeriod = !isPeriod || (periodStats?.validation_samples ?? 0) >= 50;
  const eligibleSpread = (line: number | null, price: number | null) => validatedPeriod && validAmerican(price) && (!isPeriod || nonPushPointLine(line));
  const eligibleTotal = (price: number | null) => validatedPeriod && validAmerican(price) && (!isPeriod || nonPushPointLine(shownTotalLine));

  return (
    <div className="space-y-5 pt-4">
      <div className="mb-4 flex justify-center">
        <div className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-5 py-2 text-center text-xs font-black uppercase tracking-[0.2em] text-cyan-200">
          {games.length} NCAA Football Games Loaded For {PAGE_TITLE}
        </div>
      </div>

      <GameSelector
        games={games}
        teams={teams}
        selectedId={selectedGameId}
        onSelect={setSelectedGameId}
      />

      <div className="mb-5 flex flex-wrap justify-center gap-3">
        {["Full Game","Q1","Q2","1st Half","Q3","Q4","2nd Half"].map(period => (
          <button key={period} type="button" onClick={() => setProjectionPeriod(period)} className={`rounded-xl border px-4 py-2 text-sm font-black transition ${projectionPeriod === period ? "border-cyan-300/70 bg-cyan-300/15 text-cyan-100" : "border-white/10 bg-white/5 text-slate-300 hover:border-pink-300/40"}`}>{period}</button>
        ))}
      </div>
      {isPeriod && !periodStats && <p className="rounded-xl border border-amber-300/20 p-4 text-center text-amber-200">Period model data unavailable for this matchup.</p>}
      <section className="glass rounded-3xl p-5 sm:p-6">
        <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-black text-white">{teams.find(t=>t.abbr===away)?.name ?? away} @ {teams.find(t=>t.abbr===home)?.name ?? home}{isPeriod ? ` — ${projectionPeriod}` : ""}</h2>
            <p className="mt-1 text-sm font-bold text-slate-400">{[selectedGame.venue, formatGameCardTime(selectedGame)].filter(value => value && value !== "TBD").join(" · ") || "Game details unavailable"}</p>
          </div>
          <div className="shrink-0">
        <MostConfidentBet candidates={[
          { label: `${away} ML`, probability: validAmerican(shownAwayMoneyline)&&!isPeriod ? shownAwayWin : null },
          { label: `${home} ML`, probability: validAmerican(shownHomeMoneyline)&&!isPeriod ? shownHomeWin : null },
          { label: `${home} ${signed(shownHomeSpread)} spread`, probability: eligibleSpread(shownHomeSpread, shownHomeSpreadPrice) ? normalOutcomeProbability(shownMargin, shownHomeSpread == null ? null : -shownHomeSpread, shownMarginSd) : null },
          { label: `${away} ${signed(shownAwaySpread)} spread`, probability: eligibleSpread(shownAwaySpread, shownAwaySpreadPrice) ? normalOutcomeProbability(shownMargin == null ? null : -shownMargin, shownAwaySpread == null ? null : -shownAwaySpread, shownMarginSd) : null },
          { label: `Over ${shownTotalLine}`, probability: eligibleTotal(shownOverPrice) ? normalOutcomeProbability(shownTotal, shownTotalLine, shownTotalSd) : null },
          { label: `Under ${shownTotalLine}`, probability: eligibleTotal(shownUnderPrice) ? normalOutcomeProbability(shownTotalLine, shownTotal, shownTotalSd) : null },
        ]} note="Highest available modeled probability with a verified quote. Period moneylines and integer period lines are excluded pending tie/push settlement modeling. Estimates are not calibrated guarantees." />
          </div>

        </div>
        <div className="grid gap-3 md:grid-cols-3">
          <div className="rounded-2xl border border-cyan-400/20 bg-cyan-400/10 p-4">
            <div className="mb-3 text-xs font-black uppercase text-slate-400">Projected Score</div>
            <p className="text-lg font-black text-white">{away}: {shownAway === null ? "Unavailable" : fmt(shownAway)}</p>
            <p className="text-lg font-black text-white">{home}: {shownHome === null ? "Unavailable" : fmt(shownHome)}</p>
          </div>
          <div className="rounded-2xl border border-pink-300/20 bg-pink-300/10 p-4">
            <div className="mb-3 text-xs font-black uppercase text-slate-400">Win Probability</div>
            <p className="text-lg font-black text-white">{away}: {shownAwayWin === null ? "Unavailable" : percent(shownAwayWin)}</p>
            <p className="text-lg font-black text-white">{home}: {shownHomeWin === null ? "Unavailable" : percent(shownHomeWin)}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.055] p-4">
            <div className="mb-3 text-xs font-black uppercase text-slate-400">Projected Total</div>
            <p className="text-3xl font-black text-white">{shownTotal === null ? "Unavailable" : fmt(shownTotal)}</p>
            <p className="mt-2 text-xs font-black uppercase tracking-wider text-cyan-200">Book total {shownTotalLine === null ? "Unavailable" : fmt(shownTotalLine)}</p>
          </div>
        </div>
        <div className="mt-4 grid gap-3 lg:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-4">
            <h3 className="mb-3 text-xs font-black uppercase tracking-wider text-slate-400">Moneyline</h3>
            <MoneylineCard away={away} home={home} teams={teams} awayOdds={shownAwayMoneyline} homeOdds={shownHomeMoneyline} awayMarketProbability={shownAwayMarketProbability} homeMarketProbability={shownHomeMarketProbability} awayModelProbability={shownAwayWin} homeModelProbability={shownHomeWin} allowPick={!isPeriod} sportsbook={sportsbook} />
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-4">
            <h3 className="mb-3 text-xs font-black uppercase tracking-wider text-slate-400">Spread</h3>
            <SpreadCard away={away} home={home} teams={teams} awaySpread={shownAwaySpread} homeSpread={shownHomeSpread} awayPrice={shownAwaySpreadPrice} homePrice={shownHomeSpreadPrice} awayPoints={shownAway} homePoints={shownHome} sportsbook={sportsbook} />
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-4 lg:col-span-2">
            <h3 className="mb-3 text-xs font-black uppercase tracking-wider text-slate-400">Over / Under</h3>
            <GameTotalCard line={shownTotalLine} projection={shownTotal} overPrice={shownOverPrice} underPrice={shownUnderPrice} sportsbook={sportsbook} />
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-4 lg:col-span-2">
            <h3 className="mb-3 text-xs font-black uppercase tracking-wider text-slate-400">Team Totals</h3>
            <div className="grid gap-3 lg:grid-cols-2">
              <TeamTotalCard team={away} teams={teams} line={shownAwayTeamTotal} projection={shownAway} sportsbook={sportsbook} />
              <TeamTotalCard team={home} teams={teams} line={shownHomeTeamTotal} projection={shownHome} sportsbook={sportsbook} />
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-3xl border border-white/10 bg-white/[0.025] p-5">
        <div className="text-xs font-black uppercase tracking-[0.22em] text-cyan-200/70">
          How To Read This Page
        </div>
        <p className="mt-2 text-sm leading-6 text-slate-400">
          Sportsbook lines come from the NCAA Football market feed. Alpha projections remain
          independent of those sportsbook numbers. OVER or UNDER means the Alpha
          projection is above or below the displayed total. The spread pick is based
          on Alpha&apos;s projected scoring margin versus the market spread. The
          moneyline pick follows Alpha&apos;s projected winner when both prices are available. Market probabilities remove the two-sided sportsbook margin; period moneyline settlement may differ. These are model opinions, not guaranteed outcomes.
        </p>
      </section>

    </div>
  );
}