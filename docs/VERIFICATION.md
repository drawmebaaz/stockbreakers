# Verification record

Verified on 21 December 2026 with Node 24, Python 3.12 and a headless Chromium browser.

| Check | Outcome |
| --- | --- |
| Original archive | 102 file entries reviewed, 24 directory entries, ZIP integrity check passed |
| Original client | Demo build passed |
| Original server | 20 tests passed |
| Updated client | Clean lockfile installation and 10 tests passed |
| Updated server | 23 tests passed, including a lifecycle test using validated Mongoose documents and simulated database methods |
| Python service | 3 FastAPI tests passed for repeatable bands, input validation, health and risk |
| Bundles | API-backed production build, static demo under /STOCK_BREAKERS/ and standalone file passed |
| Offline Chromium | Search, watchlist, chart controls, planned buy, journal review, sell, limit cancellation, CSV export, settings, research, replay, branching, persistence, trade-desk capture, local accounts and mobile navigation passed |
| Network isolation | No HTTP requests or uncaught page errors observed during the standalone walkthrough |
| Layout | Checked eight workspace routes at widths 320, 375, 390, 768, 900, 1024, 1110, 1366 and 1440 pixels. No viewport overflow observed in the final pass. Wide data tables scroll within their panels. |

## Coverage boundary

The available environment did not run Docker. Attempts to start a local MongoDB instance failed during native process startup. As a result, no end-to-end test against a live MongoDB database was completed. The database-method test does not verify MongoDB query semantics, transaction rollback, multi-user concurrency or deployment. No hosting configuration was activated. Browser and server testing used only simulated data.

Starlette emitted a deprecation warning for its HTTP test client. The three Python tests completed successfully. The standalone walkthrough uses the browser simulator, so it can run without any backend processes.
