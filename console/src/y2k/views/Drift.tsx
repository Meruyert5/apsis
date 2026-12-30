import { useMemo, useState } from "react";
import type { CSSProperties } from "react";
import { driftFor, fleet, type ViewId } from "../model";
import { Count, FigurePanel, Icon, Panel } from "../ui";
import { DriftFigure } from "../figures";

const BEFORE = "ci-cd";
const AFTER = "ci-cd-after";

export function Drift({
  motion,
  navigate,
  setAccount,
}: {
  motion: boolean;
  navigate: (view: ViewId) => void;
  setAccount: (key: string) => void;
}) {
  const [beforeKey, setBeforeKey] = useState(BEFORE);
  const [afterKey, setAfterKey] = useState(AFTER);
  const summary = useMemo(() => driftFor(beforeKey, afterKey), [beforeKey, afterKey]);
  const statusLabel = summary.status === "worsened" ? "Worsened" : summary.status === "improved" ? "Improved" : "Steady";
  const canOpen = summary.afterRoutes > 0;

  return (
    <div className="act-view act-view--drift">
      <section className="act act--drift act--strip" aria-labelledby="drift-title">
        <div className="act-stage">
          <ul className="act-notes" aria-hidden="true">
            <li><b>{summary.beforeRoutes} → {summary.afterRoutes}</b><span>routes to admin</span></li>
            <li><b>+{summary.newRoutes.length}</b><span>new routes</span></li>
            <li><b>+{summary.added.length}</b><span>added edges</span></li>
            <li><b>-{summary.removed.length}</b><span>removed edges</span></li>
          </ul>
          <FigurePanel
            variant="drift"
            index="FIG. 05"
            title="Drift pair"
            meta={`${summary.beforeTitle} → ${summary.afterTitle}`}
            tags={[`+${summary.added.length} edges`, `-${summary.removed.length} edges`, `${summary.newRoutes.length} new routes`]}
            note="Auto: the scan reads both planets / the seam carries changes"
            foot={`${summary.beforeRoutes} → ${summary.afterRoutes} routes`}
            motion={motion}
            count={summary.added.length}
            focus={summary.removed.length}
          />
          <div className="act-copy act-copy--statement">
            <p className="act-kicker"><span>Act 05</span> Snapshot comparison</p>
            <h1 id="drift-title" className="hero-mix">
              <span className="hero-mix__line"><span className="mix-serif">See what changed.</span></span>
              <span className="hero-mix__line hero-mix__line--caps">then <b>close it.</b></span>
            </h1>
            <p className="lede">
              A route-aware diff of two snapshots. New escalation edges and new walks are called
              out; a closed route is proof the cut worked. This is the same comparator as
              <code> apsis diff</code>.
            </p>
            <div className="actions">
              <button
                type="button"
                className="btn primary"
                disabled={!canOpen}
                onClick={() => {
                  setAccount(afterKey);
                  navigate("path");
                }}
              >
                <Icon name="path" />Open the after route
              </button>
              <button type="button" className="btn" onClick={() => navigate("survey")}>
                <Icon name="survey" />Fleet ledger
              </button>
            </div>
          </div>

          <aside className="hero-brief drift-brief" aria-label="Drift summary">
            <header className="hero-brief__head">
              <span>Diff brief</span>
              <em data-status={summary.status}>{statusLabel}</em>
            </header>
            <div className="hero-brief__pair">
              <div>
                <span>Before</span>
                <b>{String(summary.beforeRoutes).padStart(2, "0")}</b>
                <small>routes to admin</small>
              </div>
              <span className="hero-brief__arrow" aria-hidden="true"><Icon name="arrow" size={18} /></span>
              <div>
                <span>After</span>
                <b>{String(summary.afterRoutes).padStart(2, "0")}</b>
                <small>routes to admin</small>
              </div>
            </div>
            <dl className="hero-brief__facts">
              <div><dt>New routes</dt><dd>+{summary.newRoutes.length}</dd></div>
              <div><dt>Added edges</dt><dd>+{summary.added.length}</dd></div>
              <div><dt>Removed edges</dt><dd>-{summary.removed.length}</dd></div>
              <div><dt>Closed routes</dt><dd>-{summary.lostRoutes.length}</dd></div>
            </dl>
            <p className="hero-brief__note">
              {summary.added.length
                ? `New edge: ${summary.added.map((edge) => edge.name).join(", ")}.`
                : "No escalation edge changed."}{" "}
              {summary.status === "worsened"
                ? "The after snapshot adds reachable privilege."
                : "No new reachable privilege in the after snapshot."}
            </p>
          </aside>

          <section className="kpi-grid four" aria-label="Drift figures">
            {[
            { label: "New routes", value: summary.newRoutes.length, foot: "after only", tone: "blue" },
            { label: "New edges", value: summary.added.length, foot: "escalation", tone: "" },
            { label: "Closed routes", value: summary.lostRoutes.length, foot: "before only", tone: "accent" },
            { label: "Status", value: statusLabel, foot: `${summary.beforeRoutes} → ${summary.afterRoutes}`, tone: "ink", text: true },
          ].map((item, index) => (
            <article
              key={item.label}
              className={`kpi ${item.tone}`.trim()}
              style={{ "--i": index } as CSSProperties}
            >
              <span className="kpi-label">{item.label}</span>
              <b className={`kpi-value ${item.text ? "is-text" : ""}`.trim()}>
                {item.text ? item.value : <Count value={item.value as number} motion={motion} />}
              </b>
              <span className="kpi-foot">{item.foot}</span>
            </article>
          ))}
          </section>
        </div>
      </section>

      <div className="paper-zone">
      <div className="view-body">
      <div className="drift-layout">
        <section className="drift-stage">
          <div className="drift-selects">
            <label className="field-label" htmlFor="drift-before">Before</label>
            <div className="select-wrap">
              <select id="drift-before" value={beforeKey} onChange={(event) => setBeforeKey(event.target.value)}>
                <option value={BEFORE}>CI/CD before the PR</option>
                <option value={AFTER}>CI/CD after the PR</option>
              </select>
              <Icon name="chevron" size={13} />
            </div>
            <label className="field-label" htmlFor="drift-after">After</label>
            <div className="select-wrap">
              <select id="drift-after" value={afterKey} onChange={(event) => setAfterKey(event.target.value)}>
                <option value={BEFORE}>CI/CD before the PR</option>
                <option value={AFTER}>CI/CD after the PR</option>
              </select>
              <Icon name="chevron" size={13} />
            </div>
          </div>

          <Panel title="Snapshot comparison" meta={`${summary.beforeTitle} to ${summary.afterTitle}`} className="drift-figure-panel">
            <DriftFigure
              before={summary.beforeRoutes}
              after={summary.afterRoutes}
              added={summary.added.length}
              removed={summary.removed.length}
              status={statusLabel.toLowerCase()}
            />
          </Panel>

          <Panel title="Edge changes" meta={`${summary.added.length} added / ${summary.removed.length} removed`}>
            <div className="diff-list">
              {summary.added.map((edge) => (
                <div key={`a-${edge.id}`} className="diff-row is-added">
                  <span className="diff-tag">+</span>
                  <b>{edge.technique}</b>
                  <em>{edge.name}</em>
                  <span>{edge.severity}</span>
                </div>
              ))}
              {summary.removed.map((edge) => (
                <div key={`r-${edge.id}`} className="diff-row is-removed">
                  <span className="diff-tag">-</span>
                  <b>{edge.technique}</b>
                  <em>{edge.name}</em>
                  <span>{edge.severity}</span>
                </div>
              ))}
              {summary.added.length + summary.removed.length === 0 ? (
                <p className="empty-note">No edge changed between these snapshots.</p>
              ) : null}
            </div>
          </Panel>
        </section>

        <aside className="drift-side">
          <Panel title="New routes" meta={`${summary.newRoutes.length} after only`} glow={summary.newRoutes.length > 0}>
            <div className="diff-list">
              {summary.newRoutes.map((route, index) => (
                <button
                  key={`${route.source}-${index}`}
                  type="button"
                  className="diff-route"
                  onClick={() => {
                    setAccount(afterKey);
                    navigate("path");
                  }}
                >
                  <span className="diff-tag">+</span>
                  <span className="diff-route-copy">
                    <b>{route.sourceLabel}</b>
                    <em>{route.hops} hops / {route.labels.at(-1)}</em>
                    <span>{route.labels.join(" → ")}</span>
                  </span>
                  <Icon name="arrow" size={14} />
                </button>
              ))}
              {summary.newRoutes.length === 0 ? (
                <p className="empty-note">No new route in the after snapshot.</p>
              ) : null}
            </div>
          </Panel>

          <Panel title="Closed routes" meta={`${summary.lostRoutes.length} before only`} glow={summary.lostRoutes.length > 0}>
            <div className="diff-list">
              {summary.lostRoutes.map((route, index) => (
                <div key={`${route.source}-lost-${index}`} className="diff-route is-closed">
                  <span className="diff-tag">-</span>
                  <span className="diff-route-copy">
                    <b>{route.sourceLabel}</b>
                    <em>{route.hops} hops / {route.labels.at(-1)}</em>
                    <span>{route.labels.join(" → ")}</span>
                  </span>
                </div>
              ))}
              {summary.lostRoutes.length === 0 ? (
                <p className="empty-note">No route closed between these snapshots.</p>
              ) : null}
            </div>
          </Panel>

          <Panel title="Comparison detail" meta="route-aware">
            <div className="route-meta">
              <div><span>Before</span><b>{summary.beforeTitle}</b></div>
              <div><span>After</span><b>{summary.afterTitle}</b></div>
              <div><span>Routes</span><b>{summary.beforeRoutes} → {summary.afterRoutes}</b></div>
              <div><span>Status</span><b>{statusLabel}</b></div>
            </div>
            <p className="detail-note">
              The comparator keys edges by source, target and technique, then re-derives every
              walk. A removed edge that closes no route is still reported, because it may be
              load-bearing for a longer path.
            </p>
          </Panel>
        </aside>
      </div>
      </div>
    </div>
    </div>
  );
}
