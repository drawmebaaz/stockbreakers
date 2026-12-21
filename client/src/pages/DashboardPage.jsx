import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  ArrowRight,
  SlidersHorizontal,
  Plus,
  Search,
  Eye,
  EyeOff,
  Rewind,
  Maximize2,
  ArrowUpDown,
  Layers,
  Wallet,
  TrendingUp,
} from "lucide-react";
import { useAuthStore, useDesk, demo } from "../stores/index.js";
import { useAccount, useRead } from "../hooks/index.js";
import {
  usd,
  qty,
  pct,
  dollars,
  tone,
  Count,
  StarButton,
  Change,
  SymbolName,
  Tabs,
  Dialog,
  TradeLink,
  Empty,
} from "../components/Common.jsx";
import Chart, { Spark } from "../components/Chart.jsx";
import Chronograph from "../components/Chronograph.jsx";
import { clockLabel, OPEN } from "../engine/tape.js";

export function Equity() {
  const { equity, cash, invested, pnl } = useAccount(),
    { market } = useDesk(),
    tick = market?.tick ?? 0;
  const [range, change] = useState(demo ? "1D" : "90 ticks"),
    [hidden, hide] = useState(false),
    [expanded, expand] = useState(false),
    [selected, set] = useState(null);
  const tape = useDesk((s) => s.equityTape);
  const windows = demo
    ? { "1H": 61, "2H": 121, "4H": 241, "1D": 390 }
    : { "15 ticks": 16, "45 ticks": 46, "90 ticks": 91, All: 390 };
  const points = tape.filter(
    (p) =>
      p.tick > tick - windows[range] &&
      (range !== "1D" || Math.floor(p.tick / 390) === Math.floor(tick / 390)),
  );
  const values = points.length ? points.map((p) => p.value) : [equity];
  const at = selected != null && selected < values.length ? values[selected] : equity;
  const delta = at - values[0];
  const axis = (i) => {
    const time = points[i]?.tick ?? tick;
    return demo ? clockLabel(OPEN + (time % 390)) : "#" + time;
  };
  const graph = (big) => (
    <Chart
      key={range}
      axis={axis}
      height={big ? Math.min(500, window.innerHeight * 0.5) : 232}
      values={values}
      onInspect={set}
      description="Portfolio equity"
    />
  );
  const tabs = (
    <Tabs
      all={Object.keys(windows)}
      value={range}
      on={(v) => {
        change(v);
        set(null);
      }}
      label="Equity window"
    />
  );
  return (
    <section className="panel equity">
      <div className="eqtop">
        <div>
          <div className="flex eye">
            Portfolio value{" "}
            <button aria-label={hidden ? "Show balance" : "Hide balance"} onClick={() => hide(!hidden)}>
              {hidden ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          <div className="balance">
            {hidden ? "••••••" : selected == null ? <Count value={equity} /> : usd(at)}
          </div>
          <div className="flex gl">
            <span className={tone(delta)}>{hidden ? "••••" : dollars(delta)}</span>
            <span className={"delta " + tone(delta)}>
              {pct(values[0] ? (delta / values[0]) * 100 : 0)}
            </span>
            <span>{selected != null ? axis(selected) : range === "1D" ? "Today" : range}</span>
          </div>
        </div>
        <div className="eqtools">
          <TradeLink />
          <div className="flex">
            {tabs}
            <button className="icon" title="Expand chart" disabled={hidden} onClick={() => expand(true)}>
              <Maximize2 size={16} />
            </button>
          </div>
        </div>
      </div>
      <div className="chartbox">
        {hidden ? (
          <div className="empty" style={{ height: 232 }}>
            Balance hidden
          </div>
        ) : (
          graph(false)
        )}
      </div>
      <div className="metrics">
        {[
          [Wallet, "Buying power", cash],
          [Layers, "Market value", invested],
          [TrendingUp, "Open P&L", pnl],
        ].map(([Icon, k, v], i) => (
          <div key={k}>
            <small>
              <Icon size={15} />
              {k}
            </small>
            <b className={i === 2 ? tone(v) : ""}>
              {hidden ? "••••" : <Count value={v} format={i === 2 ? dollars : usd} />}
            </b>
          </div>
        ))}
      </div>
      {expanded && (
        <Dialog
          title="Portfolio value"
          onClose={() => {
            expand(false);
            set(null);
          }}
        >
          <div className="between">
            <b>{usd(at)}</b>
            {tabs}
          </div>
          {graph(true)}
        </Dialog>
      )}
    </section>
  );
}
function ReplayPromo() {
  return (
    <Link to="/replay" className="panel promo">
      <Chronograph />
      <div>
        <div className="kicker">
          <Rewind size={14} fill="currentColor" /> REPLAY LAB
        </div>
        <h2>Trade it again.</h2>
        <p>
          Rewind a market event.
          <br />
          Try a different trade.
        </p>
        <span className="btn primary">
          Start replay <ArrowRight size={16} />
        </span>
      </div>
    </Link>
  );
}
function Watchlist({ edit }) {
  const list = useAuthStore((s) => s.user.watchlist || []),
    { stocks, history } = useDesk();
  return (
    <section className="panel watch">
      <div className="paneltitle">
        <h2>Watchlist</h2>
        <button className="icon outline" title="Edit watchlist" onClick={edit}>
          <Plus size={18} />
        </button>
      </div>
      {list.map((t) => {
        const s = stocks.find((s) => s.ticker === t);
        return (
          s && (
            <Link key={t} className="watchrow" to={"/trade/" + t}>
              <SymbolName stock={s} />
              <Spark values={history[t]} gain={s.change} />
              <span>
                <b>{usd(s.price)}</b>
                <Change value={s.change} arrow={false} />
              </span>
            </Link>
          )
        );
      })}
      {!list.length && (
        <Empty>
          <p>Add symbols to follow them here.</p>
          <button className="btn" onClick={edit}>
            Add stock
          </button>
        </Empty>
      )}
    </section>
  );
}
function Markets() {
  const { stocks, history } = useDesk(),
    goto = useNavigate();
  const [filter, pick] = useState("All stocks"),
    [term, search] = useState(""),
    [sort, by] = useState({}),
    [sector, choose] = useState("All sectors");
  const matching = stocks.filter(
    (s) =>
      [s.ticker, s.name, s.sector].join(" ").toLowerCase().includes(term.trim().toLowerCase()) &&
      (sector === "All sectors" || s.sector === sector) &&
      (filter === "All stocks" || (filter === "Gainers" ? s.change > 0 : s.change < 0)),
  );
  if (sort.k)
    matching.sort(
      (a, b) =>
        sort.d *
        (typeof a[sort.k] === "string" ? a[sort.k].localeCompare(b[sort.k]) : a[sort.k] - b[sort.k]),
    );
  else if (filter !== "All stocks")
    matching.sort((a, b) => (filter === "Gainers" ? 1 : -1) * (b.change - a.change));
  const columns = [
    ["Symbol", "ticker"],
    ["Last price", "price"],
    ["Change", "change"],
    ["Volume", "dayVolume"],
    ["Trend"],
    [""],
  ];
  return (
    <section className="panel markets">
      <div className="paneltitle">
        <h2>Market watch</h2>
        <div className="flex">
          <div className="find">
            <Search size={16} />
            <input
              placeholder="Search stocks"
              aria-label="Filter stocks"
              value={term}
              onChange={(e) => search(e.target.value)}
            />
          </div>
          <label title={sector} className={"icon outline " + (sector !== "All sectors" ? "active" : "")}>
            <SlidersHorizontal size={16} />
            <select aria-label="Sector filter" value={sector} onChange={(e) => choose(e.target.value)}>
              {["All sectors", ...new Set(stocks.map((s) => s.sector))].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
        </div>
      </div>
      <div className="filters">
        <Tabs
          all={["All stocks", "Gainers", "Losers"]}
          on={(v) => {
            pick(v);
            by({});
          }}
          value={filter}
        />
        {sector !== "All sectors" && (
          <button className="small" onClick={() => choose("All sectors")}>
            {sector} ×
          </button>
        )}
      </div>
      <table>
        <thead>
          <tr>
            {columns.map(([name, k]) => (
              <th key={name}>
                {k ? (
                  <button onClick={() => by({ k, d: sort.k === k ? -sort.d : -1 })}>
                    {name}
                    {sort.k === k ? sort.d > 0 ? " ↑" : " ↓" : <ArrowUpDown size={11} />}
                  </button>
                ) : (
                  name
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {matching.map((s) => (
            <tr key={s.ticker} onClick={() => goto("/trade/" + s.ticker)}>
              <td>
                <div className="flex">
                  <StarButton ticker={s.ticker} />
                  <Link to={"/trade/" + s.ticker} onClick={(e) => e.stopPropagation()}>
                    <SymbolName stock={s} />
                  </Link>
                </div>
              </td>
              <td>
                <Count value={s.price} />
              </td>
              <td>
                <Change value={s.change} />
              </td>
              <td>{qty(s.dayVolume)}</td>
              <td>
                <Spark values={history[s.ticker]} gain={s.change} />
              </td>
              <td>
                <Link
                  to={"/trade/" + s.ticker}
                  className="btn tiny"
                  onClick={(e) => e.stopPropagation()}
                >
                  Trade <ArrowUpRight size={14} />
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!matching.length && <Empty>No stocks match these filters.</Empty>}
    </section>
  );
}
function Pulse() {
  const { stocks, market } = useDesk(),
    up = stocks.filter((s) => s.change > 0).length,
    down = stocks.filter((s) => s.change < 0).length;
  const { data } = useRead("/market/indexes", Math.floor((market?.tick || 0) / 20));
  return (
    <section className="panel pad stack">
      <h2>Market breadth</h2>
      <div className="between">
        <span className="pos">{up} rising</span>
        <span className="neg">{down} falling</span>
      </div>
      <div className="trendbar">
        <i style={{ width: (100 * up) / stocks.length + "%" }} />
        <i style={{ width: (100 * down) / stocks.length + "%" }} />
      </div>
      {data?.indexes?.map((i) => (
        <div className="row" key={i.symbol}>
          {i.sector || "SBX Total"}
          <Change value={i.dayChangePercent} />
        </div>
      ))}
    </section>
  );
}
export default function DashboardPage({ edit }) {
  return (
    <div className="home">
      <div className="column">
        <Equity />
        <Markets />
      </div>
      <div className="column">
        <ReplayPromo />
        <Watchlist edit={edit} />
        <Pulse />
      </div>
    </div>
  );
}
