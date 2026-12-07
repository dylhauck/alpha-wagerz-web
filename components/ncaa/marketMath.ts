// NCAA market math. Never infer an absent sportsbook price.
export function validAmerican(price: unknown): price is number {
  return typeof price === "number" && Number.isFinite(price) && Math.abs(price) >= 100;
}

export function noVigMoneyline(away: unknown, home: unknown): {away: number; home: number} | null {
  if (!validAmerican(away) || !validAmerican(home)) return null;
  const implied = (price: number) => price > 0 ? 100/(100+price) : -price/(100-price);
  const a = implied(away), h = implied(home);
  return {away:a/(a+h),home:h/(a+h)};
}

// Quarter/half integer lines can push. Do not rank them as binary outcomes
// using the continuous normal model until push settlement is modeled.
export function nonPushPointLine(line: unknown): line is number {
  return typeof line === "number" && Number.isFinite(line) && Math.abs(line % 1) === 0.5;
}
