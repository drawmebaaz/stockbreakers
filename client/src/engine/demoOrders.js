import {
  calculateRiskPlan,
  calculateSlippage,
  executionPrice,
  roundMoney as round,
} from "./tradingMath.js";

const id = () => Date.now() + "-" + Math.random().toString(36).slice(2);
const now = () => new Date().toISOString();
const holdingFor = (state, ticker) => state.holdings.find((h) => h.ticker === ticker);
const crosses = (order, stock) =>
  order.type === "MARKET" ||
  (order.side === "BUY" ? stock.ask <= order.limitPrice : stock.bid >= order.limitPrice);
const check = (valid, msg) => {
  if (!valid) throw new Error(msg);
};
export function release(state, order, status) {
  const h = holdingFor(state, order.ticker);
  if (h)
    h.reservedQuantity = Math.max(0, (h.reservedQuantity || 0) - (order.reservedShareQuantity || 0));
  state.user.reservedCash = round(
    Math.max(0, (state.user.reservedCash || 0) - (order.reservedCashAmount || 0)),
  );
  if (order.reservationStatus === "RESERVED") {
    order.reservationStatus = status === "FILLED" ? "CONSUMED" : "RELEASED";
    order.reservationReleasedAt = now();
  }
  Object.assign(order, {
    status,
    canCancel: false,
    reservedShareQuantity: 0,
    reservedCashAmount: 0,
    updatedAt: now(),
  });
  if (status === "CANCELLED") order.cancelledAt = now();
}
function fill(state, order, stock) {
  const { ticker, side, quantity, type, limitPrice } = order;
  const buy = side === "BUY";
  const { price, slippage } = executionPrice({ quote: stock, side, quantity, type, limitPrice });
  const total = round(price * quantity);
  let h = holdingFor(state, ticker);
  const avgCostBefore = h?.avgCost;
  const available = round(
    state.user.cashBalance - (state.user.reservedCash || 0) + (order.reservedCashAmount || 0),
  );
  const shares = (h?.quantity || 0) - (h?.reservedQuantity || 0) + (order.reservedShareQuantity || 0);
  if (buy ? total > available : quantity > shares) {
    release(state, order, "REJECTED");
    order.rejectionReason = buy ? "Insufficient available cash" : "Not enough available shares";
    return;
  }
  release(state, order, "FILLED");
  if (!h) {
    h = { ticker, quantity: 0, totalInvested: 0 };
    state.holdings.push(h);
  }
  state.user.cashBalance = round(state.user.cashBalance + (buy ? -total : total));
  h.quantity += buy ? quantity : -quantity;
  if (buy) {
    h.totalInvested = round(h.totalInvested + total);
    h.avgCost = round(h.totalInvested / h.quantity, 4);
  } else {
    h.totalInvested = round(Math.max(0, h.totalInvested - h.avgCost * quantity));
    order.realizedPnl = round((price - h.avgCost) * quantity);
    if (!h.quantity) state.holdings = state.holdings.filter((x) => x !== h);
  }
  Object.assign(order, {
    filledQuantity: quantity,
    remainingQuantity: 0,
    avgFillPrice: price,
    actualSlippage: round(slippage * quantity, 4),
    spreadPaid: round(stock.spread * quantity, 4),
    filledAt: now(),
  });
  const transaction = {
    _id: "demo-txn-" + id(),
    ticker,
    side,
    type: side.toLowerCase(),
    orderId: order._id,
    orderType: type,
    tradePlanId: order.tradePlanId,
    quantity,
    price,
    total,
    filledQuantity: quantity,
    fillPrice: price,
    bid: stock.bid,
    ask: stock.ask,
    slippage: order.actualSlippage,
    spreadPaid: order.spreadPaid,
    realizedPnl: order.realizedPnl ?? null,
    positionAfter: h.quantity,
    avgCostBefore,
    createdAt: now(),
  };
  state.transactions.unshift(transaction);
  return transaction;
}
export function submit(state, body, stock, totalEquity) {
  const { idempotencyKey: key, side, type, tradePlan: plan } = body;
  check(typeof key === "string" && key.length >= 8, "An order key is required");
  const prior = state.orders.find((o) => o.idempotencyKey === key);
  if (prior) return { order: prior, idempotent: true };
  check(stock && stock.ticker === body.ticker, "Unknown symbol");
  check(["MARKET", "LIMIT"].includes(type) && ["BUY", "SELL"].includes(side), "Invalid order");
  const ticker = stock.ticker,
    quantity = Number(body.quantity),
    limitPrice = type === "LIMIT" ? Number(body.limitPrice) : null;
  check(
    Number.isInteger(quantity) && quantity >= 1 && quantity <= 100000,
    "Enter 1 to 100,000 whole shares",
  );
  check(
    type !== "LIMIT" ||
      (limitPrice >= 0.01 && limitPrice <= 100000 && +limitPrice.toFixed(4) === limitPrice),
    "Use a positive limit with at most four decimals",
  );
  const estimatedSlippage = Math.abs(calculateSlippage({ side, quantity, quote: stock }));
  const order = {
    _id: "demo-order-" + id(),
    ticker,
    side,
    type,
    quantity,
    limitPrice,
    estimatedSlippage,
    idempotencyKey: key,
    status: "PENDING",
    filledQuantity: 0,
    remainingQuantity: quantity,
    avgFillPrice: 0,
    requestedPrice: stock.price,
    requestedAsk: stock.ask,
    requestedBid: stock.bid,
    createdAt: now(),
    updatedAt: now(),
    expiresAt: new Date(Date.now() + 86400000).toISOString(),
    canCancel: true,
    reservationStatus: "NONE",
  };
  const buy = side === "BUY",
    h = holdingFor(state, ticker);
  if (!crosses(order, stock)) {
    const cash = buy ? round((limitPrice + estimatedSlippage) * quantity) : 0;
    check(
      cash <= round(state.user.cashBalance - (state.user.reservedCash || 0)),
      "Insufficient cash for this reservation",
    );
    check(
      buy || quantity <= (h?.quantity || 0) - (h?.reservedQuantity || 0),
      "Insufficient shares for this reservation",
    );
    state.user.reservedCash = round((state.user.reservedCash || 0) + cash);
    if (!buy) h.reservedQuantity = (h.reservedQuantity || 0) + quantity;
    Object.assign(order, {
      reservationStatus: "RESERVED",
      reservationCreatedAt: now(),
      reservedCashAmount: cash,
      reservedShareQuantity: buy ? 0 : quantity,
    });
  }
  if (
    plan &&
    (plan.thesis?.trim() || plan.invalidationReason?.trim() || plan.stopLoss || plan.targetPrice)
  ) {
    const risk = calculateRiskPlan({
      side,
      entryPrice: limitPrice || (buy ? stock.ask : stock.bid),
      quantity,
      totalEquity,
      maxRiskPerTradePercent: state.riskSettings.maxRiskPerTradePercent,
      stopLoss: plan.stopLoss,
      targetPrice: plan.targetPrice,
    });
    order.tradePlanId = "demo-plan-" + id();
    order.plan = {
      ...plan,
      ...risk,
      _id: order.tradePlanId,
      orderId: order._id,
      ticker,
      side,
      createdAt: order.createdAt,
    };
  }
  state.orders.unshift(order);
  const transaction = crosses(order, stock) ? fill(state, order, stock) : null;
  return { order, transaction };
}
export function match(state, stocks, at = Date.now()) {
  let changed = false;
  for (const o of [...state.orders].reverse()) {
    if (o.status !== "PENDING") continue;
    const quote = stocks.find((s) => s.ticker === o.ticker);
    if (at >= Date.parse(o.expiresAt || o.createdAt) + (o.expiresAt ? 0 : 86400000))
      release(state, o, "EXPIRED");
    else if (quote && crosses(o, quote)) fill(state, o, quote);
    else continue;
    changed = true;
  }
  return changed;
}
