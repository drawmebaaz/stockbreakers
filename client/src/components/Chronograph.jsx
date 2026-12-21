import React, { memo } from "react";
// Optical layers rotate independently around the same spindle. No WebGL,
// network assets or per-frame JS. The tick marks are cut every 1.5 degrees.
const marks = Array.from({ length: 240 }, (_, i) => {
  const major = i % 20 === 0,
    medium = i % 4 === 0;
  return (
    <path
      key={i}
      transform={"rotate(" + i * 1.5 + ")"}
      d={"M0 -126v" + (major ? 19 : medium ? 11 : 5)}
      strokeWidth={major ? 3 : medium ? 1.7 : 0.8}
      stroke={i > 157 && i < 221 ? "#c6ff52" : major ? "#f0f1e8" : medium ? "#939990" : "#656962"}
    />
  );
});
const dial = Array.from({ length: 12 }, (_, i) => (
  <text
    key={i}
    textAnchor="middle"
    transform={"rotate(" + i * 30 + ") translate(0 -89)"}
    fontWeight="600"
    fontSize="13"
    fill={i === 9 ? "#bdff54" : "#b9bcb4"}
  >
    {String(i * 5).padStart(2, "0")}
  </text>
));
export default memo(function Chronograph() {
  return (
    <div aria-hidden className="clock-scene">
      <div className="dial">
        <div className="rim">
          <div className="rim-inner">
            <div className="face">
              <svg viewBox="-140 -140 280 280">
                <defs>
                  <radialGradient id="steel" cx="30%" cy="15%" r="80%">
                    <stop stopColor="#3a4035" />
                    <stop offset=".42" stopColor="#191d18" />
                    <stop offset="1" stopColor="#090a09" />
                  </radialGradient>
                  <pattern id="turned" width="4" height="4" patternUnits="userSpaceOnUse">
                    <circle r="1" cx="2" cy="2" fill="black" />
                  </pattern>
                </defs>
                <circle r="134" fill="#090c09" stroke="#53574e" />
                <circle r="130" fill="url(#steel)" stroke="#838977" strokeWidth=".7" />
                <circle r="75" fill="url(#turned)" stroke="#505448" strokeWidth=".6" />
                <circle r="72" fill="none" stroke="#666c60" strokeWidth=".4" />
                <circle
                  r="129"
                  fill="none"
                  stroke="#bcff43"
                  strokeWidth="3.7"
                  strokeDasharray="215 900"
                  transform="rotate(143)"
                />
                {marks}
                {dial}
                <path
                  d="M-20 -51 -5 -61v20l-15-10Zm16 0 15-10v20l-15-10Z"
                  transform="translate(4 0)"
                  fill="#c8fc78"
                />
                <g className="subdial">
                  <circle r="24" fill="#0c0f0b" stroke="#495045" />
                  <circle r="19" fill="none" stroke="#bfc3ba" strokeWidth="5" strokeDasharray="1 2.98" />
                  <path d="M-11 -13 3 4" stroke="var(--lime)" strokeWidth="2" />
                </g>
                <path
                  d="M0 12 -4 0 0 -83 4 0Z"
                  fill="#b7bdb2"
                  stroke="#252821"
                  strokeWidth="1"
                  transform="rotate(47)"
                />
                <g className="hand">
                  <path d="M0 -127 2 -40 2 28 4 39H-4L-2 28V-40Z" fill="#c6ff3e" />
                  <circle r="8" fill="#0e110c" stroke="#e0e4d7" strokeWidth="2" />
                  <circle r="3" fill="#cbff52" />
                </g>
              </svg>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});
