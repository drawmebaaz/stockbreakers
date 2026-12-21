import React, { useState, useMemo } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { ChevronDown, Minus, Plus, ArrowRight } from "lucide-react";
import { useDesk, demo } from "../stores/index.js";
import { refresh, useAccount, cancelOrder } from "../hooks/index.js";
import { api, apiErrorMessage } from "../utils/api.js";
import {
  executionPrice,
  calculateRiskPlan,
  calculateSlippage,
  roundMoney,
} from "../engine/tradingMath.js";
import {
  usd,
  qty,
  uid,
  label,
  Change,
  SymbolName,
  Row,
  Stat,
  Heading,
  StarButton,
  Count,
  Tabs,
  Dialog,
} from "../components/Common.jsx";
import Chart from "../components/Chart.jsx";
import { capture } from "../engine/replay.js";
import { clockLabel, OPEN } from "../engine/tape.js";

function Ticket({ stock, holding }) {
  const { settings, market, orders } = useDesk(),
    { equity, cash } = useAccount();
  const [side, select] = useState("Buy"),
    [type, mode] = useState("Market"),
    [size, set] = useState("1"),
    [limit, price] = useState(stock.price.toFixed(2));
  const [plan, write] = useState({
    thesis: "",
    stopLoss: "",
    targetPrice: "",
    setupType: "PRACTICE",
    plannedHoldingPeriod: "PRACTICE",
    confidence: 3,
    invalidationReason: "",
  });
  const [busy, wait] = useState(false),
    [error, warn] = useState(""),
    [placed, receipt] = useState(null);
  const buy = side === "Buy",
    lmt = type === "Limit",
    quantity = +size,
    limitPrice = lmt ? +limit : null;
  const payload = {
    side: side.toUpperCase(),
    type: type.toUpperCase(),
    quantity,
    limitPrice,
    ticker: stock.ticker,
  };
  const hasPlan = !!(
    plan.thesis.trim() ||
    plan.invalidationReason.trim() ||
    +plan.stopLoss ||
    +plan.targetPrice
  );
  const key = useMemo(() => uid(), [side, type, size, limit, plan, placed]);
  const order = orders.find((o) => o._id === placed?._id) || placed;
  const { price: fill, slippage } = executionPrice({ ...payload, quote: stock });
  const slip = Math.abs(calculateSlippage({ ...payload, quote: stock }));
  const pending = lmt && (buy ? limitPrice < stock.ask : limitPrice > stock.bid);
  const estimate = lmt && pending ? limitPrice : fill;
  const cost = roundMoney(estimate * quantity);
  const reserve = roundMoney((limitPrice + slip) * quantity);
  const after = (holding?.quantity || 0) + (buy ? quantity : -quantity);
  const risk = calculateRiskPlan({
    side: payload.side,
    entryPrice: lmt ? limitPrice : buy ? stock.ask : stock.bid,
    stopLoss: +plan.stopLoss,
    targetPrice: +plan.targetPrice,
    quantity,
    totalEquity: equity,
    maxRiskPerTradePercent: settings?.maxRiskPerTradePercent,
  });
  const issue =
    !Number.isInteger(quantity) || quantity < 1 || quantity > 100000
      ? "Enter 1 to 100,000 whole shares."
      : lmt &&
          (!limitPrice ||
            limitPrice < 0.01 ||
            limitPrice > 100000 ||
            +limitPrice.toFixed(4) !== limitPrice)
        ? "Enter a limit from $0.01 to $100,000 with up to four decimals."
        : !lmt && market?.allowsMarketOrders === false
          ? "Market orders are unavailable during the closed session."
          : buy && (lmt && (!demo || pending) ? reserve : cost) > cash
            ? "This exceeds your available buying power."
            : !buy && quantity > (holding?.availableQuantity || 0)
              ? "Insufficient available shares."
              : plan.stopLoss && !risk.validStop
                ? "Stop must be " + (buy ? "below" : "above") + " the entry."
                : plan.targetPrice && !risk.validTarget
                  ? "Target must be " + (buy ? "above" : "below") + " the entry."
                  : "";
  const field = (k) => ({ value: plan[k], onChange: (e) => write({ ...plan, [k]: e.target.value }) });
  async function submit(e) {
    e.preventDefault();
    if (issue || busy) return;
    warn("");
    wait(true);
    try {
      const { data } = await api.post("/orders", {
        ...payload,
        idempotencyKey: key,
        ...(hasPlan
          ? {
              tradePlan: {
                ...plan,
                targetPrice: +plan.targetPrice || null,
                stopLoss: +plan.stopLoss || null,
                confidence: +plan.confidence,
              },
            }
          : {}),
      });
      receipt(data.order);
      await refresh();
    } catch (e) {
      warn(apiErrorMessage(e));
    } finally {
      wait(false);
    }
  }
  return (
    <form className="panel pad stack ticket" onSubmit={submit} onChange={() => warn("")}>
      <h2>Order ticket</h2>
      <div className="pair">
        {["Buy", "Sell"].map((s) => (
          <button
            type="button"
            key={s}
            onClick={() => {
              select(s);
              warn("");
            }}
            className={"btn " + (side === s ? s.toLowerCase() : "")}
          >
            {s}
          </button>
        ))}
      </div>
      <label>
        Order type
        <select value={type} onChange={(e) => mode(e.target.value)}>
          <option>Market</option>
          <option>Limit</option>
        </select>
      </label>
      <div className="field">
        <label htmlFor="quantity">Quantity</label>
        <div className="stepper">
          <button
            type="button"
            aria-label="Decrease"
            onClick={() => set(String(Math.max(1, quantity - 1)))}
          >
            <Minus size={16} />
          </button>
          <input
            id="quantity"
            aria-label="Quantity"
            type="number"
            required
            min="1"
            max="100000"
            value={size}
            onChange={(e) => set(e.target.value)}
          />
          <button type="button" aria-label="Increase" onClick={() => set(String(quantity + 1))}>
            <Plus size={16} />
          </button>
        </div>
      </div>
      {lmt && (
        <label>
          Limit price ($)
          <input
            aria-label="Limit price"
            value={limit}
            type="number"
            min=".01"
            max="100000"
            step=".0001"
            onChange={(e) => price(e.target.value)}
          />
        </label>
      )}
      <div>
        <Row title={buy ? "Buying power" : "Shares available"}>
          {buy ? usd(cash) : holding?.availableQuantity || 0}
        </Row>
        <Row title={pending ? "Limit value" : "Estimated fill"}>
          {usd(estimate, { maximumFractionDigits: 4 })}
        </Row>
        {!pending && (
          <Row title="Estimated slippage">{usd(slippage * quantity, { maximumFractionDigits: 4 })}</Row>
        )}
        {pending && <Row title="To reserve">{buy ? usd(reserve) : quantity + " shares"}</Row>}
        <Row title="Position after fill">{Math.max(0, after)} shares</Row>
        <Row title="Cash after fill">{usd(cash + (buy ? -cost : cost))}</Row>
      </div>
      <details className="plan">
        <summary>
          Trade plan <ChevronDown size={16} />
        </summary>
        <div className="stack">
          <label>
            Trade thesis
            <textarea
              maxLength={1200}
              {...field("thesis")}
              placeholder="What makes this setup worth testing?"
            />
          </label>
          <div className="pair">
            {[
              [
                "Setup",
                "setupType",
                "PRACTICE BREAKOUT PULLBACK MOMENTUM REVERSAL RANGE EARNINGS_RISK OTHER",
              ],
              ["Horizon", "plannedHoldingPeriod", "PRACTICE INTRADAY SWING POSITION"],
            ].map(([name, k, opts]) => (
              <label key={k}>
                {name}
                <select {...field(k)}>
                  {opts.split(" ").map((t) => (
                    <option key={t} value={t}>
                      {label(t)}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <div className="pair">
            <label>
              Stop-loss
              <input type="number" step=".01" min=".01" max="100000" {...field("stopLoss")} />
            </label>
            <label>
              Target
              <input type="number" step=".01" min=".01" max="100000" {...field("targetPrice")} />
            </label>
          </div>
          <button
            type="button"
            className="small accent"
            onClick={() => {
              const d = ((settings?.defaultStopLossPercent || 5) / 100) * (buy ? 1 : -1);
              write({
                ...plan,
                stopLoss: (estimate * (1 - d)).toFixed(2),
                targetPrice: (estimate * (1 + 2 * d)).toFixed(2),
              });
            }}
          >
            Set {settings?.defaultStopLossPercent || 5}% stop and 2R target
          </button>
          <label>
            Invalidation
            <input
              maxLength="800"
              placeholder="What would change your mind?"
              {...field("invalidationReason")}
            />
          </label>
          <label>
            Confidence
            <select {...field("confidence")}>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n} / 5
                </option>
              ))}
            </select>
          </label>
          <small>Planning levels are journal notes. They do not trigger automatic orders.</small>
          <div>
            <Row title="Planned loss">
              {usd(risk.plannedRiskAmount)} ({risk.plannedRiskPercent}%)
            </Row>
            <Row title="Reward / risk">{risk.rewardRiskRatio}×</Row>
            <Row title="Max shares by risk">{risk.validStop ? risk.maxQuantityByRisk : "—"}</Row>
          </div>
        </div>
      </details>
      {risk.positionSizeWarning && settings?.warnOnOversizing !== false && (
        <div className="note">This exceeds your risk limit of {settings?.maxRiskPerTradePercent}%.</div>
      )}
      {buy && ((after * stock.price) / equity) * 100 > settings?.maxTickerExposurePercent && (
        <div className="note">
          This would exceed your {settings.maxTickerExposurePercent}% single-stock limit.
        </div>
      )}
      {!hasPlan && settings?.requireTradePlan && (
        <small>Plan reminder is on. Add a thesis to review this decision later.</small>
      )}
      {pending && (
        <small>
          Waits for the {buy ? "ask to fall to" : "bid to reach"} your limit. Unfilled orders expire
          after 24 hours.
        </small>
      )}
      {(issue || error) && <div className="alert">{issue || error}</div>}
      <div className="between">
        <span className="muted">Estimated total</span>
        <h2>{usd(cost)}</h2>
      </div>
      <button disabled={!!issue || busy} className={"btn " + (buy ? "buy" : "sell")}>
        {busy ? "Submitting…" : side + " " + stock.ticker} <ArrowRight size={17} />
      </button>
      <small className="center">Paper order · Virtual funds only</small>
      {order && (
        <Dialog title={"Order " + label(order.status).toLowerCase()} onClose={() => receipt(null)}>
          <SymbolName stock={stock} />
          <div>
            <Row title={label(order.type) + " " + label(order.side)}>
              {order.quantity} {order.quantity === 1 ? "share" : "shares"}
            </Row>
            <Row title="Filled">
              {order.filledQuantity} / {order.quantity}
            </Row>
            {!!order.filledQuantity && (
              <Row title="Average fill">{usd(order.avgFillPrice, { maximumFractionDigits: 4 })}</Row>
            )}
            {!!order.reservedCashAmount && (
              <Row title="Cash reserved">{usd(order.reservedCashAmount)}</Row>
            )}
          </div>
          {order.rejectionReason && <div className="alert">{order.rejectionReason}</div>}
          {["PENDING", "PARTIALLY_FILLED"].includes(order.status) && (
            <button type="button" className="btn" onClick={() => cancelOrder(order._id)}>
              Cancel order
            </button>
          )}
          <Link className="btn primary" to="/orders">
            View orders
          </Link>
          {order.tradePlanId && order.filledQuantity > 0 && (
            <Link className="btn" to="/discipline">
              Review in journal
            </Link>
          )}
        </Dialog>
      )}
    </form>
  );
}

export default function Trade() {
  const { ticker } = useParams(),
    go = useNavigate(),
    { stocks, history, market } = useDesk(),
    { positions } = useAccount();
  const [style, choose] = useState("Candles"),
    [range, change] = useState("60 ticks");
  const s = stocks.find((s) => s.ticker === ticker) || stocks[0],
    t = s.ticker,
    h = positions.find((p) => p.ticker === t);
  const full = history[t] || [s.price],
    points = full.slice(-parseInt(range));
  const bars = points.map((close, i) => {
    const open = full[full.length - points.length + i - 1] ?? close;
    return { open, close, high: Math.max(open, close), low: Math.min(open, close) };
  });
  const axis = (i) => {
    const n = (market?.tick || 0) - points.length + 1 + i;
    return demo ? clockLabel(OPEN + (n % 390)) : n < 0 ? String(n) : "#" + n;
  };
  return (
    <>
      <Heading title="Trade desk" sub={label(market?.session) + " · Simulated market"}>
        {full.length >= 101 && (
          <Link to="/replay" className="btn" state={{ capture: capture(t, full) }}>
            Replay {t}
          </Link>
        )}
        <Link to="/orders" className="btn">
          View orders
        </Link>
      </Heading>
      <div className="split">
        <div className="column">
          <section className="panel pad stack">
            <div className="between wrapline">
              <div className="flex">
                <SymbolName stock={s} />
                <StarButton ticker={t} />
              </div>
              <select
                className="fit"
                aria-label="Stock"
                value={t}
                onChange={(e) => go("/trade/" + e.target.value)}
              >
                {stocks.map((x) => (
                  <option key={x.ticker} value={x.ticker}>
                    {x.ticker} · {x.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="between wrapline">
              <div className="flex">
                <h1>
                  <Count value={s.price} />
                </h1>
                <Change value={s.change} />
              </div>
              <Tabs all={["Line", "Candles"]} value={style} on={choose} />
            </div>
            <Chart
              key={range + style + t}
              height={300}
              axis={axis}
              values={points}
              candles={style === "Line" ? null : bars}
              description={t + " prices"}
            />
            <div className="between wrapline">
              <Tabs all={["30 ticks", "60 ticks", "120 ticks"]} value={range} on={change} />
              <small>
                {style === "Candles" ? "Bars connect successive quotes" : "Simulated mid prices"}
              </small>
            </div>
            <div className="stats rule">
              <Stat title="Bid" cls="pos" value={usd(s.bid, { maximumFractionDigits: 4 })} />
              <Stat title="Ask" cls="neg" value={usd(s.ask, { maximumFractionDigits: 4 })} />
              <Stat title="Spread" value={usd(s.spread, { maximumFractionDigits: 4 })} />
              <Stat title="Volume" value={qty(s.dayVolume)} />
            </div>
            {s.activeEventSummary && <div className="note">{s.activeEventSummary}</div>}
          </section>
          <section className="panel pad stack">
            <div className="between">
              <h2>Your position</h2>
              <Link className="btn tiny" to={"/insights?ticker=" + t}>
                Run scenario
              </Link>
            </div>
            <div className="stats">
              <Stat title="Shares" value={h?.quantity || 0} />
              <Stat title="Average cost" value={h ? usd(h.avgCost) : "—"} />
              <Stat title="Market value" value={usd(h?.value)} />
              <Stat title="Day low" value={usd(s.dayLow)} />
              <Stat title="Day high" value={usd(s.dayHigh)} />
            </div>
          </section>
        </div>
        <Ticket key={t} stock={s} holding={h} />
      </div>
    </>
  );
}
