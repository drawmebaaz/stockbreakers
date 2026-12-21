import React, { useEffect, useId, useRef, useState } from "react";
import { usd } from "./Common.jsx";
const line = (points) =>
  points.map(([x, y], i) => (i ? "L" : "M") + x.toFixed(2) + " " + y.toFixed(2)).join("");
export function Spark({ values = [], gain }) {
  const data = values.slice(-64);
  const min = Math.min(...data),
    diff = Math.max(...data) - min || 1;
  return (
    <svg
      viewBox="0 0 100 36"
      aria-hidden
      className={"spark " + (gain >= 0 ? "pos" : "neg")}
      preserveAspectRatio="none"
    >
      <path
        d={line(
          data.map((v, i) => [(i / Math.max(1, data.length - 1)) * 100, 32 - (28 * (v - min)) / diff]),
        )}
        stroke="currentColor"
        strokeWidth="1.55"
        strokeLinejoin="round"
        fill="none"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
function useWidth() {
  const ref = useRef(),
    [w, set] = useState(720);
  useEffect(() => {
    const o = new ResizeObserver(([e]) => set(Math.floor(e.contentRect.width)));
    o.observe(ref.current);
    return () => o.disconnect();
  }, []);
  return [ref, Math.max(200, w)];
}
export default function Chart({
  values,
  axis = (i) => "#" + (i + 1),
  height = 240,
  candles,
  markers = [],
  ghost,
  band,
  description = "Equity",
  onInspect,
  slots,
}) {
  const [ref, w] = useWidth(),
    id = useId().replaceAll(":", ""),
    [hover, setHover] = useState(null);
  const n = values.length,
    small = w < 500,
    column = small ? 59 : 79,
    right = w - column - 10,
    bottom = height - 29,
    top = 12;
  const extremes = band?.paths?.slice(0, 42).flat() || [];
  const low = Math.min(
    ...values,
    ...extremes,
    ...(band?.low || []),
    ...(ghost || []),
    ...(candles?.map((c) => c.low) || []),
  );
  const high = Math.max(
    ...values,
    ...extremes,
    ...(band?.high || []),
    ...(ghost || []),
    ...(candles?.map((c) => c.high) || []),
  );
  const mid = (low + high) / 2,
    span = Math.max(0.05, high - low) * 1.17;
  const tickCount = Math.min(slots || n, small ? 4 : 6);
  const dx = (right - 5) / Math.max(1, (slots || n) - 1);
  const x = (i) => 5 + dx * i,
    y = (v) => top + (0.5 - (v - mid) / span) * (bottom - top);
  const data = values.map((v, i) => [x(i), y(v)]),
    last = data.at(-1),
    path = line(data);
  const color = "var(--lime)";
  const active = hover !== null && hover < n ? hover : null;
  const inspect = (i) => {
    setHover(i);
    onInspect?.(i);
  };
  const update = (e) => {
    const p = e.clientX - ref.current.getBoundingClientRect().left;
    inspect(Math.max(0, Math.min(n - 1, Math.round((p - 5) / dx))));
  };
  if (!n) return <div ref={ref} style={{ height }} />;
  const priceText = (v) => usd(v, { maximumFractionDigits: v > 1000 && span > 8 ? 0 : 2 });
  return (
    <div
      ref={ref}
      className="plot"
      style={{ height }}
      tabIndex="0"
      role="img"
      aria-label={
        description +
        " from " +
        usd(values[0]) +
        " to " +
        usd(values.at(-1)) +
        ". Use left and right arrows to inspect."
      }
      onPointerMove={update}
      onPointerDown={update}
      onPointerLeave={() => inspect(null)}
      onBlur={() => inspect(null)}
      onKeyDown={(e) => {
        if (e.key === "Escape") inspect(null);
        if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
          e.preventDefault();
          inspect(Math.max(0, Math.min(n - 1, (active ?? n - 1) + (e.key === "ArrowRight" ? 1 : -1))));
        }
      }}
    >
      <svg width="100%" height={height} viewBox={`0 0 ${w} ${height}`} aria-hidden>
        <defs>
          <linearGradient id={id + "shade"} x2="0" y2="1">
            <stop stopColor={color} stopOpacity=".33" />
            <stop offset=".66" stopColor={color} stopOpacity=".085" />
            <stop offset="1" stopColor={color} stopOpacity="0" />
          </linearGradient>
          <pattern id={id + "dots"} width="4" height="4" patternUnits="userSpaceOnUse">
            <circle fill={color} fillOpacity=".15" cx="1" cy="1" r=".65" />
          </pattern>
          <clipPath id={id + "clip"}>
            <rect className="reveal" width={w} height={height} />
          </clipPath>
        </defs>
        {Array.from({ length: 5 }, (_, i) => {
          const v = mid + span * (0.5 - i / 4),
            cy = y(v);
          return (
            <g key={i}>
              <path stroke="var(--grid)" strokeDasharray="3 5" d={`M0 ${cy}H${right + 3}`} />
              {span > 0.06 && Math.abs(cy - last[1]) > 19 && (
                <text x={w - 3} y={cy + 4} textAnchor="end">
                  {priceText(v)}
                </text>
              )}
            </g>
          );
        })}
        {Array.from({ length: tickCount }, (_, i) => {
          const index = Math.round((((slots || n) - 1) * i) / Math.max(1, tickCount - 1));
          return (
            <g key={i}>
              <path
                stroke="var(--grid)"
                opacity=".46"
                strokeDasharray="3 5"
                d={`M${x(index)} ${top}V${bottom}`}
              />
              <text
                textAnchor={i === 0 ? "start" : i === tickCount - 1 ? "end" : "middle"}
                x={x(index)}
                y={height - 5}
              >
                {axis(index)}
              </text>
            </g>
          );
        })}
        <g clipPath={"url(#" + id + "clip)"}>
          {band && (
            <>
              <path
                fill="var(--lime)"
                fillOpacity=".1"
                d={
                  line([
                    ...band.high.map((v, i) => [x(i), y(v)]),
                    ...band.low.map((v, i) => [x(i), y(v)]).reverse(),
                  ]) + "Z"
                }
              />
              {[band.high, band.low].map((vs, i) => (
                <path
                  key={i}
                  d={line(vs.map((v, j) => [x(j), y(v)]))}
                  fill="none"
                  stroke="var(--lime)"
                  strokeDasharray="3 4"
                  opacity=".72"
                />
              ))}
              {band.paths?.slice(0, 42).map((vs, i) => (
                <path
                  key={i}
                  d={line(vs.map((v, j) => [x(j), y(v)]))}
                  fill="none"
                  opacity=".065"
                  stroke="var(--lime)"
                />
              ))}
            </>
          )}
          {candles ? (
            candles.map((c, i) => {
              const col = c.close >= c.open ? "var(--up)" : "var(--red)";
              return (
                <g key={i} fill={col}>
                  <path stroke={col} d={`M${x(i)} ${y(c.low)}V${y(c.high)}`} />
                  <rect
                    x={x(i) - dx * 0.32}
                    width={dx * 0.64}
                    y={Math.min(y(c.close), y(c.open))}
                    height={Math.max(1, Math.abs(y(c.close) - y(c.open)))}
                  />
                </g>
              );
            })
          ) : (
            <>
              {!band &&
                [id + "shade", id + "dots"].map((key) => (
                  <path
                    key={key}
                    d={path + "L" + last[0] + " " + bottom + "L5 " + bottom + "Z"}
                    fill={"url(#" + key + ")"}
                  />
                ))}
              <path
                d={path}
                fill="none"
                stroke={color}
                strokeWidth="2.15"
                strokeLinejoin="round"
                strokeLinecap="round"
                className="trace"
              />
            </>
          )}
          {ghost && (
            <path
              d={line(ghost.map((v, i) => [x(i), y(v)]))}
              stroke="#b7a9ff"
              strokeWidth="2"
              fill="none"
              strokeDasharray="4 4"
            />
          )}
          {markers.map(
            ({ i, buy }, key) =>
              i < n && (
                <g key={key} transform={`translate(${x(i)},${y(values[i])})`}>
                  <circle r="10" fill={buy ? "var(--up)" : "var(--red)"} />
                  <text className="ink" textAnchor="middle" y="4">
                    {buy ? "B" : "S"}
                  </text>
                </g>
              ),
          )}
          <path
            stroke={color}
            strokeDasharray="3 4"
            opacity=".55"
            d={`M${last[0]} ${last[1]} H${right + 10}`}
          />
          <circle cx={last[0]} cy={last[1]} r="9" fill={color} className="beacon" />
          <circle cx={last[0]} cy={last[1]} r="4.6" stroke="#1b2711" strokeWidth="1" fill={color} />
          <rect rx="5" x={w - column} width={column} height="22" y={last[1] - 11} fill={color} />
          <text className="ink" textAnchor="middle" x={w - column / 2} y={last[1] + 4}>
            {priceText(values.at(-1))}
          </text>
        </g>
        {active != null && (
          <g>
            <path
              stroke="#acb4ae"
              strokeDasharray="3 3"
              d={`M${x(active)} 0V${bottom}M0 ${y(values[active])}H${right}`}
            />
            <circle
              cx={x(active)}
              cy={y(values[active])}
              r="5"
              fill="#111"
              stroke="white"
              strokeWidth="2"
            />
          </g>
        )}
      </svg>
      {active != null && (
        <div
          className="tip"
          style={{
            left: Math.min(w - 132, Math.max(2, x(active) - 58)),
            top: y(values[active]) > 80 ? y(values[active]) - 68 : y(values[active]) + 13,
          }}
        >
          <small>{axis(active)}</small>
          <b>{usd(values[active])}</b>
          {candles && (
            <small>
              H {candles[active].high} · L {candles[active].low}
            </small>
          )}
        </div>
      )}
    </div>
  );
}
