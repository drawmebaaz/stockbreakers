import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useRead } from "../hooks/index.js";
import {
  Heading,
  Stat,
  SymbolName,
  Tabs,
  usd,
  dollars,
  tone,
  label,
  fmtDate,
  Empty,
} from "../components/Common.jsx";
function download(tx) {
  const keys = [
    "createdAt",
    "ticker",
    "type",
    "quantity",
    "price",
    "total",
    "slippage",
    "realizedPnl",
    "positionAfter",
    "orderId",
  ];
  const output = [keys.join(","), ...tx.map((t) => keys.map((k) => t[k] ?? "").join(","))].join("\r\n");
  const url = URL.createObjectURL(new Blob([output], { type: "text/csv" }));
  const link = document.createElement("a");
  link.download = "StockBreakers-fills.csv";
  link.href = url;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
export default function History() {
  const { data, error } = useRead("/transactions?limit=200"),
    [kind, select] = useState("All");
  const all = data?.transactions?.slice(0, 200) || [],
    shown = all.filter((t) => kind === "All" || kind.toLowerCase() === t.type);
  const sum = (k) => all.filter((t) => t.type === k).reduce((a, t) => a + t.total, 0);
  return (
    <>
      <Heading title="Trade history" sub="The most recent 200 fills, including partial executions.">
        <Link className="btn" to="/orders">
          Orders
        </Link>
        <button className="btn primary" disabled={!shown.length} onClick={() => download(shown)}>
          Export CSV
        </button>
      </Heading>
      <div className="column">
        <div className="panel pad stats">
          <Stat title="Fills" value={all.length} />
          <Stat title="Bought" value={usd(sum("buy"))} />
          <Stat title="Sold" value={usd(sum("sell"))} />
          <Stat
            title="Realized P&L"
            value={dollars(all.reduce((a, t) => a + (t.realizedPnl || 0), 0))}
          />
        </div>
        <section className="panel">
          <div className="paneltitle">
            <h2>Executions</h2>
            <Tabs all={["All", "Buy", "Sell"]} value={kind} on={select} />
          </div>
          {shown.length ? (
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    {[
                      "Stock",
                      "Side",
                      "Shares",
                      "Fill price",
                      "Total",
                      "Realized",
                      "Slippage",
                      "Held after",
                      "Time",
                      "Order ID",
                    ].map((k) => (
                      <th key={k}>{k}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {shown.map((t) => (
                    <tr key={t._id}>
                      <td>
                        <Link to={"/trade/" + t.ticker}>
                          <SymbolName ticker={t.ticker} />
                        </Link>
                      </td>
                      <td className={t.type === "buy" ? "pos" : "neg"}>{label(t.type)}</td>
                      <td>{t.quantity}</td>
                      <td>{usd(t.price, { maximumFractionDigits: 4 })}</td>
                      <td>{usd(t.total)}</td>
                      <td className={tone(t.realizedPnl)}>
                        {t.realizedPnl == null ? "—" : dollars(t.realizedPnl)}
                      </td>
                      <td>{t.slippage == null ? "—" : usd(t.slippage)}</td>
                      <td>{t.positionAfter ?? "—"}</td>
                      <td>{fmtDate(t.createdAt)}</td>
                      <td title={t.orderId}>{t.orderId?.slice(-8) || "Sample"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty>{error || (!data ? "Loading…" : "No matching fills.")}</Empty>
          )}
        </section>
      </div>
    </>
  );
}
