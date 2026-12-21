# Review of the original archive

The source archive contains 102 files and 24 directory entries. This inventory covers 93 text or configuration files, including three dependency locks, and nine original PNG screenshots. Sizes and status refer to the uploaded archive compared with the delivered project. A removed row identifies code folded into another component or an unused dependency. New files are listed after the original inventory.

| Original file | Original size | Outcome | Purpose and finding |
| --- | ---: | --- | --- |
| `.dockerignore` | 15 lines | Revised | Excludes build products and environment settings from the combined image. Standalone downloads now stay out too. |
| `.env.example` | 9 lines | Retained | Compose secret placeholder, origins and clock defaults. Supply a fresh local secret. |
| `.gitignore` | 94 lines | Revised | Generated outputs and private environment files. Added offline build directory. |
| `Dockerfile.render` | 48 lines | Retained | Builds client, installs Node and Python runtimes and runs both services in a container. |
| `README.md` | 395 lines | Revised | Original walkthrough used the original demo URL. Replaced with edition-specific startup and demonstration instructions. |
| `client/.dockerignore` | 8 lines | Revised | Client image context exclusions, extended for the offline bundle. |
| `client/.env.example` | 4 lines | Retained | API, socket, demo and base path defaults for Vite. |
| `client/Dockerfile` | 20 lines | Retained | Vite build followed by Nginx static serving. |
| `client/index.html` | 12 lines | Revised | Root element and entry module. Added theme color and removed obsolete utility classes. |
| `client/nginx.conf` | 36 lines | Retained | Static fallback for browser routes plus API and WebSocket proxies. |
| `client/package-lock.json` | 206 records | Revised | Verified package records and registry origins. Regenerated after dependency changes. |
| `client/package.json` | 38 lines | Revised | Added locally bundled fonts, demo password hashing, offline build and test scripts. Removed chart and utility CSS packages. |
| `client/postcss.config.js` | 6 lines | Removed | Old Tailwind and Autoprefixer stage. Removed with the CSS pipeline. |
| `client/src/App.jsx` | 76 lines | Revised | Protected workspace routes. Now includes a quote strip, command search, account menu, activity and Replay Lab. |
| `client/src/components/Shared/Navbar.jsx` | 97 lines | Removed | Balance and account bar. Merged into the main shell and equity panel. |
| `client/src/components/Shared/Sidebar.jsx` | 105 lines | Removed | Desktop and off-canvas menu. Replaced by compact header navigation and a mobile dialog. |
| `client/src/hooks/index.js` | 108 lines | Revised | Price connection and account fetching. Centralized layout-level marks, polling, watchlist and refresh logic. |
| `client/src/index.css` | 438 lines | Revised | Original slate and gold theme. Replaced with the responsive design, animated dial and reduced-motion states. |
| `client/src/main.jsx` | 17 lines | Revised | Root rendering. Separates hash navigation and demo startup from server-backed browser routes. |
| `client/src/pages/AuthPages.jsx` | 243 lines | Revised | Forms had interview notes on screen. Rebuilt around access, credentials and explicit local mode. |
| `client/src/pages/DashboardPage.jsx` | 302 lines | Revised | Original market table and headline metrics. Reorganized around equity, breadth, watchlist and market discovery. |
| `client/src/pages/DisciplinePage.jsx` | 208 lines | Revised | Original read-only scores. Added plan review, lessons, tags and reviewed setups. |
| `client/src/pages/InsightsPage.jsx` | 480 lines | Revised | Original statistical scenarios. Added fan chart, risk context and clear fallback behavior. Dropped the ticker-seeded sentiment display. |
| `client/src/pages/LoginPage.jsx` | 1 lines | Removed | One-line re-export. Replaced by direct import from AuthPages. |
| `client/src/pages/OrdersPage.jsx` | 205 lines | Revised | Order status filters, execution details and cancellation. Pending reservations are inspectable. |
| `client/src/pages/PortfolioPage.jsx` | 402 lines | Revised | Holdings, allocation, concentration and P&L. Added risk settings and recalculation from current marks. |
| `client/src/pages/RegisterPage.jsx` | 1 lines | Removed | One-line re-export. Replaced by direct import from AuthPages. |
| `client/src/pages/TradePage.jsx` | 481 lines | Revised | Original ticket had no time-series chart. Added charts, captured replay, trade preview and risk planning. |
| `client/src/pages/TransactionsPage.jsx` | 246 lines | Revised | Executed fills, closed gains and position tracking. Added CSV export of the filtered sample. |
| `client/src/stores/index.js` | 53 lines | Revised | Zustand stores. Split login persistence by mode and clear portfolio state at logout. |
| `client/src/utils/api.js` | 45 lines | Revised | Axios auth interceptor, timeout handling and Socket.IO adapter. Remains the gateway for both builds. |
| `client/src/utils/chartTheme.js` | 39 lines | Removed | Recharts palette and tooltips. Replaced by the custom SVG renderer. |
| `client/src/utils/demoApi.js` | 1,049 lines | Revised | Local simulator endpoints. Fixed stranded orders, seed realized P&L, hard-coded benchmark changes, password handling and missing journal data. |
| `client/src/utils/format.js` | 29 lines | Retained | USD, percentage, code and number formatting reused across the new client. |
| `client/tailwind.config.js` | 15 lines | Removed | Old utility theme. Removed with Tailwind. |
| `client/vite.config.js` | 14 lines | Revised | Development proxies and configurable production base path. Added explicit demo development mode. |
| `deploy/RENDER_FREE.md` | 52 lines | Revised | Render setup. Clarified repository selection and seeded account caveats. |
| `deploy/start-render.sh` | 17 lines | Retained | Starts private Uvicorn and public Express processes in the combined image. |
| `docker-compose.yml` | 74 lines | Retained | Coordinates MongoDB, FastAPI, Express and Nginx. Standalone MongoDB has no multi-document atomicity. |
| `docs/interview-notes.md` | 106 lines | Revised | Replaced the original architecture pitch with implementation trade-offs and a demonstration sequence. |
| `docs/screenshots/dashboard.png` | 65536×4292542531 px | Retained | Baseline overview with separate metric tiles and the market table. |
| `docs/screenshots/discipline.png` | 65536×4292542531 px | Retained | Baseline discipline explanation, counts and setup summary. |
| `docs/screenshots/insights-forecast.png` | 65536×4292542531 px | Retained | Baseline scenario result with a compressed chart scale. |
| `docs/screenshots/insights.png` | 65536×4292542531 px | Retained | Baseline research form and mover lists before running. |
| `docs/screenshots/mobile-navigation.png` | 65536×4292542531 px | Retained | Baseline mobile navigation overlay. |
| `docs/screenshots/orders.png` | 65536×4292542531 px | Retained | Baseline status filter and order actions. |
| `docs/screenshots/portfolio.png` | 65536×4292542531 px | Retained | Baseline holdings, allocation and performance tiles. |
| `docs/screenshots/trade-desk.png` | 65536×4292542531 px | Retained | Baseline quote panel, trade form and risk inputs. |
| `docs/screenshots/transactions.png` | 65536×4292542531 px | Retained | Baseline buy and sell history table. |
| `ml-service/.dockerignore` | 9 lines | Retained | Python cache, environment and logging exclusions. |
| `ml-service/.env.example` | 1 lines | Retained | CORS origin sample for the scenario API. |
| `ml-service/Dockerfile` | 13 lines | Retained | Installs Python wheels and starts Uvicorn on port 8000. |
| `ml-service/main.py` | 293 lines | Retained | FastAPI validation, seeded return sampling, percentile bands, risk, simulated sentiment, movers and health. Added separate endpoint tests. |
| `ml-service/package-lock.json` | 12 records | Removed | Unused Node dependency tree in the Python service. Removed. |
| `ml-service/package.json` | 5 lines | Removed | Only declared a MongoDB client never used by Python. Removed. |
| `ml-service/requirements.txt` | 4 lines | Retained | FastAPI, Uvicorn, NumPy and Pydantic constraints used by both deployment recipes. |
| `render.yaml` | 32 lines | Retained | Single-service blueprint with generated JWT secret and an external database connection. |
| `server/.dockerignore` | 7 lines | Retained | Excludes local dependencies, secrets and coverage from the API image. |
| `server/.env.example` | 18 lines | Retained | Database, CORS, rate limit, static serving and simulated market clock options. |
| `server/Dockerfile` | 12 lines | Retained | Production-only Node dependency install and service startup. |
| `server/config/env.js` | 78 lines | Retained | Zod environment parsing, development defaults and production secret length check. |
| `server/controllers/auth.js` | 56 lines | Retained | Registration, password verification, token signing and safe user serialization. |
| `server/controllers/orders.js` | 50 lines | Retained | Order submission, status responses, lookup and cancellation with user scope. |
| `server/controllers/portfolio.js` | 261 lines | Revised | Account summary, reconstructed realized P&L, exposure and drawdown. Excludes unfilled plans from open risk. |
| `server/controllers/trade.js` | 34 lines | Retained | Legacy endpoints translate classic trades into market orders. |
| `server/index.js` | 125 lines | Retained | Express middleware, route wiring, readiness, Socket.IO lifecycle, optional static client and shutdown. |
| `server/middleware/auth.js` | 19 lines | Retained | Verifies a bearer token and loads the corresponding user. |
| `server/middleware/errors.js` | 16 lines | Retained | Central HTTP errors and production-safe messages. |
| `server/middleware/validation.js` | 164 lines | Revised | Zod contracts for actions and query strings. Added minimum limit and decimal precision checks. |
| `server/models/index.js` | 221 lines | Retained | Eight schemas for user, holding, order, transaction, trade plan, review, risk settings and equity snapshot. |
| `server/package-lock.json` | 191 records | Retained | Checked resolved versions and package records. Retained dependency graph. |
| `server/package.json` | 38 lines | Retained | ES module server, start, seed and Node test commands. |
| `server/routes/ai.js` | 250 lines | Retained | History and simulation forwarding, timeout fallback, risk calibration and stock ideas. |
| `server/routes/auth.js` | 13 lines | Retained | Validates login and registration. Protects the current-user endpoint. |
| `server/routes/discipline.js` | 196 lines | Revised | Scores recent decision habits. Limits scoring to filled orders and the newest review per plan. |
| `server/routes/market.js` | 56 lines | Retained | Exposes sessions, candles, events, indexes and simulation health. |
| `server/routes/orders.js` | 18 lines | Retained | Protected order CRUD subset with body and query validators. |
| `server/routes/portfolio.js` | 8 lines | Retained | Exposes holdings, summary and analytics separately. |
| `server/routes/risk.js` | 31 lines | Retained | Per-account settings retrieval and partial updates. |
| `server/routes/sim.js` | 71 lines | Retained | Development shocks, generated events, clock controls and state. Keep disabled in production. |
| `server/routes/stocks.js` | 21 lines | Revised | Quote list and lookup. Added optional batch history for the dashboard. |
| `server/routes/trade.js` | 11 lines | Retained | Legacy buy and sell route validation. |
| `server/routes/tradePlans.js` | 121 lines | Revised | Plan creation, editing, review and retrieval. Added a filled-only journal view with each latest review. |
| `server/routes/transactions.js` | 19 lines | Retained | User-scoped fill history, descending by date and bounded at 200. |
| `server/routes/watchlist.js` | 28 lines | Retained | Adds unique symbols and removes by ticker. |
| `server/scripts/seedDemoUser.js` | 40 lines | Retained | Creates or updates a development user. Re-running overwrites cash and password. |
| `server/services/orderEngine.js` | 732 lines | Revised | Price checks, reservations, partial fills, idempotency and settlement. Added price boundaries, transactional cancellation and fresh pending-order reads. |
| `server/services/scenarioRisk.js` | 145 lines | Retained | Combines observed distribution metrics, profile risk and market conditions. |
| `server/services/tradingMath.js` | 135 lines | Revised | Volume caps, spread impact and discipline scoring. Added bounded execution prices and optional stop and target handling. |
| `server/sockets/priceEngine.js` | 52 lines | Revised | Broadcast loop and pending order processor. Connecting now sends a snapshot without creating a tick. |
| `server/tests/marketSimulation.test.js` | 115 lines | Retained | Clock, events, bounded prices, benchmarks, OHLCV and state tests. |
| `server/tests/tradingMath.test.js` | 161 lines | Revised | Slippage, risk, sizing, reservations, fallback and validation tests. Added price-limit and absent-plan checks. |
| `server/utils/benchmarkIndexes.js` | 52 lines | Retained | Equal-price average for the market and sectors, with a daily comparison baseline. |
| `server/utils/candleStore.js` | 76 lines | Revised | In-memory OHLCV retention. Daily statistics now filter by simulated date. |
| `server/utils/eventEngine.js` | 165 lines | Retained | Generates scoped, decaying demand, earnings, liquidity and volatility events. |
| `server/utils/factorPricingEngine.js` | 78 lines | Retained | Synthesizes price, spread and volume using profiles, sessions, noise and event impact. |
| `server/utils/instrumentProfiles.js` | 28 lines | Retained | Defines the 15 companies, sectors, liquidity and volatility factors. |
| `server/utils/marketClock.js` | 89 lines | Revised | Session timing and transitions. Corrected date rollover field. |
| `server/utils/marketMetrics.js` | 51 lines | Retained | Tick timing, errors and subscriber counters for operational visibility. |
| `server/utils/marketState.js` | 72 lines | Retained | Trend, sector and sentiment state with deterministic regime intervals. |
| `server/utils/priceStore.js` | 164 lines | Revised | Maintains live quotes and advances the engine. Removed a duplicate state update. |
| `server/utils/withMongoTransaction.js` | 42 lines | Revised | Transaction wrapper with standalone fallback. Warning now explicitly identifies non-atomic writes. |


## New implementation files

| Path | Function |
| --- | --- |
| client/src/engine/replay.js | Creates scripted paths and frozen captures, runs the ledger and forks a decision. |
| client/src/engine/tape.js | Seeded bridge generator, demo opening prices and clock formatting. |
| client/src/engine/demoOrders.js | Isolated local execution, release, expiry and matching. |
| client/src/engine/tradingMath.js | Docker-compatible copy of pure server math. A parity test guards against drift. |
| client/src/components/Chart.jsx | Responsive SVG line, step, price bar, band and comparison rendering. |
| client/src/components/Chronograph.jsx | Rewind dial with independent hands and layered case. |
| client/src/components/Common.jsx | Shared dialogs, stock marks, controls, figures and formatting. |
| client/src/pages/ReplayPage.jsx | Playback, trades, comparisons and replay persistence. |
| client/scripts/build.mjs | Static and offline build assembly. |
| client/tests/engine.test.js | Browser accounting and replay tests. |
| server/tests/orderService.test.js | Service lifecycle using Mongoose validation with mocked storage calls. |
| ml-service/test_main.py and requirements-dev.txt | Endpoint tests and testing dependency. |
| qa/smoke.cjs | Whole-app Chromium validation of the offline build. |
| docs/licenses | Bundled software and font notices. |
| StockBreakers.html | Standalone offline application built from this source. |
