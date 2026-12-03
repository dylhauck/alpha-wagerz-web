"use client";



import { useEffect, useMemo, useState } from "react";

import { NFLTeamLogo } from "@/components/nfl/NFLTeamLogo";

import PlayerPropsModal from "@/components/nfl/PlayerPropsModal";

import {

  CalendarDays,

  Clock3,

  MapPin,

  Shield,

  Trophy,

} from "lucide-react";



type NFLTeam = {

  abbr?: string;

  name?: string;

  logo?: string;

};



type NFLPlayer = {

  player_id?: string | number;

  player?: string;

  name?: string;

  position?: string;

  team?: string;



  games_vs_opponent?: number;
  season_games?: number;



  pass_yards_per_game?: number;

  pass_tds_per_game?: number;

  interceptions_per_game?: number;



  carries_per_game?: number;

  rush_yards_per_game?: number;

  rush_tds_per_game?: number;



  targets_per_game?: number;

  receptions_per_game?: number;

  receiving_yards_per_game?: number;

  receiving_tds_per_game?: number;



  fantasy_points_per_game?: number;

};



type NFLGame = {

  game_id: string | number;



  game?: string;



  away_team: string;

  home_team: string;



  away_abbr?: string;

  home_abbr?: string;



  venue?: string;

  game_datetime?: string;

  game_datetime_utc?: string;



  game_date?: string;

  game_time?: string;



  week?: number | string;

  season?: number | string;



  away_record?: string;

  home_record?: string;



  players?: {

    away?: NFLPlayer[];

    home?: NFLPlayer[];

  };

};



type NFLOddsGame = {

  event_id?: string | number;

  game_id?: string | number;

  away_team?: string;

  home_team?: string;

};



type SelectedPlayer = {

  playerName: string;

  playerId?: string | null;

  team?: string | null;

  position?: string | null;

};



type PositionFilter =

  | "ALL"

  | "QB"

  | "RB"

  | "WR"

  | "TE";



type MatchupView =

  | "touchdown"

  | "history"
  | "season";



type NFLTouchdownProjection = {

  player_id?: string | number;

  player?: string;

  team?: string;

  opponent?: string;

  position?: string;

  game_id?: string | number;



  touchdown_probability?: number;

  touchdown_lambda?: number;



  scoring?: {

    rushing_td_probability?: number;

    receiving_td_probability?: number;

    rushing_lambda?: number;

    receiving_lambda?: number;

  };



  inputs?: {

    current_games?: number;

    current_rushing_td_rate?: number;

    current_receiving_td_rate?: number;

    career_rushing_td_rate?: number;

    career_receiving_td_rate?: number;

    regressed_rushing_td_rate?: number;

    regressed_receiving_td_rate?: number;

    usage_factor?: number;
    usage_percentage?: number | null;

    projected_rushing_tds?: number;

    projected_receiving_tds?: number;

    availability_factor?: number;

    injury_status?: string;

  };



  environment?: {

    projected_team_points?: number;

    scoring_factor?: number;

  };



  matchup?: {

    overall_factor?: number;

    passing_factor?: number;

    rushing_factor?: number;

  };

};



type NFLTouchdownPayload = {

  players?: NFLTouchdownProjection[];



  counts?: {

    total?: number;

    QB?: number;

    RB?: number;

    WR?: number;

    TE?: number;

  };

};



type SortDirection =

  | "asc"

  | "desc";



type PlayerSortKey =

  | "player"

  | "position"

  | keyof Pick<

      NFLPlayer,

      | "games_vs_opponent"
      | "season_games"

      | "pass_yards_per_game"

      | "pass_tds_per_game"

      | "interceptions_per_game"

      | "carries_per_game"

      | "rush_yards_per_game"

      | "rush_tds_per_game"

      | "targets_per_game"

      | "receptions_per_game"

      | "receiving_yards_per_game"

      | "receiving_tds_per_game"

      | "fantasy_points_per_game"

    >;



type PlayerColumn = {

  key: PlayerSortKey;

  label: string;

  decimals?: number;

  align?: "left" | "center";

};



const POSITION_FILTERS: PositionFilter[] = [

  "ALL",

  "QB",

  "RB",

  "WR",

  "TE",

];



const ALL_COLUMNS: PlayerColumn[] = [

  {

    key: "player",

    label: "Player",

    align: "left",

  },

  {

    key: "position",

    label: "Pos",

    align: "center",

  },

  {

    key: "games_vs_opponent",

    label: "Games vs Opp",

    decimals: 0,

    align: "center",

  },

];



const QB_COLUMNS: PlayerColumn[] = [

  {

    key: "player",

    label: "Player",

    align: "left",

  },

  {

    key: "position",

    label: "Pos",

    align: "center",

  },

  {

    key: "games_vs_opponent",

    label: "Games vs Opp",

    decimals: 0,

    align: "center",

  },

  {

    key: "pass_yards_per_game",

    label: "Pass Yds/G",

    align: "center",

  },

  {

    key: "pass_tds_per_game",

    label: "Pass TD/G",

    align: "center",

  },

  {

    key: "interceptions_per_game",

    label: "INT/G",

    align: "center",

  },

  {

    key: "rush_yards_per_game",

    label: "Rush Yds/G",

    align: "center",

  },

  {

    key: "rush_tds_per_game",

    label: "Rush TD/G",

    align: "center",

  },

];



const RB_COLUMNS: PlayerColumn[] = [

  {

    key: "player",

    label: "Player",

    align: "left",

  },

  {

    key: "position",

    label: "Pos",

    align: "center",

  },

  {

    key: "games_vs_opponent",

    label: "Games vs Opp",

    decimals: 0,

    align: "center",

  },

  {

    key: "carries_per_game",

    label: "Carries/G",

    align: "center",

  },

  {

    key: "rush_yards_per_game",

    label: "Rush Yds/G",

    align: "center",

  },

  {

    key: "rush_tds_per_game",

    label: "Rush TD/G",

    align: "center",

  },

  {

    key: "targets_per_game",

    label: "Targets/G",

    align: "center",

  },

  {

    key: "receptions_per_game",

    label: "Rec/G",

    align: "center",

  },

  {

    key: "receiving_yards_per_game",

    label: "Rec Yds/G",

    align: "center",

  },

  {

    key: "receiving_tds_per_game",

    label: "Rec TD/G",

    align: "center",

  },

];



const RECEIVER_COLUMNS: PlayerColumn[] = [

  {

    key: "player",

    label: "Player",

    align: "left",

  },

  {

    key: "position",

    label: "Pos",

    align: "center",

  },

  {

    key: "games_vs_opponent",

    label: "Games vs Opp",

    decimals: 0,

    align: "center",

  },

  {

    key: "targets_per_game",

    label: "Targets/G",

    align: "center",

  },

  {

    key: "receptions_per_game",

    label: "Rec/G",

    align: "center",

  },

  {

    key: "receiving_yards_per_game",

    label: "Rec Yds/G",

    align: "center",

  },

  {

    key: "receiving_tds_per_game",

    label: "Rec TD/G",

    align: "center",

  },

];



type SeasonStatRow = {
  season: number | string;
  player_id: string | number;
  games: number;
  passing?: { yards?: number; tds?: number; interceptions?: number };
  rushing?: { carries?: number; yards?: number; tds?: number };
  receiving?: { targets?: number; receptions?: number; yards?: number; tds?: number };
};

type SeasonStatIndex = Map<string, SeasonStatRow[]>;

function seasonRosterPlayers(roster: NFLPlayer[], stats: SeasonStatIndex, year: string): NFLPlayer[] {
  return roster.map(({ player_id, player, name, team, position }) => {
    const rows = player_id == null ? [] : stats.get(`${year}:${player_id}`) ?? [];
    const games = rows.reduce((sum, row) => sum + row.games, 0);
    // The provider groups observed game totals by player AND team. Sum each stint
    // before dividing so traded players get an all-team season average.
    const average = (get: (row: SeasonStatRow) => number | undefined) => {
      if (!games) return undefined;
      const values = rows.map(get);
      if (!values.every(v => typeof v === "number" && Number.isFinite(v))) return undefined;
      return values.reduce<number>((sum, v) => sum + (v ?? 0), 0) / games;
    };
    return {
      player_id, player, name, team, position,
      season_games: rows.length ? games : undefined,
      pass_yards_per_game: average(r => r.passing?.yards),
      pass_tds_per_game: average(r => r.passing?.tds),
      interceptions_per_game: average(r => r.passing?.interceptions),
      carries_per_game: average(r => r.rushing?.carries),
      rush_yards_per_game: average(r => r.rushing?.yards),
      rush_tds_per_game: average(r => r.rushing?.tds),
      targets_per_game: average(r => r.receiving?.targets),
      receptions_per_game: average(r => r.receiving?.receptions),
      receiving_yards_per_game: average(r => r.receiving?.yards),
      receiving_tds_per_game: average(r => r.receiving?.tds),
    };
  });
}

function safeNumber(value: unknown) {
  if (value == null || value === "") return null;
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {

    return null;

  }



  return numeric;

}



function formatNumber(

  value: unknown,

  decimals = 1,

) {

  const numeric = safeNumber(value);



  if (numeric === null) {

    return "—";

  }



  if (Number.isInteger(numeric)) {

    return numeric.toString();

  }



  return numeric

    .toFixed(decimals)

    .replace(/\.0$/, "");

}



function formatGameTime(game: NFLGame) {

  if (game.game_date && game.game_time) {

    const [year, month, day] =

      game.game_date

        .split("-")

        .map(Number);



    const [hour, minute] =

      game.game_time

        .split(":")

        .map(Number);



    if (

      Number.isFinite(year) &&

      Number.isFinite(month) &&

      Number.isFinite(day) &&

      Number.isFinite(hour) &&

      Number.isFinite(minute)

    ) {

      const date = new Date(

        year,

        month - 1,

        day,

        hour,

        minute,

      );



      return date.toLocaleString(

        "en-US",

        {

          weekday: "short",

          month: "short",

          day: "numeric",

          hour: "numeric",

          minute: "2-digit",

        },

      );

    }

  }



  const raw =

    game.game_datetime_utc ||

    game.game_datetime;



  if (!raw) {

    return "TBD";

  }



  const date = new Date(raw);



  if (Number.isNaN(date.getTime())) {

    return "TBD";

  }



  return date.toLocaleString(

    "en-US",

    {

      weekday: "short",

      month: "short",

      day: "numeric",

      hour: "numeric",

      minute: "2-digit",

    },

  );

}



function formatGameCardTime(game: NFLGame) {

  if (game.game_time) {

    const [hourString, minuteString] =

      game.game_time.split(":");



    const hour = Number(hourString);

    const minute = Number(minuteString);



    if (

      Number.isFinite(hour) &&

      Number.isFinite(minute)

    ) {

      const period =

        hour >= 12 ? "PM" : "AM";



      const displayHour =

        hour % 12 || 12;



      return `${displayHour}:${String(

        minute,

      ).padStart(2, "0")} ${period} CT`;

    }

  }



  const raw =

    game.game_datetime_utc ||

    game.game_datetime;



  if (!raw) {

    return "TBD";

  }



  const date = new Date(raw);



  if (Number.isNaN(date.getTime())) {

    return "TBD";

  }



  return date.toLocaleTimeString(

    "en-US",

    {

      hour: "numeric",

      minute: "2-digit",
    timeZone: "America/Chicago",

    },

  ) + " CT";

}



function getPlayerName(player: NFLPlayer) {

  return (

    player.player ||

    player.name ||

    "Unknown Player"

  );

}



function normalizePosition(

  value?: string,

): PositionFilter | "" {

  const position =

    String(value || "")

      .trim()

      .toUpperCase();



  if (

    position === "QB" ||

    position === "RB" ||

    position === "WR" ||

    position === "TE"

  ) {

    return position;

  }



  return "";

}



function columnsForPosition(

  position: PositionFilter,

) {

  if (position === "QB") {

    return QB_COLUMNS;

  }



  if (position === "RB") {

    return RB_COLUMNS;

  }



  if (

    position === "WR" ||

    position === "TE"

  ) {

    return RECEIVER_COLUMNS;

  }



  return ALL_COLUMNS;

}



function playerSortValue(

  player: NFLPlayer,

  key: PlayerSortKey,

): string | number | null {

  if (key === "player") {

    return getPlayerName(player);

  }



  if (key === "position") {

    return normalizePosition(

      player.position,

    );

  }



  const value = player[key];



  if (

    value === null ||

    value === undefined

  ) {

    return null;

  }



  const numeric = Number(value);



  return Number.isFinite(numeric)

    ? numeric

    : null;

}



function comparePlayerValues(

  a: string | number | null,

  b: string | number | null,

  direction: SortDirection,

) {

  const aMissing =

    a === null ||

    a === undefined ||

    a === "";



  const bMissing =

    b === null ||

    b === undefined ||

    b === "";



  if (aMissing && bMissing) {

    return 0;

  }



  if (aMissing) {

    return 1;

  }



  if (bMissing) {

    return -1;

  }



  let comparison = 0;



  if (

    typeof a === "number" &&

    typeof b === "number"

  ) {

    comparison = a - b;

  } else {

    comparison = String(a).localeCompare(

      String(b),

      undefined,

      {

        numeric: true,

        sensitivity: "base",

      },

    );

  }



  return direction === "asc"

    ? comparison

    : -comparison;

}



function defaultSortForPosition(

  position: PositionFilter,

): {

  key: PlayerSortKey;

  direction: SortDirection;

} {

  if (position === "ALL") {

    return {

      key: "player",

      direction: "asc",

    };

  }



  return {

    key: "games_vs_opponent",

    direction: "desc",

  };

}



function TeamMatchupCard({

  team,

  teams,

  record,

  align = "left",

}: {

  team: string;

  teams: NFLTeam[];

  record?: string;

  align?: "left" | "right";

}) {

  const right = align === "right";



  return (

    <div

      className={`flex items-center gap-4 rounded-3xl border border-white/10 bg-white/[0.035] p-5 ${

        right

          ? "justify-end text-right"

          : ""

      }`}

    >

      {!right ? (

        <NFLTeamLogo

          team={team}

          teams={teams}

          size={78}

        />

      ) : null}



      <div>

        



        <div className="mt-1 text-2xl font-black text-white">

          {teams.find((item) => (item.abbr || "").toUpperCase() === team.toUpperCase())?.name || team}

        </div>



        <div className="mt-1 text-sm font-bold text-slate-400">

          {record || "Record —"}

        </div>

      </div>



      {right ? (

        <NFLTeamLogo

          team={team}

          teams={teams}

          size={78}

        />

      ) : null}

    </div>

  );

}



function PositionButton({

  position,

  active,

  onClick,

}: {

  position: PositionFilter;

  active: boolean;

  onClick: () => void;

}) {

  return (

    <button

      type="button"

      onClick={onClick}

      className={`rounded-xl border px-5 py-2.5 text-xs font-black transition ${

        active

          ? "border-cyan-300/50 bg-cyan-300/15 text-cyan-100 shadow-[0_0_18px_rgba(35,216,255,0.12)]"

          : "border-white/10 bg-white/[0.025] text-slate-500 hover:border-white/20 hover:text-white"

      }`}

    >

      {position}

    </button>

  );

}



function SortablePlayerHeader({

  column,

  sortKey,

  sortDirection,

  onSort,

}: {

  column: PlayerColumn;

  sortKey: PlayerSortKey;

  sortDirection: SortDirection;

  onSort: (key: PlayerSortKey) => void;

}) {

  const active =

    sortKey === column.key;



  return (

    <th

      className={`whitespace-nowrap px-4 py-3 ${

        column.align === "center"

          ? "text-center"

          : "text-left"

      }`}

    >

      <button

        type="button"

        onClick={() =>

          onSort(column.key)

        }

        className={`inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.12em] transition ${

          active

            ? "text-cyan-200"

            : "text-slate-500 hover:text-white"

        }`}

      >

        <span>{column.label}</span>



        <span

          className={

            active

              ? "opacity-100"

              : "opacity-35"

          }

        >

          {active

            ? sortDirection === "asc"

              ? "▲"

              : "▼"

            : "↕"}

        </span>

      </button>

    </th>

  );

}



function touchdownPlayerName(

  player: NFLTouchdownProjection,

) {

  return (

    player.player ||

    "Unknown Player"

  );

}



function touchdownMetricNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : null;
}

function normalizeTouchdownProbability(value: unknown) {
  const numeric = touchdownMetricNumber(value);
  if (numeric === null) return null;
  return Math.max(0, Math.min(100, numeric <= 1 ? numeric * 100 : numeric));
}

function TouchdownChanceGraph({
  players,
  position,
  onPlayerClick,
}: {
  players: NFLTouchdownProjection[];
  position: PositionFilter;
  onPlayerClick: (player: NFLTouchdownProjection) => void;
}) {
  const [sort, setSort] = useState<{ key: string; direction: SortDirection }>({
    key: "TD Chance",
    direction: "desc",
  });
  const graphPlayers = useMemo(() => players
    .filter((player) => {
      const playerPosition = normalizePosition(player.position);
      return Boolean(playerPosition) &&
        (position === "ALL" || playerPosition === position) &&
        normalizeTouchdownProbability(player.touchdown_probability) !== null;
    })
    .sort((a, b) =>
      (normalizeTouchdownProbability(b.touchdown_probability) ?? 0) -
      (normalizeTouchdownProbability(a.touchdown_probability) ?? 0)),
    [players, position]);

  const metrics: {
    label: string;
    description: string;
    getValue: (player: NFLTouchdownProjection) => number | null;
    suffix: string;
    decimals: number;
  }[] = [
    { label: "TD Chance", description: "Anytime touchdown probability", getValue: p => normalizeTouchdownProbability(p.touchdown_probability), suffix: "%", decimals: 1 },
    { label: "Rush TD", description: "Rushing touchdown probability", getValue: p => normalizeTouchdownProbability(p.scoring?.rushing_td_probability), suffix: "%", decimals: 1 },
    { label: "Rec TD", description: "Receiving touchdown probability", getValue: p => normalizeTouchdownProbability(p.scoring?.receiving_td_probability), suffix: "%", decimals: 1 },
    { label: "Expected TDs", description: "Expected touchdown count for this game (not a probability)", getValue: p => touchdownMetricNumber(p.touchdown_lambda), suffix: "", decimals: 2 },
    { label: "Usage", description: "Projected team opportunity share (QB: passing attempts; RB/WR/TE: carries + targets among projected players)", getValue: p => touchdownMetricNumber(p.inputs?.usage_percentage), suffix: "%", decimals: 1 },
    { label: "Scoring", description: "Scoring environment factor", getValue: p => touchdownMetricNumber(p.environment?.scoring_factor), suffix: "", decimals: 2 },
    { label: "Matchup", description: "Overall matchup factor", getValue: p => touchdownMetricNumber(p.matchup?.overall_factor), suffix: "", decimals: 2 },
    { label: "Rush Match", description: "Rushing matchup factor", getValue: p => touchdownMetricNumber(p.matchup?.rushing_factor), suffix: "", decimals: 2 },
    { label: "Pass Match", description: "Passing matchup factor", getValue: p => touchdownMetricNumber(p.matchup?.passing_factor), suffix: "", decimals: 2 },
  ];
  const sortedPlayers = graphPlayers.map((player, index) => ({ player, rank: index + 1 }))
    .sort((a, b) => {
      let comparison: number;
      if (sort.key === "Rank") {
        comparison = a.rank - b.rank;
      } else if (sort.key === "Player") {
        comparison = touchdownPlayerName(a.player).localeCompare(touchdownPlayerName(b.player));
      } else {
        const metric = metrics.find(item => item.label === sort.key);
        const aValue = metric?.getValue(a.player) ?? null;
        const bValue = metric?.getValue(b.player) ?? null;
        if (aValue === null && bValue === null) return a.rank - b.rank;
        if (aValue === null) return 1;
        if (bValue === null) return -1;
        comparison = aValue - bValue;
      }
      return (sort.direction === "asc" ? comparison : -comparison) || a.rank - b.rank;
    });
  const handleSort = (key: string) => {
    setSort(current => ({
      key,
      direction: current.key === key
        ? (current.direction === "asc" ? "desc" : "asc")
        : (key === "Player" || key === "Rank" ? "asc" : "desc"),
    }));
  };
  const renderSortHeader = (key: string, description: string, className: string) => (
    <th scope="col" key={key} className={className}
      aria-sort={sort.key === key ? (sort.direction === "asc" ? "ascending" : "descending") : undefined}>
      <button type="button" onClick={() => handleSort(key)} title={description}
        aria-label={`Sort by ${key} ${sort.key === key ? (sort.direction === "asc" ? "descending" : "ascending") : (key === "Player" || key === "Rank" ? "ascending" : "descending")}`}
        className={`flex h-10 w-full items-center justify-center gap-1 rounded-lg border px-2 font-black uppercase transition hover:border-cyan-300/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300 ${sort.key === key ? "border-cyan-300/40 bg-cyan-300/15 text-cyan-100" : "border-white/10 bg-white/[0.035]"}`}>
        {key}<span aria-hidden="true">{sort.key === key ? (sort.direction === "asc" ? "▲" : "▼") : "↕"}</span>
      </button>
    </th>
  );
  const ranges = metrics.map(metric => {
    const values = graphPlayers.map(metric.getValue).filter((v): v is number => v !== null);
    return values.length ? { min: Math.min(...values), max: Math.max(...values) } : null;
  });
  const heatClass = (value: number | null, index: number) => {
    if (value === null) {
      return "border-white/15 bg-white/[0.06] text-slate-200";
    }
    // Scoring and matchup factors are centered on 1.00 (neutral).
    // Categorize them against that baseline, even if every player in
    // a matchup has the same factor.
    if (index >= 5) {
      if (value >= 1.10) return "border-emerald-200/35 bg-gradient-to-br from-emerald-700 to-green-500 text-white";
      if (value >= 1.04) return "border-lime-200/35 bg-gradient-to-br from-lime-700 to-lime-500 text-white";
      if (value >= 0.98) return "border-yellow-200/35 bg-gradient-to-br from-yellow-700 to-yellow-500 text-white";
      if (value >= 0.92) return "border-orange-200/35 bg-gradient-to-br from-orange-800 to-orange-500 text-white";
      return "border-red-200/35 bg-gradient-to-br from-red-800 to-red-500 text-white";
    }
    const range = ranges[index];
    if (!range || range.min === range.max) {
      return "border-white/15 bg-white/[0.06] text-slate-200";
    }
    const strength = (value - range.min) / (range.max - range.min);
    if (strength >= 0.8) return "border-emerald-200/35 bg-gradient-to-br from-emerald-700 to-green-500 text-white";
    if (strength >= 0.6) return "border-lime-200/35 bg-gradient-to-br from-lime-700 to-lime-500 text-white";
    if (strength >= 0.4) return "border-yellow-200/35 bg-gradient-to-br from-yellow-700 to-yellow-500 text-white";
    if (strength >= 0.2) return "border-orange-200/35 bg-gradient-to-br from-orange-800 to-orange-500 text-white";
    return "border-red-200/35 bg-gradient-to-br from-red-800 to-red-500 text-white";
  };

  if (!graphPlayers.length) {
    return (
      <div className="border-t border-white/10 p-8 text-center">
        <div className="text-sm font-black text-slate-400">
          No {position} touchdown projections loaded for this matchup.
        </div>
        <div className="mt-1 text-xs text-slate-600">
          Touchdown probabilities will appear here when the model output is available.
        </div>
      </div>
    );
  }

  return (
    <div className="border-t border-white/10 p-3">
      <div className="rounded-2xl border border-cyan-300/20 bg-slate-950/35 p-3 shadow-[0_0_32px_rgba(35,216,255,0.06)]">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-base font-black text-white">{position === "ALL" ? "All" : position} Touchdown Rankings</div>
            <div className="mt-1 text-xs font-bold uppercase tracking-[0.18em] text-slate-500">{graphPlayers.length} players loaded</div>
          </div>
          <div className="rounded-xl border border-emerald-300/25 bg-emerald-400/10 px-4 py-2">
            <div className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-200">TOP TARGET</div>
            <div className="mt-1 text-sm font-black text-white">{touchdownPlayerName(graphPlayers[0])}</div>
          </div>
        </div>
        <div className="table-scroll overflow-x-auto">
          <table className="w-full min-w-[1240px] border-separate border-spacing-y-1 text-xs">
            <caption className="sr-only">Sortable touchdown projections. Rank and Top Target reflect touchdown chance regardless of sorting. Colors compare values within each column; missing or equal values are neutral.</caption>
            <thead>
              <tr className="text-[10px] font-black uppercase text-slate-300">
                {renderSortHeader("Rank", "Original rank by touchdown chance", "w-16 px-1")}
                {renderSortHeader("Player", "Player name", "w-[210px] px-1 text-left")}
                {metrics.map(metric => renderSortHeader(metric.label, metric.description, "px-1"))}
              </tr>
            </thead>
            <tbody>
              {sortedPlayers.map(({ player, rank }) => (
                <tr key={`${player.player_id ?? touchdownPlayerName(player)}-${rank}`} className="bg-white/[0.035]">
                  <td className="rounded-l-xl border-y border-l border-white/10 px-1 py-2">
                    <div className="flex h-11 items-center justify-center rounded-lg border border-cyan-300/25 bg-cyan-300/10 font-black text-cyan-100">{rank}</div>
                  </td>
                  <th scope="row" className="border-y border-white/10 px-3 py-2 text-left">
                    <button type="button" onClick={() => onPlayerClick(player)} className="font-black text-white transition hover:text-cyan-200 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300">{touchdownPlayerName(player)}</button>
                    <div className="mt-0.5 text-[10px] font-bold uppercase text-slate-500">{player.position || "—"} · {player.team || "—"}</div>
                  </th>
                  {metrics.map((metric, index) => {
                    const value = metric.getValue(player);
                    const display = value === null ? "—" : `${value.toFixed(metric.decimals)}${metric.suffix}`;
                    return (
                      <td key={metric.label} className={`border-y border-white/10 px-1 py-2 ${index === metrics.length - 1 ? "rounded-r-xl border-r" : ""}`}>
                        <div title={`${metric.description}: ${display}`} className={`flex h-11 min-w-[76px] items-center justify-center rounded-lg border px-2 text-center font-black tabular-nums ${heatClass(value, index)}`}>
                          {display}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}


function PlayerMatchupTable({

  title,

  players,

  touchdownPlayers,
  seasonPlayers,
  seasonError,
  onSeasonRequest,

  onPlayerClick,

}: {

  title: string;

  players: NFLPlayer[];

  touchdownPlayers: NFLTouchdownProjection[];
  seasonPlayers: NFLPlayer[] | null;
  seasonError: boolean;
  onSeasonRequest: () => void;

  onPlayerClick: (player: NFLPlayer) => void;

}) {

  const [

    matchupView,

    setMatchupView,

  ] =

    useState<MatchupView>("touchdown");



  const [

    positionFilter,

    setPositionFilter,

  ] =

    useState<PositionFilter>("ALL");



  const [sortKey, setSortKey] =

    useState<PlayerSortKey>(

      "games_vs_opponent",

    );



  const [

    sortDirection,

    setSortDirection,

  ] =

    useState<SortDirection>("desc");



  const isSeason = matchupView === "season";
  const columns = useMemo(() => {
    const base = columnsForPosition(positionFilter);
    if (!isSeason) return base;
    const seasonColumns = positionFilter === "ALL"
      ? [...new Map([...QB_COLUMNS, ...RB_COLUMNS, ...RECEIVER_COLUMNS].map(c => [c.key, c])).values()]
      : base;
    return seasonColumns.map((c): PlayerColumn => c.key === "games_vs_opponent"
      ? { ...c, key: "season_games", label: "Games" }
      : c);
  }, [positionFilter, isSeason]);

  const tablePlayers = isSeason ? seasonPlayers : players;
  const filteredPlayers = useMemo(() => (tablePlayers ?? []).filter(player => {
    const pos = normalizePosition(player.position);
    return Boolean(pos) && (positionFilter === "ALL" || pos === positionFilter);
  }), [tablePlayers, positionFilter]);



  const sortedPlayers =

    useMemo(

      () =>

        [...filteredPlayers].sort(

          (a, b) => {

            const comparison =

              comparePlayerValues(

                playerSortValue(

                  a,

                  sortKey,

                ),

                playerSortValue(

                  b,

                  sortKey,

                ),

                sortDirection,

              );



            if (comparison !== 0) {

              return comparison;

            }



            return getPlayerName(

              a,

            ).localeCompare(

              getPlayerName(b),

            );

          },

        ),

      [

        filteredPlayers,

        sortKey,

        sortDirection,

      ],

    );



  function handlePositionChange(

    position: PositionFilter,

  ) {

    setPositionFilter(position);



    const nextSort = isSeason
      ? { key: "season_games" as const, direction: "desc" as const }
      : defaultSortForPosition(position);



    setSortKey(nextSort.key);

    setSortDirection(

      nextSort.direction,

    );

  }



  function handleSort(

    key: PlayerSortKey,

  ) {

    if (key === sortKey) {

      setSortDirection(

        (current) =>

          current === "asc"

            ? "desc"

            : "asc",

      );



      return;

    }



    setSortKey(key);



    if (

      key === "player" ||

      key === "position"

    ) {

      setSortDirection("asc");

    } else {

      setSortDirection("desc");

    }

  }



  return (

    <section className="glass overflow-hidden rounded-3xl">

      <div className="px-5 py-4">

        <div className="text-[11px] font-black uppercase tracking-[0.18em] text-cyan-200/70">

          {matchupView === "touchdown"

            ? "Touchdown Probability"

            : isSeason ? "Current Season Stats" : "Matchup History"}

        </div>



        <h2 className="mt-1 text-lg font-black text-white">

          {isSeason ? title.split(" vs ")[0] : title}

        </h2>



        <div className="mt-3 flex justify-center">

          <div className="inline-flex flex-wrap justify-center rounded-2xl border border-white/10 bg-slate-950/50 p-1">
            {([
              ["touchdown", "Touchdown Graph"],
              ["history", "Matchup History"],
              ["season", "Season Stats"],
            ] as const).map(([view, label]) => (
              <button
                key={view}
                type="button"
                aria-pressed={matchupView === view}
                onClick={() => {
                  if (view === "season") onSeasonRequest();
                  if (view !== matchupView) {
                    setMatchupView(view);
                    const nextSort = view === "season"
                      ? { key: "season_games" as const, direction: "desc" as const }
                      : defaultSortForPosition(positionFilter);
                    setSortKey(nextSort.key);
                    setSortDirection(nextSort.direction);
                  }
                }}
                className={`rounded-xl px-3 py-2.5 text-xs font-black uppercase tracking-[0.1em] transition sm:px-5 ${
                  matchupView === view
                    ? "border border-cyan-300/50 bg-cyan-300/15 text-cyan-100 shadow-[0_0_18px_rgba(35,216,255,0.12)]"
                    : "border border-transparent text-slate-500 hover:text-white"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

        </div>



        <div className="mt-2 flex flex-wrap justify-center gap-2">

          {POSITION_FILTERS.map(

            (position) => (

              <PositionButton

                key={position}

                position={position}

                active={

                  positionFilter ===

                  position

                }

                onClick={() =>

                  handlePositionChange(

                    position,

                  )

                }

              />

            ),

          )}

        </div>

      </div>



      {matchupView ===

      "touchdown" ? (

        <TouchdownChanceGraph

          players={touchdownPlayers}

          position={positionFilter}

          onPlayerClick={(player) => onPlayerClick({
            player: touchdownPlayerName(player),
            player_id: player.player_id,
            team: player.team,
            position: player.position,
          })}

        />

      ) : isSeason && seasonPlayers === null ? (
        <div className="border-t border-white/10 p-6 text-center text-sm text-slate-500">
          {seasonError ? "Current season stats are unavailable." : "Loading season stats..."}
        </div>
      ) : sortedPlayers.length ? (

        <div className="table-scroll overflow-x-auto border-t border-white/10">

          <table className="w-full min-w-[920px]">

            <thead className="bg-white/[0.04]">

              <tr className="border-b border-white/10">

                {columns.map(

                  (column) => (

                    <SortablePlayerHeader

                      key={column.key}

                      column={column}

                      sortKey={sortKey}

                      sortDirection={

                        sortDirection

                      }

                      onSort={

                        handleSort

                      }

                    />

                  ),

                )}

              </tr>

            </thead>



            <tbody>

              {sortedPlayers.map(

                (player, index) => (

                  <tr

                    key={

                      player.player_id ||

                      `${getPlayerName(

                        player,

                      )}-${index}`

                    }

                    className="border-b border-white/[0.06] transition last:border-b-0 hover:bg-white/[0.025]"

                  >

                    {columns.map(

                      (column) => {

                        if (

                          column.key ===

                          "player"

                        ) {

                          return (

                            <td

                              key={

                                column.key

                              }

                              className="min-w-[220px] px-4 py-4"

                            >

                              <button

                                type="button"

                                onClick={() =>

                                  onPlayerClick(

                                    player,

                                  )

                                }

                                className="font-black text-white transition hover:text-cyan-200 hover:underline"

                              >

                                {getPlayerName(

                                  player,

                                )}

                              </button>

                            </td>

                          );

                        }



                        if (

                          column.key ===

                          "position"

                        ) {

                          return (

                            <td

                              key={

                                column.key

                              }

                              className="px-4 py-4 text-center text-sm font-black text-slate-300"

                            >

                              {normalizePosition(

                                player.position,

                              ) || "—"}

                            </td>

                          );

                        }



                        return (

                          <td

                            key={

                              column.key

                            }

                            className="px-4 py-4 text-center text-sm font-black text-white"

                          >

                            {formatNumber(

                              player[

                                column.key

                              ],

                              column.decimals ??

                                1,

                            )}

                          </td>

                        );

                      },

                    )}

                  </tr>

                ),

              )}

            </tbody>

          </table>

        </div>

      ) : (

        <div className="border-t border-white/10 p-6 text-center text-sm text-slate-500">

          {tablePlayers?.length
            ? `No ${positionFilter} players loaded for this matchup.`
            : isSeason ? "Verified roster season stats are unavailable." : "Player matchup data not loaded yet."}

        </div>

      )}

    </section>

  );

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

        <NFLTeamLogo

          team={team}

          teams={teams}

          size={28}

        />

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

    <div className="mb-4">

      <div className="table-scroll mt-2 pb-2">

        <div className="flex min-w-max gap-2">

          {games.map((game) => {

            const id = String(

              game.game_id,

            );



            const selected =

              id === selectedId;



            const awayCode =

              game.away_abbr ||

              game.away_team;



            const homeCode =

              game.home_abbr ||

              game.home_team;



            return (

              <button

                key={id}

                type="button"

                onClick={() =>

                  onSelect(id)

                }

                className={`min-w-[150px] rounded-xl border bg-slate-950/80 px-3 py-2 transition ${

                  selected

                    ? "border-cyan-300/70 bg-cyan-300/15 shadow-[0_0_20px_rgba(35,216,255,0.25)]"

                    : "border-white/10 bg-white/[0.035] hover:border-pink-300/40"

                }`}

              >

                <div className="flex items-center justify-center gap-2">

                  <NFLLogoGlow

                    team={awayCode}

                    teams={teams}

                  />



                  <span className="text-xs font-black text-slate-400">

                    @

                  </span>



                  <NFLLogoGlow

                    team={homeCode}

                    teams={teams}

                  />

                </div>



                <div className="mt-2 text-center text-sm font-black tracking-wide text-white">

                  {formatGameCardTime(

                    game,

                  )}

                </div>

              </button>

            );

          })}

        </div>

      </div>

    </div>

  );

}



export default function NFLPage() {

  const [seasonRequested, setSeasonRequested] = useState(false);
  const [seasonStats, setSeasonStats] = useState<{ years: Set<string>; byId: SeasonStatIndex } | null>(null);
  const [seasonError, setSeasonError] = useState(false);

  useEffect(() => {
    if (!seasonRequested) return;
    let cancelled = false;
    async function loadSeasonStats() {
      try {
        const response = await fetch("/data/nfl/player_stats.json", { cache: "no-store" });
        if (!response.ok) throw new Error("Season stats unavailable");
        const payload = await response.json();
        if (!Array.isArray(payload)) throw new Error("Invalid season stats");
        const byId: SeasonStatIndex = new Map();
        const years = new Set<string>();
        for (const row of payload as SeasonStatRow[]) {
          if (row.player_id == null || !row.season || !Number.isInteger(row.games) || row.games <= 0) continue;
          const year = String(row.season);
          years.add(year);
          const key = `${year}:${row.player_id}`;
          const rows = byId.get(key) ?? [];
          rows.push(row);
          byId.set(key, rows);
        }
        if (!years.size) throw new Error("No valid season stats");
        if (!cancelled) setSeasonStats({ years, byId });
      } catch {
        if (!cancelled) setSeasonError(true);
      }
    }
    loadSeasonStats();
    return () => { cancelled = true; };
  }, [seasonRequested]);

  const [games, setGames] =

    useState<NFLGame[]>([]);



  const [teams, setTeams] =

    useState<NFLTeam[]>([]);



  const [oddsGames, setOddsGames] =

    useState<NFLOddsGame[]>([]);



  const [

    touchdownProjections,

    setTouchdownProjections,

  ] =

    useState<

      NFLTouchdownProjection[]

    >([]);



  const [

    selectedPlayer,

    setSelectedPlayer,

  ] = useState<SelectedPlayer | null>(

    null,

  );



  const [

    selectedGameId,

    setSelectedGameId,

  ] = useState("");



  const [loading, setLoading] =

    useState(true);



  useEffect(() => {

    async function loadSlate() {

      try {

        const [

          slateResponse,

          teamsResponse,

          oddsResponse,

          touchdownResponse,

        ] = await Promise.all([

          fetch(

            "/data/nfl/next/slate.json",

            {

              cache: "no-store",

            },

          ),



          fetch(

            "/data/nfl/teams.json",

            {

              cache: "no-store",

            },

          ),



          fetch(

            "/data/nfl/next/odds.json",

            {

              cache: "no-store",

            },

          ),



          fetch(

            "/data/nfl/next/touchdown_projections.json",

            {

              cache: "no-store",

            },

          ),

        ]);



        if (!slateResponse.ok) {

          throw new Error(

            "NFL slate unavailable",

          );

        }



        const slatePayload =

          await slateResponse.json();



        const loadedGames: NFLGame[] =

          Array.isArray(slatePayload)

            ? slatePayload

            : slatePayload.games || [];



        setGames(loadedGames);



        if (teamsResponse.ok) {

          const teamsPayload =

            await teamsResponse.json();



          setTeams(

            Array.isArray(teamsPayload)

              ? teamsPayload

              : [],

          );

        } else {

          setTeams([]);

        }



        if (oddsResponse.ok) {

          const oddsPayload =

            await oddsResponse.json();



          setOddsGames(

            Array.isArray(oddsPayload)

              ? oddsPayload

              : oddsPayload.games || [],

          );

        } else {

          setOddsGames([]);

        }



        if (touchdownResponse.ok) {

          const touchdownPayload =

            (await touchdownResponse.json()) as

              | NFLTouchdownPayload

              | NFLTouchdownProjection[];



          if (

            Array.isArray(

              touchdownPayload,

            )

          ) {

            setTouchdownProjections(

              touchdownPayload,

            );

          } else {

            setTouchdownProjections(

              Array.isArray(

                touchdownPayload.players,

              )

                ? touchdownPayload.players

                : [],

            );

          }

        } else {

          setTouchdownProjections([]);

        }



        if (loadedGames.length) {

          setSelectedGameId(

            String(

              loadedGames[0].game_id,

            ),

          );

        }

      } catch {

        setGames([]);

        setTeams([]);

        setOddsGames([]);

        setTouchdownProjections([]);

      } finally {

        setLoading(false);

      }

    }



    loadSlate();

  }, []);



  const selectedGame =

    useMemo(() => {

      if (!games.length) {

        return null;

      }



      return (

        games.find(

          (game) =>

            String(game.game_id) ===

            selectedGameId,

        ) || games[0]

      );

    }, [

      games,

      selectedGameId,

    ]);



  const selectedOddsGame =

    useMemo(() => {

      if (!selectedGame) {

        return null;

      }



      const gameId = String(

        selectedGame.game_id || "",

      );



      return (

        oddsGames.find(

          (game) =>

            String(

              game.game_id || "",

            ) === gameId,

        ) || null

      );

    }, [

      oddsGames,

      selectedGame,

    ]);



  const selectedGameTouchdowns =

    useMemo(() => {

      if (!selectedGame) {

        return [];

      }



      const gameId = String(

        selectedGame.game_id || "",

      );



      return touchdownProjections.filter(

        (player) =>

          String(

            player.game_id || "",

          ) === gameId,

      );

    }, [

      touchdownProjections,

      selectedGame,

    ]);



  function handlePlayerClick(

    player: NFLPlayer,

  ) {

    setSelectedPlayer({

      playerName:

        getPlayerName(player),



      playerId:

        player.player_id != null

          ? String(player.player_id)

          : null,



      team:

        player.team || null,



      position:

        player.position || null,

    });

  }



  if (loading) {

    return (

      <section className="glass rounded-3xl p-8 text-center text-slate-400">

        Loading NFL slate...

      </section>

    );

  }



  if (!selectedGame) {

    return (

      <div className="space-y-5">

        <section className="glass rounded-3xl p-6">

          <div className="text-center">

            <div className="text-xs font-black uppercase tracking-[0.3em] text-cyan-200/70">

              Alpha Wagerz NFL

            </div>



            <h1 className="mt-2 text-3xl font-black neon-text sm:text-5xl">

              NFL Slate Summary

            </h1>



            <p className="mt-3 text-sm text-slate-400">

              NFL slate data has not

              been generated yet.

            </p>

          </div>

        </section>

      </div>

    );

  }



  const awayCode =

    selectedGame.away_abbr ||

    selectedGame.away_team;



  const homeCode =

    selectedGame.home_abbr ||

    selectedGame.home_team;



  const awayPlayers =

    selectedGame.players?.away || [];



  const homePlayers =

    selectedGame.players?.home || [];



  /*

   * Match the TD model to each side.

   *

   * The model uses the team abbreviation,

   * while the slate may contain both the

   * abbreviation and full team name.

   *

   * We therefore accept either representation.

   */

  const awayTouchdownPlayers =

    selectedGameTouchdowns.filter(

      (player) => {

        const team = String(

          player.team || "",

        )

          .trim()

          .toUpperCase();



        return (

          team ===

            String(awayCode)

              .trim()

              .toUpperCase() ||

          team ===

            String(

              selectedGame.away_team,

            )

              .trim()

              .toUpperCase()

        );

      },

    );



  const homeTouchdownPlayers =

    selectedGameTouchdowns.filter(

      (player) => {

        const team = String(

          player.team || "",

        )

          .trim()

          .toUpperCase();



        return (

          team ===

            String(homeCode)

              .trim()

              .toUpperCase() ||

          team ===

            String(

              selectedGame.home_team,

            )

              .trim()

              .toUpperCase()

        );

      },

    );



  return (

    <div className="space-y-5">

      <div className="mb-4 flex justify-center">

        <div className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-5 py-2 text-center text-xs font-black uppercase tracking-[0.2em] text-cyan-200">

          {games.length} NFL Games Loaded

          For Next Slate

        </div>

      </div>



      <section className="glass rounded-3xl p-4">

        <GameSelector

          games={games}

          teams={teams}

          selectedId={

            selectedGameId

          }

          onSelect={

            setSelectedGameId

          }

        />



        <div className="rounded-3xl border border-cyan-300/15 bg-white/[0.035] p-5">

          <div className="mb-5 text-center">

            <div className="text-xs font-black uppercase tracking-[0.3em] text-cyan-200/70">

              NFL Slate Summary

            </div>



            <h1 className="mx-auto mt-2 pb-2 text-3xl font-black leading-tight neon-text sm:text-5xl">

              {selectedGame.game ||

                `${selectedGame.away_team} @ ${selectedGame.home_team}`}

            </h1>



            <div className="mt-2 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm font-bold text-slate-400">

              <span className="flex items-center gap-2">

                <CalendarDays

                  size={15}

                />



                Week{" "}

                {selectedGame.week ||

                  "—"}

              </span>



              <span className="flex items-center gap-2">

                <Clock3 size={15} />



                {formatGameTime(

                  selectedGame,

                )}

              </span>



              <span className="flex items-center gap-2">

                <MapPin size={15} />



                {selectedGame.venue ||

                  "Venue TBD"}

              </span>

            </div>

          </div>



          <div className="grid gap-4 xl:grid-cols-[1fr_auto_1fr] xl:items-center">

            <TeamMatchupCard

              team={awayCode}

              teams={teams}

              record={

                selectedGame.away_record

              }

              align="left"

            />



            <div className="hidden items-center justify-center xl:flex">

              <div className="rounded-full border border-cyan-300/25 bg-cyan-300/10 px-5 py-3 text-xl font-black text-white">

                @

              </div>

            </div>



            <TeamMatchupCard

              team={homeCode}

              teams={teams}

              record={

                selectedGame.home_record

              }

              align="right"

            />

          </div>

        </div>

      </section>



      <PlayerMatchupTable

        title={`${awayCode} Players vs ${homeCode}`}

        players={awayPlayers}
        seasonPlayers={seasonStats && seasonStats.years.has(String(selectedGame.season)) ? seasonRosterPlayers(awayPlayers, seasonStats.byId, String(selectedGame.season)) : null}
        seasonError={seasonError || (seasonStats !== null && !seasonStats.years.has(String(selectedGame.season)))}
        onSeasonRequest={() => setSeasonRequested(true)}

        touchdownPlayers={

          awayTouchdownPlayers

        }

        onPlayerClick={

          handlePlayerClick

        }

      />



      <PlayerMatchupTable

        title={`${homeCode} Players vs ${awayCode}`}

        players={homePlayers}
        seasonPlayers={seasonStats && seasonStats.years.has(String(selectedGame.season)) ? seasonRosterPlayers(homePlayers, seasonStats.byId, String(selectedGame.season)) : null}
        seasonError={seasonError || (seasonStats !== null && !seasonStats.years.has(String(selectedGame.season)))}
        onSeasonRequest={() => setSeasonRequested(true)}

        touchdownPlayers={

          homeTouchdownPlayers

        }

        onPlayerClick={

          handlePlayerClick

        }

      />



      <PlayerPropsModal

        open={Boolean(

          selectedPlayer,

        )}

        onClose={() =>

          setSelectedPlayer(null)

        }

        playerName={

          selectedPlayer?.playerName ||

          null

        }

        playerId={

          selectedPlayer?.playerId ||

          null

        }

        team={

          selectedPlayer?.team ||

          null

        }

        position={

          selectedPlayer?.position ||

          null

        }

        eventId={

          selectedOddsGame

            ?.event_id != null

            ? String(

                selectedOddsGame.event_id,

              )

            : null

        }

        gameId={

          selectedGame.game_id != null

            ? String(

                selectedGame.game_id,

              )

            : null

        }

        slate="next"

      />

    </div>

  );

}