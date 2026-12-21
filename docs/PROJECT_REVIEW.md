# StockBreakers project review

## What the original did

The project simulates a stock exchange for one practice account at a time. A trader can watch 15 instruments, reserve cash or shares for a limit order, inspect holdings at simulated quotes, and explore price scenarios. Two runtimes share the web interface. In demo mode the browser owns a local account and its market. In server mode Express authorizes requests, a factor model generates quotes, Socket.IO broadcasts them, and MongoDB stores orders, fills and positions. The Python service samples historical returns with replacement. It has no training pipeline or learned price predictor.

The original had a strong accounting model for a student project, including order keys, fill records, reserved balances, risk settings, and support for MongoDB transactions. Its opening screen gave most of the space to a table. A visitor had to log in before seeing the simulator. Chart history and review endpoints existed without a clear connection between the user's decision and the outcome.

## Design and implementation plan

| Priority | Problem found in the original | Change in this release | How to inspect |
| --- | --- | --- | --- |
| 1 | The demo checked a limit when submitted and never tried again. | Evaluate outstanding orders on updated quotes, preserve reservations, settle once, and expire after 24 hours on the next active demo check. | Set a non-crossing limit, check reserved cash, then cancel. Automated tests also drive a crossing. |
| 2 | Both engines added slippage after testing the quote, allowing fills to violate a limit. | Clamp execution to the limit and report only actual slippage. Verify identical price math across builds. | Run the buy and sell boundary tests. |
| 3 | Missing stops looked like zero-dollar exits. An absent target on a sell could create fictitious reward. | Calculate risk and reward only for positive inputs. Limit plans use the requested limit as entry. | Open a plan and add only a thesis. |
| 4 | A new socket connection advanced every user's simulated market. One tick updated market sentiment twice. | Send the current snapshot on connection. Apply one sentiment update per scheduled tick. | Inspect the socket handler and price store. |
| 5 | The dashboard presented stale totals next to changing quotes. The demo benchmark had hard-coded returns. | Mark holdings from current prices, keep rolling equity on every page and derive demo index changes from opening quotes. | Compare the portfolio with Overview as prices update. |
| 6 | Account review had no clear writing flow. Demo plan IDs were stored without their plan details. | Persist plan contents and per-plan lessons. Count filled plans and deduplicate reviews in the score. | Submit a planned order, open Journal, save a lesson, then edit it. |
| 7 | The two editions used different session rules, analytics and order handling, without a clear way to try the experience. | Deliver an offline edition with hash routing and retain the API build. Mark virtual money and simulated quotes throughout. | Open the standalone file with networking disabled. |
| 8 | The original interface buried detail in a long dark table and repeated metric tiles. | Use a single dominant interactive chart, a narrower watchlist, an animated timepiece, compact navigation, collapsed planning fields and keyboard search. | Use the keyboard, resize, and switch on reduced motion. |
| 9 | A running market makes a second attempt incomparable to the first. | Freeze a deterministic sequence, place virtual trades, then preserve the previous branch and compare both at the same step. | Follow the three-share versus one-share experiment in the README. |

## Why the replay is useful

Two trades placed several minutes apart normally see different prices. In Replay Lab the same path is fixed for both decisions. The generator joins event-specific return levels with seeded noisy segments. A captured path instead copies the last 101 mid prices. The replay ledger starts with $10,000 and zero shares. A buy pays the synthetic ask. A sell receives the synthetic bid. Each step marks open shares at the mid. The default half-spread is 0.06% and scripted illiquid periods use 0.25%. Captured runs use the default synthetic spread throughout. They do not reconstruct the exchange's actual bid and ask.

Branching at step i retains all decisions before i and stores the latest previous attempt. The previous equity series stops at the earlier revealed endpoint. The difference compares identical steps. Positions still open at the end are marked to the final mid. Replay neither posts orders nor debits the main account. Its small event list makes recalculating the ledger from the beginning practical and auditable.

## What remains limited

- Browser profiles are local examples. Anyone with access to that browser can alter its data. The authentication boundary for a deployed server account is Express.
- The browser simulator fills an eligible order in full. The server can partially fill orders. The standalone MongoDB fallback cannot roll back a multi-document failure.
- Realistic visual motion does not imply calibrated market behavior. Prices, scenarios and shocks are generated. The demo starts with a simulated intraday history reconstructed from the four original holdings. It marks positions from observed quotes thereafter.
- Each display window and score uses a bounded sample. The equity chart holds up to 390 observations in the browser. The server's quote history is in memory. A fresh account initially has little chart history.
- Simulated stop and target levels are planning aids. Exposure warnings and the plan reminder are advisory. The statistical service assumes the sampled returns are representative of the next steps.
- A live MongoDB-backed run and container deployment remain to be verified. See the verification record for exact coverage.
