import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { match, submit, release } from "../src/engine/demoOrders.js";
import { fork, ledger, scenarios, generate, LAST, START } from "../src/engine/replay.js";
import { seedSeries } from "../src/engine/tape.js";
const account = () => ({
  orders: [],
  transactions: [],
  holdings: [],
  user: { cashBalance: 1000, reservedCash: 0 },
  riskSettings: { maxRiskPerTradePercent: 2 },
});
const quote = {
  ticker: "AAPL",
  price: 100,
  mid: 100,
  ask: 100.05,
  bid: 99.95,
  spread: 0.1,
  volume: 100000,
  liquidityScore: 0.9,
};
const buy = {
  ticker: "AAPL",
  type: "LIMIT",
  side: "BUY",
  quantity: 3,
  limitPrice: 99,
  idempotencyKey: "buy-0001",
};
test("server and browser price and risk helpers are identical", () => {
  const source = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
  assert.equal(source("../src/engine/tradingMath.js"), source("../../server/services/tradingMath.js"));
});
test("a crossing quote consumes the reservation at or below limit just once", () => {
  const a = account();
  const { order } = submit(a, buy, quote, 1000);
  assert.equal(order.status, "PENDING");
  assert.ok(a.user.reservedCash > 297);
  assert.equal(match(a, [quote]), false);
  assert.equal(submit(a, buy, quote, 1000).idempotent, true);
  const touch = { ...quote, price: 98.95, ask: 99, bid: 98.9 };
  assert.ok(match(a, [touch]));
  assert.equal(match(a, [touch]), false);
  assert.equal(a.user.cashBalance, 703);
  assert.equal(a.user.reservedCash, 0);
  assert.equal(a.transactions.length, 1);
  assert.equal(a.holdings[0].quantity, 3);
  assert.equal(order.reservationStatus, "CONSUMED");
});
test("reserved cash and shares cannot be spent twice", () => {
  const a = account();
  const { order } = submit(a, buy, quote, 1000);
  assert.throws(() => submit(a, { ...buy, quantity: 8, idempotencyKey: "buy-0002" }, quote, 1000));
  release(a, order, "CANCELLED");
  assert.equal(a.user.reservedCash, 0);
  submit(a, { ...buy, type: "MARKET", idempotencyKey: "buy-0003" }, quote, 1000);
  const sell = { ...buy, side: "SELL", quantity: 2, limitPrice: 105, idempotencyKey: "sell-0001" };
  const { order: s } = submit(a, sell, quote, 1000);
  assert.throws(() => submit(a, { ...sell, idempotencyKey: "sell-0002" }, quote, 1000));
  assert.ok(match(a, [{ ...quote, bid: 105, ask: 105.1, price: 105.05 }]));
  assert.equal(s.avgFillPrice, 105);
  assert.equal(a.holdings[0].quantity, 1);
  assert.equal(a.holdings[0].reservedQuantity, 0);
  assert.ok(a.transactions[0].realizedPnl > 0);
});
test("expiry and cancellation never generate fills", () => {
  const a = account(),
    { order } = submit(a, buy, quote, 1000);
  assert.ok(match(a, [quote], Date.now() + 86401000));
  assert.equal(order.status, "EXPIRED");
  assert.equal(a.user.reservedCash, 0);
  assert.equal(a.transactions.length, 0);
});
test("invalid quantities and limits never change account state", () => {
  const a = account();
  for (const quantity of [0, -1, Infinity, 1.5, 100001])
    assert.throws(() => submit(a, { ...buy, quantity }, quote, 1000));
  for (const limitPrice of [0, -1, NaN, 0.0001, 100001, 1.23456])
    assert.throws(() => submit(a, { ...buy, limitPrice }, quote, 1000));
  assert.deepEqual(a, account());
});
test("opening histories match simulated quotes exactly", () => {
  const marks = seedSeries({ ticker: "AAPL", price: 189.5 });
  assert.equal(marks.at(-1), 189.5);
  assert.equal(marks.length, 301);
});
test("scenario paths are reproducible and flat cash remains unchanged", () => {
  for (const s of scenarios) {
    const tape = generate(s);
    assert.deepEqual(tape, generate(s));
    assert.equal(tape.length, LAST + 1);
    const r = ledger(s, tape, [], LAST);
    assert.equal(r.cash, START);
    assert.equal(r.pnl, 0);
    assert.equal(r.drawdown, 0);
  }
});
test("a branch preserves its original and cannot use unrevealed prices", () => {
  const scenario = scenarios[0],
    tape = generate(scenario);
  const orders = [
    { i: 20, buy: true, units: 3 },
    { i: 50, buy: false, units: 2 },
  ];
  const state = { at: 80, head: 80, orders };
  const other = fork(state, 50);
  assert.equal(other.orders.length, 1);
  assert.equal(other.reference.orders.length, 2);
  assert.throws(() => fork(state, 81));
  const before = ledger(scenario, tape, orders, 80),
    after = ledger(scenario, tape, other.orders, 80);
  assert.deepEqual(before.values.slice(0, 50), after.values.slice(0, 50));
  assert.notEqual(before.pnl, after.pnl);
  assert.equal(ledger(scenario, tape, orders, 19).cash, START);
});
test("replay prevents shorts, fractions and excessive orders", () => {
  for (const [buy, units] of [
    [false, 1],
    [true, 100],
    [true, 1.2],
    [true, 0],
  ])
    assert.throws(() => ledger(scenarios[0], generate(scenarios[0]), [{ i: 0, buy, units }], 5));
});
test("a captured price window is immutable across incoming quotes", async () => {
  const { capture } = await import("../src/engine/replay.js");
  const history = Array.from({ length: 140 }, (_, i) => 100 + i);
  const run = capture("NVDA", history);
  history.fill(1);
  assert.equal(run.samples[0], 139);
  assert.equal(run.samples.at(-1), 239);
  assert.throws(() => capture("NVDA", [1, 2]));
});
