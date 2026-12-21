import React, { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Settings2, ArrowUpRight } from "lucide-react";
import { useDesk, patch, notify } from "../stores/index.js";
import { api, apiErrorMessage } from "../utils/api.js";
import { useAccount, refresh } from "../hooks/index.js";
import {
  Heading,
  Stat,
  Row,
  SymbolName,
  Change,
  TradeLink,
  Dialog,
  Empty,
  usd,
  dollars,
  tone,
  Count,
} from "../components/Common.jsx";
const colors = ["#bffb61", "#7ad1ff", "#c4b5fd", "#ffaf71", "#57d4b8", "#ea92ca", "#8ea2ff"];
function Settings({ close }) {
  const settings = useDesk((s) => s.settings),
    [error, warn] = useState(""),
    [busy, wait] = useState(false);
  const fields = [
    ["maxRiskPerTradePercent", "Per trade", 0.1, 25],
    ["maxPortfolioRiskPercent", "Portfolio risk", 0.1, 50],
    ["maxTickerExposurePercent", "Single stock", 1, 100],
    ["maxSectorExposurePercent", "Single sector", 1, 100],
    ["defaultStopLossPercent", "Default stop", 0.1, 50],
  ];
  const checks = [
    ["requireTradePlan", "Remind me to add a trade plan"],
    ["warnOnOversizing", "Warn about oversized trades"],
  ];
  async function save(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const body = Object.fromEntries([
      ...fields.map(([k]) => [k, +form.get(k)]),
      ...checks.map(([k]) => [k, form.has(k)]),
    ]);
    wait(true);
    try {
      const { data } = await api.put("/risk/settings", body);
      patch({ settings: data.settings });
      await refresh();
      close();
      notify("Risk settings updated");
    } catch (err) {
      warn(apiErrorMessage(err));
      wait(false);
    }
  }
  return (
    <Dialog title="Risk settings" onClose={close}>
      {!settings ? (
        <p>Risk settings unavailable. Reload the workspace to retry.</p>
      ) : (
        <form onSubmit={save} className="stack">
          <p>These percentages control warnings. Orders remain under your control.</p>
          <div className="pair">
            {fields.map(([name, title, min, max]) => (
              <label key={name}>
                {title} (%)
                <input
                  name={name}
                  required
                  type="number"
                  min={min}
                  max={max}
                  step=".1"
                  defaultValue={settings[name]}
                />
              </label>
            ))}
          </div>
          {checks.map(([name, title]) => (
            <label className="flex" key={name}>
              <input type="checkbox" name={name} defaultChecked={settings[name]} />
              {title}
            </label>
          ))}
          {error && <div className="alert">{error}</div>}
          <button className="btn primary" disabled={busy}>
            Save settings
          </button>
        </form>
      )}
    </Dialog>
  );
}
export default function Portfolio() {
  const { positions, equity, cash, invested, pnl, reserved, analytics: a } = useAccount(),
    settings = useDesk((s) => s.settings),
    [params, change] = useSearchParams();
  let offset = 0;
  const allocation = positions.map((p, i) => ({
    ...p,
    weight: equity ? (p.value / equity) * 100 : 0,
    color: colors[i % colors.length],
  }));
  const gradient = allocation
    .map((p) => {
      const from = offset;
      offset += p.weight;
      return p.color + " " + from + "% " + offset + "%";
    })
    .concat("#33363b " + offset + "% 100%")
    .join(",");
  const sectors = {};
  for (const p of allocation) sectors[p.stock?.sector] = (sectors[p.stock?.sector] || 0) + p.weight;
  return (
    <>
      <Heading title="Portfolio" sub="Live positions and exposure in your practice account.">
        <button className="btn" onClick={() => change({ settings: 1 })}>
          <Settings2 size={16} />
          Risk settings
        </button>
        <TradeLink />
      </Heading>
      <div className="column">
        <div className="stats panel pad">
          <Stat title="Total equity" value={<Count value={equity} />} />
          <Stat title="Buying power" value={usd(cash)} />
          <Stat title="Reserved cash" value={usd(reserved)} />
          <Stat title="Market value" value={usd(invested)} />
          <Stat title="Open P&L" cls={tone(pnl)} value={dollars(pnl)} />
        </div>
        <div className="split">
          <div className="column">
            <section className="panel">
              <div className="paneltitle">
                <h2>Holdings</h2>
                <span className="small">{positions.length} positions</span>
              </div>
              {positions.length ? (
                <div className="scroll">
                  <table>
                    <thead>
                      <tr>
                        {["Stock", "Shares", "Avg. cost", "Last", "Value", "Open P&L", "Return"].map(
                          (k) => (
                            <th key={k}>{k}</th>
                          ),
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {allocation.map((p) => (
                        <tr key={p.ticker}>
                          <td>
                            <Link to={"/trade/" + p.ticker}>
                              <SymbolName ticker={p.ticker} name={p.stock?.sector} />
                            </Link>
                          </td>
                          <td>
                            {p.quantity}
                            {!!p.reservedQuantity && <small>{p.reservedQuantity} reserved</small>}
                          </td>
                          <td>{usd(p.avgCost)}</td>
                          <td>{usd(p.price)}</td>
                          <td>{usd(p.value)}</td>
                          <td className={tone(p.pnl)}>{dollars(p.pnl)}</td>
                          <td>
                            <Change value={p.percent} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <Empty>
                  Open your first position to track it here.
                  <TradeLink />
                </Empty>
              )}
            </section>
            <section className="panel pad stack">
              <div className="between">
                <h2>Performance</h2>
                <Link className="flex accent" to="/transactions">
                  Trade history <ArrowUpRight size={15} />
                </Link>
              </div>
              <div className="stats">
                <Stat title="Realized P&L" value={dollars(a.realizedPnl)} cls={tone(a.realizedPnl)} />
                <Stat title="Winning sells" value={a.realizedTradeCount ? a.winRate + "%" : "—"} />
                <Stat title="Average win" value={usd(a.averageWin)} />
                <Stat title="Average loss" value={usd(a.averageLoss)} />
              </div>
              <div>
                <Row title="Planned downside at last account update">{usd(a.openRiskAmount)}</Row>
                <Row title="Average R multiple">{a.rMultipleCount ? a.averageRMultiple + "R" : "—"}</Row>
                <Row title="Max drawdown at fills">
                  {a.maxDrawdown != null ? a.maxDrawdown + "%" : "—"}
                </Row>
              </div>
              {(a.openRiskAmount / equity) * 100 > settings?.maxPortfolioRiskPercent && (
                <div className="note">Planned downside exceeds your portfolio warning level.</div>
              )}
            </section>
          </div>
          <div className="column">
            <section className="panel pad stack">
              <h2>Allocation</h2>
              <div className="ring" style={{ background: "conic-gradient(" + gradient + ")" }}>
                <div>
                  <strong>{((invested / equity) * 100 || 0).toFixed(1)}%</strong>
                  <small>Invested</small>
                </div>
              </div>
              <div>
                {[...allocation, { ticker: "Cash", color: "#484b50", weight: 100 - offset }].map((p) => (
                  <Row
                    key={p.ticker}
                    title={
                      <span className="flex">
                        <i className="swatch" style={{ background: p.color }} />
                        {p.ticker}
                      </span>
                    }
                    cls={
                      p.ticker !== "Cash" && p.weight > settings?.maxTickerExposurePercent ? "neg" : ""
                    }
                  >
                    {p.weight.toFixed(2)}%{" "}
                    {p.ticker !== "Cash" &&
                      p.weight > settings?.maxTickerExposurePercent &&
                      "· Over limit"}
                  </Row>
                ))}
              </div>
            </section>
            {positions.length > 0 && (
              <section className="panel pad stack">
                <h2>Sector exposure</h2>
                {Object.entries(sectors).map(([k, v]) => (
                  <Row key={k} title={k} cls={v > settings?.maxSectorExposurePercent ? "neg" : ""}>
                    {v.toFixed(2)}% {v > settings?.maxSectorExposurePercent && "· Over limit"}
                  </Row>
                ))}
              </section>
            )}
          </div>
        </div>
      </div>
      {params.has("settings") && <Settings close={() => change({}, { replace: true })} />}
    </>
  );
}
