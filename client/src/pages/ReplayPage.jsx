import React, { useState, useMemo, useEffect } from "react";
import {
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  GitFork,
  Rewind,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuthStore } from "../stores/index.js";
import {
  Heading,
  SymbolName,
  usd,
  Stat,
  tone,
  dollars,
  Row,
  Tabs,
  Dialog,
} from "../components/Common.jsx";
import { scenarios, generate, ledger, replayQuote, fork, LAST } from "../engine/replay.js";
import Chart from "../components/Chart.jsx";
import { clockLabel, OPEN } from "../engine/tape.js";
const fresh = (scenario) => ({
  id: scenario.id,
  capture: scenario.samples ? scenario : null,
  at: 20,
  head: 20,
  orders: [],
  reference: null,
});
export default function Replay() {
  const location = useLocation(),
    navigate = useNavigate();
  const key = "sb:replay-v1:" + useAuthStore((s) => s.user.id);
  const [run, save] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(key)) || fresh(scenarios[0]);
    } catch {
      return fresh(scenarios[0]);
    }
  });
  const { id, at, head, orders, reference } = run,
    scenario = run.capture || scenarios.find((s) => s.id === id);
  const [speed, rate] = useState("1×"),
    [playing, play] = useState(false),
    [size, set] = useState("3"),
    [view, choose] = useState(reference ? "Equity" : "Price"),
    [confirm, ask] = useState(null),
    [error, warn] = useState("");
  useEffect(() => {
    if (location.state?.capture) {
      reset(location.state.capture);
      navigate("/replay", { replace: true, state: null });
    }
  }, [location.state]);
  const tape = useMemo(() => scenario.samples || generate(scenario), [scenario]);
  const available = run.capture ? [run.capture, ...scenarios] : scenarios;
  const result = ledger(scenario, tape, orders, at);
  const original = reference && ledger(scenario, tape, reference.orders, Math.min(at, reference.head));
  const delta = original ? result.values[original.values.length - 1] - original.values.at(-1) : 0;
  const atEnd = at === LAST,
    looking = at < head;
  const activeNote = scenario.notes.filter(([i]) => i <= at).at(-1);
  const unitBuy = replayQuote(scenario, tape, at, true),
    unitSell = replayQuote(scenario, tape, at, false);
  const goto = (i) => {
    play(false);
    warn("");
    save({ ...run, at: i, head: Math.max(i, head) });
  };
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(run));
    } catch {}
    if (at === LAST) play(false);
  }, [run]);
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(
      () =>
        save((s) => {
          const next = Math.min(LAST, s.at + 1);
          return { ...s, at: next, head: Math.max(next, s.head) };
        }),
      900 / parseInt(speed),
    );
    return () => clearInterval(timer);
  }, [speed, playing]);
  function trade(buy) {
    play(false);
    const next = [...orders, { buy, i: at, units: +size }];
    try {
      ledger(scenario, tape, next, at);
      save({ ...run, orders: next });
      warn("");
    } catch (e) {
      warn(e.message);
    }
  }
  function reset(s) {
    play(false);
    if (orders.length || reference) ask(s);
    else start(s);
  }
  function start(s) {
    save(fresh(s));
    choose("Price");
    ask(null);
    warn("");
    set("3");
  }
  function branch(i) {
    play(false);
    save(fork(run, i));
    choose("Equity");
    warn("");
  }
  const time = (i) => (run.capture ? "#" + i : clockLabel(OPEN + i * 3));
  return (
    <>
      <Heading
        title="Replay Lab"
        sub="Trade a simulated event with a separate $10,000. Your portfolio stays untouched."
      >
        <button className="btn" onClick={() => reset(scenario)}>
          <RotateCcw size={16} />
          Restart
        </button>
      </Heading>
      <div className="split replay">
        <div className="column">
          <section className="panel pad stack">
            <div className="between wrapline">
              <SymbolName ticker={scenario.ticker} name={scenario.name} />
              <Tabs all={["Price", "Equity"]} value={view} on={choose} />
            </div>
            <div className="between">
              <h1>{usd(view === "Price" ? tape[at] : result.values.at(-1))}</h1>
              <span className="kicker">
                {time(at)} · {at} / {LAST}
              </span>
            </div>
            <Chart
              height={272}
              slots={LAST + 1}
              axis={time}
              description={view}
              values={view === "Price" ? tape.slice(0, at + 1) : result.values}
              ghost={view === "Equity" ? original?.values : null}
              markers={orders}
            />
            <div className="news">
              <span className="mono">{time(activeNote[0])}</span>
              {activeNote[1]}
            </div>
            <input
              aria-label="Replay timeline"
              type="range"
              min="0"
              max={LAST}
              value={at}
              onChange={(e) => goto(Math.min(head, +e.target.value))}
              style={{
                background: `linear-gradient(90deg,var(--lime) ${at}%,#747a71 ${at}% ${head}%,#2c2d2f ${head}%)`,
              }}
            />
            <div className="between wrapline">
              <div className="flex">
                <button
                  title="Back one step"
                  className="icon outline"
                  disabled={!at}
                  onClick={() => goto(at - 1)}
                >
                  <ChevronLeft size={17} />
                </button>
                <button className="btn primary" disabled={atEnd} onClick={() => play(!playing)}>
                  {playing ? <Pause size={16} /> : <Play size={16} fill="currentColor" />}
                  {playing ? "Pause" : "Play"}
                </button>
                <button
                  title="Next step"
                  className="icon outline"
                  disabled={atEnd}
                  onClick={() => goto(at + 1)}
                >
                  <ChevronRight size={17} />
                </button>
                <button
                  title="Go to close"
                  aria-label="Go to close"
                  className="icon"
                  disabled={atEnd}
                  onClick={() => goto(LAST)}
                >
                  <SkipForward size={17} />
                </button>
              </div>
              <Tabs all={["1×", "2×", "4×"]} value={speed} on={rate} />
            </div>
            <p className="small">
              Drag back through revealed prices, then branch to replace trades from that point. Trading
              pauses playback.
            </p>
          </section>
          {original && (
            <section className="panel pad stack">
              <div className="between">
                <h2>Decision comparison</h2>
                <span className="small">Through {time(original.values.length - 1)}</span>
              </div>
              <div className="stats">
                <Stat cls="violet" title="Previous run" value={usd(original.values.at(-1))} />
                <Stat
                  cls="accent"
                  title="New branch"
                  value={usd(result.values[original.values.length - 1])}
                />
                <Stat title="Difference" cls={tone(delta)} value={dollars(delta)} />
              </div>
              <p>
                The dashed line tracks the previous run up to its last revealed price. Both runs use the
                same quotes and spreads.
              </p>
            </section>
          )}
          {atEnd && (
            <section className="panel pad stack">
              <h2>At the close</h2>
              <div className="stats">
                <Stat title="Decisions" value={orders.length} />
                <Stat
                  title="Spread cost"
                  value={usd(
                    orders.reduce(
                      (sum, o) =>
                        sum + Math.abs(replayQuote(scenario, tape, o.i, o.buy) - tape[o.i]) * o.units,
                      0,
                    ),
                  )}
                />
                <Stat title="Lowest equity" value={usd(Math.min(...result.values))} />
                <Stat title="Max drawdown" value={result.drawdown.toFixed(2) + "%"} />
              </div>
              <p>
                {orders.length
                  ? "Choose Retry here beside any decision to test another entry or exit against the same prices."
                  : "The replay ended in cash. Try an earlier entry to see how it changes your downside."}
              </p>
            </section>
          )}
          <section className="panel pad stack">
            <h2>Replay decisions</h2>
            {!orders.length ? (
              <p>Buy or sell to mark a decision on the chart.</p>
            ) : (
              [...orders].reverse().map((o, i) => (
                <div className="row" key={i}>
                  <span>
                    {time(o.i)} ·{" "}
                    <b className={o.buy ? "pos" : "neg"}>
                      {o.buy ? "Buy" : "Sell"} {o.units}
                    </b>{" "}
                    at {usd(replayQuote(scenario, tape, o.i, o.buy))}
                  </span>
                  <button className="btn tiny" onClick={() => branch(o.i)}>
                    <Rewind size={13} />
                    Retry here
                  </button>
                </div>
              ))
            )}
          </section>
        </div>
        <div className="column">
          <section className="panel pad stack">
            <label>
              Scenario
              <select value={id} onChange={(e) => reset(available.find((s) => s.id === e.target.value))}>
                {available.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.ticker} · {s.name}
                  </option>
                ))}
              </select>
            </label>
            <h2>{atEnd ? "Closing result" : looking ? "Reviewing a decision" : "Replay account"}</h2>
            <div className="stats">
              <Stat title="Equity" value={usd(result.values.at(-1))} />
              <Stat title="Net P&L" cls={tone(result.pnl)} value={dollars(result.pnl)} />
            </div>
            <div>
              <Row title="Available cash">{usd(result.cash)}</Row>
              <Row title="Position">{result.shares} shares</Row>
              <Row title="Max drawdown">{result.drawdown.toFixed(2)}%</Row>
              <Row title="Bid / ask">
                {usd(unitSell)} / {usd(unitBuy)}
              </Row>
            </div>
            {looking || atEnd ? (
              <>
                <p>
                  {looking
                    ? "Branch here to trade from this point, or resume the original timeline."
                    : "The final value includes open shares at the closing price. Retry the last decision or rewind to any earlier point."}
                </p>
                <button
                  className="btn primary"
                  onClick={() => branch(looking ? at : (orders.at(-1)?.i ?? 20))}
                >
                  <GitFork size={16} />
                  {looking ? "Branch here" : "Try another decision"}
                </button>
                {looking && (
                  <button className="btn" onClick={() => goto(head)}>
                    Back to latest
                  </button>
                )}
              </>
            ) : (
              <>
                <label>
                  Shares
                  <input
                    type="number"
                    min="1"
                    value={size}
                    onChange={(e) => {
                      set(e.target.value);
                      warn("");
                    }}
                  />
                </label>
                <div className="pair">
                  <button className="btn buy" onClick={() => trade(true)}>
                    Buy {scenario.ticker}
                  </button>
                  <button className="btn sell" onClick={() => trade(false)}>
                    Sell {scenario.ticker}
                  </button>
                </div>
                {error && <div className="alert">{error}</div>}
                {!!orders.length && (
                  <button className="btn" onClick={() => branch(orders.at(-1).i)}>
                    <GitFork size={16} />
                    Retry last decision
                  </button>
                )}
              </>
            )}
          </section>
          <section className="panel pad stack">
            <h2>Event log</h2>
            {scenario.notes
              .filter(([i]) => i <= at)
              .reverse()
              .map(([i, m]) => (
                <div className="news" key={i}>
                  <span className="mono">{time(i)}</span>
                  {m}
                </div>
              ))}
          </section>
        </div>
      </div>
      {confirm && (
        <Dialog title="Start a new replay?" onClose={() => ask(null)}>
          <p>This replaces your current replay and its comparison. Your main portfolio is unaffected.</p>
          <button className="btn primary" onClick={() => start(confirm)}>
            Start {confirm.name.toLowerCase()}
          </button>
        </Dialog>
      )}
    </>
  );
}
