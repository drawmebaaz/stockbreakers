import React, { useState } from "react";
import { Link } from "react-router-dom";
import { RefreshCw } from "lucide-react";
import { useDesk } from "../stores/index.js";
import { cancelOrder, refresh } from "../hooks/index.js";
import {
  Heading,
  TradeLink,
  usd,
  label,
  fmtDate,
  SymbolName,
  Empty,
  Dialog,
  Row,
} from "../components/Common.jsx";
export default function Orders() {
  const { orders } = useDesk(),
    [status, filter] = useState("ALL"),
    [id, open] = useState("");
  const items = orders.filter((o) => status === "ALL" || o.status === status),
    selected = orders.find((o) => o._id === id);
  return (
    <>
      <Heading title="Orders" sub="Track the latest 100 orders and manage pending trades.">
        <Link className="btn" to="/transactions">
          Trade history
        </Link>
        <TradeLink />
      </Heading>
      <section className="panel">
        <div className="paneltitle">
          <h2>Order book</h2>
          <div className="flex">
            <select
              aria-label="Order status"
              className="fit"
              value={status}
              onChange={(e) => filter(e.target.value)}
            >
              {["ALL", "PENDING", "FILLED", "PARTIALLY_FILLED", "CANCELLED", "EXPIRED", "REJECTED"].map(
                (s) => (
                  <option value={s} key={s}>
                    {label(s)}
                  </option>
                ),
              )}
            </select>
            <button title="Refresh orders" className="icon" onClick={refresh}>
              <RefreshCw size={16} />
            </button>
          </div>
        </div>
        {!items.length ? (
          <Empty>
            <p>
              {orders.length ? "No orders with this status." : "Your next paper order will appear here."}
            </p>
            <TradeLink />
          </Empty>
        ) : (
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  {["Stock", "Status", "Order", "Filled", "Limit", "Avg. fill", "Placed", ""].map(
                    (k) => (
                      <th key={k}>{k}</th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {items.map((o) => (
                  <tr key={o._id}>
                    <td>
                      <Link to={"/trade/" + o.ticker}>
                        <SymbolName ticker={o.ticker} />
                      </Link>
                    </td>
                    <td>
                      <button className={"tag " + o.status} onClick={() => open(o._id)}>
                        {label(o.status)}
                      </button>
                    </td>
                    <td>
                      {label(o.type)} {label(o.side)}
                    </td>
                    <td>
                      {o.filledQuantity} / {o.quantity}
                    </td>
                    <td>{o.limitPrice ? usd(o.limitPrice, { maximumFractionDigits: 4 }) : "—"}</td>
                    <td>{o.filledQuantity ? usd(o.avgFillPrice, { maximumFractionDigits: 4 }) : "—"}</td>
                    <td>{fmtDate(o.createdAt)}</td>
                    <td>
                      <button
                        className="btn tiny"
                        onClick={() => (o.canCancel ? cancelOrder(o._id) : open(o._id))}
                      >
                        {o.canCancel ? "Cancel" : "Details"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {selected && (
        <Dialog title={selected.ticker + " · " + label(selected.status)} onClose={() => open("")}>
          <small>{selected._id}</small>
          <div>
            <Row title="Filled">
              {selected.filledQuantity} / {selected.quantity}
            </Row>
            <Row title="Spread paid">{usd(selected.spreadPaid)}</Row>
            <Row title="Slippage">{usd(selected.actualSlippage)}</Row>
            <Row title="Cash reserved">{usd(selected.reservedCashAmount)}</Row>
            <Row title="Shares reserved">{selected.reservedShareQuantity || 0}</Row>
          </div>
          {selected.rejectionReason && <div className="alert">{selected.rejectionReason}</div>}
          {selected.canCancel && (
            <button className="btn" onClick={() => cancelOrder(id)}>
              Cancel order
            </button>
          )}
        </Dialog>
      )}
    </>
  );
}
