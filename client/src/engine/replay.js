import { bridge } from "./tape.js";
import { roundMoney as round } from "./tradingMath.js";
export const scenarios = [
  {
    id: "flash",
    ticker: "NVDA",
    name: "Flash crash",
    base: 875.4,
    notes: [
      [0, "The opening auction clears."],
      [16, "Volume rises ahead of a chipmaker update."],
      [28, "Liquidity dries up. The spread widens."],
      [50, "Trading desks start quoting tighter spreads."],
      [78, "A second burst of selling hits the sector."],
      [98, "Final auction orders arrive."],
    ],
    curve: [
      0, 0.3, 1.2, 0.65, 1.7, 1.28, -0.1, -5.2, -8, -6.9, -8.2, -4.6, -3, -0.8, 0.6, -1.8, -3.5, -1.1,
      0.2, 1.7, 2.1,
    ],
    wide: [28, 51],
  },
  {
    id: "earnings",
    ticker: "TSLA",
    name: "Earnings surprise",
    base: 245.1,
    notes: [
      [0, "A quiet start ahead of results."],
      [17, "The simulated earnings release is due."],
      [31, "Deliveries beat the consensus in this simulation."],
      [60, "A cautious outlook follows the release."],
      [89, "The closing auction approaches."],
    ],
    curve: [
      0, -0.7, -0.2, -1.7, -2, -1.2, -1.5, 5.4, 6.1, 4.2, 7.1, 6.3, 8, 3.5, 2, -2.3, -1.6, -0.3, -0.6,
      1.1, 0.4,
    ],
    wide: [31, 43],
  },
  {
    id: "breakout",
    ticker: "AAPL",
    name: "False breakout",
    base: 189.5,
    notes: [
      [0, "Price settles after the open."],
      [18, "The stock tests its morning high."],
      [38, "Buyers lift offers above resistance."],
      [55, "Order flow reverses."],
      [84, "Volume slows into the close."],
    ],
    curve: [
      0, 0.4, 1.1, 0.5, 0.95, 0.68, 1.03, 0.85, 2.2, 3.1, 3.6, 2, 0.05, -1.5, -0.2, -0.9, -2, -2.3, -1.3,
      -1.9, -2.5,
    ],
    wide: [52, 68],
  },
];
export const LAST = 100,
  START = 10000;
export const generate = (scenario) =>
  bridge("sb1" + scenario.id, scenario.curve, LAST + 1, 0.52).map((v) =>
    round(scenario.base * (1 + v / 100)),
  );
export function replayQuote(scenario, tape, step, buy) {
  const wide = step >= scenario.wide[0] && step < scenario.wide[1];
  return round(tape[step] * (1 + (buy ? 1 : -1) * (wide ? 0.0025 : 0.0006)));
}
export function ledger(scenario, tape, orders, at) {
  let cash = START,
    shares = 0,
    peak = START,
    drawdown = 0;
  const values = [];
  for (let i = 0; i <= at; i++) {
    for (const o of orders.filter((o) => o.i === i)) {
      const price = replayQuote(scenario, tape, i, o.buy);
      if (!Number.isInteger(o.units) || o.units <= 0) throw Error("Use a positive whole number.");
      if (o.buy && round(price * o.units) > cash) throw Error("Not enough replay cash.");
      if (!o.buy && o.units > shares) throw Error("You can only sell shares you hold.");
      shares += o.buy ? o.units : -o.units;
      cash = round(cash + (o.buy ? -1 : 1) * price * o.units);
    }
    const v = round(cash + shares * tape[i]);
    values.push(v);
    peak = Math.max(peak, v);
    drawdown = Math.min(drawdown, (v / peak - 1) * 100);
  }
  return { cash, shares, values, drawdown, pnl: round(values.at(-1) - START) };
}
export function fork(session, at) {
  if (at < 0 || at > session.head || !Number.isInteger(at)) throw Error("Choose a revealed step.");
  return {
    ...session,
    at,
    head: at,
    orders: session.orders.filter((o) => o.i < at),
    reference: { orders: session.orders, head: session.head, at },
  };
}

// Freeze the quote window. Price updates elsewhere must never change a fork.
export function capture(ticker, history) {
  if (history.length < LAST + 1 || !history.slice(-LAST - 1).every((v) => Number.isFinite(v) && v > 0))
    throw Error("Need 101 valid quotes for this replay.");
  return {
    id: "capture",
    ticker,
    name: "Saved price window",
    samples: history.slice(-LAST - 1),
    notes: [
      [0, "Frozen from the trade desk. One step equals one recorded quote."],
      [LAST, "End of the saved price window."],
    ],
    wide: [-1, -1],
  };
}
