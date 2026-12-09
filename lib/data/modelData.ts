import {readSportsArray} from "./readSportsData";

export type AnyRecord = Record<string, any>;

export async function getAllGames(): Promise<AnyRecord[]> {
  return readSportsArray<AnyRecord>("all_games.json");
}

export async function getAllHitters() {
  const games = await getAllGames();
  const hitters: AnyRecord[] = [];

  for (const game of games) {
    const hittersObj = game.hitters || {};

    for (const side of ["away", "home"]) {
      const team = side === "away" ? game.away_team : game.home_team;

      for (const hitter of hittersObj[side] || []) {
        hitters.push({
          ...hitter,
          game: game.game,
          game_id: game.game_id,
          team,
          side,
          venue: game.venue,
          weather: game.weather,
        });
      }
    }
  }

  return hitters;
}

export async function getTopHitters(limit = 50) {
  return (await getAllHitters())
    .filter((hitter) => hitter.Likely !== "" && hitter.Likely !== undefined)
    .sort((a, b) => Number(b.Likely || 0) - Number(a.Likely || 0))
    .slice(0, limit);
}

export async function getAllPitchers() {
  const games = await getAllGames();
  const pitchers: AnyRecord[] = [];

  for (const game of games) {
    for (const pitcher of game.pitchers || []) {
      pitchers.push({
        ...pitcher,
        game: game.game,
        game_id: game.game_id,
        venue: game.venue,
      });
    }
  }

  return pitchers;
}

export async function getGameProjections(): Promise<AnyRecord[]> {
  return readSportsArray<AnyRecord>("game_projections.json");
}
