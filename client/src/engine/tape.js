// Fractional returns are anchored to a scenario envelope, then perturbed
// with a seeded Brownian bridge. Noise cancels at each control point.
export function rngFor(key) {
  let state = 2166136261;
  for (const c of key) state = Math.imul(state ^ c.charCodeAt(0), 16777619);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function bridge(key, knots, count, noise) {
  const rng = rngFor(key),
    path = [knots[0]];
  for (let j = 1; j < knots.length; j++) {
    const n = Math.round((j * (count - 1)) / (knots.length - 1)) - path.length + 1;
    const walk = [0];
    for (let i = 1; i <= n; i++) walk.push(walk.at(-1) + (rng() + rng() + rng() - 1.5) * noise);
    for (let i = 1; i <= n; i++)
      path.push(knots[j - 1] + ((knots[j] - knots[j - 1]) * i) / n + walk[i] - (walk[n] * i) / n);
  }
  return path;
}
export const OPEN = 570;
export const clockLabel = (minutes) =>
  [Math.floor(minutes / 60) % 24, Math.floor(minutes) % 60]
    .map((v) => String(v).padStart(2, "0"))
    .join(":");
const moves = {
  NVDA: 4.32,
  AAPL: 1.81,
  MSFT: -0.92,
  JPM: 1.47,
  GOOGL: -1.58,
  TSLA: -2.37,
  META: 1.29,
  AMZN: 2.03,
  V: 0.67,
  WMT: -0.25,
  PLTR: 3.12,
  NFLX: 1.98,
  COIN: -3.21,
  JNJ: 0.5,
  DIS: -0.71,
};
const factors = [
  0, 0.12, 0.04, 0.21, 0.19, 0.39, 0.35, 0.46, 0.24, 0.19, 0.36, 0.33, 0.62, 0.58, 0.73, 0.68, 0.78,
  0.59, 0.71, 0.67, 0.94, 0.9, 1.04, 0.96, 1,
];
export function seedSeries({ ticker, price }) {
  const delta = moves[ticker] || 0,
    base = price / (1 + delta / 100),
    rng = rngFor(ticker);
  const shape = factors.map((m, i) =>
    i === 0 ? 0 : i === factors.length - 1 ? delta : m * delta + (rng() - 0.5) * 0.74,
  );
  return bridge(ticker + "-open", shape, 301, 0.23).map((v) =>
    Number((base * (1 + v / 100)).toFixed(2)),
  );
}
