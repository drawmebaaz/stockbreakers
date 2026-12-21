# StockBreakers

Trade virtual stocks, revisit a decision and try a different trade on the same price path. All quotes, events and balances are simulated. No brokerage account, market data key or real money is involved.

## Open immediately

Extract the ZIP and open **StockBreakers.html** in a modern desktop browser. This standalone build includes the app, fonts and simulator. It opens on a sample account with four holdings, five past fills and a $50,000 starting balance before trading. Use the avatar to sign out and create a separate empty practice account. Use fictional credentials in this mode.

The browser saves the profile, orders, quotes and latest replay locally. Keep the file at the same path and use one tab. If storage is disabled or file storage is restricted, run the development server below. The standalone file and a local web server have separate storage.

## Try the decision experiment

1. Choose **Start replay** on Overview. The NVDA flash crash starts at step 20 with an isolated $10,000.
2. Buy three shares. Play at 4× or jump straight to the close with the skip button.
3. Choose **Try another decision**. Buy one share at that same step. Jump to the close again.
4. Open **Equity**. The dashed line shows the previous run. Compare closing equity, spread cost and drawdown. No main account cash moves.
5. For a different experiment, open a stock on the trade desk and select **Replay** next to its symbol. This freezes its last 101 simulated quotes when available. Subsequent updates cannot change the captured price path.

## Explore the trading workflow

- **Overview** shows equity marks, available cash, positions, a watchlist and sector breadth. Press Ctrl+K or Cmd+K to search. Use the arrow keys on a focused chart.
- **Trade** lets you send virtual market and limit orders. A thesis, target, stop, confidence and invalidation notes can travel with the order. Stops and targets are planning notes only.
- **Orders** shows the newest 100 orders. Select a status for details. Cancel an outstanding order to release its remaining reservation. **Trade history** exports the filtered list of up to 200 fills to CSV.
- **Portfolio** shows live marks, weighted allocation and risk settings. Alerts are advisory. The server and demo use different liquidity models.
- **Research** resamples recent simulated returns into a distribution of paths. The time unit is a quote step. This is a statistical bootstrap. The percentages do not estimate real-world probabilities.
- **Journal** lets you review a filled plan, record mistakes, and write a lesson. The five legacy sample fills have no linked plans and do not count toward discipline.

## Develop the browser simulator

Use Node 22.13 or later in the Node 22 line, or Node 24. Run from the extracted project root.

```sh
cd client
npm ci
npm run dev:demo
```

Open [localhost:5173](http://localhost:5173). Run `npm run build:demo` for a static directory in `client/dist` or `npm run build:offline` for `client/dist-offline/StockBreakers.html`. The top-level standalone copy is the build delivered with this release. Replace it with your rebuilt file after editing. The demo uses hash routes so direct links work without server rewrites.

## Run the full application

Use Docker Compose with a running Docker engine. Copy the root `.env.example` to `.env`. Set `JWT_SECRET` to a unique random value. One way to generate it on Windows, macOS or Linux is to run the following command with Node installed.

```sh
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
docker compose up --build
```

Open [localhost:3000](http://localhost:3000) and register a new user. This build uses real account authentication, MongoDB storage and an Express/Socket.IO simulation. There are no sample positions in a new server account. Health endpoints are [API readiness](http://localhost:5000/api/ready) and [scenario readiness](http://localhost:8000/ready). The optional seed script is intended for an empty development database. Re-running it resets the seeded user's balance.

For local development without Docker, run MongoDB on port 27017. Copy the service-specific example environment files and set a development secret. In three separate terminals, start each service from its folder.

| Folder | Install | Start |
| --- | --- | --- |
| ml-service | `python -m pip install -r requirements.txt` | `python -m uvicorn main:app --port 8000` |
| server | `npm ci` | `npm run dev` |
| client | `npm ci` | `npm run dev` |

The web client uses Vite proxies in development. Keep `VITE_DEMO_MODE=false` for the full stack. The Express service can use the degraded scenario range if Python is unavailable. Render packaging remains in the repository, with deployment notes in [deploy](deploy/RENDER_FREE.md).

## Verify

| Folder | Command | Coverage |
| --- | --- | --- |
| client | `npm test` | Limit fills, reservations, idempotency, replay, accounting and shared price logic |
| server | `npm test` | Market clock, factor pricing, orders, validation, risk and discipline |
| ml-service | `python -m pip install -r requirements-dev.txt` then `python -m unittest -v` | Bootstrap repeatability, bands, validation and health |
| client | `npm run build` | API-backed production bundle |
| client | `npm run build:offline` | Self-contained demo |

For the browser test, build the standalone demo, then from the project root run the following commands. A local Chromium executable may also be selected with `CHROME_PATH`.

```sh
npm install --prefix qa --no-save playwright
npx --prefix qa playwright install chromium
node qa/smoke.cjs
```

## Architecture and limits

React, Vite, Zustand and React Router drive both editions. A small custom SVG renderer draws the charts. The rewind dial uses separate layers for the bezel, index marks, face and hands. Reduced-motion preferences stop decorative movement. Fonts are bundled locally.

The demo matches full fills against a browser-side quote stream. In the full application, the server owns execution, partial fills, session restrictions, expirations and account persistence. MongoDB replica sets provide multi-document transactions. The bundled standalone database falls back to sequential writes, which are non-atomic. The simulated market is held in process memory and restarts with the server. Use a single server instance. Replay and the rolling equity visualization are browser-local in both editions. Prices can keep moving in the main market during replay.

See the [project review and redesign plan](docs/PROJECT_REVIEW.md), [file inventory](docs/FILE_REVIEW.md), [engineering notes](docs/interview-notes.md) and [verification record](docs/VERIFICATION.md). The screenshots under docs/screenshots show the original version for comparison.

Made with ❤️ by Sourabh
