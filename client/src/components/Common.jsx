import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, ArrowDownRight, Minus, Star, X, Plus } from "lucide-react";
import { currency, signedPercent, titleFromCode } from "../utils/format.js";
import { useAuthStore } from "../stores/index.js";
import { toggleWatch } from "../hooks/index.js";
export const usd = currency,
  pct = signedPercent,
  label = titleFromCode;
export const dollars = (v) => (v < 0 ? "−" : "+") + usd(Math.abs(v));
export const tone = (n) => (n < 0 ? "neg" : n > 0 ? "pos" : "muted");
export const fmtDate = (v) =>
  new Date(v).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
export const uid = () =>
  globalThis.crypto?.randomUUID?.() || Date.now() + "-" + Math.random().toString(36).slice(2);
export const qty = (n) =>
  Number(n).toLocaleString("en-US", { notation: "compact", maximumFractionDigits: 2 });
export function Brand() {
  return (
    <Link to="/" className="brand">
      <svg width="34" height="34" viewBox="0 0 36 36" fill="var(--lime)" aria-hidden>
        <path d="M1 21 12 2h11L12 21zM13 34 24 15h11L24 34zM0 34l6-10h11l-6 10zM19 12l6-10h11l-6 10z" />
      </svg>
      StockBreakers
    </Link>
  );
}
const logos = {
  AAPL: (
    <path
      fill="#101113"
      d="M15.5 1c.1 1.9-1.2 4.6-4.1 4.6C11.2 3.6 13.1 1.2 15.5 1ZM20 8.4c-4.4 2.9-2.7 7.1.7 8.5-1.6 4.4-3.5 6.3-5.1 6.1-1.2-.1-2.1-1.1-3.8-1.1-1.7 0-2.7 1.2-4 1.1C5.6 23 2 17.3 2 12.4 2 8.4 4.5 6 7.4 6c1.7 0 3 1.1 4 1.1 1.1 0 3-1.4 4.9-1.1 1.7.2 2.9 1 3.7 2.4Z"
    />
  ),
  MSFT: (
    <>
      {["#f45123", "#80ba01", "#02a4ef", "#ffb902"].map((c, i) => (
        <rect
          key={i}
          fill={c}
          width="9.5"
          height="9.5"
          x={2 + 10.5 * (i % 2)}
          y={2 + 10.5 * Math.floor(i / 2)}
        />
      ))}
    </>
  ),
  NVDA: (
    <g fill="#78bf00">
      <path d="M10 3h14v18H10V3ZM0 12q5-7 10-7v2Q5 8 2.5 12q3 5.5 7.5 6v2Q4 19 0 12Zm4 0q3-4 6-4v2q-2 0-4 2 1 3 4 4v1q-4-.4-6-5Z" />
      <path
        fill="#101310"
        d="M10 5q6-1 12 6l-2.5 2Q14 6 10 7Zm0 3q5-1 9 5-5 5-9 4v-1q3 0 6.6-3Q13 9 10 10Zm0 3 3 2-3 2Zm0 7q5 1 10-4l2.5 2Q16 21 10 20Z"
      />
    </g>
  ),
  TSLA: (
    <path
      fill="white"
      d="m12 23 3-15q3 0 3 2l4-4q-5-2-8-2l-2 3-2-3Q7 4 2 6l4 4q0-2 3-2ZM1 5q11-4 22 0l1-2Q12-1 0 3Z"
    />
  ),
  GOOGL: (
    <>
      <path d="M4.6 6.4A9 9 0 0 1 18 5.3" fill="none" stroke="#ea4335" strokeWidth="4" />
      <path d="M4.6 6.4a9 9 0 0 0 .1 11" fill="none" stroke="#fbbc05" strokeWidth="4" />
      <path d="M4.6 17.3A9 9 0 0 0 18 19" fill="none" stroke="#34a853" strokeWidth="4" />
      <path d="M12 12h9q0 4-3.4 7" fill="none" stroke="#4285f4" strokeWidth="4" />
    </>
  ),
  AMZN: (
    <>
      <text x="6" y="16" fontFamily="Georgia" fontWeight="bold" fontSize="23">
        a
      </text>
      <path d="M1 17Q11 27 22 17Q11 22 1 17M18 17l5-1-1 5-1-3Z" fill="#ff9900" />
    </>
  ),
  META: (
    <path
      d="M12 12C9 7 8 6 6 6 2 6-1 19 4 19S14 6 17 6s9 13 3 13q-3 0-8-7"
      fill="none"
      stroke="#046cff"
      strokeWidth="2.8"
    />
  ),
  PLTR: (
    <>
      <circle cx="12" cy="9" r="6.4" fill="none" stroke="#161719" strokeWidth="3" />
      <path d="m3 17 9 4 9-4" stroke="#161719" strokeWidth="3" fill="none" />
    </>
  ),
  WMT: (
    <>
      {Array.from({ length: 6 }, (_, i) => (
        <path
          d="M12 2v5"
          transform={"rotate(" + i * 60 + " 12 12)"}
          stroke="#ffc220"
          strokeWidth="2.8"
          strokeLinecap="round"
          key={i}
        />
      ))}
    </>
  ),
};
const marks = { JPM: "J.P.", JNJ: "J&J", COIN: "C", NFLX: "N", V: "VISA", DIS: "D+" };
export function Logo({ ticker }) {
  return (
    <span className={"logo " + ticker} aria-hidden>
      {logos[ticker] ? (
        <svg viewBox="0 0 24 24">{logos[ticker]}</svg>
      ) : (
        marks[ticker] || ticker?.slice(0, 2)
      )}
    </span>
  );
}
export function SymbolName({ stock, ticker, name }) {
  const key = stock?.ticker || ticker;
  return (
    <span className="symbol">
      <Logo ticker={key} />
      <span>
        <b>{key}</b>
        {(stock?.name || name) && <small>{stock?.name || name}</small>}
      </span>
    </span>
  );
}
export function StarButton({ ticker }) {
  const active = useAuthStore((s) => s.user?.watchlist?.includes(ticker));
  return (
    <button
      title={active ? "Remove " + ticker : "Watch " + ticker}
      className={"icon star " + (active ? "lit" : "")}
      onClick={(e) => {
        e.stopPropagation();
        toggleWatch(ticker);
      }}
    >
      <Star size={16} fill={active ? "currentColor" : "none"} />
    </button>
  );
}
export function Change({ value, arrow = true }) {
  const Icon = value < 0 ? ArrowDownRight : value > 0 ? ArrowUpRight : Minus;
  return (
    <span className={"change " + tone(value)}>
      {arrow && <Icon size={15} />}
      {pct(value)}
    </span>
  );
}
export function Heading({ title, sub, children }) {
  return (
    <div className="heading">
      <div>
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      <div className="flex">{children}</div>
    </div>
  );
}
export function TradeLink({ ticker }) {
  return (
    <Link className="btn primary" to={"/trade" + (ticker ? "/" + ticker : "")}>
      <Plus size={17} />
      New trade
    </Link>
  );
}
export function Tabs({ all, on, value, label = "Select view" }) {
  return (
    <div className="tabs" role="group" aria-label={label}>
      {all.map((t) => (
        <button type="button" key={t} onClick={() => on(t)} aria-pressed={t === value}>
          {t}
        </button>
      ))}
    </div>
  );
}
export function Stat({ title, value, cls = "", sub }) {
  return (
    <div className="stat">
      <small>{title}</small>
      <strong className={cls}>{value}</strong>
      {sub && <small>{sub}</small>}
    </div>
  );
}
export function Row({ title, children, cls = "" }) {
  return (
    <div className="row">
      <span className="muted">{title}</span>
      <b className={cls}>{children}</b>
    </div>
  );
}
export function Empty({ children }) {
  return <div className="empty">{children}</div>;
}
export function Dialog({ title, onClose, children }) {
  const ref = useRef();
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    el.querySelector("[data-focus]")?.focus();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <section>
        <div className="between">
          <h2>{title}</h2>
          <button className="icon" aria-label="Close" onClick={onClose}>
            <X size={19} />
          </button>
        </div>
        {children}
      </section>
    </dialog>
  );
}
export function Count({ value, format = usd }) {
  const ref = useRef(value),
    [shown, set] = useState(value);
  useEffect(() => {
    const old = ref.current;
    if (
      old === value ||
      !Number.isFinite(old) ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      set(value);
      ref.current = value;
      return;
    }
    let id,
      start = performance.now();
    const frame = (t) => {
      const x = Math.min(1, (t - start) / 480);
      ref.current = old + (value - old) * (1 - (1 - x) ** 4);
      set(ref.current);
      if (x < 1) id = requestAnimationFrame(frame);
    };
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, [value]);
  return <>{format(shown)}</>;
}
