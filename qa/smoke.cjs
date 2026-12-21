/** Run after npm run build:offline. Install Playwright as described in README. */
const { chromium } = require("playwright");
const { pathToFileURL } = require("node:url");
const path = require("node:path");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  const p = await browser.newPage({ viewport: { width: 1366, height: 880 }, reducedMotion: "reduce" });
  const errors = [];
  p.on("pageerror", (e) => errors.push(String(e)));
  p.on("request", (r) => {
    if (/^https?:/.test(r.url())) errors.push("External request: " + r.url());
  });
  p.setDefaultTimeout(15000);
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  const nav = async (name) => p.locator("nav").getByText(name, { exact: true }).click();
  const seen = (str) => p.getByText(str, { exact: true }).first().waitFor();
  const store = () =>
    p.evaluate(() => {
      const s = JSON.parse(localStorage.getItem("stockbreakers-demo-state"));
      return s.accounts[s.activeEmail];
    });
  try {
    await p.goto(pathToFileURL(path.join(__dirname, "../client/dist-offline/StockBreakers.html")).href);
    await p.locator(".balance").waitFor();
    await seen("Made with ❤️ by Sourabh");
    await click("Hide balance");
    await click("Show balance");
    await click("1H");
    await click("Expand chart");
    await p.keyboard.press("Escape");
    await click("Edit watchlist");
    await p.getByRole("dialog").getByTitle("Watch META").click();
    await click("Done");
    await p.locator(".watch").getByText("META", { exact: true }).waitFor();
    await click("Gainers");
    await p.getByLabel("Filter stocks").fill("Microsoft");
    await p.getByLabel("Filter stocks").fill("");
    await click("All stocks");
    await p.keyboard.press("Control+k");
    await p.getByPlaceholder("Symbol, company or sector").fill("AAPL");
    await p.keyboard.press("Enter");
    await seen("Order ticket");
    await p.locator("dialog[open]").waitFor({ state: "detached" });
    console.log("PASS balance privacy, chart, watchlist and search");
    await p.getByLabel("Quantity", { exact: true }).fill("2");
    await seen("12 shares");
    await p.locator("summary").click();
    await p.locator("textarea").fill("Testing a breakout");
    await p.getByText(/Set .*stop and 2R/).click();
    assert.equal(await p.getByLabel("Quantity", { exact: true }).inputValue(), "2");
    await click("Buy AAPL");
    await seen("Order filled");
    let state = await store();
    assert.equal(state.holdings.find((h) => h.ticker === "AAPL").quantity, 12);
    assert.equal(state.transactions.length, 6);
    assert.ok(state.orders[0].plan);
    await p.getByText("Review in journal").click();
    await click("Review trade");
    await p.getByLabel("Lesson for next time").fill("Wait for confirmation");
    await p.getByLabel("I followed my plan").check();
    await click("Save review");
    await seen("Update review");
    assert.equal((await store()).orders[0].review.lesson, "Wait for confirmation");
    console.log("PASS planned buy and review");
    await nav("Trade");
    await click("Sell");
    await click("Sell AAPL");
    await seen("Order filled");
    await click("Close");
    assert.equal((await store()).holdings.find((h) => h.ticker === "AAPL").quantity, 11);
    await click("Buy");
    await p.getByLabel("Order type").selectOption("Limit");
    await p.getByLabel("Limit price", { exact: true }).fill("12.50");
    await click("Buy AAPL");
    await seen("Order pending");
    assert.ok((await store()).user.reservedCash > 0);
    await p.getByRole("dialog").getByText("View orders").click();
    await click("Cancel");
    await p.locator("button.CANCELLED").waitFor();
    assert.equal((await store()).user.reservedCash, 0);
    await p.getByText("Trade history", { exact: true }).first().click();
    await seen("Executions");
    const download = p.waitForEvent("download");
    await click("Export CSV");
    assert.equal((await download).suggestedFilename(), "StockBreakers-fills.csv");
    console.log("PASS sell, limit reservation, cancel and CSV");
    await nav("Portfolio");
    await click("Risk settings");
    await p.getByLabel("Per trade (%)").fill("1.5");
    await click("Save settings");
    await seen("Risk settings updated");
    assert.equal((await store()).riskSettings.maxRiskPerTradePercent, 1.5);
    await nav("Research");
    await seen("Risk profile");
    await p.getByLabel("Steps").selectOption("60");
    await p.getByText(/each of 60 steps/).waitFor();
    console.log("PASS risk preferences and research");
    await nav("Replay Lab");
    await click("Buy NVDA");
    await click("Go to close");
    await seen("Closing result");
    await click("Try another decision");
    await seen("Decision comparison");
    await p.getByLabel("Shares", { exact: true }).fill("1");
    await click("Buy NVDA");
    await click("Go to close");
    await p.waitForFunction(
      () =>
        JSON.parse(localStorage[Object.keys(localStorage).find((k) => k.includes("sb:replay"))]).at ===
        100,
    );
    const branch = await p.evaluate(() =>
      JSON.parse(localStorage[Object.keys(localStorage).find((k) => k.includes("sb:replay"))]),
    );
    assert.equal(branch.reference.orders[0].units, 3);
    assert.equal(branch.orders[0].units, 1);
    assert.equal((await store()).transactions.length, 7);
    await p.reload();
    await seen("Decision comparison");
    await click("Restart");
    await click("Start flash crash");
    await click("4×");
    await click("Play");
    await p.waitForTimeout(820);
    await click("Pause");
    console.log("PASS rewind, branch isolation, persistence, restart and playback");
    await click("Account menu");
    await click("Sign out");
    await p.getByText("Create a practice account").click();
    await p.locator("input[name=name]").fill("Example User");
    await p.locator("input[name=email]").fill("example@local.test");
    await p.locator("input[name=password]").fill("practice-only");
    await click("Create account");
    await p.locator(".balance").waitFor();
    const account = await store();
    assert.equal(account.user.cashBalance, 50000);
    assert.equal(account.holdings.length, 0);
    assert.ok(!account.password);
    await click("Account menu");
    await click("Sign out");
    await p.locator("input[name=email]").fill("example@local.test");
    await p.locator("input[name=password]").fill("practice-only");
    await click("Sign in");
    await p.locator(".balance").waitFor();
    await p.setViewportSize({ width: 375, height: 810 });
    await click("Menu");
    await p.getByRole("dialog").getByText("Trade", { exact: true }).click();
    await seen("Order ticket");
    await p.locator("dialog[open]").waitFor({ state: "detached" });
    await p.getByText("Replay AAPL", { exact: true }).click();
    await p.getByText("Saved price window", { exact: true }).first().waitFor();
    console.log("PASS trade desk capture");
    console.log("PASS demo profile isolation and mobile navigation");
    assert.deepEqual(errors, []);
    console.log("PASS no page errors or network requests");
  } catch (e) {
    console.error((await p.locator("body").innerText()).slice(-850), errors);
    throw e;
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
