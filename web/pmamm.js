// Static pm-AMM (Paradigm, "pm-AMM: A Uniform AMM for Prediction Markets") for a binary market.
// Reserves x (YES) and y (NO). Invariant: (y - x) * Phi((y - x) / L) + L * phi((y - x) / L) = y.
// YES price = Phi((y - x) / L). Pure functions, no network. This is a paper implementation:
// it prices trades, it does not hold funds.
const SQ2PI = Math.sqrt(2 * Math.PI);
export const phi = (z) => Math.exp(-0.5 * z * z) / SQ2PI;
// Normal CDF, Abramowitz-Stegun 7.1.26 via erf (abs error < 1.5e-7).
export function Phi(z) {
  const s = z < 0 ? -1 : 1, a = Math.abs(z) / Math.SQRT2, t = 1 / (1 + 0.3275911 * a);
  const erf = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a);
  return 0.5 * (1 + s * erf);
}
export const invariant = (x, y, L) => (y - x) * Phi((y - x) / L) + L * phi((y - x) / L) - y;
export const yesPrice = (x, y, L) => Phi((y - x) / L);

// Solve for y given x on the invariant curve (bisection, y > x - 8L .. x + 8L range scan).
export function solveY(x, L) {
  let lo = Math.max(0, x - 10 * L), hi = x + 10 * L + 1;
  const f = (y) => invariant(x, y, L);
  // f is increasing in y near the root for fair pools; expand until sign change.
  let flo = f(lo), fhi = f(hi);
  for (let i = 0; i < 60 && flo * fhi > 0; i++) { hi += 10 * L; fhi = f(hi); }
  if (flo * fhi > 0) throw new Error('no root');
  for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2, fm = f(m); if (flo * fm <= 0) { hi = m; fhi = fm; } else { lo = m; flo = fm; } }
  return (lo + hi) / 2;
}
// Start a pool at 50/50: y = x with (0)*0.5 + L*phi(0) = y  =>  x = y = L / sqrt(2 pi).
export function newPool(L = 100) { const r = L * phi(0); return { L, x: r, y: r, cash: 0 }; }

// Buy `shares` YES tokens out of the pool: trader pays `cost` collateral; pool adds cost as both
// YES and NO (mint a full set), then removes `shares` YES. We solve for cost so the invariant holds.
export function quoteBuy(pool, side, shares) {
  const { L } = pool; const a = side === 'yes' ? 'x' : 'y';
  const f = (c) => { const x = pool.x + c - (side === 'yes' ? shares : 0), y = pool.y + c - (side === 'no' ? shares : 0); return invariant(x, y, L); };
  let lo = 0, hi = shares; // cost never exceeds shares (price <= 1)
  if (f(lo) * f(hi) > 0) throw new Error('trade too large for pool');
  let flo = f(lo);
  for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2, fm = f(m); if (flo * fm <= 0) hi = m; else { lo = m; flo = fm; } }
  const cost = (lo + hi) / 2;
  const next = { L, x: pool.x + cost - (side === 'yes' ? shares : 0), y: pool.y + cost - (side === 'no' ? shares : 0), cash: pool.cash + cost };
  return { cost, avgPrice: cost / shares, next, priceAfter: yesPrice(next.x, next.y, L) };
}
// Spend exactly `budget` collateral on a side: find shares so quoteBuy(...).cost == budget.
export function quoteSpend(pool, side, budget) {
  let lo = 0, hi = budget * 400; // generous upper bound on shares; shrink to feasible range
  while (hi > budget && (() => { try { return quoteBuy(pool, side, hi).cost > budget; } catch { return true; } })()) hi /= 1.5;
  hi = Math.max(hi * 1.5, budget);
  for (let i = 0; i < 120; i++) { const m = (lo + hi) / 2; let c; try { c = quoteBuy(pool, side, m).cost; } catch { c = Infinity; } if (c > budget) hi = m; else lo = m; }
  const q = quoteBuy(pool, side, lo); return { shares: lo, ...q };
}
