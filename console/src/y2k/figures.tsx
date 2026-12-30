import { useId, useState } from "react";
import type { CSSProperties } from "react";

const MONO = "var(--font-mono)";
const DISPLAY = "var(--font-display)";
const DATA = "var(--font-ui)";

/* ------------------------------------------------------------------ fleet orbit map */

export function FleetOrbitMap({
  accounts,
  onPick,
}: {
  accounts: { key: string; short: string; title: string; routes: number; identities: number; cut: number; severity: string; region: string }[];
  onPick: (key: string) => void;
}) {
  const [hover, setHover] = useState<string | null>(null);
  const cx = 590;
  const cy = 196;
  const rings = [
    { rx: 140, ry: 44, count: 8, stroke: "var(--act)" },
    { rx: 250, ry: 76, count: 14, stroke: "var(--act-2)" },
    { rx: 370, ry: 104, count: 18, stroke: "var(--tone-b)" },
    { rx: 500, ry: 130, count: 24, stroke: "var(--tone-c)" },
  ];
  const positions: { account: (typeof accounts)[number]; x: number; y: number }[] = [];
  accounts.forEach((account, index) => {
    let ringIndex = 0;
    let cursor = index;
    for (let r = 0; r < rings.length; r += 1) {
      if (cursor < rings[r].count) {
        ringIndex = r;
        break;
      }
      cursor -= rings[r].count;
      ringIndex = r;
    }
    const ring = rings[ringIndex];
    const angle = (cursor / ring.count) * Math.PI * 2 + ringIndex * 0.55 + (index % 3) * 0.08;
    const px = Math.cos(angle) * ring.rx;
    const py = Math.sin(angle) * ring.ry;
    const tilt = (-7 * Math.PI) / 180;
    positions.push({
      account,
      x: cx + px * Math.cos(tilt) - py * Math.sin(tilt),
      y: cy + px * Math.sin(tilt) + py * Math.cos(tilt),
    });
  });
  const hovered = hover ? accounts.find((account) => account.key === hover) : null;
  const severities = ["critical", "high", "medium", "low"] as const;
  const severityFill: Record<string, string> = {
    critical: "var(--critical)",
    high: "var(--high)",
    medium: "#a995ff",
    low: "var(--mint)",
  };
  return (
    <div>
      <div style={{ position: "relative", overflow: "hidden", borderRadius: 2, background: "radial-gradient(60% 70% at 50% 48%, rgba(8, 28, 42, .5), rgba(2, 8, 13, .55))", border: "1px solid var(--line)" }}>
        <svg
          viewBox="0 0 1180 400"
          role="group"
          aria-label="Fleet orbit map: 64 accounts arranged on four orbits. Click a body to open its route; the account matrix below lists every account as a button."
          style={{ display: "block", width: "100%", height: "auto", maxHeight: 460 }}
        >
          <defs>
            <radialGradient id="fo-core" cx="36%" cy="32%" r="72%">
              <stop offset="0" stopColor="#ffffff" />
              <stop offset="0.28" style={{ stopColor: "var(--act)" }} />
              <stop offset="0.72" style={{ stopColor: "var(--act-2)" }} />
              <stop offset="1" stopColor="#04131f" />
            </radialGradient>
            <radialGradient id="fo-aura" cx="50%" cy="50%" r="50%">
              <stop offset="0" style={{ stopColor: "var(--act)" }} stopOpacity=".34" />
              <stop offset="1" style={{ stopColor: "var(--act)" }} stopOpacity="0" />
            </radialGradient>
          </defs>
          <g opacity=".45">
            {[...Array(110)].map((_, index) => {
              const x = (index * 271 + 31) % 1180;
              const y = (index * 131 + 23) % 400;
              return <circle key={index} cx={x} cy={y} r={index % 7 === 0 ? 1.6 : 0.9} fill="#cfe9f2" opacity={0.25 + (index % 5) * 0.12} />;
            })}
          </g>
          <g className="fleet-orbit__spin" style={{ transformOrigin: "590px 196px" }}>
            {rings.map((ring, index) => (
              <g key={ring.rx} transform={`rotate(-7 ${cx} ${cy})`}>
                <ellipse cx={cx} cy={cy} rx={ring.rx} ry={ring.ry} fill="none" style={{ stroke: ring.stroke }} strokeOpacity={index === 0 ? 0.34 : 0.22} strokeWidth={index === 0 ? 1.2 : 1} strokeDasharray={index % 2 === 0 ? undefined : "2 7"} />
                <ellipse cx={cx} cy={cy} rx={ring.rx + 8} ry={ring.ry + 4} fill="none" style={{ stroke: ring.stroke }} strokeOpacity=".07" strokeWidth=".8" />
              </g>
            ))}
            {positions.map(({ account, x, y }) => {
              const active = account.key === hover || account.key === "acct-01";
              const size = (account.severity === "critical" ? 5.8 : 4.6) + (account.key === hover ? 3.6 : 0);
              return (
                <g key={account.key} style={{ cursor: "pointer" }} onMouseEnter={() => setHover(account.key)} onMouseLeave={() => setHover((value) => (value === account.key ? null : value))} onClick={() => onPick(account.key)}>
                  {account.key === "acct-01" ? <circle cx={x} cy={y} r="11" fill="none" style={{ stroke: "var(--act)" }} strokeOpacity=".55" strokeWidth="1" className="fleet-orbit__pulse" /> : null}
                  {account.key === hover ? <circle cx={x} cy={y} r={size + 8} style={{ fill: severityFill[account.severity] }} fillOpacity=".18" /> : null}
                  <circle cx={x} cy={y} r={size} style={{ fill: severityFill[account.severity] || "var(--act)" }} stroke={active ? "#fff" : "rgba(3,12,18,.85)"} strokeWidth={account.key === hover ? 1.4 : 0.9} />
                  <title>{`${account.short} — ${account.title} · ${account.routes} routes · ${account.severity}`}</title>
                </g>
              );
            })}
          </g>
          <circle cx={cx} cy={cy} r="86" fill="url(#fo-aura)" />
          <circle cx={cx} cy={cy} r="36" fill="url(#fo-core)" />
          <circle cx={cx} cy={cy} r="47" fill="none" style={{ stroke: "var(--act)" }} strokeOpacity=".4" strokeWidth="1" strokeDasharray="2 5" />
          <text x={cx} y={cy + 4} textAnchor="middle" style={{ fontFamily: MONO, fontSize: 11, letterSpacing: ".16em", fill: "#fff", fontWeight: 600 }}>
            {accounts.length}
          </text>
          <text x={cx} y={cy + 17} textAnchor="middle" style={{ fontFamily: MONO, fontSize: 7, letterSpacing: ".18em", fill: "var(--text-1)" }}>
            ACCOUNTS
          </text>
          <text x="22" y="28" style={{ fontFamily: MONO, fontSize: 9, letterSpacing: ".16em", fill: "var(--text-3)" }}>
            FLEET DISTRIBUTION / 4 ORBITS
          </text>
          <text x="22" y="386" style={{ fontFamily: MONO, fontSize: 9, letterSpacing: ".1em", fill: "var(--text-3)" }}>
            INNER → OUTER · CRITICAL HIGH MEDIUM
          </text>
          <text x="1158" y="386" textAnchor="end" style={{ fontFamily: MONO, fontSize: 9, letterSpacing: ".1em", fill: "var(--text-3)" }}>
            {accounts.filter((account) => account.severity === "critical").length} CRITICAL
          </text>
        </svg>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "8px 14px", marginTop: 12 }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px 14px", fontFamily: MONO, fontSize: 8.5, letterSpacing: ".1em", textTransform: "uppercase", color: "var(--text-3)" }}>
          {severities.map((severity) => (
            <span key={severity} style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
              <i style={{ width: 7, height: 7, borderRadius: "50%", background: severityFill[severity] }} />{severity}
            </span>
          ))}
          <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
            <i style={{ width: 9, height: 9, borderRadius: "50%", border: "1px solid var(--act)" }} />observed walk
          </span>
        </div>
        <div aria-live="polite" style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 24, fontFamily: MONO, fontSize: 9.5, letterSpacing: ".05em", color: hovered ? "var(--text-1)" : "var(--text-3)" }}>
          {hovered ? (
            <>
              <b style={{ color: "var(--act)", fontWeight: 500 }}>{hovered.short}</b>
              <span>{hovered.title} · {hovered.region} · {hovered.routes} routes · {hovered.identities} identities</span>
            </>
          ) : (
            <span>Hover a body for details · click to open its route</span>
          )}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ route schematic */

export function RouteFigure({
  labels,
  active,
  cut,
  observed,
  onPick,
}: {
  labels: string[];
  active: number;
  cut: boolean;
  observed: boolean[];
  onPick?: (index: number) => void;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const width = 760;
  const height = 172;
  const points = labels.map((label, index) => {
    const t = labels.length <= 1 ? 0 : index / (labels.length - 1);
    return {
      x: 62 + t * 636,
      y: 126 - Math.pow(t, 1.32) * 80 + Math.sin(t * Math.PI) * 8,
      label,
    };
  });
  const path = points
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`)
    .join(" ");
  const upto = Math.max(0, Math.min(points.length - 1, active));
  const progress = points
    .slice(0, upto + 1)
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`)
    .join(" ");
  const target = points[points.length - 1];
  const accent = cut ? "var(--critical)" : "var(--act)";

  return (
    <div style={{ position: "relative", margin: "0 0 14px", padding: "2px 0 0", borderBottom: "1px dashed var(--line-2)", overflow: "hidden" }}>
      <svg
        className="route-fig__svg"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`Escalation route ${labels.join(" to ")}. ${cut ? "Route cut" : `Hop ${active + 1} of ${labels.length}`}.`}
        style={{ display: "block", width: "100%", height: "auto", maxHeight: 196 }}
      >
        <defs>
          <linearGradient id={`${uid}-line`} x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" style={{ stopColor: "var(--act)" }} stopOpacity=".35" />
            <stop offset="1" style={{ stopColor: "var(--act-2)" }} />
          </linearGradient>
          <radialGradient id={`${uid}-core`} cx="35%" cy="30%" r="75%">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset=".34" style={{ stopColor: "var(--act)" }} />
            <stop offset="1" stopColor="#062231" />
          </radialGradient>
          <clipPath id={`${uid}-clip`}>
            <rect x="0" y="0" width={width} height={height} />
          </clipPath>
        </defs>

        <g clipPath={`url(#${uid}-clip)`} aria-hidden="true">
          {[68, 112, 160, 214].map((radius, index) => (
            <ellipse
              key={radius}
              cx={target.x - 6}
              cy={target.y + 18}
              rx={radius}
              ry={radius * 0.34}
              transform={`rotate(-16 ${target.x - 6} ${target.y + 18})`}
              fill="none"
              style={{ stroke: "var(--act)" }}
              strokeOpacity=".15"
              strokeWidth="1"
              strokeDasharray={index % 2 === 0 ? "2 6" : undefined}
              vectorEffect="non-scaling-stroke"
            />
          ))}
          <path
            d={path}
            fill="none"
            style={{ stroke: "var(--line-strong)" }}
            strokeWidth="1.3"
            strokeDasharray="3 6"
            vectorEffect="non-scaling-stroke"
          />
          {points.slice(1).map((point, index) => {
            if (!observed[index]) return null;
            const prev = points[index];
            const mx = (prev.x + point.x) / 2;
            const my = (prev.y + point.y) / 2 - 7;
            return (
              <g key={`obs-${index}`}>
                <circle
                  className="route-fig__observed"
                  cx={mx}
                  cy={my}
                  r="7"
                  fill="none"
                  style={{ stroke: "var(--act)" }}
                  strokeOpacity=".45"
                  strokeWidth="1"
                />
                <circle cx={mx} cy={my} r="2.2" style={{ fill: "var(--act)" }} />
                <title>Observed in CloudTrail</title>
              </g>
            );
          })}
          {progress !== path ? (
            <>
              <path
                d={progress}
                fill="none"
                style={{ stroke: accent, filter: `drop-shadow(0 0 6px color-mix(in srgb, ${accent} 55%, transparent))` }}
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
              {!cut ? (
                <path
                  className="route-fig__flow"
                  d={progress}
                  fill="none"
                  stroke="#fff"
                  strokeOpacity=".75"
                  strokeWidth="2.6"
                  strokeDasharray="3 18"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                />
              ) : null}
            </>
          ) : null}
          {cut && points.length > 1 ? (
            <g transform={`translate(${target.x} ${target.y})`}>
              <circle r="24" fill="rgba(3,8,14,.68)" style={{ stroke: "var(--critical)" }} />
              <path d="M-8 -8 L8 8 M8 -8 L-8 8" fill="none" style={{ stroke: "var(--critical)" }} strokeWidth="2" />
            </g>
          ) : null}
        </g>

        {points.map((point, index) => {
          const state = index < upto || (cut && index === points.length - 1) ? "done" : index === upto ? "active" : "next";
          const anchor = index === 0 ? "start" : index === points.length - 1 ? "end" : "middle";
          const labelStyle: CSSProperties = {
            fontFamily: MONO,
            fontSize: 10,
            letterSpacing: ".05em",
            textTransform: "uppercase",
            fill: state === "next" ? "var(--text-2)" : "var(--text-1)",
          };
          return (
            <g
              key={`${point.label}-${index}`}
              role={onPick ? "button" : undefined}
              tabIndex={onPick ? 0 : undefined}
              aria-label={onPick ? `Inspect hop ${index + 1}: ${point.label}` : undefined}
              style={{ cursor: onPick ? "pointer" : undefined, outline: "none" }}
              onMouseEnter={() => setHover(index)}
              onMouseLeave={() => setHover((value) => (value === index ? null : value))}
              onClick={() => onPick?.(index)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  onPick?.(index);
                }
              }}
            >
              {index === upto ? (
                <circle className="route-fig__pulse" cx={point.x} cy={point.y} r="21" fill="none" style={{ stroke: accent }} strokeWidth="1.2" />
              ) : null}
              <circle cx={point.x} cy={point.y} r={hover === index ? 24 : 19} fill="none" style={{ stroke: hover === index ? "var(--text-1)" : "var(--line-2)" }} strokeWidth="1" strokeDasharray={hover === index ? undefined : "2 4"} />
              <circle cx={point.x} cy={point.y} r={hover === index ? 12 : 10} fill={`url(#${uid}-core)`} opacity={state === "next" ? 0.5 : 1} />
              <text x={point.x} y={point.y - 25} textAnchor="middle" className="route-fig__label" style={{ fontFamily: MONO, fontSize: 8.5, letterSpacing: ".1em", fill: "var(--text-3)" }}>
                {String(index + 1).padStart(2, "0")}
              </text>
              <text x={point.x} y={point.y + 34} textAnchor={anchor} className="route-fig__label" style={labelStyle}>
                {point.label.length > 22 ? `${point.label.slice(0, 21)}…` : point.label}
              </text>
              <title>{point.label}</title>
            </g>
          );
        })}
      </svg>
      <div aria-hidden="true" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px 14px", padding: "0 0 10px", fontFamily: MONO, fontSize: 8, letterSpacing: ".12em", textTransform: "uppercase", color: "var(--text-3)" }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
          <i style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--act)", boxShadow: "0 0 8px var(--act)" }} />observed in CloudTrail
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
          <i style={{ width: 6, height: 6, borderRadius: "50%", border: "1px solid var(--act)" }} />active hop
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
          <i style={{ width: 6, height: 6, borderRadius: "50%", border: "1px solid var(--critical)" }} />minimum cut
        </span>
        <em style={{ marginLeft: "auto", fontStyle: "normal", color: "var(--text-2)" }}>
          {cut ? "closed" : `${Math.min(active + 1, labels.length)} / ${labels.length} route nodes`}
        </em>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ drift comparison */

export function DriftFigure({
  before,
  after,
  added,
  removed,
  status,
}: {
  before: number;
  after: number;
  added: number;
  removed: number;
  status: string;
}) {
  const orbBefore: CSSProperties = {
    width: 66,
    height: 66,
    background: "radial-gradient(circle at 34% 30%, #ffe0f2 0%, #e37ebc 28%, #7a2868 64%, #250f2c 100%)",
    boxShadow: "inset -10px -12px 20px rgba(0,0,0,.45), 0 0 32px -10px #ff9ecb",
  };
  const orbAfter: CSSProperties = {
    width: 66,
    height: 66,
    background: "radial-gradient(circle at 34% 30%, #dde6ff 0%, #6d70f0 30%, #34308f 65%, #0c0d38 100%)",
    boxShadow: "inset -10px -12px 20px rgba(0,0,0,.45), 0 0 34px -10px var(--act)",
  };
  const moon: CSSProperties = {
    position: "absolute", top: -12, right: -4, width: 9, height: 9, borderRadius: "50%",
    boxShadow: "0 0 10px #8fe9ff", animation: "drift-moon 4.8s ease-in-out infinite alternate",
  };
  const sideCopy: CSSProperties = { display: "flex", flexDirection: "column", alignItems: "center", gap: 3, minWidth: 0 };
  return (
    <div
      className="drift-fig"
      role="img"
      aria-label={`Snapshot comparison: ${before} routes before, ${after} routes after, ${added} edges added, ${removed} removed, status ${status}.`}
      style={{ display: "grid", gridTemplateColumns: "92px minmax(0,1fr) 92px", alignItems: "center", gap: 6, padding: "2px 0 4px" }}
    >
      <div style={sideCopy}>
        <span style={{ fontFamily: MONO, fontSize: 8.5, letterSpacing: ".18em", textTransform: "uppercase", color: "var(--text-3)" }}>Before</span>
        <div className="drift-fig__orb drift-fig__orb--before" style={{ ...orbBefore }}>
          <i style={{ position: "absolute", inset: "19% -4% 17% -4%", borderRadius: "50%", background: "linear-gradient(100deg, transparent 12%, rgba(255,255,255,.24) 48%, transparent 72%)", transform: "rotate(-14deg)" }} />
          <i className="drift-fig__ring" style={{ position: "absolute", left: "50%", top: "50%", width: 92, height: 26, margin: "-13px 0 0 -46px", border: "1px solid #ff9ecb", borderRadius: "50%", transform: "rotate(-18deg)", boxShadow: "0 0 10px -2px #ff9ecb, inset 0 0 0 3px rgba(255,255,255,.07)" }} />
          <i style={{ ...moon, background: "radial-gradient(circle at 35% 30%, #fff, #ffd2ec 55%, #a03375)" }} />
        </div>
        <b style={{ fontFamily: DATA, fontWeight: 600, fontSize: 30, lineHeight: 0.9, letterSpacing: "-.02em", color: "var(--text-1)", fontVariantNumeric: "tabular-nums" }}>{String(before).padStart(2, "0")}</b>
        <em style={{ fontStyle: "normal", fontFamily: MONO, fontSize: 8, letterSpacing: ".14em", textTransform: "uppercase", color: "var(--text-3)" }}>routes</em>
      </div>

      <div aria-hidden="true" style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", gap: 4, minWidth: 0 }}>
        <svg viewBox="0 0 140 70" preserveAspectRatio="none" style={{ display: "block", width: "100%", height: 64, overflow: "visible" }}>
          <path className="flow-new" d={added > 0 ? "M4 21 C 36 4, 104 4, 136 21" : "M4 21 C 36 16, 104 16, 136 21"} fill="none" strokeWidth="2" strokeDasharray="5 7" style={{ stroke: "var(--act)", animation: "flow-move 1.8s linear infinite", vectorEffect: "non-scaling-stroke" }} />
          <path d="M4 35 C 36 26, 104 26, 136 35" fill="none" strokeWidth="1.4" strokeDasharray="2 6" style={{ stroke: "var(--line-strong)", opacity: 0.6, vectorEffect: "non-scaling-stroke" }} />
          <path d={removed > 0 ? "M4 49 C 36 66, 104 66, 136 49" : "M4 49 C 36 54, 104 54, 136 49"} fill="none" strokeWidth="1.4" strokeDasharray="3 5" style={{ stroke: "var(--text-3)", opacity: 0.65, vectorEffect: "non-scaling-stroke" }} />
        </svg>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontFamily: MONO, fontSize: 9, color: "var(--text-2)" }}>
          <b style={{ fontWeight: 500, color: "var(--act)" }}>+{added}</b>
          <i style={{ fontStyle: "normal", color: "var(--text-3)" }}>/</i>
          <b style={{ fontWeight: 500, color: "var(--text-3)" }}>-{removed}</b>
        </span>
        <span style={{ padding: "2px 8px", border: "1px solid color-mix(in srgb, var(--act) 42%, transparent)", background: "color-mix(in srgb, var(--act) 12%, transparent)", fontFamily: MONO, fontSize: 8, fontWeight: 600, letterSpacing: ".16em", textTransform: "uppercase", color: "var(--act)" }}>{status}</span>
      </div>

      <div style={sideCopy}>
        <span style={{ fontFamily: MONO, fontSize: 8.5, letterSpacing: ".18em", textTransform: "uppercase", color: "var(--text-3)" }}>After</span>
        <div className="drift-fig__orb drift-fig__orb--after" style={{ ...orbAfter }}>
          <i style={{ position: "absolute", inset: "19% -4% 17% -4%", borderRadius: "50%", background: "linear-gradient(100deg, transparent 12%, rgba(255,255,255,.24) 48%, transparent 72%)", transform: "rotate(-14deg)" }} />
          <i className="drift-fig__ring" style={{ position: "absolute", left: "50%", top: "50%", width: 100, height: 26, margin: "-13px 0 0 -50px", border: "1px solid color-mix(in srgb, var(--act) 58%, #fff 12%)", borderRadius: "50%", transform: "rotate(-24deg)", boxShadow: "0 0 10px -2px var(--act), inset 0 0 0 3px rgba(255,255,255,.07)" }} />
          <i style={{ ...moon, background: "radial-gradient(circle at 35% 30%, #fff, #8fe9ff 55%, #1d6eaa)" }} />
        </div>
        <b style={{ fontFamily: DATA, fontWeight: 600, fontSize: 30, lineHeight: 0.9, letterSpacing: "-.02em", color: "var(--text-1)", fontVariantNumeric: "tabular-nums" }}>{String(after).padStart(2, "0")}</b>
        <em style={{ fontStyle: "normal", fontFamily: MONO, fontSize: 8, letterSpacing: ".14em", textTransform: "uppercase", color: "var(--text-3)" }}>routes</em>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ pipeline orbit */

export function PipelineFigure({
  stages,
  active,
  onPick,
}: {
  stages: { id: string; label: string; value: number; unit: string }[];
  active: number;
  onPick: (index: number) => void;
}) {
  const points = stages.map((_, index) => {
    const t = stages.length <= 1 ? 0.5 : index / (stages.length - 1);
    return { x: 10 + t * 80, y: 60 - Math.sin(t * Math.PI) * 38 };
  });
  const line = points.map((point) => `${point.x} ${point.y}`).join(" L ");
  return (
    <div
      className="pipe-fig"
      role="group"
      aria-label="Pipeline stages"
      style={{ position: "relative", height: 158, margin: "4px 0 14px", border: "1px solid var(--line)", background: "radial-gradient(70% 90% at 50% 78%, color-mix(in srgb, var(--act) 12%, transparent), transparent 70%), rgba(4,12,19,.45)", overflow: "hidden", clipPath: "polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 0 100%)" }}
    >
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
        <ellipse cx="50" cy="66" rx="46" ry="25" fill="none" style={{ stroke: "var(--act)" }} strokeOpacity=".14" strokeWidth=".6" vectorEffect="non-scaling-stroke" />
        <ellipse cx="50" cy="66" rx="31" ry="15" fill="none" style={{ stroke: "var(--act)" }} strokeOpacity=".28" strokeWidth=".6" strokeDasharray="1.5 4" vectorEffect="non-scaling-stroke" />
        <ellipse cx="50" cy="66" rx="17" ry="8" fill="none" style={{ stroke: "var(--act)" }} strokeOpacity=".14" strokeWidth=".6" vectorEffect="non-scaling-stroke" />
        <path d={`M ${line}`} fill="none" style={{ stroke: "var(--line-strong)" }} strokeWidth="1" strokeDasharray="3 5" vectorEffect="non-scaling-stroke" />
      </svg>
      <span aria-hidden="true" style={{ position: "absolute", left: "50%", top: "78%", transform: "translate(-50%,-50%)", display: "flex", flexDirection: "column", alignItems: "center", gap: 3, pointerEvents: "none" }}>
        <i style={{ width: 22, height: 22, borderRadius: "50%", background: "radial-gradient(circle at 35% 32%, #fff, var(--act) 36%, #0a3a50 74%, #04121d)", boxShadow: "0 0 26px 2px color-mix(in srgb, var(--act) 60%, transparent)" }} />
        <b style={{ fontFamily: MONO, fontSize: 7, fontWeight: 500, letterSpacing: ".2em", textTransform: "uppercase", color: "var(--text-3)" }}>Apsis</b>
      </span>
      {stages.map((stage, index) => {
        const isActive = index === active;
        return (
          <button
            key={stage.id}
            type="button"
            className="pipe-node"
            style={{ position: "absolute", left: `${points[index].x}%`, top: `${points[index].y}%`, transform: "translate(-50%,-50%)", display: "flex", flexDirection: "column", alignItems: "center", gap: 2, width: 76, padding: "4px 0", color: isActive ? "var(--act)" : "var(--text-2)" }}
            aria-pressed={isActive}
            aria-label={`${stage.label}: ${stage.value} ${stage.unit}`}
            onClick={() => onPick(index)}
          >
            <span style={{ position: "relative", display: "grid", placeItems: "center", width: 28, height: 28 }}>
              <i style={{ width: 14, height: 14, borderRadius: "50%", background: "radial-gradient(circle at 34% 30%, #fff, color-mix(in srgb, var(--act) 72%, #fff) 30%, var(--act) 55%, #061c2a 100%)", boxShadow: isActive ? "0 0 24px 2px var(--act), 0 0 0 3px color-mix(in srgb, var(--act) 26%, transparent)" : "0 0 14px -4px var(--act)", transform: isActive ? "scale(1.35)" : "scale(1)", transition: "transform .25s var(--ease-out), box-shadow .25s ease" }} />
              <span style={{ position: "absolute", width: 28, height: 28, borderRadius: "50%", border: `1px ${isActive ? "solid var(--act)" : "dashed color-mix(in srgb, var(--act) 45%, transparent)"}`, transform: isActive ? "scale(1.12)" : "none", animation: isActive ? "pipe-spin 8s linear infinite" : undefined }} />
            </span>
            <em style={{ fontStyle: "normal", fontFamily: MONO, fontSize: 7.5, letterSpacing: ".1em", color: isActive ? "var(--text-2)" : "var(--text-3)" }}>{String(index + 1).padStart(2, "0")}</em>
            <b style={{ fontFamily: MONO, fontSize: 8, fontWeight: 500, letterSpacing: ".08em", textTransform: "uppercase", color: isActive ? "var(--act)" : "var(--text-2)", whiteSpace: "nowrap" }}>{stage.label}</b>
          </button>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ coverage telemetry */

export function CoverageFigure({
  covered,
  total,
  rows,
  onPick,
}: {
  covered: number;
  total: number;
  rows: { id: string; name: string; edges: number; accounts: number }[];
  onPick?: (id: string) => void;
}) {
  const ratio = Math.max(0, Math.min(1, total ? covered / total : 0));
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const max = Math.max(1, ...rows.map((row) => row.edges));
  const accounts = rows.reduce((sum, row) => sum + row.accounts, 0);
  return (
    <div
      className="cov-fig"
      role="img"
      aria-label={`Coverage: ${Math.round(ratio * 100)} percent, ${covered} of ${total} cells across ${rows.length} primitives.`}
      style={{ display: "grid", gridTemplateColumns: "82px minmax(0,1fr) minmax(140px,30%)", alignItems: "center", gap: 14, margin: "0 0 16px", padding: "12px 14px", border: "1px solid var(--line)", background: "radial-gradient(80% 100% at 0% 50%, color-mix(in srgb, var(--act) 9%, transparent), transparent 58%), rgba(4,12,19,.5)", clipPath: "polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 0 100%)" }}
    >
      <div className="cov-fig__gauge" style={{ position: "relative", width: 82, height: 82 }}>
        <svg viewBox="0 0 84 84" aria-hidden="true" style={{ display: "block", width: "100%", height: "100%" }}>
          <circle cx="42" cy="42" r={radius} fill="none" stroke="rgba(255,255,255,.09)" strokeWidth="6" />
          <circle cx="42" cy="42" r={radius} fill="none" strokeWidth="6" strokeLinecap="round" strokeDasharray={`${(circumference * ratio).toFixed(2)} ${circumference.toFixed(2)}`} transform="rotate(-90 42 42)" style={{ stroke: "var(--act)", filter: "drop-shadow(0 0 5px color-mix(in srgb, var(--act) 55%, transparent))" }} />
          {Array.from({ length: 24 }, (_, index) => {
            const angle = (index / 24) * Math.PI * 2;
            return (
              <line key={index} x1={42 + Math.cos(angle) * 38} y1={42 + Math.sin(angle) * 38} x2={42 + Math.cos(angle) * 40.5} y2={42 + Math.sin(angle) * 40.5} style={{ stroke: "var(--line-2)" }} strokeWidth="1" />
            );
          })}
        </svg>
        <span style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2 }}>
          <b style={{ fontFamily: DATA, fontWeight: 600, fontSize: 21, lineHeight: 1, letterSpacing: "-.02em", color: "var(--text-1)" }}>{Math.round(ratio * 100)}%</b>
          <em style={{ fontStyle: "normal", fontFamily: MONO, fontSize: 6.5, letterSpacing: ".14em", textTransform: "uppercase", color: "var(--text-3)" }}>coverage</em>
        </span>
      </div>
      <div style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: 3 }}>
        <span style={{ fontFamily: MONO, fontSize: 8, letterSpacing: ".18em", textTransform: "uppercase", color: "var(--act)" }}>Coverage telemetry</span>
        <b style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 17, lineHeight: 1.15, letterSpacing: "-.015em", color: "var(--text-1)" }}>{covered} / {total} account-primitive cells</b>
        <em style={{ fontStyle: "normal", fontFamily: MONO, fontSize: 8, letterSpacing: ".08em", textTransform: "uppercase", color: "var(--text-3)" }}>{rows.length} primitives · {accounts} account contacts</em>
      </div>
      <div className="cov-fig__bars" style={{ display: "flex", alignItems: "flex-end", gap: 3, height: 56, padding: "4px 2px 2px", borderBottom: "1px solid var(--line-2)" }}>
        {rows.map((row, index) => (
          <button
            key={row.id}
            type="button"
            aria-label={`${row.name}: ${row.edges} edges across ${row.accounts} accounts`}
            title={`${row.name} — ${row.edges} edges / ${row.accounts} accounts`}
            onClick={() => onPick?.(row.id)}
            style={{ flex: "1 1 0", minWidth: 2, height: "100%", display: "flex", alignItems: "flex-end", padding: 0, background: "none" }}
          >
            <span
              style={{
                display: "block",
                width: "100%",
                height: `${Math.max(10, (row.edges / max) * 100)}%`,
                borderRadius: "1px 1px 0 0",
                background: "linear-gradient(180deg, var(--act), color-mix(in srgb, var(--act-2) 86%, transparent))",
                transformOrigin: "bottom",
                animation: `cov-bar .7s var(--ease-out) ${index * 34}ms both`,
              }}
            />
          </button>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ recorded signal */

export function SignalFigure({ seed, verb, format }: { seed: string; verb?: string; format?: string }) {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const bars = Array.from({ length: 64 }, (_, index) => {
    const base = Math.sin(index * 0.46 + (hash % 17)) * 0.5 + 0.5;
    const ripple = Math.sin(index * 1.7 + (hash % 7) * 0.8) * 0.22;
    const envelope = 0.35 + 0.65 * Math.sin((index / 63) * Math.PI);
    return {
      value: Math.max(0.12, Math.min(1, (base + ripple) * envelope + 0.14)),
      delay: (index % 16) * 55,
    };
  });
  return (
    <div
      role="img"
      aria-label={`Recorded output envelope for the ${verb ?? "run"} ${format ?? "text"} invocation.`}
      style={{ margin: "10px 0 8px", padding: "8px 10px 6px", border: "1px solid var(--line)", background: "linear-gradient(180deg, rgba(8,24,36,.72), rgba(4,12,19,.5))", clipPath: "polygon(0 0, calc(100% - 9px) 0, 100% 9px, 100% 100%, 0 100%)" }}
    >
      <div aria-hidden="true" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 4, fontFamily: MONO, fontSize: 8, letterSpacing: ".14em", textTransform: "uppercase", color: "var(--text-3)" }}>
        <span style={{ color: "var(--act)" }}>Output envelope</span>
        <em style={{ fontStyle: "normal" }}>{verb ?? "run"} / {format ?? "text"} · recorded</em>
      </div>
      <svg viewBox="0 0 192 34" preserveAspectRatio="none" aria-hidden="true" style={{ display: "block", width: "100%", height: 34 }}>
        <line x1="0" y1="33" x2="192" y2="33" style={{ stroke: "var(--line-2)" }} strokeWidth="1" vectorEffect="non-scaling-stroke" />
        {bars.map((bar, index) => (
          <rect
            key={index}
            x={index * 3 + 0.5}
            y={33 - bar.value * 29}
            width="1.8"
            height={bar.value * 29}
            style={{ fill: "var(--act)", animation: `sig-pulse 2.6s ease-in-out ${bar.delay}ms infinite alternate` }}
          />
        ))}
      </svg>
    </div>
  );
}
