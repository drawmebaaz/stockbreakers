import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import {
  User,
  Holding,
  Order,
  Transaction,
  TradePlan,
  EquitySnapshot,
  RiskSettings,
} from "../models/index.js";
import { placeOrder, cancelOrder, attemptFillOrder } from "../services/orderEngine.js";
import { getQuote, updatePrices } from "../utils/priceStore.js";

// Exercise the service against validated Mongoose documents without an external DB.
// These fakes do not model MongoDB transaction or concurrency guarantees.
test("order service integrates holdings, reservations, orders and snapshots", async (t) => {
  const user = new User({ name: "Test Trader", email: "test@local.test", cashBalance: 50000 });
  const holdings = [],
    orders = [],
    fills = [],
    snapshots = [],
    plans = [];
  const saveDoc = async function () {
    await this.validate();
    return this;
  };
  for (const [Model, docs] of [
    [User, [user]],
    [Holding, holdings],
    [Transaction, fills],
    [Order, orders],
    [EquitySnapshot, snapshots],
    [TradePlan, plans],
  ]) {
    const match = (filter) => (doc) =>
      Object.entries(filter).every(([k, v]) => k === "$expr" || String(doc[k]) === String(v));
    t.mock.method(Model.prototype, "save", saveDoc);
    t.mock.method(Model.prototype, "deleteOne", async function () {
      docs.splice(docs.indexOf(this), 1);
    });
    t.mock.method(Model, "findById", async (id) => docs.find((d) => String(d._id) === String(id)));
    t.mock.method(Model, "findOne", async (f) => docs.find(match(f)));
    t.mock.method(Model, "find", async (f) => docs.filter(match(f)));
    t.mock.method(Model, "create", async (data) => {
      const doc = new Model(data);
      await doc.validate();
      docs.push(doc);
      return doc;
    });
    t.mock.method(Model, "findOneAndUpdate", async (f, update) => {
      const doc = docs.find(match(f));
      if (!doc) return null;
      for (const [k, v] of Object.entries(update.$inc || {})) doc[k] += v;
      return doc.save();
    });
    t.mock.method(Model, "findByIdAndUpdate", async (id, update) =>
      Model.findOneAndUpdate({ _id: id }, update),
    );
  }
  t.mock.method(RiskSettings, "findOneAndUpdate", async () => new RiskSettings({ userId: user._id }));
  updatePrices();
  const q = getQuote("AAPL");
  const buy = {
    ticker: "AAPL",
    side: "BUY",
    type: "LIMIT",
    limitPrice: q.ask,
    quantity: 4,
    idempotencyKey: "integration-buy",
    tradePlan: { thesis: "Opening range", stopLoss: 170, targetPrice: 210 },
  };
  const result = await placeOrder(user, buy);
  assert.equal(result.order.status, "FILLED");
  assert.equal(result.order.avgFillPrice, q.ask);
  assert.equal(fills[0].avgCostBefore, null);
  assert.equal(plans.length, 1);
  assert.equal(user.reservedCash, 0);
  assert.equal(holdings[0].quantity, 4);
  assert.equal((await placeOrder(user, buy)).idempotent, true);
  assert.equal(fills.length, 1);
  const pending = await placeOrder(user, {
    ...buy,
    side: "SELL",
    limitPrice: 210,
    tradePlan: undefined,
    idempotencyKey: "integration-sell",
  });
  assert.equal(pending.order.status, "PENDING");
  assert.equal(holdings[0].reservedQuantity, 4);
  await cancelOrder(user._id, String(pending.order._id));
  assert.equal(holdings[0].reservedQuantity, 0);
  assert.equal((await attemptFillOrder(String(pending.order._id))).order.status, "CANCELLED");
  const sold = await placeOrder(user, {
    ...buy,
    side: "SELL",
    limitPrice: q.bid,
    tradePlan: undefined,
    idempotencyKey: "integration-sell-now",
  });
  assert.equal(sold.order.status, "FILLED");
  assert.equal(fills.length, 2);
  assert.equal(snapshots.length, 2);
  assert.equal(holdings.length, 0);
  assert.equal(sold.order.avgFillPrice, q.bid);
  assert.ok(Math.abs(user.cashBalance - (50000 - fills[0].total + fills[1].total)) < 0.001);
});
