# Engineering walkthrough

**Opening demo.** Start at Overview. Search for a stock, place an order with a thesis and save a journal review. Enter Replay Lab, try the same path with a smaller position, then explain the difference in drawdown. End by inspecting the order reservation tests.

**Why keep orders and fills separate?** A cancelled order can have no fills, and a partial order can have several. The account changes only at execution. A reservation reduces available funds or shares while the user waits. The client generates an order key for each distinct ticket. The server also has a unique user-and-key index.

**How does the market move?** The server clock advances on scheduled ticks. Market and sector signals, instrument profiles, event shocks and bounded noise drive the next price. Each tick updates candles, benchmarks, pending orders and subscribers. A new subscriber receives a snapshot. The lighter browser generator has its own seeded opening history and live random updates.

**What is reproducible?** Replay scenarios use a seed and anchors. A capture copies an immutable window. Both are independent of the moving market. The research service separately bootstraps log returns. It gives percentiles over paths, with no guarantee of future prices. The Express fallback is a simpler range estimate.

**How is a fair comparison computed?** Branches keep the same starting cash and price path. The chart compares accounts only through their common revealed step. The replay engine charges a synthetic spread, rejects short sales and checks cash before a buy. Drawdown uses each run's peak equity.

**What would production require?** Test real replica-set transaction conflicts under simultaneous cancellations and fills. Add a durable, single-authority price stream and per-account execution notifications for multiple server instances. Replace browser token persistence with an application-specific session design before any sensitive deployment. Keep this simulator separate from brokerage infrastructure.
