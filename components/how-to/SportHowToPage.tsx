"use client";

import {
  Activity,
  BarChart3,
  BookOpen,
  CloudSun,
  Crosshair,
  Info,
  LineChart,
  ListChecks,
  MousePointerClick,
  ShieldAlert,
  Sparkles,
  Target,
  Trophy,
} from "lucide-react";

import { internationalSports } from "@/lib/internationalSports";

type InternationalSport = (typeof internationalSports)[number]["label"];
type Sport = InternationalSport | "MLB" | "NFL" | "NCAA Baseball" | "NCAA Football" | "NCAA Basketball" | "MLS";

type SportHowToPageProps = {
  sport: Sport;
};

type GuideItem = {
  title: string;
  text: string;
};

type PageGuide = {
  name: string;
  text: string;
};

const workflow = [
  "Pick a game from the slate.",
  "Review the matchup and the most relevant team context.",
  "Check the players involved and their recent or historical data.",
  "Review injuries and weather before trusting a projection.",
  "Open the projections page and see what Alpha expects.",
  "Compare the Alpha projection with the sportsbook market.",
  "Look for meaningful differences rather than forcing a play.",
  "Use the full picture to make the final decision.",
];

const nflData: GuideItem[] = [
  {
    title: "Projection",
    text: "Alpha's model estimate for what a player or team is expected to produce. A projection is not the sportsbook line and is not a guarantee.",
  },
  {
    title: "Sportsbook Line",
    text: "The number offered by the sportsbook. For a player prop, this is the threshold you are deciding whether the player will finish over or under.",
  },
  {
    title: "Edge",
    text: "The difference between the Alpha projection and the sportsbook line. A larger edge means the model disagrees with the market by more, not that the bet is certain to win.",
  },
  {
    title: "Alpha Pick",
    text: "The model-side lean generated from the relationship between the projection and the available sportsbook line. Projection above the line points toward OVER; projection below the line points toward UNDER.",
  },
  {
    title: "Opponent History",
    text: "How a player has performed against the selected opponent in prior meetings. Use it as supporting context, especially when the sample is small.",
  },
  {
    title: "Totals vs Averages",
    text: "Totals show cumulative production. Averages show per-game production and are useful when comparing players with different numbers of games played.",
  },
  {
    title: "Offensive / Defensive Rank",
    text: "League-relative team performance. Use the ranking together with the actual stat value instead of judging the matchup from rank alone.",
  },
  {
    title: "Weather",
    text: "Game-day conditions such as temperature, wind and precipitation. Weather can change passing, kicking and overall scoring conditions.",
  },
  {
    title: "Injury Status",
    text: "Player availability information and, when available, an estimated return. Injuries can affect the injured player, teammates, usage and the overall game environment.",
  },
];

const mlbData: GuideItem[] = [
  {
    title: "Projection",
    text: "Alpha's model estimate for a player, team or game outcome. It should be compared with the market and matchup context rather than treated as a guaranteed result.",
  },
  {
    title: "Sportsbook Line",
    text: "The market number currently being offered by the sportsbook, such as a moneyline, run line, game total or player market when available.",
  },
  {
    title: "Edge",
    text: "The amount of disagreement between Alpha's model and the market. More edge means a bigger model-versus-market gap, not a guaranteed win.",
  },
  {
    title: "Pitching Data",
    text: "Use starter and bullpen performance to understand run prevention, strikeout potential, contact quality and how a lineup may match up with the opposing staff.",
  },
  {
    title: "Hitting Data",
    text: "Use batter and team offensive performance to understand power, contact, run production and how the lineup fits the opposing pitcher.",
  },
  {
    title: "Splits",
    text: "Performance in a specific context, such as versus left-handed or right-handed pitching. Splits are useful when the matchup makes that context relevant.",
  },
  {
    title: "Park / HR Environment",
    text: "Ballpark and weather conditions can help or suppress offense and home runs. Treat the environment as one part of the matchup, not the entire reason for a play.",
  },
  {
    title: "Weather",
    text: "Temperature, wind, humidity, precipitation and roof status can affect run scoring and home-run conditions. Outdoor games can change meaningfully as forecasts update.",
  },
  {
    title: "Injury / Lineup Context",
    text: "Missing hitters, pitchers or late lineup changes can materially alter projections. Re-check the slate when news changes.",
  },
];

const nflPages: PageGuide[] = [
  {
    name: "Slate Summary",
    text: "Start here. Select a game from the ticker, review the matchup card, then use the away and home opponent-history tables. Filter by QB, RB, WR or TE and sort the columns that matter to the bet you are researching.",
  },
  {
    name: "Players",
    text: "Use Last Season, Career and vs Matchup views to compare player production. Switch between totals and per-game averages. Player names are clickable, so you can open available sportsbook props and compare them directly with Alpha projections.",
  },
  {
    name: "Teams",
    text: "Review overall, offensive and defensive team performance. Team rankings are best used to identify strengths and weaknesses before you move into player-level research.",
  },
  {
    name: "Weather",
    text: "Review game-day conditions before finalizing a play. Pay special attention to wind, precipitation and extreme temperatures when researching passing, kicking and scoring markets.",
  },
  {
    name: "Projections",
    text: "See what the Alpha model expects before looking only at the sportsbook number. The most useful question is not simply whether a projection is high or low, but how it compares with the market.",
  },
  {
    name: "Injuries",
    text: "Check player status and estimated return information. Injuries may change opportunity, target share, rushing volume, protection, defensive matchups and the expected game script.",
  },
];

const mlbPages: PageGuide[] = [
  {
    name: "Slate Summary",
    text: "Start with the day's games and move matchup by matchup. Use the game selector to keep every other page focused on the same matchup while you research.",
  },
  {
    name: "Players",
    text: "Use player data to evaluate hitters and pitchers in the context of the selected matchup. Focus on the statistics that directly relate to the market you are considering.",
  },
  {
    name: "Teams",
    text: "Compare overall offensive and pitching strength. Team-level data is most useful for establishing matchup context before drilling into individual players.",
  },
  {
    name: "Weather",
    text: "Check temperature, wind, humidity, precipitation and roof status. For home-run research, pay close attention to whether the environment is helping, neutral or suppressing power.",
  },
  {
    name: "Projections",
    text: "Use Alpha projections as the model's independent expectation. Compare that expectation with the current market instead of treating either number in isolation.",
  },
  {
    name: "Injuries / Lineups",
    text: "Confirm important availability and lineup changes before finalizing a play. MLB projections can change meaningfully when a starter, batting-order spot or pitcher changes.",
  },
];

const quickTipsNFL = [
  "A positive edge does not mean a guaranteed win.",
  "Opponent history is context, not a standalone prediction.",
  "Treat small samples carefully.",
  "An injury can change usage for multiple teammates, not only the injured player.",
  "Weather matters differently for passing, rushing, kicking and overall scoring.",
  "Always compare the Alpha projection with the actual sportsbook line.",
  "If there is no sportsbook line, Alpha should not manufacture one.",
  "Re-check data close to kickoff because injuries, weather and markets can change.",
];

const quickTipsMLB = [
  "A positive edge does not mean a guaranteed win.",
  "Do not make a play from one stat alone.",
  "Pitcher quality, hitter matchup, park and weather should be read together.",
  "Treat small-sample splits carefully.",
  "Wind direction matters more when paired with ballpark layout and power profile.",
  "Confirm lineups and starting pitchers before finalizing a bet.",
  "Always compare the Alpha projection with the actual sportsbook line.",
  "Re-check outdoor games because forecasts and roof decisions can change.",
];

const ncaaBaseballData: GuideItem[] = [
  {
    "title": "Projection & Probability",
    "text": "The full-game college scoring baseline estimates runs and win probabilities using historical NCAA results. These are preliminary, uncalibrated model estimates, not guaranteed outcomes or sportsbook-implied probabilities."
  },
  {
    "title": "Moneyline / Run Line / Total",
    "text": "A moneyline is a price on the winner. A run line is a handicap measured in runs. A game total is the combined runs threshold. Prices and lines are sportsbook data; projected runs and margins are model data."
  },
  {
    "title": "Margin Edge",
    "text": "Compare a projected scoring margin or total with the corresponding sportsbook threshold. A difference is not a win probability or a guarantee. Missing market lines are unavailable, not zero."
  },
  {
    "title": "GP, AB, H, R & RBI",
    "text": "Games played, official at-bats, hits, runs scored and runs batted in. At-bats exclude walks and certain other plate appearances."
  },
  {
    "title": "AVG, OBP, SLG & OPS",
    "text": "Batting average is hits divided by at-bats. On-base percentage measures reaching base through hits, walks and hit-by-pitches. Slugging is total bases per at-bat. OPS adds OBP and SLG."
  },
  {
    "title": "HR, HR/G, Games With HR % & SB",
    "text": "Home runs, home runs per recorded game, percentage of recorded games with at least one home run, and stolen bases. Historical HR frequency is not a matchup-specific HR projection."
  },
  {
    "title": "IP, ERA & WHIP",
    "text": "Innings pitched use baseball notation: 6.1 means six innings and one out, not 6.1 decimal innings. ERA is earned runs per nine innings; WHIP is walks plus hits per inning pitched."
  },
  {
    "title": "K, K/G, K/9 & HR/9",
    "text": "Strikeouts, strikeouts per appearance, strikeouts per nine innings and home runs allowed per nine innings. Relief appearances and starts can have very different workloads."
  },
  {
    "title": "Team Records & Run Differential",
    "text": "W, L and T are wins, losses and ties. Win percentage reflects the published historical record. RS and RA are runs scored and allowed; run differential is RS minus RA. Per Game divides the totals by games played."
  },
  {
    "title": "Matchup History & Starting Lineups",
    "text": "Historical team assignments and box scores are not confirmed starting lineups. Pitcher-specific opponent history and game-specific home run probabilities are not yet published."
  },
  {
    "title": "Weather & Injuries",
    "text": "Wind, temperature and precipitation can affect baseball conditions. Verified college weather and injury feeds are not yet published; an empty report does not confirm player availability."
  }
];

const ncaaBaseballPages: PageGuide[] = [
  {
    "name": "Current Slate / Next Slate",
    "text": "Use the slate switch to browse the current day or next available scheduled date. Select a matchup from the horizontal ticker. Game times are displayed in Central Time; no verified schedule and no scheduled games are different states."
  },
  {
    "name": "Hitters",
    "text": "Switch between Current Season and Last Season, search by player or team and sort the columns. Compare AVG, OBP, SLG, OPS, HR and HR/G together, considering games and at-bats."
  },
  {
    "name": "Pitchers",
    "text": "Search and sort season pitching data using IP, ERA, WHIP, K, K/G and K/9. Review workload before comparing starters and relievers. Historical records do not identify a confirmed starter."
  },
  {
    "name": "Teams",
    "text": "Select a season on the top row and Per Game or Totals on the second row. Compare team records, runs scored, runs allowed and run differential. Search or sort to find relevant teams."
  },
  {
    "name": "Weather Report",
    "text": "Check game-day conditions when verified data becomes available. This feed is not yet published; independently confirm venue and conditions before relying on them."
  },
  {
    "name": "Projections",
    "text": "Select the game and compare full-game moneyline probabilities, run line and game total with projected margin and runs. First-inning, first-five-inning, team totals and player models are not yet published."
  },
  {
    "name": "Alpha Picks",
    "text": "Explore Straight Bets, Parlays and Lottos, with Moneylines, Spreads, Over / Unders, Player Props, Combos and Home Runs. Selections require a genuine sportsbook quote and a model probability; unsupported markets may be empty."
  },
  {
    "name": "Injury Report",
    "text": "Review verified availability when reports become available. No verified college injury feed is currently published; do not interpret an empty report as a healthy roster."
  },
  {
    "name": "How To",
    "text": "Use this guide to understand the stats and distinguish historical performance, game projections and sportsbook markets."
  }
];

const quickTipsNCAABaseball = [
  "Historical home run frequency is not a game-specific probability.",
  "Compare rates using meaningful at-bat and innings samples.",
  "Check the announced lineup and starter independently.",
  "College baseball games may have different scheduled lengths; verify market settlement rules.",
  "A missing line or statistic is not a zero.",
  "Verify current and prior season coverage before comparing teams.",
  "Preliminary model probabilities are not calibrated guarantees.",
  "Parlay legs may be correlated; a larger payout does not imply a better chance of winning."
];

const collegeGuides = {
  "NCAA Football": {
    "data": [
      {
        "title": "Projection & Probability",
        "text": "Alpha's preliminary college scoring model uses NCAA game history to estimate points, margins and win probabilities. These estimates are not calibrated guarantees or sportsbook prices."
      },
      {
        "title": "Moneyline, Spread & Total",
        "text": "Moneyline refers to the game winner, spread to the scoring handicap, and total to the combined points threshold. A negative spread identifies the favorite; a positive spread gives the underdog points."
      },
      {
        "title": "Margin Edge",
        "text": "For a spread, compare the projected scoring margin with the handicap; for a total, compare projected combined points with the market line. Moneyline comparisons use probability rather than points. A gap is not a guarantee."
      },
      {
        "title": "American Odds",
        "text": "Negative odds indicate the stake needed to win $100 in profit; positive odds indicate profit on a $100 stake. The sportsbook price is separate from the Alpha model probability."
      },
      {
        "title": "ATS Record & ATS%",
        "text": "Against-the-spread wins, losses and pushes describe past results relative to recorded handicaps. ATS percentage excludes pushes. Coverage may differ from the overall season record because not every game has a recorded line."
      },
      {
        "title": "Team Records & Scoring",
        "text": "W and L count wins and losses; Win % is the share of games won. Points/G, Allowed/G and Margin/G show average scoring, points conceded and scoring differential."
      },
      {
        "title": "Sample Size & Season Context",
        "text": "Per-game statistics divide recorded production by appearances. Compare current and last season separately; opponent-specific samples can be small. Transfers and changing roles can make historical production less representative."
      },
      {
        "title": "Injury Status",
        "text": "Out, Doubtful and Questionable are reported availability designations. Missing or outdated reports do not confirm a player's availability. Review report dates and distinguish previous-game reports from current ones."
      },
      {
        "title": "Anytime Touchdown Probability",
        "text": "The touchdown graph estimates the chance of a player scoring at least one rushing or receiving touchdown using smoothed historical frequency. Passing touchdowns are not scoring touchdowns for the quarterback in this market. Check the applicable market rules."
      },
      {
        "title": "TD Graph Metrics",
        "text": "TD Chance is the preliminary estimate. Rush TD and Rec TD show the percentage of recorded appearances with each scoring type; Games and Games With TD show the supporting sample. Do not add overlapping touchdown frequencies."
      },
      {
        "title": "Passing Yards, Pass TD & INT/G",
        "text": "Average passing yards, passing touchdowns and interceptions per recorded game. A passing touchdown measures a quarterback's passing production, not an anytime touchdown scored by that quarterback."
      },
      {
        "title": "Carries, Rush Yds & Rush TD/G",
        "text": "Rushing attempts, rushing yards and rushing touchdowns per game. Carries indicate workload; rushing yards and touchdowns measure production."
      },
      {
        "title": "Targets, Receptions & Receiving Yards",
        "text": "Targets count passes intended for a receiver, receptions count completed catches, and receiving yards measure yardage gained on catches. Rec TD/G measures receiving touchdowns per game."
      },
      {
        "title": "Matchup History & Season Stats",
        "text": "Games vs Opp counts observed appearances against the selected opponent. Season Stats uses current-season production against all opponents. QB, RB, WR and TE filters isolate positions."
      },
      {
        "title": "Quarter & Half Markets",
        "text": "Q1–Q4 and first/second half views isolate scoring in the selected period. A period projection is not the full-game forecast; unsupported odds or model outputs remain unavailable."
      },
      {
        "title": "Weather & Venue",
        "text": "Wind, precipitation, temperature and venue conditions can influence football scoring and passing. Verified college stadium weather is not yet published on this page; confirm conditions independently."
      }
    ],
    "pages": [
      {
        "name": "Current Slate / Next Slate",
        "text": "Switch slates and select a matchup from the horizontal ticker. Game times are in Central Time. Use Touchdown Graph, Matchup History and Season Stats with ALL, QB, RB, WR or TE filters."
      },
      {
        "name": "Players",
        "text": "Search by player or team, sort the statistical columns, and switch between Current Season and Last Season. The last recorded team is historical context, not independent confirmation of an upcoming roster assignment."
      },
      {
        "name": "Teams",
        "text": "Compare Current Season and Last Season records, points scored and allowed per game, scoring margin and ATS performance. Use the centered search and column sorting to find the relevant school."
      },
      {
        "name": "Weather Report",
        "text": "Check game-day conditions independently until verified college weather data is available on the site."
      },
      {
        "name": "Projections",
        "text": "Compare full-game, quarter and half estimates with corresponding sportsbook lines when available. Review moneylines, spreads and totals; not every market has a verified price or probability."
      },
      {
        "name": "Alpha Picks",
        "text": "Browse Straight Bets, Parlays and Lottos with Moneylines, Spreads, Over / Unders, Player Props, Combos and Anytime TD Scorers. Eligible touchdown selections require verified roster and market information; unsupported categories may be empty."
      },
      {
        "name": "Injury Report",
        "text": "Select a matchup and review both team tables. When a current report is unavailable, a dated previous-game availability report may appear in the same table. Those counts describe the displayed report, not confirmed upcoming injuries."
      },
      {
        "name": "How To",
        "text": "Use this guide to interpret the data, distinguish historical results from projections, and understand which markets are supported."
      }
    ],
    "tips": [
      "Use the correct slate, opponent and market period.",
      "A projection or positive margin edge is not a guarantee.",
      "Check actual sportsbook lines and settlement rules.",
      "Treat small samples and missing data carefully.",
      "Confirm current roster roles and availability independently.",
      "Past ATS results do not guarantee future results.",
      "Correlated parlay legs are not independent.",
      "Do not force a selection when data or prices are unavailable.",
      "Previous-game injury reports are historical, not confirmed for kickoff.",
      "Passing TDs are not anytime scoring TDs for the passer."
    ],
    "intro": "Alpha Wagerz combines college football scoring history, team and player records, touchdown estimates, matchup history, availability reports and sportsbook markets. The college model is preliminary; coverage differs by team and market.",
    "slate": "Choose Current Slate or Next Slate, then select a matchup. Use the Touchdown Graph, Matchup History and Season Stats tabs and position filters to review the players on each side.",
    "stats": "Use passing, rushing and receiving production, touchdown frequency and team scoring for the relevant market. Check workload and sample size.",
    "example": "Compare the full-game projected margin with the spread or the projected points with the total. Review player usage and report dates before interpreting the model."
  },
  "NCAA Basketball": {
    "data": [
      {
        "title": "Projection & Probability",
        "text": "Alpha's preliminary college scoring model uses NCAA game history to estimate points, margins and win probabilities. These estimates are not calibrated guarantees or sportsbook prices."
      },
      {
        "title": "Moneyline, Spread & Total",
        "text": "Moneyline refers to the game winner, spread to the scoring handicap, and total to the combined points threshold. A negative spread identifies the favorite; a positive spread gives the underdog points."
      },
      {
        "title": "Margin Edge",
        "text": "For a spread, compare the projected scoring margin with the handicap; for a total, compare projected combined points with the market line. Moneyline comparisons use probability rather than points. A gap is not a guarantee."
      },
      {
        "title": "American Odds",
        "text": "Negative odds indicate the stake needed to win $100 in profit; positive odds indicate profit on a $100 stake. The sportsbook price is separate from the Alpha model probability."
      },
      {
        "title": "ATS Record & ATS%",
        "text": "Against-the-spread wins, losses and pushes describe past results relative to recorded handicaps. ATS percentage excludes pushes. Coverage may differ from the overall season record because not every game has a recorded line."
      },
      {
        "title": "Team Records & Scoring",
        "text": "W and L count wins and losses; Win % is the share of games won. Points/G, Allowed/G and Margin/G show average scoring, points conceded and scoring differential."
      },
      {
        "title": "Sample Size & Season Context",
        "text": "Per-game statistics divide recorded production by appearances. Compare current and last season separately; opponent-specific samples can be small. Transfers and changing roles can make historical production less representative."
      },
      {
        "title": "Injury Status",
        "text": "Out, Doubtful and Questionable are reported availability designations. Missing or outdated reports do not confirm a player's availability. Review report dates and distinguish previous-game reports from current ones."
      },
      {
        "title": "First Basket Probability",
        "text": "The first basket graph estimates who may score the first field goal using historical first-field-goal information and projected starters. Check sportsbook settlement rules, which may differ. The graph is not an available Alpha Picks first-basket category."
      },
      {
        "title": "First Shot, Historical Hit & Starts",
        "text": "First Shot % estimates the chance of taking the first shot in the modeled context. Historical Hit % summarizes observed first-basket performance in the underlying sample. Starts shows the sample of recorded starts; other-player probability represents players outside the displayed projected lineup."
      },
      {
        "title": "Projected Starting Lineups",
        "text": "Recent verified lineups support projected starters when available. A projected lineup is not a confirmed starting five; substitutions, injuries and lineup changes can affect estimates."
      },
      {
        "title": "MIN/G & PTS/G",
        "text": "Minutes and points per game measure recorded playing time and scoring. Compare minutes alongside scoring to understand changes in role and opportunity."
      },
      {
        "title": "REB, AST, STL, BLK & TOV",
        "text": "Rebounds, assists, steals, blocks and turnovers measure different contributions. Per-game averages use recorded appearances."
      },
      {
        "title": "3PM & Shooting Percentages",
        "text": "Three-pointers made measures volume. Field-goal, three-point and free-throw percentages measure makes divided by attempts in their respective categories when those statistics are available."
      },
      {
        "title": "Matchup History & Season Averages",
        "text": "Current Season and Last Season show recorded results against the selected opponent; Season Averages provides broader current-season production. Missing head-to-head history is not zero production."
      },
      {
        "title": "Half Markets",
        "text": "First Half and Second Half views use college half-scoring history. Compare only the relevant period projection and market; do not substitute NBA quarter markets or full-game estimates."
      }
    ],
    "pages": [
      {
        "name": "Current Slate / Next Slate",
        "text": "Switch slates and select a matchup from the horizontal ticker. Times are in Central Time. Review First Basket Graph and Matchup History; the history table offers Current Season, Last Season and Season Averages."
      },
      {
        "name": "Players",
        "text": "Search by player or team, sort the statistical columns, and switch between Current Season and Last Season. The last recorded team is historical context, not independent confirmation of an upcoming roster assignment."
      },
      {
        "name": "Teams",
        "text": "Compare Current Season and Last Season records, points scored and allowed per game, scoring margin and ATS performance. Use the centered search and column sorting to find the relevant school."
      },
      {
        "name": "Projections",
        "text": "Select Full Game, 1st Half or 2nd Half. Compare the appropriate college scoring estimates with moneylines, spreads and totals when quoted. Missing lines remain unavailable."
      },
      {
        "name": "Alpha Picks",
        "text": "Browse Straight Bets, Parlays and Lottos across Moneylines, Spreads, Over / Unders, Player Props and Combos. The first basket graph is separate from Alpha Picks; no first-basket category is currently offered here."
      },
      {
        "name": "Injury Report",
        "text": "Select a matchup from the ticker and review the separate away and home tables, status badges and report dates. Missing records do not mean a healthy roster."
      },
      {
        "name": "How To",
        "text": "Use this guide to interpret the data, distinguish historical results from projections, and understand which markets are supported."
      }
    ],
    "tips": [
      "Use the correct slate, opponent and market period.",
      "A projection or positive margin edge is not a guarantee.",
      "Check actual sportsbook lines and settlement rules.",
      "Treat small samples and missing data carefully.",
      "Confirm current roster roles and availability independently.",
      "Past ATS results do not guarantee future results.",
      "Correlated parlay legs are not independent.",
      "Do not force a selection when data or prices are unavailable.",
      "Projected starters are not confirmed starters.",
      "First basket estimates are separate from the Alpha Picks categories."
    ],
    "intro": "Alpha Wagerz combines college basketball scoring history, player and team records, first-basket estimates, projected lineups, matchup history, injuries and available sportsbook markets. The college model is preliminary; coverage differs by team and market.",
    "slate": "Choose Current Slate or Next Slate and select a matchup. Compare the First Basket Graph and projected lineups with Matchup History and Season Averages; confirm starting roles independently.",
    "stats": "Use minutes, points, rebounds, assists and shooting production alongside team scoring. Consider sample size and the selected game or half.",
    "example": "Compare projected combined points with the full-game or half total. Review current player workload, opponent history and lineup information before interpreting the gap."
  }
};

const mlsGuide = {
  "data": [
    {
      "title": "Alpha Projection",
      "text": "The model estimates regulation goals and outcome probabilities from observed MLS scoring history. Its independent Poisson scoring baseline is preliminary, not a guarantee."
    },
    {
      "title": "Projected Score & Total",
      "text": "Projected away and home goals are expected values, so decimals are normal. Their sum is the projected total."
    },
    {
      "title": "Three-Way Moneyline (1X2)",
      "text": "Soccer regulation moneylines include a home win, draw and away win. The three model probabilities sum to 100%. Playoff advancement is a separate outcome."
    },
    {
      "title": "Market Probability & Margin Edge",
      "text": "For a quoted three-way moneyline, market probability normalizes all three implied probabilities to remove the sportsbook margin. Moneyline edge is the Alpha probability minus that market probability, measured in percentage points."
    },
    {
      "title": "Spread (Goal Handicap)",
      "text": "A handicap adjusts the score for settlement. Home -0.5 requires a home win; home +0.5 also covers a draw. The spread margin edge measures the projected goal margin relative to the market handicap."
    },
    {
      "title": "Over / Under & Team Totals",
      "text": "A game total concerns combined regulation goals. A team total concerns one club's goals. Integer and quarter-goal lines have push or split settlement and are not modeled for MLS selections."
    },
    {
      "title": "Both Teams To Score (BTTS)",
      "text": "Yes means both clubs score at least one goal within the selected period. This comparison remains on Projections, not in the Alpha Picks categories."
    },
    {
      "title": "Full Game & Halves",
      "text": "Full Game means regulation including stoppage time. First Half and Second Half use their own observed scoring history. Extra time and shootouts are excluded."
    },
    {
      "title": "Anytime Goal Graph",
      "text": "Shows smoothed observed scoring frequency for players meeting historical sample and roster/availability checks. It is not a confirmed starting XI or a calibrated match-specific scorer probability."
    },
    {
      "title": "Matchup History & Season Stats",
      "text": "Matchup History lists recorded regulation head-to-head results. Season Stats shows observed player production for the selected clubs. Small samples and missing observations limit interpretation."
    },
    {
      "title": "GP, Starts & MIN",
      "text": "GP counts recorded appearances, Starts counts recorded starting appearances and MIN measures observed minutes played. Check coverage before comparing totals."
    },
    {
      "title": "G, AST, SH & SOT",
      "text": "Goals, assists, shots and shots on target measure attacking production. G/G is goals per observed game for that metric."
    },
    {
      "title": "SV, YC & RC",
      "text": "Saves, yellow cards and red cards measure goalkeeping or disciplinary events when reported."
    },
    {
      "title": "W, D, L, GF, GA, GD & CS",
      "text": "Regulation wins, draws, losses, goals for, goals against, goal difference and clean sheets. Team statistics include recorded playoff matches and are not official league standings."
    },
    {
      "title": "Totals vs Per Game",
      "text": "Totals accumulate observed production; per-game averages use the available observations. Missing individual metrics are not treated as zero."
    },
    {
      "title": "Injury Report",
      "text": "Out, Doubtful and Questionable describe reported availability. Official previous-round reports may appear with their round label; these do not confirm availability for the upcoming match."
    },
    {
      "title": "Most Confident Bet",
      "text": "On the full-game view, the highest modeled probability among available quoted selections is shown. It is not a guarantee, and an unavailable market does not qualify."
    }
  ],
  "pages": [
    {
      "name": "Next Slate / Future Slate",
      "text": "Select the earliest upcoming match date or the following scheduled date. Use the horizontal ticker to select a matchup; kickoff times are displayed in Central Time."
    },
    {
      "name": "Slate Summary",
      "text": "Review the Anytime Goal Graph, Matchup History and Season Stats. Position filters narrow the scorer graph; verify lineups independently."
    },
    {
      "name": "Players",
      "text": "Switch seasons, choose Per Game or Totals, filter positions, search players or teams and sort the columns. Player statistics cover observed matches rather than necessarily every season appearance."
    },
    {
      "name": "Teams",
      "text": "Compare clubs using regulation wins, draws, losses, scoring, goals conceded and clean sheets. Use season and totals/per-game filters, search and sorting."
    },
    {
      "name": "Projections",
      "text": "Switch Full Game, 1st Half or 2nd Half. Review predicted goals, three-way win/draw probabilities, quoted handicaps, totals, BTTS and team totals where available."
    },
    {
      "name": "Alpha Picks",
      "text": "Browse Straight Bets, Parlays and Lottos across Moneylines, Spreads, Over / Unders, Player Props, Combos and Anytime Goal Scorer. Player props and scorer selections require validated match-specific probabilities. Empty categories indicate insufficient qualifying data."
    },
    {
      "name": "Injury Report",
      "text": "Select the match and review both club tables, status badges and report dates or round labels. Previous-round official reports are historical; confirm availability and lineups before kickoff."
    },
    {
      "name": "How To",
      "text": "Use this guide to interpret the statistics, probabilities, market comparisons and limitations."
    }
  ],
  "tips": [
    "Confirm the match date and Central Time kickoff.",
    "Compare regulation markets with regulation projections, not playoff advancement.",
    "Match the sportsbook market period to the selected projection period.",
    "Check all three moneyline outcomes, including the draw.",
    "Verify lineups and availability before kickoff.",
    "Do not interpret missing player statistics as zero or complete season totals.",
    "A model probability or margin edge is not a guaranteed outcome.",
    "Combined parlay probabilities assume independence; no same-match duplicate legs are used.",
    "Do not force a selection when quoted markets or validated data are unavailable."
  ],
  "intro": "Alpha Wagerz combines MLS matchup information, observed player and team statistics, goal estimates, regulation outcome probabilities, availability reports and available sportsbook comparisons. Use the whole matchup rather than a single number.",
  "slate": "Choose Next Slate or Future Slate, select a match from the ticker and review both clubs. Compare the Anytime Goal Graph, Matchup History and Season Stats before moving to Projections.",
  "stats": "Review goals for and against, shots, shots on target, playing time and clean sheets. Use observed sample sizes and match context to interpret production.",
  "example": "Compare projected regulation goals with the quoted goal total, and compare the three-way outcome probabilities with the corresponding market probabilities. Check the selected period and settlement rules."
};

function SectionHeading({
  eyebrow,
  title,
  text,
}: {
  eyebrow: string;
  title: string;
  text?: string;
}) {
  return (
    <div className="mb-5">
      <div className="text-xs font-black uppercase tracking-[0.24em] text-cyan-200/70">
        {eyebrow}
      </div>
      <h2 className="mt-2 text-2xl font-black text-white sm:text-3xl">
        {title}
      </h2>
      {text ? (
        <p className="mt-2 max-w-3xl text-sm font-medium leading-6 text-slate-400">
          {text}
        </p>
      ) : null}
    </div>
  );
}

function ExampleNFL() {
  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-slate-950/70">
      <div className="border-b border-white/10 px-5 py-4">
        <div className="text-xs font-black uppercase tracking-[0.2em] text-cyan-200/70">
          Player Prop Example
        </div>
        <div className="mt-1 text-lg font-black text-white">Passing Yards</div>
      </div>

      <div className="grid gap-3 p-5 sm:grid-cols-4">
        {[
          ["Sportsbook Line", "257.5"],
          ["Alpha Projection", "271.8"],
          ["Difference", "+14.3"],
          ["Edge", "+5.6%"],
        ].map(([label, value]) => (
          <div
            key={label}
            className="rounded-xl border border-white/10 bg-white/[0.035] p-4 text-center"
          >
            <div className="text-[10px] font-black uppercase tracking-[0.16em] text-slate-500">
              {label}
            </div>
            <div className="mt-1 text-xl font-black text-white">{value}</div>
          </div>
        ))}
      </div>

      <div className="mx-5 mb-5 rounded-xl border border-cyan-300/20 bg-cyan-300/[0.07] p-4 text-center">
        <div className="text-[10px] font-black uppercase tracking-[0.2em] text-cyan-200/70">
          Alpha Pick
        </div>
        <div className="mt-1 text-2xl font-black text-cyan-200">OVER 257.5</div>
      </div>

      <div className="border-t border-white/10 px-5 py-4 text-sm leading-6 text-slate-400">
        The sportsbook line is 257.5 yards and Alpha projects 271.8. Because the
        projection is 14.3 yards above the market, the model leans OVER. The edge
        shows the size of that disagreement; it does not guarantee the outcome.
      </div>
    </div>
  );
}

function ExampleMLB({ college = false }: { college?: boolean }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-slate-950/70">
      <div className="border-b border-white/10 px-5 py-4">
        <div className="text-xs font-black uppercase tracking-[0.2em] text-pink-200/70">
          {college ? "NCAA Baseball Research Example" : "MLB Research Example"}
        </div>
        <div className="mt-1 text-lg font-black text-white">
          Building a Full Matchup Read
        </div>
      </div>

      <div className="grid gap-3 p-5 sm:grid-cols-2">
        {[
          [
            "Pitching",
            college ? "Compare recorded pitcher workload, ERA, WHIP and strikeout rates; independently confirm the starter." : "Review the starter, bullpen and the skills that directly affect the market you are considering.",
          ],
          [
            "Hitting",
            college ? "Compare observed AVG, OPS and HR frequency, then independently confirm the batting order." : "Check the lineup's power, contact and relevant handedness splits.",
          ],
          [
            "Environment",
            college ? "Confirm venue, scheduled game length and weather separately when the site has no verified reports." : "Use park, temperature, wind, humidity and roof status to understand run and HR conditions.",
          ],
          [
            "Market",
            "Compare Alpha's projection with the current sportsbook price or line and decide whether the gap is meaningful.",
          ],
        ].map(([title, text]) => (
          <div
            key={title}
            className="rounded-xl border border-white/10 bg-white/[0.035] p-4"
          >
            <div className="font-black text-white">{title}</div>
            <div className="mt-2 text-sm leading-6 text-slate-400">{text}</div>
          </div>
        ))}
      </div>

      <div className="border-t border-white/10 px-5 py-4 text-sm leading-6 text-slate-400">
        {college ? "For a hypothetical game, compare both teams’ observed run scoring and prevention with the projected total and actual market. Historical batting or pitching rates are supporting context, not independent game-specific player projections." : "The strongest MLB reads usually come from several pieces of evidence pointing in the same direction. A favorable weather environment alone is not enough if the pitching matchup, lineup or market does not support it."}
      </div>
    </div>
  );
}

function ExampleCollege({ basketball }: { basketball: boolean }) {
  const line = basketball ? 145.5 : 48.5;
  const projected = basketball ? 149 : 51;
  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-slate-950/70">
      <div className="border-b border-white/10 px-5 py-4">
        <div className="text-xs font-black uppercase tracking-[0.2em] text-cyan-200/70">Illustrative Example — Not A Live Market</div>
        <div className="mt-1 text-lg font-black text-white">Full Game Total</div>
      </div>
      <div className="grid gap-3 p-5 sm:grid-cols-3">
        {[["Example Market Total",line.toFixed(1)],["Example Projected Total",projected.toFixed(1)],["Difference","+"+(projected-line).toFixed(1)+" points"]].map(([label,value])=>(
          <div key={label} className="rounded-xl border border-white/10 bg-white/[0.035] p-4 text-center">
            <div className="text-[10px] font-black uppercase tracking-[0.16em] text-slate-500">{label}</div>
            <div className="mt-1 text-xl font-black text-white">{value}</div>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10 px-5 py-4 text-sm leading-6 text-slate-400">
        The hypothetical projected total is above the example market line. That difference measures points, not the probability of an over. A model probability requires the estimated scoring distribution, and a real comparison requires an available sportsbook price. These are teaching numbers, not current Alpha projections.
      </div>
    </div>
  );
}

function ExampleMLS() {
  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-slate-950/70">
      <div className="border-b border-white/10 px-5 py-4">
        <div className="text-xs font-black uppercase tracking-[0.2em] text-cyan-200/70">Example — Hypothetical Numbers</div>
        <div className="mt-1 text-lg font-black text-white">Reading A Regulation Goal Total</div>
      </div>
      <div className="grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-4">
        {[["Away Goals","1.1"],["Home Goals","1.7"],["Projected Total","2.8"],["Market Total","2.5"]].map(([label,value])=>(
          <div key={label} className="rounded-xl border border-white/10 bg-white/[0.035] p-4 text-center">
            <div className="text-[10px] font-black uppercase tracking-[0.16em] text-slate-500">{label}</div>
            <div className="mt-2 text-xl font-black text-white">{value}</div>
          </div>
        ))}
      </div>
      <div className="mx-5 mb-5 rounded-xl border border-cyan-300/20 bg-cyan-300/[0.07] p-4 text-center">
        <div className="text-[10px] font-black uppercase tracking-[0.2em] text-cyan-200/70">Projected Total Minus Market</div>
        <div className="mt-1 text-2xl font-black text-cyan-200">+0.3 goals</div>
      </div>
      <div className="border-t border-white/10 px-5 py-4 text-sm leading-6 text-slate-400">The projected total is 0.3 goals above the example market. That is a difference in expected goals, not a 30% win probability. Outcome probabilities require the scoring distribution, and real market comparisons require verified prices. These figures are illustrative, not live projections.</div>
    </div>
  );
}

function internationalGuide(sport: InternationalSport) {
  const baseball = sport === "International Baseball";
  const boxing = sport === "International Boxing";
  const soccer = sport === "International Soccer";
  const unit = baseball ? "runs" : soccer || sport === "International Hockey" ? "goals" : "points";
  const competition = internationalSports.find(item => item.label === sport);
  const markets: GuideItem[] = boxing ? [
    {title:"Moneyline",text:"The selected fighter must win under the sportsbook's settlement rules. Draws and no contests may be voided."},
    {title:"Method of Victory",text:"A fighter may win by knockout, technical knockout or decision. Only compare a model estimate with the matching quoted outcome when available."},
    {title:"Round Totals",text:"Compare the round threshold with the expected fight duration, where supported. Check the book's exact settlement rules."},
  ] : [
    {title:soccer?"Three-Way Moneyline":"Moneyline",text:soccer?"Regulation soccer markets include home win, draw and away win. Advancement and extra time are separate markets.":"A team-win market. Check whether ties, overtime or extra innings are included under the market rules."},
    {title:baseball?"Run Lines":soccer?"Goal Handicaps":sport==="International Hockey"?"Puck Lines":"Spreads",text:"A handicap adjusts the final score for settlement. The selected team must cover the quoted line."},
    {title:"Over / Under",text:"Compare the combined projected "+unit+" with the quoted game total. An exact match on a whole-number line may result in a push."},
    {title:"Projected Score",text:"Expected "+unit+" for each team, rather than a guaranteed final score. Decimal estimates are normal."},
  ];
  return {
    intro: baseball?"International Baseball focuses on team-level historical scoring, game projections and available sportsbook markets for NPB, KBO and the World Baseball Classic. Individual hitter and pitcher statistics are not part of this section.": "International "+sport.replace("International ","")+" covers "+(competition?.leagues.join(", ")??"international competition")+". Use published matchup information, historical performance and verified market comparisons when available. Unpublished sections do not imply confirmed data.",
    slate:"Choose a competition and slate, then select a matchup. All displayed start times use Central Time. Previous Slate refers to archived results, Next Slate to the current slate, and Future Slate to upcoming games.",
    stats:boxing?"Review verified fighter records, opponent quality and fight conditions when published.":"Compare teams within the same competition using recorded scoring and defensive performance. Do not assume statistics transfer between leagues.",
    example:"Compare the model estimate with the matching market and verify the settlement conditions. Never treat an unavailable projection or price as a zero.",
    data:[...markets,{title:"Model Probability",text:"Estimated likelihood of the specific outcome. It is not a guarantee or a sportsbook price."},{title:"Margin Edge",text:"The difference between a projected margin or total and its corresponding market line. It is not itself a probability."},{title:"Previous Slate",text:"When archived pregame selections and verified results are available, wins, losses and pushes are displayed separately."}],
    pages:[
      {name:"Slate Summary",text:"Choose a league and matchup, then review the available schedule and matchup information."},
      {name:"Previous / Next / Future Slate",text:"Switch between archived, current and upcoming slate dates."},
      ...(boxing?[{name:"Fighters",text:"Review verified fighter information when available."},{name:"Rankings",text:"Compare published rankings and records when available."}]:[{name:"Teams",text:"Compare team results and scoring trends within the same competition."},...(!baseball?[{name:"Players",text:"Review recorded player statistics when available."},{name:"Injury Report",text:"Check published availability reports and independently confirm participation."}]:[])]),
      {name:"Projections",text:"Review model estimates alongside matching sportsbook markets when both are available."},
      {name:"Alpha Picks",text:"Browse available Straight Bets, Parlays and Lottos. Empty categories mean no qualifying selections have been published."},
      {name:"How To",text:"Use this guide to interpret the available statistics, projections and markets."},
    ],
    tips:["Confirm the league, matchup and Central Time start.","Compare the same market and settlement period.","Check current availability and conditions independently.","Treat missing data as unavailable, not zero.","Combined parlay odds and probabilities are indicative.","Review archived results without assuming past performance guarantees future results."],
  };
}

function InternationalExample({sport}:{sport:InternationalSport}) {
  const boxing=sport==="International Boxing";
  const values=boxing?[["Example outcome","Fighter win"],["Example model probability","60%"],["Example quoted odds","+100"]]:sport==="International Baseball"?[["Example market total","8.5 runs"],["Example projected total","9.2 runs"],["Difference","+0.7 runs"]]:sport==="International Basketball"?[["Example market total","155.5 points"],["Example projected total","159 points"],["Difference","+3.5 points"]]:sport==="International Hockey"?[["Example market total","5.5 goals"],["Example projected total","5.9 goals"],["Difference","+0.4 goals"]]:[["Example market total","2.5 goals"],["Example projected total","2.8 goals"],["Difference","+0.3 goals"]];
  return <div className="overflow-hidden rounded-2xl border border-white/10 bg-slate-950/70">
    <div className="border-b border-white/10 px-5 py-4 text-xs font-black uppercase tracking-[0.2em] text-cyan-200/70">Illustrative Example — Not A Live Market</div>
    <div className="grid gap-3 p-5 sm:grid-cols-3">{values.map(([label,value])=><div key={label} className="rounded-xl border border-white/10 bg-white/[0.035] p-4 text-center"><div className="text-xs font-black uppercase text-slate-500">{label}</div><div className="mt-2 text-xl font-black text-white">{value}</div></div>)}</div>
    <p className="border-t border-white/10 px-5 py-4 text-sm leading-6 text-slate-400">{boxing?"The illustrative probability and quoted price describe the same outcome. Neither is a live selection.":"The difference is expressed in scoring units, not win probability. A real probability requires a scoring distribution and a verified market."}</p>
  </div>;
}

export default function SportHowToPage({ sport }: SportHowToPageProps) {
  const isNFL = sport === "NFL";
  const isCollegeBaseball = sport === "NCAA Baseball";
  const collegeGuide = sport === "NCAA Football" || sport === "NCAA Basketball" ? collegeGuides[sport] : null;
  const international = internationalSports.find(item=>item.label===sport);
  const internationalData = international ? internationalGuide(international.label) : null;
  const guide = internationalData ?? (sport === "MLS" ? mlsGuide : collegeGuide);
  const dataItems = guide?.data ?? (isNFL ? nflData : isCollegeBaseball ? ncaaBaseballData : mlbData);
  const pageGuides = guide?.pages ?? (isNFL ? nflPages : isCollegeBaseball ? ncaaBaseballPages : mlbPages);
  const tips = guide?.tips ?? (isNFL ? quickTipsNFL : isCollegeBaseball ? quickTipsNCAABaseball : quickTipsMLB);
  const steps = international ? ["Choose the league and slate.","Select a matchup.","Review available historical results and conditions.","Open Projections and compare the matching market.","Review Alpha Picks when qualifying selections are available.","Check Previous Slate for archived results."] : guide ? workflow.map((step,index)=>index===3 ? (sport==="NCAA Football" ? "Review injury reports and independently confirm weather and roster availability." : "Review injury reports and independently confirm starting lineups.") : step) : workflow;

  return (
    <div className="space-y-5 pt-4">
      <section className="glass rounded-3xl px-6 py-8 text-center sm:px-8">
        <div className="text-xs font-black uppercase tracking-[0.3em] text-cyan-200/70">
          Alpha Wagerz {sport}
        </div>

        <h1 className="mt-2 text-3xl font-black neon-text sm:text-5xl">
          How To Use Alpha Wagerz
        </h1>

        <p className="mx-auto mt-3 max-w-3xl text-sm font-bold leading-6 text-slate-400">
          Learn how to read the {sport} data, understand the model, compare Alpha
          with sportsbook markets, and use every page as part of one complete
          research process.
        </p>

        <div className="mt-5 flex justify-center">
          <div className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-5 py-2 text-xs font-black uppercase tracking-[0.18em] text-cyan-200">
            Alpha Wagerz Guide to Success
          </div>
        </div>
      </section>

      <section className="glass rounded-3xl p-5 sm:p-6">
        <SectionHeading
          eyebrow="Getting Started"
          title="What Alpha Wagerz Is Showing You"
          text={
            guide ? guide.intro : isNFL
              ? "Alpha Wagerz combines NFL slate information, player and team data, matchup history, weather, injuries, projections and sportsbook markets so you can research a bet from several angles instead of relying on one number."
              : isCollegeBaseball ? "Alpha Wagerz NCAA Baseball brings together historical college batting, pitching and team results, scheduled matchups, preliminary full-game projections and available sportsbook markets. Coverage varies by season; unsupported data remains unavailable." : "Alpha Wagerz combines MLB slate information, pitching, hitting, matchup context, park and weather conditions, projections and sportsbook markets so you can research the entire game environment before deciding on a play."
          }
        />

        <div className="grid gap-3 md:grid-cols-3">
          {[
            {
              icon: <BookOpen size={20} />,
              title: "Context First",
              text: "Start with the matchup before jumping directly to the market.",
            },
            {
              icon: <LineChart size={20} />,
              title: "Model Second",
              text: "Understand what Alpha projects and why the matchup may support it.",
            },
            {
              icon: <Target size={20} />,
              title: "Market Last",
              text: "Compare the projection with the actual sportsbook number and decide whether the difference is worth acting on.",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-5"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-300/20 bg-cyan-300/10 text-cyan-200">
                {item.icon}
              </div>
              <div className="mt-4 font-black text-white">{item.title}</div>
              <div className="mt-2 text-sm leading-6 text-slate-400">{item.text}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="glass rounded-3xl p-5 sm:p-6">
        <SectionHeading
          eyebrow="The Alpha Workflow"
          title="Use The Site In This Order"
          text="You do not have to follow this sequence every time, but it is a strong default workflow for researching a new game or market."
        />

        <div className="grid gap-3 md:grid-cols-2">
          {steps.map((step, index) => (
            <div
              key={step}
              className="flex gap-4 rounded-2xl border border-white/10 bg-slate-950/55 p-4"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-pink-300/20 bg-pink-300/10 text-sm font-black text-pink-200">
                {index + 1}
              </div>
              <div className="pt-1 text-sm font-bold leading-6 text-slate-300">{step}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="glass rounded-3xl p-5 sm:p-6">
        <SectionHeading
          eyebrow="How To Read The Slate"
          title="The Slate Is Your Starting Point"
          text={
            guide ? guide.slate : isNFL
              ? "Use the game ticker to select a matchup. The selected game drives the context shown throughout the slate. In opponent-history tables, use the position filters and clickable column headers to isolate the data that matters."
              : isCollegeBaseball ? "Choose Current Slate or Next Slate and select a matchup from the ticker. The hitter and pitcher tables show recorded season performance, not confirmed starters. Game-specific home run and matchup history models are not yet published." : "Use the game selector to move through the day's matchups. Keep the selected game in mind as you move into pitching, hitting, weather and projection pages so every stat is being read in the correct matchup context."
          }
        />

        <div className="grid gap-3 lg:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <MousePointerClick className="text-cyan-200" size={22} />
            <div className="mt-3 font-black text-white">Select The Game</div>
            <p className="mt-2 text-sm leading-6 text-slate-400">
              Start by clicking the matchup you want to research. Do not compare unrelated
              stats before confirming which game is active.
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <BarChart3 className="text-cyan-200" size={22} />
            <div className="mt-3 font-black text-white">Read The Relevant Stats</div>
            <p className="mt-2 text-sm leading-6 text-slate-400">
              {guide ? guide.stats : isCollegeBaseball ? "Focus on the relevant baseball statistics: run scoring for totals, run prevention for team matchups and workload for pitcher statistics." : "Focus on the statistics connected to your market. Passing yards, for example, should be researched differently than an anytime TD or an MLB home-run market."}
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <Activity className="text-cyan-200" size={22} />
            <div className="mt-3 font-black text-white">Add Context</div>
            <p className="mt-2 text-sm leading-6 text-slate-400">
              Opponent, injuries, weather, role, recent usage and the market all help explain
              whether a raw statistic is meaningful today.
            </p>
          </div>
        </div>
      </section>

      <section className="glass rounded-3xl p-5 sm:p-6">
        <SectionHeading
          eyebrow="What The Data Means"
          title={`${sport} Data Dictionary`}
          text="These are the core ideas to understand before using the numbers to make a decision."
        />

        <div className="grid gap-3 md:grid-cols-2">
          {dataItems.map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-5"
            >
              <div className="flex items-center gap-3">
                <Info size={18} className="text-cyan-200" />
                <div className="font-black text-white">{item.title}</div>
              </div>
              <p className="mt-3 text-sm leading-6 text-slate-400">{item.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="glass rounded-3xl p-5 sm:p-6">
        <SectionHeading
          eyebrow="How To Use Each Page"
          title={`Getting The Most From Alpha Wagerz ${sport}`}
          text="Each page answers a different question. The goal is to combine them rather than treating any one page as the entire handicapping process."
        />

        <div className="space-y-3">
          {pageGuides.map((page, index) => (
            <div
              key={page.name}
              className="grid gap-3 rounded-2xl border border-white/10 bg-slate-950/55 p-5 md:grid-cols-[180px_1fr]"
            >
              <div>
                <div className="text-[10px] font-black uppercase tracking-[0.18em] text-cyan-200/60">
                  Page {index + 1}
                </div>
                <div className="mt-1 font-black text-white">{page.name}</div>
              </div>
              <div className="text-sm leading-6 text-slate-400">{page.text}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="glass rounded-3xl p-5 sm:p-6">
        <SectionHeading
          eyebrow="How To Build A Bet"
          title={international ? `Building An ${sport} Matchup Read` : sport === "MLS" ? "Building An MLS Matchup Read" : collegeGuide ? `Building An ${sport} Matchup Read` : isNFL ? "Reading A Player Prop" : isCollegeBaseball ? "Building An NCAA Baseball Matchup Read" : "Building An MLB Matchup Read"}
          text={
            guide ? guide.example : isNFL
              ? "When a player has sportsbook markets available, click the player's name. Alpha can show the sportsbook line beside the model projection so the market disagreement is easy to understand."
              : isCollegeBaseball ? "Compare the college team scoring baseline with the actual sportsbook market. Use recorded hitter and pitcher statistics as context, and independently verify unavailable lineup and weather information." : "MLB research is strongest when the pitcher, lineup, splits, environment and market all support the same general conclusion."
          }
        />

        {international ? <InternationalExample sport={international.label}/> : sport === "MLS" ? <ExampleMLS /> : collegeGuide ? <ExampleCollege basketball={sport==="NCAA Basketball"} /> : isNFL ? <ExampleNFL /> : <ExampleMLB college={isCollegeBaseball} />}
      </section>

      <section className="glass rounded-3xl p-5 sm:p-6">
        <SectionHeading
          eyebrow="Use The Website To Its Fullest"
          title="Do Not Stop At The First Good Number"
        />

        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: <Trophy size={20} />,
              title: "Start Broad",
              text: "Understand the game before narrowing into one player or market.",
            },
            {
              icon: <CloudSun size={20} />,
              title: "Check Conditions",
              text: "Weather and availability can change the meaning of earlier research.",
            },
            {
              icon: <Crosshair size={20} />,
              title: "Compare To Market",
              text: "A projection becomes most actionable when you compare it with the real line.",
            },
            {
              icon: <Sparkles size={20} />,
              title: "Look For Agreement",
              text: "The best research often has several independent signals pointing the same way.",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-5"
            >
              <div className="text-cyan-200">{item.icon}</div>
              <div className="mt-3 font-black text-white">{item.title}</div>
              <div className="mt-2 text-sm leading-6 text-slate-400">{item.text}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="glass rounded-3xl p-5 sm:p-6">
        <SectionHeading eyebrow="Quick Tips" title="Important Things To Remember" />

        <div className="grid gap-3 md:grid-cols-2">
          {tips.map((tip) => (
            <div
              key={tip}
              className="flex gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4"
            >
              <ListChecks size={18} className="mt-0.5 shrink-0 text-cyan-200" />
              <div className="text-sm font-bold leading-6 text-slate-300">{tip}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-3xl border border-pink-300/15 bg-pink-300/[0.05] p-5 sm:p-6">
        <div className="flex gap-4">
          <ShieldAlert size={24} className="mt-1 shrink-0 text-pink-200" />
          <div>
            <div className="font-black text-white">Use Alpha As A Research Tool</div>
            <p className="mt-2 text-sm leading-6 text-slate-400">
              Alpha Wagerz projections, rankings, edges and picks are analytical outputs.
              They help organize information and identify possible market disagreements,
              but they do not guarantee results. Markets, injuries, lineups and conditions
              can change, so always confirm the latest information before making a decision.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
