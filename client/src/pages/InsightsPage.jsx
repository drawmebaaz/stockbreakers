import React, { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { ChartSpline } from "lucide-react";
import { useDesk } from "../stores/index.js";
import { api, apiErrorMessage } from "../utils/api.js";
import { useRead } from "../hooks/index.js";
import { Heading, TradeLink, Row, Stat, SymbolName, Empty, usd, Change } from "../components/Common.jsx";
import Chart from "../components/Chart.jsx";
export default function Research() {
  const [params] = useSearchParams(),
    stocks = useDesk((s) => s.stocks);
  const [ticker, choose] = useState(
      stocks.find((s) => s.ticker === params.get("ticker"))?.ticker || "NVDA",
    ),
    [horizon, days] = useState(30),
    [simulations, count] = useState(500);
  const [result, set] = useState(null),
    [error, warn] = useState(""),
    [busy, wait] = useState(false),
    [cycle, reload] = useState(0);
  const { data: ideas } = useRead("/ai/suggestions", cycle);
  const s = stocks.find((s) => s.ticker === ticker);
  useEffect(() => {
    let valid = true;
    async function run() {
      wait(true);
      warn("");
      set(null);
      try {
        const { data: h } = await api.get("/ai/history/" + ticker);
        const prices = h.prices.slice(-120);
        const [{ data: p }, { data: r }] = await Promise.all([
          api.post("/ai/scenario", { ticker, prices, horizon, simulations }),
          api.post("/ai/risk", { ticker, prices }),
        ]);
        const withStart = (v) => (v.length > horizon ? v : [p.S0, ...v]);
        if (valid)
          set({
            p,
            r,
            h,
            values: withStart(p.forecast.p50),
            band: {
              high: withStart(p.forecast.p95),
              low: withStart(p.forecast.p5),
              paths: p.sample_paths?.map(withStart),
            },
          });
      } catch (e) {
        if (valid) warn(apiErrorMessage(e));
      } finally {
        if (valid) wait(false);
      }
    }
    const id = setTimeout(run, 140);
    return () => {
      valid = false;
      clearTimeout(id);
    };
  }, [ticker, horizon, simulations, cycle]);
  const { p, r, h, values, band } = result || {},
    fallback = p?.status === "degraded";
  return (
    <>
      <Heading
        title="Scenario research"
        sub="Resample recent simulated moves to explore a range of outcomes."
      >
        <TradeLink ticker={ticker} />
      </Heading>
      <div className="split">
        <div className="column">
          <section className="panel pad stack">
            <div className="between wrapline">
              <SymbolName stock={s} />
              <div className="flex">
                <h2>{usd(s.price)}</h2>
                <Change value={s.change} />
              </div>
            </div>
            {error ? (
              <div className="alert">{error}</div>
            ) : result ? (
              <>
                <div className="stats">
                  <Stat title="Starting quote" value={usd(p.S0)} />
                  <Stat
                    title={fallback ? "Lower" : "5th percentile"}
                    value={usd(p.stats.p5_final)}
                    cls="neg"
                  />
                  <Stat title={fallback ? "Center" : "Median"} value={usd(p.stats.median_final)} />
                  <Stat
                    title={fallback ? "Upper" : "95th percentile"}
                    value={usd(p.stats.p95_final)}
                    cls="pos"
                  />
                </div>
                <Chart
                  key={ticker + horizon}
                  height={290}
                  description="Median scenario"
                  values={values}
                  axis={(i) => (i ? "+" + i : "Start")}
                  band={band}
                />
                <p className={fallback ? "note" : "small"}>
                  {fallback
                    ? "The scenario service is offline. These bands are a spread estimate using recent moves. No paths were sampled."
                    : "The line follows the median. The shaded area spans the middle 90% of " +
                      p.simulations +
                      " paths at each of " +
                      horizon +
                      " steps. Individual paths can leave this band."}
                </p>
              </>
            ) : (
              <Empty>Building simulated paths…</Empty>
            )}
          </section>
          <section className="panel pad stack">
            <h2>Market movers</h2>
            {[...(ideas?.trending_up || []), ...(ideas?.dip_buys || [])].map((item) => (
              <button key={item.ticker} className="between" onClick={() => choose(item.ticker)}>
                <SymbolName stock={stocks.find((x) => x.ticker === item.ticker)} />
                <Change value={item.change} />
              </button>
            ))}
            {ideas && !ideas.trending_up?.length && !ideas.dip_buys?.length && (
              <small>No other movers in this sample.</small>
            )}
          </section>
        </div>
        <div className="column">
          <section className="panel pad stack">
            <h2>Run settings</h2>
            <label>
              Stock
              <select value={ticker} onChange={(e) => choose(e.target.value)}>
                {stocks.map((x) => (
                  <option key={x.ticker} value={x.ticker}>
                    {x.ticker} · {x.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="pair">
              <label>
                Steps
                <select value={horizon} onChange={(e) => days(+e.target.value)}>
                  {[10, 30, 60, 90].map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </label>
              <label>
                Paths
                <select value={simulations} onChange={(e) => count(+e.target.value)}>
                  {[100, 500, 1000].map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </label>
            </div>
            <button className="btn primary" onClick={() => reload(cycle + 1)} disabled={busy}>
              <ChartSpline size={17} />
              Run with latest prices
            </button>
          </section>
          {result && (
            <section className="panel pad stack">
              <h2>Risk profile</h2>
              <div className="between">
                <h1>{r.label}</h1>
                <span>{r.score} / 100</span>
              </div>
              <div className="bar">
                <i style={{ width: r.score + "%" }} />
              </div>
              <div>
                {!fallback && <Row title="Paths ending above start">{p.stats.prob_gain}%</Row>}
                <Row title="Observed max drawdown">{Math.abs(r.metrics.max_drawdown)}%</Row>
                <Row title="Negative moves">{r.metrics.downside_probability}%</Row>
                {h.benchmark && <Row title="SBX Total">{usd(h.benchmark.currentValue)}</Row>}
              </div>
              <p>
                {r.explanation ||
                  "Score based on simulated volatility, drawdown and the share of negative moves."}
              </p>
              {h.activeEvents?.map((e) => (
                <small key={e.id}>{e.headline}</small>
              ))}
              <small>
                Simulated steps use historical quote changes. Real-world probabilities cannot be
                inferred.
              </small>
            </section>
          )}
        </div>
      </div>
    </>
  );
}
