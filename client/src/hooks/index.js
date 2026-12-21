import { useState, useEffect } from "react";
import { api, apiErrorMessage, socket } from "../utils/api.js";
import { useAuthStore, useDesk, patch, demo, notify } from "../stores/index.js";
import { DEMO_EMAIL, DEMO_PASSWORD } from "../utils/demoApi.js";

export async function enterDemo() {
  const { data } = await api.post("/auth/login", { email: DEMO_EMAIL, password: DEMO_PASSWORD });
  useAuthStore.getState().setAuth(data.user, data.token);
}
export function useRead(url, version = 0) {
  const [result, set] = useState({});
  useEffect(() => {
    let alive = true;
    if (url)
      api
        .get(url)
        .then(({ data }) => alive && set({ url, data }))
        .catch((err) => alive && set({ url, error: apiErrorMessage(err) }));
    return () => {
      alive = false;
    };
  }, [url, version]);
  return result.url === url ? result : {};
}
let seq = 0;
export async function refresh() {
  const token = useAuthStore.getState().token,
    run = ++seq;
  try {
    const [p, s, a, o] = await Promise.all(
      ["/portfolio", "/portfolio/summary", "/portfolio/analytics", "/orders?limit=100"].map((url) =>
        api.get(url),
      ),
    );
    if (token === useAuthStore.getState().token && seq === run)
      patch({
        error: "",
        summary: s.data,
        holdings: p.data.holdings,
        analytics: a.data,
        orders: o.data.orders,
      });
  } catch (err) {
    if (seq === run && token === useAuthStore.getState().token) patch({ error: apiErrorMessage(err) });
  }
}
export async function cancelOrder(id) {
  try {
    await api.post("/orders/" + id + "/cancel");
    notify("Order cancelled. Reservation released.");
    await refresh();
  } catch (e) {
    notify(apiErrorMessage(e), true);
    await refresh();
  }
}
export function useMarket() {
  useEffect(() => {
    let alive = true,
      pendingSince = 0;
    function tick(stocks, market) {
      if (!alive) return;
      const prev = useDesk.getState(),
        history = { ...prev.history };
      for (const s of stocks) {
        const key = s.ticker;
        if (prev.stocks.find((p) => p.ticker === key)?.updatedAt !== s.updatedAt)
          history[key] = [...(history[key] || []), s.price].slice(-390);
      }
      patch({ stocks, history, market: market || prev.market });
      if (!demo && Date.now() - pendingSince > 30000 && prev.orders.some((o) => o.canCancel)) {
        pendingSince = Date.now();
        refresh();
      }
    }
    const connected = () => patch({ connected: true }),
      disconnected = () => patch({ connected: false });
    const load = () =>
      Promise.all([api.get("/stocks?history=1"), api.get("/market/status")])
        .then(([s, m]) => {
          if (alive) patch({ stocks: s.data.stocks, history: s.data.history, market: m.data.market });
        })
        .catch((e) => {
          if (alive) patch({ error: apiErrorMessage(e) });
        });
    socket.on("connect", connected);
    socket.on("disconnect", disconnected);
    socket.on("connect_error", disconnected);
    socket.on("price_update", tick);
    socket.on("account_update", refresh);
    socket.connect();
    load();
    refresh();
    api
      .get("/risk/settings")
      .then(({ data }) => alive && patch({ settings: data.settings }))
      .catch(() => {});
    api
      .get("/auth/me")
      .then(({ data }) => alive && useAuthStore.getState().setWatch(data.user.watchlist || []))
      .catch(() => {});
    const id = setInterval(() => {
      if (!socket.connected) load();
    }, 15000);
    return () => {
      alive = false;
      clearInterval(id);
      socket.off("price_update", tick);
      socket.off("account_update", refresh);
      socket.off("connect", connected);
      socket.off("disconnect", disconnected);
      socket.off("connect_error", disconnected);
      socket.disconnect();
    };
  }, []);
}
let changing = false;
export async function toggleWatch(ticker) {
  if (changing) return;
  changing = true;
  const { user, setWatch, token } = useAuthStore.getState();
  const list = user?.watchlist || [],
    added = !list.includes(ticker);
  try {
    await api.post("/watchlist/" + (added ? "add" : "remove"), { ticker });
    if (token === useAuthStore.getState().token)
      setWatch(added ? [ticker, ...list] : list.filter((t) => t !== ticker));
  } catch (e) {
    notify(apiErrorMessage(e), true);
  } finally {
    changing = false;
  }
}
export function useAccount() {
  const { stocks, summary, holdings, analytics } = useDesk();
  const positions = holdings.map((h) => {
    const stock = stocks.find((s) => s.ticker === h.ticker);
    const price = stock?.price ?? h.currentPrice;
    const value = price * h.quantity,
      pnl = value - h.totalInvested;
    return {
      ...h,
      stock,
      price,
      value,
      pnl,
      percent: h.totalInvested ? (pnl / h.totalInvested) * 100 : 0,
    };
  });
  const invested = positions.reduce((a, h) => a + h.value, 0),
    equity = invested + (summary?.cash || 0);
  return {
    positions,
    equity,
    invested,
    cash: summary?.availableCash || 0,
    reserved: summary?.reservedCash || 0,
    pnl: invested - (summary?.totalInvested || 0),
    analytics,
  };
}

// Track marks in the layout, even while the user is trading or reviewing.
export function useEquityTape() {
  const { positions, equity, cash, reserved } = useAccount();
  const { market, history, summary } = useDesk(),
    user = useAuthStore((s) => s.user);
  const key = "sb:equity:" + (demo ? "demo:" : "api:") + user.id,
    tick = market?.tick ?? 0;
  const [tape, update] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(key)) || [];
    } catch {
      return [];
    }
  });
  const makeTape = () => {
    const seeded =
      demo &&
      user.email === "demo@stockbreakers.local" &&
      positions.length === 4 &&
      positions.every((h) => h.quantity === { NVDA: 3, AAPL: 10, JPM: 8, MSFT: 2 }[h.ticker]);
    const n = seeded ? Math.min(...positions.map((h) => history[h.ticker]?.length || 0)) : 0;
    return Array.from({ length: n }, (_, i) => ({
      tick: tick - n + 1 + i,
      value:
        cash + reserved + positions.reduce((a, h) => a + h.quantity * history[h.ticker].at(i - n), 0),
    }));
  };
  useEffect(() => {
    if (!summary || !market || !history.AAPL?.length) return;
    update((prev) => {
      const past =
        prev.length && prev.at(-1).tick <= tick
          ? prev.filter((p) => p.tick < tick)
          : makeTape().slice(0, -1);
      const next = [...past, { tick, value: equity }].slice(-390);
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, [tick, equity, history]);

  useEffect(() => {
    patch({ equityTape: tape });
  }, [tape]);
}
