import React, { useState, useEffect } from "react";
import { Routes, Route, Link, NavLink, Navigate, useLocation, useNavigate } from "react-router-dom";
import {
  Search,
  Bell,
  ChevronDown,
  LogOut,
  Settings2,
  X,
  Menu,
  Check,
  ArrowUpRight,
  Radio,
  Rewind,
  WifiOff,
} from "lucide-react";
import { useDesk, useAuthStore, demo } from "./stores/index.js";
import { useEquityTape, useMarket, refresh } from "./hooks/index.js";
import { Brand, Dialog, SymbolName, StarButton, Change, usd, label } from "./components/Common.jsx";
import { LoginPage, RegisterPage } from "./pages/AuthPages.jsx";
import Dashboard from "./pages/DashboardPage.jsx";
import Trade from "./pages/TradePage.jsx";
import Portfolio from "./pages/PortfolioPage.jsx";
import Orders from "./pages/OrdersPage.jsx";
import History from "./pages/TransactionsPage.jsx";
import Research from "./pages/InsightsPage.jsx";
import Journal from "./pages/DisciplinePage.jsx";
import Replay from "./pages/ReplayPage.jsx";

const nav = [
  ["/", "Overview"],
  ["/trade", "Trade"],
  ["/portfolio", "Portfolio"],
  ["/orders", "Orders"],
  ["/insights", "Research"],
  ["/discipline", "Journal"],
  ["/replay", "Replay Lab"],
];
function SearchDialog({ close, edit }) {
  const [term, set] = useState(""),
    stocks = useDesk((s) => s.stocks);
  const go = useNavigate();
  const matching = stocks.filter((s) =>
    [s.name, s.ticker, s.sector].join(" ").toLowerCase().includes(term.trim().toLowerCase()),
  );
  return (
    <Dialog onClose={close} title={edit ? "Edit watchlist" : "Find a stock"}>
      <div className="find">
        <Search size={18} />
        <input
          data-focus
          aria-label="Find a stock"
          placeholder="Symbol, company or sector"
          value={term}
          onKeyDown={(e) => {
            if (!edit && e.key === "Enter" && matching[0]) {
              e.preventDefault();
              close();
              go("/trade/" + matching[0].ticker);
            }
          }}
          onChange={(e) => set(e.target.value)}
        />
      </div>
      <div className="results">
        {matching.map((s) => (
          <div className="flex" key={s.ticker}>
            <Link onClick={close} className="result" to={"/trade/" + s.ticker}>
              <SymbolName stock={s} />
              <b>{usd(s.price)}</b>
              <Change value={s.change} />
            </Link>
            <StarButton ticker={s.ticker} />
          </div>
        ))}
        {!matching.length && <p>No matching stocks.</p>}
      </div>
      {edit && (
        <button className="btn primary wide" onClick={close}>
          Done
        </button>
      )}
    </Dialog>
  );
}
function Tape() {
  const { stocks, market, connected } = useDesk();
  const line = stocks.map((s) => (
    <Link key={s.ticker} to={"/trade/" + s.ticker}>
      <b>{s.ticker}</b> {usd(s.price)}
      <Change value={s.change} />
    </Link>
  ));
  return (
    <div className="ticker">
      <div className="wrap">
        <div className="session" title={label(market?.session) + " · simulated prices"}>
          {connected ? <i className="dot" /> : <WifiOff size={14} />}
          {connected ? "Simulated" : "Polling"}
          <span>{market?.simulatedTime}</span>
        </div>
        <div className="strip">
          <div className="ribbon">
            <div>{line}</div>
            <div aria-hidden inert="">
              {line}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
function Workspace() {
  useMarket();
  useEquityTape();
  const loc = useLocation();
  const [popup, show] = useState("");
  const { user, logout } = useAuthStore(),
    { market, stocks, orders, summary, error, toast } = useDesk();
  const initials = user?.name
    .split(" ")
    .slice(0, 2)
    .map((t) => t[0])
    .join("")
    .toUpperCase();
  React.useLayoutEffect(() => {
    window.scrollTo(0, 0);
    show("");
  }, [loc]);
  useEffect(() => {
    const listen = (e) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        if (!document.querySelector("dialog[open]")) show("search");
      }
      if (e.key === "Escape") show("");
    };
    window.addEventListener("keydown", listen);
    return () => window.removeEventListener("keydown", listen);
  }, []);
  const close = () => show("");
  const links = nav.map(([to, name]) => (
    <NavLink
      key={to}
      className={({ isActive }) =>
        isActive || (to === "/orders" && loc.pathname === "/transactions") ? "current" : ""
      }
      to={to}
    >
      {to === "/replay" && <Rewind size={15} fill="currentColor" />}
      {name}
    </NavLink>
  ));
  const events = market?.activeEvents || [];
  return (
    <>
      <header>
        <div className="wrap">
          <Brand />
          <nav>{links}</nav>
          <div className="tools">
            <button className="searchbtn" aria-label="Search stocks" onClick={() => show("search")}>
              <Search size={17} />
              <span>Search</span>
              <kbd>{/Mac/.test(navigator.platform) ? "⌘" : "Ctrl"} K</kbd>
            </button>
            <button className="icon bell" title="Activity" onClick={() => show("feed")}>
              <Bell size={20} />
              {(orders.some((o) => o.canCancel) || events.length > 0) && <i />}
            </button>
            <button className="profile" aria-label="Account menu" onClick={() => show("account")}>
              <span>{initials}</span>
              <ChevronDown size={15} />
            </button>
            <button className="icon mobile" title="Menu" onClick={() => show("menu")}>
              <Menu size={22} />
            </button>
          </div>
        </div>
      </header>
      <Tape />
      <main className="wrap">
        {error && (
          <div className="alert between">
            {error}
            <button
              className="btn"
              onClick={() => {
                if (!stocks.length) window.location.reload();
                else refresh();
              }}
            >
              Retry
            </button>
          </div>
        )}
        {summary && stocks.length ? (
          <div className="entrance" key={loc.pathname}>
            <Routes>
              <Route index element={<Dashboard edit={() => show("edit")} />} />
              <Route path="trade/:ticker?" element={<Trade />} />
              <Route path="portfolio" element={<Portfolio />} />
              <Route path="orders" element={<Orders />} />
              <Route path="transactions" element={<History />} />
              <Route path="insights" element={<Research />} />
              <Route path="discipline" element={<Journal />} />
              <Route path="replay" element={<Replay />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
        ) : (
          !error && <div className="empty">Connecting to the simulator…</div>
        )}
        <footer>
          <strong className="credit">Made with ❤️ by Sourabh</strong>
          <span>
            <Radio size={15} /> Simulated prices · Virtual USD ·{" "}
            {demo ? "Saved in this browser" : "Server account"}
          </span>
        </footer>
      </main>
      {popup === "menu" && (
        <Dialog title="Navigation" onClose={close}>
          <div className="menu">
            {links}
            <Link to="/transactions">Trade history</Link>
          </div>
        </Dialog>
      )}
      {popup === "account" && (
        <Dialog title={user.name} onClose={close}>
          <p>{demo ? "Browser practice account" : user.email}</p>
          <div className="menu">
            <Link to="/portfolio?settings=1">
              <Settings2 size={17} />
              Risk settings
            </Link>
            <Link to="/transactions">
              Trade history <ArrowUpRight size={15} />
            </Link>
            <button onClick={logout}>
              <LogOut size={16} />
              Sign out
            </button>
          </div>
        </Dialog>
      )}
      {popup === "feed" && (
        <Dialog title="Market activity" onClose={close}>
          <p>Simulated events and recent orders</p>
          {events.map((e) => (
            <div className="note" key={e.id}>
              {e.headline}
            </div>
          ))}
          {!events.length && <div className="note">No active events in the simulation.</div>}
          {orders.slice(0, 4).map((o) => (
            <Link key={o._id} to="/orders" className="row">
              {o.side} {o.quantity} {o.ticker}
              <span>{label(o.status)}</span>
            </Link>
          ))}
          <Link className="btn" to="/orders">
            View orders <ArrowUpRight size={15} />
          </Link>
        </Dialog>
      )}
      {["search", "edit"].includes(popup) && <SearchDialog close={close} edit={popup === "edit"} />}
      {toast && (
        <div role="status" className={"toast " + (toast.bad ? "neg" : "")}>
          {toast.bad ? <X size={16} /> : <Check size={16} />}
          {toast.text}
        </div>
      )}
    </>
  );
}
export default function App() {
  const token = useAuthStore((s) => s.token);
  return (
    <Routes>
      <Route path="/login" element={token ? <Navigate to="/" replace /> : <LoginPage />} />
      <Route path="/register" element={token ? <Navigate to="/" replace /> : <RegisterPage />} />
      <Route path="/*" element={token ? <Workspace /> : <Navigate to="/login" replace />} />
    </Routes>
  );
}
