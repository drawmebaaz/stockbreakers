import { submit, release, match } from "../engine/demoOrders.js";
import { calculateDisciplineScore } from "../engine/tradingMath.js";
import { clockLabel, OPEN, seedSeries } from "../engine/tape.js";
import bcrypt from "bcryptjs";
const STORAGE_KEY = "stockbreakers-demo-state";
const DEMO_EMAIL = "demo@stockbreakers.local";
const DEMO_PASSWORD = "DemoPass123!";

const STOCKS = [
  { ticker: "AAPL", name: "Apple Inc.", price: 189.5, sector: "Technology", change: 0 },
  { ticker: "MSFT", name: "Microsoft Corp.", price: 415.2, sector: "Technology", change: 0 },
  { ticker: "GOOGL", name: "Alphabet Inc.", price: 175.8, sector: "Technology", change: 0 },
  { ticker: "AMZN", name: "Amazon.com Inc.", price: 195.6, sector: "Consumer", change: 0 },
  { ticker: "TSLA", name: "Tesla Inc.", price: 245.1, sector: "Automotive", change: 0 },
  { ticker: "NVDA", name: "NVIDIA Corp.", price: 875.4, sector: "Technology", change: 0 },
  { ticker: "META", name: "Meta Platforms", price: 505.3, sector: "Technology", change: 0 },
  { ticker: "JPM", name: "JPMorgan Chase", price: 198.7, sector: "Finance", change: 0 },
  { ticker: "JNJ", name: "Johnson & Johnson", price: 152.4, sector: "Healthcare", change: 0 },
  { ticker: "V", name: "Visa Inc.", price: 275.9, sector: "Finance", change: 0 },
  { ticker: "WMT", name: "Walmart Inc.", price: 68.5, sector: "Consumer", change: 0 },
  { ticker: "DIS", name: "Walt Disney Co.", price: 112.3, sector: "Entertainment", change: 0 },
  { ticker: "NFLX", name: "Netflix Inc.", price: 635.8, sector: "Entertainment", change: 0 },
  { ticker: "COIN", name: "Coinbase Global", price: 225.6, sector: "Finance", change: 0 },
  { ticker: "PLTR", name: "Palantir Technologies", price: 24.8, sector: "Technology", change: 0 },
];

let liveStocks = STOCKS.map((stock) => ({ ...stock }));

const clone = (value) => JSON.parse(JSON.stringify(value));
const round = (value, digits = 2) => Number(value.toFixed(digits));
const normalizeEmail = (email) =>
  String(email || "")
    .trim()
    .toLowerCase();

const hashTicker = (ticker) =>
  ticker.split("").reduce((hash, char) => ((hash << 5) - hash + char.charCodeAt(0)) >>> 0, 2166136261);

const demoTokenFor = (email) => `demo-static-token-${hashTicker(email).toString(36)}`;
const userIdFor = (email) => `demo-user-${hashTicker(email).toString(36)}`;

const seededRandom = (seed) => {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
};

const marketKey = "stockbreakers-tape-v2";
const recovered = (() => {
  try {
    return JSON.parse(localStorage.getItem(marketKey));
  } catch {
    return null;
  }
})();
const priceHistory = Object.fromEntries(
  STOCKS.map((s) => [s.ticker, recovered?.history?.[s.ticker] || seedSeries(s)]),
);
let tick = recovered?.tick ?? 300;

const withQuote = (stock) => {
  const history = (priceHistory[stock.ticker] || [stock.price]).slice(-((tick % 390) + 1));
  const spread = Math.max(
    0.01,
    stock.price * (stock.ticker === "COIN" || stock.ticker === "PLTR" ? 0.003 : 0.0012),
  );
  const volume = Math.round(400000 + (hashTicker(`${stock.ticker}-${history.length}`) % 900000));
  return {
    ...stock,
    change: round((stock.price / history[0] - 1) * 100),
    mid: stock.price,
    lastPrice: stock.price,
    bid: round(stock.price - spread / 2, 4),
    ask: round(stock.price + spread / 2, 4),
    spread: round(spread, 4),
    volume,
    dayOpen: history[0] || history[0] || stock.price,
    dayHigh: round(Math.max(...history)),
    dayLow: round(Math.min(...history)),
    dayVolume: volume * history.length,
    marketStatus: "OPEN",
    marketSession: "OPEN",
    regime: "NORMAL",
    volatilityRegime: "NORMAL",
    activeEventCount: 0,
    activeEventSummary: null,
    liquidityScore: stock.ticker === "COIN" || stock.ticker === "PLTR" ? 0.76 : 0.9,
    averageVolume: volume,
    updatedAt: new Date().toISOString(),
  };
};

liveStocks = liveStocks.map((s) => withQuote({ ...s, price: priceHistory[s.ticker].at(-1) }));

const defaultTransactions = () => {
  const now = Date.now();
  return [
    {
      _id: "demo-txn-005",
      type: "buy",
      ticker: "JPM",
      quantity: 8,
      price: 192.1,
      total: 1536.8,
      createdAt: new Date(now - 2 * 86400000).toISOString(),
    },
    {
      _id: "demo-txn-004",
      type: "sell",
      ticker: "MSFT",
      quantity: 2,
      price: 418.2,
      total: 836.4,
      realizedPnl: 21.2,
      positionAfter: 2,
      createdAt: new Date(now - 4 * 86400000).toISOString(),
    },
    {
      _id: "demo-txn-003",
      type: "buy",
      ticker: "NVDA",
      quantity: 3,
      price: 860.5,
      total: 2581.5,
      createdAt: new Date(now - 7 * 86400000).toISOString(),
    },
    {
      _id: "demo-txn-002",
      type: "buy",
      ticker: "MSFT",
      quantity: 4,
      price: 407.6,
      total: 1630.4,
      createdAt: new Date(now - 9 * 86400000).toISOString(),
    },
    {
      _id: "demo-txn-001",
      type: "buy",
      ticker: "AAPL",
      quantity: 10,
      price: 184.75,
      total: 1847.5,
      createdAt: new Date(now - 12 * 86400000).toISOString(),
    },
  ];
};

const defaultRiskSettings = () => ({
  maxRiskPerTradePercent: 2,
  maxPortfolioRiskPercent: 6,
  maxTickerExposurePercent: 25,
  maxSectorExposurePercent: 40,
  defaultStopLossPercent: 5,
  requireTradePlan: true,
  warnOnOversizing: true,
});

const seededDemoAccount = () => ({
  token: demoTokenFor(DEMO_EMAIL),
  password: null,
  user: {
    id: userIdFor(DEMO_EMAIL),
    name: "Demo Trader",
    email: DEMO_EMAIL,
    cashBalance: 43240.2,
    watchlist: ["NVDA", "AAPL", "TSLA", "MSFT", "AMZN"],
  },
  holdings: [
    { ticker: "AAPL", quantity: 10, avgCost: 184.75, totalInvested: 1847.5 },
    { ticker: "MSFT", quantity: 2, avgCost: 407.6, totalInvested: 815.2 },
    { ticker: "NVDA", quantity: 3, avgCost: 860.5, totalInvested: 2581.5 },
    { ticker: "JPM", quantity: 8, avgCost: 192.1, totalInvested: 1536.8 },
  ],
  transactions: defaultTransactions(),
  orders: [],
  riskSettings: defaultRiskSettings(),
});

const emptyAccount = ({ name, email, password }) => {
  const safeEmail = normalizeEmail(email);

  return {
    token: demoTokenFor(safeEmail),
    password,
    user: {
      id: userIdFor(safeEmail),
      name: name || "Practice Trader",
      email: safeEmail,
      cashBalance: 50000,
      watchlist: [],
    },
    holdings: [],
    transactions: [],
    orders: [],
    riskSettings: defaultRiskSettings(),
  };
};

const defaultStore = () => ({
  activeEmail: DEMO_EMAIL,
  accounts: {
    [DEMO_EMAIL]: seededDemoAccount(),
  },
});

const defaultState = () => seededDemoAccount();

const accountFromLegacyState = (state) => {
  const fallback = seededDemoAccount();
  const user = state?.user || fallback.user;
  const email = normalizeEmail(user.email || DEMO_EMAIL);

  return {
    ...fallback,
    ...state,
    token: demoTokenFor(email),
    password: state?.password || null,
    user: {
      ...fallback.user,
      ...user,
      id: user.id || userIdFor(email),
      email,
    },
    holdings: Array.isArray(state?.holdings) ? state.holdings : [],
    transactions: Array.isArray(state?.transactions) ? state.transactions : [],
    orders: Array.isArray(state?.orders) ? state.orders : [],
    riskSettings: state?.riskSettings || defaultRiskSettings(),
  };
};

const normalizeStore = (rawState) => {
  if (!rawState || typeof rawState !== "object") return defaultStore();

  if (!rawState.accounts) {
    const account = accountFromLegacyState(rawState);
    return {
      activeEmail: account.user.email,
      accounts: {
        [DEMO_EMAIL]: seededDemoAccount(),
        [account.user.email]: account,
      },
    };
  }

  const accounts = Object.entries(rawState.accounts).reduce((acc, [email, account]) => {
    const normalized = accountFromLegacyState(account);
    acc[normalizeEmail(email || normalized.user.email)] = normalized;
    return acc;
  }, {});

  accounts[DEMO_EMAIL] = accounts[DEMO_EMAIL] || seededDemoAccount();

  const activeEmail = normalizeEmail(rawState.activeEmail);
  return {
    activeEmail: accounts[activeEmail] ? activeEmail : DEMO_EMAIL,
    accounts,
  };
};

const loadStore = () => {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const store = normalizeStore(raw ? JSON.parse(raw) : null);
    return store;
  } catch {
    const store = defaultStore();
    return store;
  }
};

const saveStore = (store) => {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  return store;
};

let currentEmail;
const loadState = () => {
  const store = loadStore();
  currentEmail ||= store.activeEmail;
  return store.accounts[currentEmail] || store.accounts[DEMO_EMAIL] || defaultState();
};

const saveState = (state) => {
  const store = loadStore();
  const email = normalizeEmail(state.user.email);
  state.user.email = email;
  state.user.id = state.user.id || userIdFor(email);
  state.token = state.token || demoTokenFor(email);
  store.activeEmail = email;
  store.accounts[email] = state;
  saveStore(store);
  return state;
};

const makeError = (status, message) => {
  const error = new Error(message);
  error.response = { status, data: { error: message } };
  return error;
};

const respond = (data) =>
  new Promise((resolve) => {
    window.setTimeout(() => resolve({ data: clone(data) }), 120);
  });

const fail = (status, message) =>
  new Promise((_, reject) => {
    window.setTimeout(() => reject(makeError(status, message)), 120);
  });

const priceMap = () =>
  liveStocks.reduce((map, stock) => {
    map[stock.ticker] = stock.price;
    return map;
  }, {});

const enrichHoldings = (holdings) => {
  const prices = priceMap();
  return holdings.map((holding) => {
    const currentPrice = prices[holding.ticker] ?? holding.avgCost;
    const currentValue = round(currentPrice * holding.quantity);
    const pnl = round(currentValue - holding.totalInvested);
    const pnlPct = holding.totalInvested > 0 ? round((pnl / holding.totalInvested) * 100) : 0;
    const reservedQuantity = Number(holding.reservedQuantity || 0);
    return {
      ...holding,
      reservedQuantity,
      availableQuantity: Math.max(0, Number(holding.quantity || 0) - reservedQuantity),
      currentPrice,
      currentValue,
      pnl,
      pnlPct,
    };
  });
};

const portfolioSummary = (state) => {
  const holdings = enrichHoldings(state.holdings);
  const stockValue = holdings.reduce((sum, holding) => sum + holding.currentValue, 0);
  const totalInvested = holdings.reduce((sum, holding) => sum + holding.totalInvested, 0);
  const pnl = round(stockValue - totalInvested);
  const pnlPct = totalInvested > 0 ? round((pnl / totalInvested) * 100) : 0;

  return {
    cash: round(state.user.cashBalance),
    reservedCash: round(state.user.reservedCash || 0),
    availableCash: round(
      Math.max(0, Number(state.user.cashBalance || 0) - Number(state.user.reservedCash || 0)),
    ),
    stockValue: round(stockValue),
    totalValue: round(state.user.cashBalance + stockValue),
    totalInvested: round(totalInvested),
    pnl,
    pnlPct,
  };
};

const addTransaction = (state, type, ticker, quantity, price, total, extra = {}) => {
  const transaction = {
    _id: `demo-txn-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
    type,
    ticker,
    quantity,
    price,
    total,
    filledQuantity: quantity,
    fillPrice: price,
    createdAt: new Date().toISOString(),
    ...extra,
  };
  state.transactions.unshift(transaction);
  return transaction;
};

const updateWatchlist = (ticker, action) => {
  const state = loadState();
  const current = new Set(state.user.watchlist || []);
  if (action === "add") current.add(ticker);
  if (action === "remove") current.delete(ticker);
  state.user.watchlist = Array.from(current);
  saveState(state);
  return { success: true };
};

const handleOrder = (body) => {
  const state = loadState();
  try {
    const result = submit(
      state,
      body,
      liveStocks.find((s) => s.ticker === body.ticker),
      portfolioSummary(state).totalValue,
    );
    saveState(state);
    return respond({
      ...result,
      success: result.order.status !== "REJECTED",
      snapshot: portfolioSummary(state),
      cashBalance: state.user.cashBalance,
    });
  } catch (e) {
    return fail(400, e.message);
  }
};
const cancelDemoOrder = (id) => {
  const state = loadState(),
    order = state.orders.find((o) => o._id === id);
  if (!order || order.status !== "PENDING") return fail(400, "Order is no longer pending");
  release(state, order, "CANCELLED");
  saveState(state);
  return respond({ success: true, order });
};

const portfolioAnalytics = (state) => {
  const holdings = enrichHoldings(state.holdings);
  const summary = portfolioSummary(state);
  const sells = state.transactions.filter((txn) => txn.type === "sell");
  const rMultiples = sells
    .map((txn) => txn.realizedR)
    .filter((value) => value !== null && value !== undefined);
  const realizedPnl = sells.reduce((sum, txn) => sum + Number(txn.realizedPnl || 0), 0);
  const wins = sells.filter((txn) => Number(txn.realizedPnl || 0) > 0);
  const losses = sells.filter((txn) => Number(txn.realizedPnl || 0) < 0);
  const sectorExposure = holdings.reduce((acc, holding) => {
    const sector = liveStocks.find((stock) => stock.ticker === holding.ticker)?.sector || "Unclassified";
    acc[sector] = acc[sector] || { sector, value: 0 };
    acc[sector].value += holding.currentValue;
    return acc;
  }, {});

  return {
    totalEquity: summary.totalValue,
    cash: summary.cash,
    marketValue: summary.stockValue,
    realizedPnl: round(realizedPnl),
    unrealizedPnl: summary.pnl,
    totalPnl: round(realizedPnl + summary.pnl),
    winRate: sells.length ? round((wins.length / sells.length) * 100) : 0,
    averageWin: wins.length
      ? round(wins.reduce((sum, txn) => sum + txn.realizedPnl, 0) / wins.length)
      : 0,
    averageLoss: losses.length
      ? round(losses.reduce((sum, txn) => sum + txn.realizedPnl, 0) / losses.length)
      : 0,
    openRiskAmount: holdings.reduce((sum, h) => {
      const plan = state.orders.find(
        (o) => o.status === "FILLED" && o.ticker === h.ticker && o.side === "BUY" && o.plan?.stopLoss,
      )?.plan;
      return sum + (plan ? Math.max(0, h.currentPrice - plan.stopLoss) * h.quantity : 0);
    }, 0),
    rMultipleCount: rMultiples.length,
    averageRMultiple: rMultiples.length
      ? round(rMultiples.reduce((sum, value) => sum + Number(value || 0), 0) / rMultiples.length)
      : 0,
    tickerConcentration: holdings.map((holding) => ({
      ticker: holding.ticker,
      value: holding.currentValue,
      weight: summary.totalValue ? round((holding.currentValue / summary.totalValue) * 100) : 0,
      warning: false,
    })),
    sectorExposure: Object.values(sectorExposure).map((item) => ({
      ...item,
      value: round(item.value),
      weight: summary.totalValue ? round((item.value / summary.totalValue) * 100) : 0,
      warning: false,
    })),
    totalTrades: state.transactions.length,
    realizedTradeCount: sells.length,
    plannedTradesCount: state.orders.filter((order) => order.tradePlanId).length,

    riskWarnings: [],
  };
};

const percentile = (values, pct) => {
  const sorted = [...values].sort((a, b) => a - b);
  const index = (sorted.length - 1) * pct;
  const low = Math.floor(index);
  const high = Math.ceil(index);
  const weight = index - low;
  return sorted[low] * (1 - weight) + sorted[high] * weight;
};

const predict = ({ ticker, prices, horizon = 30, simulations = 500 }) => {
  const cleanPrices = prices.map(Number).filter((value) => Number.isFinite(value) && value > 0);
  if (cleanPrices.length < 10) return fail(400, "Need more price history");

  const start = cleanPrices.at(-1);
  const returns = cleanPrices.slice(1).map((price, index) => Math.log(price / cleanPrices[index]));
  const rng = seededRandom(hashTicker(`${ticker}-${cleanPrices.length}-${horizon}-${simulations}`));
  const runs = Math.min(Math.max(Number(simulations) || 500, 100), 1000);
  const days = Math.min(Math.max(Number(horizon) || 30, 1), 90);
  const paths = [];

  for (let run = 0; run < runs; run += 1) {
    let price = start;
    const path = [];
    for (let day = 0; day < days; day += 1) {
      const sampled = returns[Math.floor(rng() * returns.length)] || 0;
      price = Math.max(1, price * Math.exp(sampled));
      path.push(round(price));
    }
    paths.push(path);
  }

  const forecast = ["p5", "p25", "p50", "p75", "p95"].reduce((acc, key) => {
    const pct = { p5: 0.05, p25: 0.25, p50: 0.5, p75: 0.75, p95: 0.95 }[key];
    acc[key] = Array.from({ length: days }, (_, day) =>
      round(
        percentile(
          paths.map((path) => path[day]),
          pct,
        ),
      ),
    );
    return acc;
  }, {});
  const finals = paths.map((path) => path.at(-1));
  const probGain = finals.filter((price) => price > start).length / finals.length;

  return respond({
    ticker,
    S0: round(start),
    horizon: days,
    simulations: runs,
    sample_paths: paths.slice(0, 60),
    forecast,
    stats: {
      median_final: round(percentile(finals, 0.5)),
      p5_final: round(percentile(finals, 0.05)),
      p95_final: round(percentile(finals, 0.95)),
      prob_gain: round(probGain * 100, 1),
    },
  });
};

const risk = ({ ticker, prices }) => {
  const cleanPrices = prices.map(Number).filter((value) => Number.isFinite(value) && value > 0);
  if (cleanPrices.length < 10) return fail(400, "Need more price history");

  const returns = cleanPrices.slice(1).map((price, index) => price / cleanPrices[index] - 1);
  const avg = returns.reduce((sum, value) => sum + value, 0) / returns.length;
  const variance = returns.reduce((sum, value) => sum + (value - avg) ** 2, 0) / returns.length;
  const annVol = Math.sqrt(variance) * Math.sqrt(252) * 100;
  let peak = cleanPrices[0];
  let maxDrop = 0;
  cleanPrices.forEach((price) => {
    peak = Math.max(peak, price);
    maxDrop = Math.min(maxDrop, (price - peak) / peak);
  });
  const downside = (returns.filter((value) => value < 0).length / returns.length) * 100;
  const score = Math.min(
    95,
    Math.max(5, annVol * 0.45 + Math.abs(maxDrop) * 100 * 0.35 + downside * 0.2),
  );
  const label = score < 30 ? "Low" : score < 60 ? "Moderate" : "High";
  const color = score < 30 ? "green" : score < 60 ? "amber" : "red";

  return respond({
    ticker,
    score: Math.round(score),
    label,
    color,
    metrics: {
      ann_volatility: round(annVol, 1),
      max_drawdown: round(maxDrop * 100, 1),
      downside_probability: round(downside, 1),
    },
  });
};

const sentiment = ({ ticker }) => {
  const stock = liveStocks.find((item) => item.ticker === ticker);
  const label = stock?.change > 0.35 ? "bullish" : stock?.change < -0.35 ? "bearish" : "neutral";
  const direction = label === "bullish" ? "up" : label === "bearish" ? "down" : "flat";
  const notes = {
    bullish: [
      `${ticker} has been moving up in the recent practice prices`,
      `Check the forecast range before taking a larger practice trade in ${ticker}`,
    ],
    bearish: [
      `${ticker} has been moving down in the recent practice prices`,
      `Consider a smaller practice trade if you choose ${ticker}`,
    ],
    neutral: [
      `${ticker} looks balanced in the recent practice prices`,
      `Use the range view before deciding on ${ticker}`,
    ],
  };

  return respond({ ticker, sentiment: label, direction, confidence: 0.68, headlines: notes[label] });
};

const suggestions = () => {
  const state = loadState();
  const watched = new Set(state.user.watchlist || []);
  const candidates = liveStocks.filter((stock) => !watched.has(stock.ticker));
  const trendingUp = candidates
    .filter((stock) => stock.change >= 0)
    .sort((a, b) => b.change - a.change)
    .slice(0, 3)
    .map((stock) => ({ ...stock, rationale: "Recent practice prices are moving up." }));
  const dipBuys = candidates
    .filter((stock) => stock.change < 0)
    .sort((a, b) => a.change - b.change)
    .slice(0, 2)
    .map((stock) => ({
      ...stock,
      rationale: "Recent practice prices are down, so review risk carefully.",
    }));

  return respond({ trending_up: trendingUp, dip_buys: dipBuys });
};

const demoMarketStatus = () => ({
  session: "OPEN",
  status: "OPEN",
  isOpen: true,
  allowsMarketOrders: true,
  simulatedDate: new Date(Date.UTC(2026, 6, 1 + Math.floor(tick / 390))).toISOString().slice(0, 10),
  simulatedTime: clockLabel(OPEN + (tick % 390)),
  tick,
  minutesPerTick: 1,
  nextEvent: "MARKET_CLOSE",
  nextEventInSimMinutes: 390 - (tick % 390),
  volatilityRegime: "NORMAL",
  regime: "NORMAL",
  label: "Open simulated session",
});

const demoEvents = () => [
  {
    id: "demo-event-1",
    type: "MARKET_NEWS",
    scope: "MARKET",
    headline: "Simulated Event: practice-market demand is steady",
    description: "Browser demo event only. No real news is used.",
    severity: "LOW",
    currentImpact: { sentiment: 4, demand: 3, liquidity: 0, volatility: 1 },
  },
];

const demoIndexes = () => {
  const total = liveStocks.reduce((sum, stock) => sum + stock.price, 0) / liveStocks.length;
  const opening = (list) => list.reduce((v, s) => v + s.dayOpen, 0) / list.length;
  const sectors = [...new Set(liveStocks.map((stock) => stock.sector))];
  return [
    {
      symbol: "SBX_TOTAL",
      name: "StockBreakers Total Market",
      members: liveStocks.map((stock) => stock.ticker),
      currentValue: round(total),
      dayOpen: round(opening(liveStocks)),
      dayChangePercent: round((total / opening(liveStocks) - 1) * 100),
      history: [],
    },
    ...sectors.map((sector) => {
      const members = liveStocks.filter((stock) => stock.sector === sector);
      const value = members.reduce((sum, stock) => sum + stock.price, 0) / members.length;
      return {
        symbol: `SBX_${sector
          .toUpperCase()
          .replace(/[^A-Z]/g, "")
          .slice(0, 8)}`,
        name: `${sector} Benchmark`,
        sector,
        members: members.map((stock) => stock.ticker),
        currentValue: round(value),
        dayOpen: round(opening(members)),
        dayChangePercent: round((value / opening(members) - 1) * 100),
        history: [],
      };
    }),
  ];
};

const handleGet = (url) => {
  const [path, queryString = ""] = url.split("?");
  const query = new URLSearchParams(queryString);
  const state = loadState();

  if (path === "/stocks")
    return respond({ stocks: liveStocks, history: query.has("history") ? priceHistory : undefined });
  if (path === "/trade-plans")
    return respond({
      plans: state.orders
        .filter((o) => o.plan && o.filledQuantity > 0)
        .map((o) => ({ ...o.plan, review: o.review })),
    });
  if (path.startsWith("/stocks/")) {
    const ticker = path.split("/").at(-1).toUpperCase();
    const stock = liveStocks.find((item) => item.ticker === ticker);
    return stock ? respond({ stock }) : fail(404, "Stock not found");
  }
  if (path === "/auth/me") return respond({ user: state.user });
  if (path === "/portfolio") return respond({ holdings: enrichHoldings(state.holdings) });
  if (path === "/portfolio/summary") return respond(portfolioSummary(state));
  if (path === "/portfolio/analytics") return respond(portfolioAnalytics(state));
  if (path === "/transactions")
    return respond({ transactions: state.transactions.slice(0, Number(query.get("limit")) || 50) });
  if (path === "/orders") {
    const status = query.get("status");
    const orders = status ? state.orders.filter((order) => order.status === status) : state.orders;
    const limit = Number(query.get("limit")) || 50;
    return respond({ orders: orders.slice(0, limit), page: 1, limit });
  }
  if (path === "/risk/settings")
    return respond({ settings: state.riskSettings || defaultRiskSettings() });
  if (path === "/market/status") return respond({ market: demoMarketStatus() });
  if (path === "/market/events")
    return respond({
      events: demoEvents(),
      simulationNotice: "These are generated simulation events, not real news.",
    });
  if (path === "/market/indexes")
    return respond({
      indexes: demoIndexes(),
      simulationNotice: "Simulated benchmark indexes for practice comparison.",
    });
  if (path.startsWith("/market/indexes/")) {
    const symbol = path.split("/").at(-1).toUpperCase();
    const index = demoIndexes().find((item) => item.symbol === symbol);
    return index ? respond({ index }) : fail(404, "Benchmark index not found");
  }
  if (path.startsWith("/market/candles/")) {
    const ticker = path.split("/").at(-1).toUpperCase();
    const prices = priceHistory[ticker];
    if (!prices) return fail(404, "Market data not found");
    return respond({
      ticker,
      range: query.get("range") || "1D",
      interval: query.get("interval") || "5m",
      candles: prices.map((price, index) => ({
        ticker,
        timestamp: new Date(Date.now() - (prices.length - index) * 60000).toISOString(),
        simulatedDate: new Date(Date.UTC(2026, 6, 1 + Math.floor(tick / 390)))
          .toISOString()
          .slice(0, 10),
        simulatedTime: clockLabel(OPEN + (tick % 390)),
        session: "OPEN",
        open: prices[index - 1] ?? price,
        high: round(Math.max(price, prices[index - 1] ?? price) * 1.0008),
        low: round(Math.min(price, prices[index - 1] ?? price) * 0.9992),
        close: price,
        volume: 100000,
        regime: "NORMAL",
      })),
      quote: liveStocks.find((stock) => stock.ticker === ticker),
      market: demoMarketStatus(),
    });
  }
  if (path.startsWith("/ai/history/")) {
    const ticker = path.split("/").at(-1).toUpperCase();
    const prices = priceHistory[ticker];
    if (!prices) return fail(404, "Stock history not found");
    return respond({
      ticker,
      prices,
      points: prices.length,
      currentPrice: liveStocks.find((stock) => stock.ticker === ticker)?.price,
      marketStatus: demoMarketStatus(),
      activeEvents: demoEvents(),
      benchmark: demoIndexes()[0],
      source: "browser-demo",
    });
  }
  if (path === "/ai/suggestions") return suggestions();
  if (path === "/discipline/summary") {
    const filled = state.orders.filter((order) => ["FILLED", "PARTIALLY_FILLED"].includes(order.status));
    const plans = filled.filter((o) => o.plan),
      reviewed = filled.filter((o) => o.review);
    const missing = filled.filter((o) => !o.plan?.stopLoss).length;
    const unplanned = filled.length - plans.length;
    const oversized = plans.filter((o) => o.plan.positionSizeWarning).length;
    const result = calculateDisciplineScore({
      totalTrades: filled.length,
      unplannedTrades: unplanned,
      tradesWithoutStop: missing,
      oversizedTrades: oversized,
      reviewedTrades: reviewed.length,
      poorExitCount: reviewed.filter((o) => o.review.mistakeTags?.length).length,
    });
    const groups = [...new Set(plans.map((o) => o.plan.setupType))];
    return respond({
      totalTrades: filled.length,
      plannedTrades: plans.length,
      unplannedTrades: unplanned,
      weeklyDisciplineScore: result.score,
      scoreLabel: result.label,
      scoreConfidence: result.confidence,
      scoreBreakdown: Object.fromEntries(
        Object.entries(result.components).map(([k, v]) => [k, 100 * v]),
      ),
      tradesWithStopLoss: filled.length - missing,
      oversizedTrades: oversized,
      reviewedTrades: reviewed.length,
      biggestBehaviorLeak: unplanned
        ? "Planning gap"
        : missing
          ? "Missing stop-loss"
          : oversized
            ? "Oversized trades"
            : "No clear leak yet",
      recentReviews: reviewed.map((o) => o.review),
      nextTradeChecklist: [
        "Write down the reason for your trade.",
        "Choose a price that invalidates your idea.",
        "Check your position size against your risk limit.",
      ],
      setupPerformance: groups.map((setupType) => {
        const rows = plans.filter((o) => o.plan.setupType === setupType);
        return {
          setupType,
          trades: rows.length,
          averageRewardRisk: rows.reduce((a, o) => a + o.plan.rewardRiskRatio, 0) / rows.length,
        };
      }),
    });
  }
  return fail(404, "Demo route not found");
};

const handlePost = async (url, body = {}) => {
  if (url.startsWith("/trade-plans/") && url.endsWith("/review")) {
    const state = loadState(),
      o = state.orders.find((o) => o.plan?._id === url.split("/")[2]);
    if (!o) return fail(404, "Trade plan unavailable");
    o.review = {
      ...body,
      tradePlanId: o.plan._id,
      ticker: o.ticker,
      createdAt: new Date().toISOString(),
    };
    saveState(state);
    return respond({ review: o.review });
  }
  if (url === "/auth/login") {
    const store = loadStore();
    const email = normalizeEmail(body.email);
    const account = Object.hasOwn(store.accounts, email) && store.accounts[email];

    if (!account) {
      return fail(401, "Invalid credentials");
    }
    const ok =
      email === DEMO_EMAIL
        ? body.password === DEMO_PASSWORD
        : account.verifier
          ? await bcrypt.compare(body.password, account.verifier)
          : account.password === body.password;
    if (!ok) return fail(401, "Invalid credentials");
    if (email !== DEMO_EMAIL && !account.verifier)
      account.verifier = await bcrypt.hash(body.password, 10);
    account.password = null;
    currentEmail = email;
    store.activeEmail = email;
    saveStore(store);
    return respond({ token: account.token, user: account.user });
  }

  if (url === "/auth/register") {
    const store = loadStore();
    const email = normalizeEmail(body.email);
    const password = String(body.password || "");

    if (!email.includes("@")) return fail(400, "Email is required");
    if (password.length < 8) return fail(400, "Password must be at least 8 characters");
    if (store.accounts[email]) return fail(409, "Email already in use");

    const account = emptyAccount({
      name: body.name || "Practice Trader",
      email,
      password: null,
    });
    account.verifier = await bcrypt.hash(password, 10);

    currentEmail = email;
    store.activeEmail = email;
    store.accounts[email] = account;
    saveStore(store);
    return respond({ token: account.token, user: account.user });
  }

  if (url === "/watchlist/add")
    return respond(updateWatchlist(String(body.ticker || "").toUpperCase(), "add"));
  if (url === "/watchlist/remove")
    return respond(updateWatchlist(String(body.ticker || "").toUpperCase(), "remove"));
  if (url === "/trade/buy")
    return handleOrder({ ...body, side: "BUY", type: "MARKET", idempotencyKey: "legacy-" + Date.now() });
  if (url === "/trade/sell")
    return handleOrder({
      ...body,
      side: "SELL",
      type: "MARKET",
      idempotencyKey: "legacy-" + Date.now(),
    });
  if (url === "/orders") return handleOrder(body);
  if (url.startsWith("/orders/") && url.endsWith("/cancel")) {
    return cancelDemoOrder(url.split("/")[2]);
  }
  if (url === "/ai/predict") return predict(body);
  if (url === "/ai/scenario")
    return predict(body).then((res) => ({
      data: {
        ...res.data,
        status: "ok",
        marketContext: {
          session: "OPEN",
          simulatedTime: clockLabel(OPEN + (tick % 390)),
          volatilityRegime: "NORMAL",
          activeEvents: demoEvents(),
          benchmark: demoIndexes()[0],
        },
        scenario: {
          worstCase: res.data.stats.p5_final,
          baseCase: res.data.stats.median_final,
          bestCase: res.data.stats.p95_final,
          gainProbability: res.data.stats.prob_gain,
          plainEnglishRiskSummary: "Demo scenario based on browser-stored simulated price history.",
        },
      },
    }));
  if (url === "/ai/sentiment") return sentiment(body);
  if (url === "/ai/risk") return risk(body);
  if (url === "/risk/settings") {
    const state = loadState();
    state.riskSettings = { ...(state.riskSettings || defaultRiskSettings()), ...body };
    saveState(state);
    return respond({ settings: state.riskSettings });
  }

  return fail(404, "Demo route not found");
};

const listeners = new Map();
let intervalId = null;
let connected = false;

const emit = (event, payload) => {
  const handlers = listeners.get(event);
  if (!handlers) return;
  handlers.forEach((handler) => handler(payload));
};

const stepPrices = () => {
  tick++;
  liveStocks = liveStocks.map((stock) => {
    const drift = (Math.random() - 0.48) * 0.004;
    const newPrice = Math.max(1, round(stock.price * (1 + drift)));
    const change = round(((newPrice - stock.price) / stock.price) * 100);
    const history = priceHistory[stock.ticker] || [stock.price];
    priceHistory[stock.ticker] = [...history, newPrice].slice(-390);
    return withQuote({ ...stock, price: newPrice, change });
  });
  try {
    localStorage.setItem(marketKey, JSON.stringify({ tick, history: priceHistory }));
  } catch {}
  checkOrders();
  emit("price_update", clone(liveStocks), demoMarketStatus());
};
function checkOrders() {
  const store = loadStore();
  for (const state of Object.values(store.accounts)) {
    if (match(state, liveStocks)) {
      saveStore(store);
      if (state.user.email === (currentEmail || store.activeEmail)) emit("account_update");
    }
  }
}

export const demoSocket = {
  connect() {
    if (connected) return;
    connected = true;
    window.setTimeout(() => {
      if (!connected) return;
      checkOrders();
      emit("connect");
      emit("price_update", clone(liveStocks), demoMarketStatus());
    }, 0);
    intervalId = window.setInterval(stepPrices, 4500);
  },
  disconnect() {
    connected = false;
    if (intervalId) window.clearInterval(intervalId);
    intervalId = null;
    emit("disconnect");
  },
  on(event, handler) {
    if (!listeners.has(event)) listeners.set(event, new Set());
    listeners.get(event).add(handler);
  },
  off(event, handler) {
    listeners.get(event)?.delete(handler);
  },
};

export const createDemoApi = () => ({
  get: handleGet,
  post: handlePost,
  put: handlePost,
});

export { DEMO_EMAIL, DEMO_PASSWORD };
