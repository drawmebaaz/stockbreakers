import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useRead } from "../hooks/index.js";
import { api, apiErrorMessage } from "../utils/api.js";
import { notify } from "../stores/index.js";
import {
  Heading,
  TradeLink,
  Row,
  Stat,
  SymbolName,
  Dialog,
  Empty,
  usd,
  label,
  fmtDate,
} from "../components/Common.jsx";
function Review({ plan, prior, close, done }) {
  const [error, warn] = useState(""),
    [busy, set] = useState(false);
  async function submit(e) {
    e.preventDefault();
    set(true);
    const fd = new FormData(e.currentTarget);
    const body = {
      ...Object.fromEntries(fd),
      mistakeTags: fd.getAll("mistakeTags"),
      followedPlan: fd.has("followedPlan"),
    };
    try {
      await api.post("/trade-plans/" + plan._id + "/review", body);
      done();
      notify("Review saved");
    } catch (err) {
      warn(apiErrorMessage(err));
      set(false);
    }
  }
  return (
    <Dialog title={plan.ticker + " trade review"} onClose={close}>
      <p>{plan.thesis || "No written thesis."}</p>
      <form className="stack" onSubmit={submit}>
        <label>
          What happened?
          <textarea name="exitReason" maxLength={800} defaultValue={prior?.exitReason} />
        </label>
        <label>
          Mindset
          <select name="emotionalState" defaultValue={prior?.emotionalState}>
            {"CALM FEARFUL GREEDY BORED FRUSTRATED CONFIDENT OTHER".split(" ").map((x) => (
              <option key={x} value={x}>
                {label(x)}
              </option>
            ))}
          </select>
        </label>
        <div className="pair">
          {"NO_STOP MOVED_STOP EXITED_EARLY HELD_TOO_LONG OVERSIZED CHASING".split(" ").map((k) => (
            <label key={k} className="flex">
              <input
                type="checkbox"
                name="mistakeTags"
                value={k}
                defaultChecked={prior?.mistakeTags?.includes(k)}
              />
              {label(k)}
            </label>
          ))}
        </div>
        <label className="flex">
          <input type="checkbox" name="followedPlan" defaultChecked={prior?.followedPlan} />I followed my
          plan
        </label>
        <label>
          Lesson for next time
          <textarea name="lesson" required maxLength={1200} defaultValue={prior?.lesson} />
        </label>
        {error && <div className="alert">{error}</div>}
        <button disabled={busy} className="btn primary">
          Save review
        </button>
      </form>
    </Dialog>
  );
}
export default function Journal() {
  const [version, bump] = useState(0),
    [plan, open] = useState(null);
  const { data: s, error: e } = useRead("/discipline/summary", version),
    { data, error } = useRead("/trade-plans?filled=1", version);
  if (error || e) return <div className="alert">{error || e}</div>;
  if (!s || !data) return <Empty>Loading journal…</Empty>;
  const score = s.weeklyDisciplineScore;
  const review = (p) => s.recentReviews?.find((r) => r.tradePlanId === p._id) || p.review;
  return (
    <>
      <Heading
        title="Trade journal"
        sub="Review your reasoning and track how often you followed your plan."
      >
        <TradeLink />
      </Heading>
      <div className="column">
        <div className="panel pad stats">
          <Stat title="Filled orders" value={s.totalTrades} />
          <Stat title="Planned" value={s.plannedTrades} />
          <Stat title="With stops" value={s.tradesWithStopLoss} />
          <Stat title="Oversized" value={s.oversizedTrades} />
          <Stat title="Reviewed" value={s.reviewedTrades} />
        </div>
        <div className="split">
          <div className="column">
            <section className="panel pad stack">
              <h2>Trade plans</h2>
              {!data.plans.length ? (
                <Empty>
                  <p>
                    Include a thesis or price levels in a trade plan.
                    <br />
                    After a fill, return here to record what happened.
                  </p>
                  <Link to="/trade" className="btn">
                    Plan a trade
                  </Link>
                </Empty>
              ) : (
                data.plans.map((p) => (
                  <article className="stack entry" key={p._id}>
                    <div className="between">
                      <SymbolName ticker={p.ticker} name={label(p.side) + " · " + label(p.setupType)} />
                      <small>{fmtDate(p.createdAt)}</small>
                    </div>
                    <p>{p.thesis || "No written thesis."}</p>
                    {p.invalidationReason && <small>Invalid if {p.invalidationReason}</small>}
                    <div className="stats">
                      <Stat title="Stop" value={p.stopLoss ? usd(p.stopLoss) : "—"} />
                      <Stat title="Target" value={p.targetPrice ? usd(p.targetPrice) : "—"} />
                      <Stat title="Planned risk" value={usd(p.plannedRiskAmount)} />
                      <Stat title="Confidence" value={p.confidence + " / 5"} />
                    </div>
                    {review(p) && (
                      <div className="success">
                        {label(review(p).emotionalState)} · {review(p).lesson}
                      </div>
                    )}
                    <button className="btn" onClick={() => open(p)}>
                      {review(p) ? "Update review" : "Review trade"}
                    </button>
                  </article>
                ))
              )}
            </section>
            {s.setupPerformance?.length > 0 && (
              <section className="panel pad stack">
                <h2>Setups</h2>
                {s.setupPerformance.map((x) => (
                  <Row key={x.setupType} title={label(x.setupType)}>
                    {x.trades} trades · {+x.averageRewardRisk.toFixed(2)}× reward / risk
                  </Row>
                ))}
              </section>
            )}
          </div>
          <div className="column">
            <section className="panel pad stack">
              <h2>Discipline score</h2>
              <div
                className="ring"
                style={{ background: `conic-gradient(var(--lime) ${score || 0}%,#303237 0)` }}
              >
                <div>
                  <strong>{score ?? "—"}</strong>
                  <small>{s.scoreLabel}</small>
                </div>
              </div>
              <p>
                {score === null
                  ? "Place a paper order to start tracking habits."
                  : s.biggestBehaviorLeak + " · " + label(s.scoreConfidence) + " confidence"}
              </p>
              {["planning", "risk", "sizing", "review", "behavior"].map((k) => (
                <div key={k}>
                  <div className="between">
                    <small>{label(k)}</small>
                    <small>{Math.round(s.scoreBreakdown[k])}%</small>
                  </div>
                  <div className="bar">
                    <i style={{ width: s.scoreBreakdown[k] + "%" }} />
                  </div>
                </div>
              ))}
              <small>
                Sample fills from before your first session are excluded. A plan counts once per filled
                order.
              </small>
            </section>
            <section className="panel pad stack">
              <h2>Next trade</h2>
              {s.nextTradeChecklist.map((t, i) => (
                <div key={i} className="news">
                  <span className="mono">0{i + 1}</span>
                  {t}
                </div>
              ))}
            </section>
          </div>
        </div>
      </div>
      {plan && (
        <Review
          plan={plan}
          prior={review(plan)}
          close={() => open(null)}
          done={() => {
            open(null);
            bump(version + 1);
          }}
        />
      )}
    </>
  );
}
