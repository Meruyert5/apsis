import { Fragment, useState } from "react";
import {
  caseStudy,
  engineLabel,
  fleet,
  generatedLabel,
  severityCounts,
  showcaseRoute,
  snapshot,
  techniqueCount,
  techniqueRows,
} from "../model";
import type { ViewId } from "../model";
import { FigurePanel, Icon, Panel } from "../ui";
import { FleetOrbitMap } from "../figures";

const NOTES = [
  { value: String(snapshot.accounts), label: "accounts" },
  { value: snapshot.identities.toLocaleString("en-US"), label: "identities" },
  { value: String(snapshot.routes), label: "routes" },
  { value: String(snapshot.cut), label: "cut edges" },
];

const TICKER = [
  `${snapshot.accounts} accounts`,
  `${snapshot.identities.toLocaleString("en-US")} identities`,
  `${snapshot.routes} routes`,
  `${snapshot.cut} cut edges`,
  `${snapshot.events.toLocaleString("en-US")} CloudTrail events`,
  "0 writes",
  `deepest route ${String(snapshot.deepest).padStart(2, "0")} hops`,
  generatedLabel,
  "read-only",
];

const PRIORITY = fleet.filter((row) => row.severity === "critical").slice(0, 6);
const TOP_PRIMITIVES = techniqueRows.slice(0, 5);
const MAX_EDGES = Math.max(1, ...TOP_PRIMITIVES.map((row) => row.edges));

export function Overview({
  navigate,
  pickAccount,
  motion,
}: {
  navigate: (view: ViewId) => void;
  pickAccount: (key: string) => void;
  motion: boolean;
}) {
  const [datePart, timePart] = generatedLabel.split(" / ");
  const [hovered, setHovered] = useState<string | null>(null);
  const focusRow = hovered ? fleet.find((row) => row.key === hovered) : null;

  return (
    <div className="act-view act-view--overview">
      <section className="act act--overview" aria-labelledby="overview-title">
        <div className="act-stage">
          <ul className="act-notes" aria-hidden="true">
            {NOTES.map((note) => (
              <li key={note.label}>
                <b>{note.value}</b>
                <span>{note.label}</span>
              </li>
            ))}
          </ul>

          <div className="plate-wrap">
            <FigurePanel
              variant="orb"
              index="FIG. 01"
              title="Fleet orrery"
              meta="Smooth planet / seven-node orbit"
              tags={["64 accounts", "1,024 identities", "500,000 events"]}
              note="Auto: seven bodies trace the orbit"
              foot="Read-only"
              motion={motion}
            />
          </div>

          <div className="act-copy act-copy--overview">
            <p className="act-eyebrow"><i aria-hidden="true" />Cloud identity observatory / Fleet orrery</p>
            <h1 id="overview-title" className="hero-mix">
              <span className="hero-mix__line">
                <span className="mix-serif">Every route</span> <em className="mix-italic">reaches</em>
              </span>
              <span className="hero-mix__line hero-mix__line--caps">
                its <b>apsis.</b>
              </span>
            </h1>
            <p className="lede">
              A combined fleet of {snapshot.accounts} accounts: {snapshot.identities} identities,{" "}
              {snapshot.routes} routes and {snapshot.cut} cut edges over{" "}
              {snapshot.events.toLocaleString("en-US")} CloudTrail events. Read-only, no writes.
            </p>
            <div className="actions">
              <button type="button" className="btn primary" onClick={() => navigate("path")}>
                <Icon name="path" />Open path map
              </button>
              <button type="button" className="btn" onClick={() => navigate("survey")}>
                <Icon name="survey" />Run the survey
              </button>
            </div>
            <p className="meta-line">
              <span><i />Snapshot {generatedLabel}</span>
              <span>{engineLabel}</span>
              <span>0 writes</span>
            </p>
          </div>
        </div>
      </section>

      <div className="act-ticker" aria-hidden="true">
        <div className="act-ticker__track">
          {[0, 1].map((copy) => (
            <span key={copy}>
              {TICKER.map((item, index) => (
                <Fragment key={`${copy}-${index}`}>
                  <b>{item}</b>
                  <em>◆</em>
                </Fragment>
              ))}
            </span>
          ))}
        </div>
      </div>

      <div className="paper-zone view-body view-body--overview">
        <section className="chapter" aria-labelledby="fleet-ledger-title">
          <header className="chapter-head">
            <p className="chapter-kicker"><i aria-hidden="true" />Fleet record / {snapshot.accounts} accounts</p>
            <h2 id="fleet-ledger-title">Every account, <em>one cell.</em></h2>
            <p className="chapter-lede">
              Each cell is one synthetic account; colour reads the scenario severity. Select a
              cell to open its route in the path map, then close it with the minimum cut.
            </p>
          </header>

          <Panel
            title="Fleet orbits"
            meta={`${snapshot.accounts} accounts / 4 rings`}
            actions={<span className="mini-note">click a body to trace its route</span>}
            className="overview-orbits"
          >
            <FleetOrbitMap accounts={fleet} onPick={pickAccount} />
          </Panel>

          <div className="overview-ledger">
            <Panel
              title="Account matrix"
              meta={`${snapshot.accounts} accounts / one cell each`}
              actions={
                <span className={`mini-note matrix-readout ${focusRow ? "is-live" : ""}`.trim()} aria-live="polite">
                  {focusRow
                    ? `${focusRow.short} · ${focusRow.routes} routes · ${focusRow.identities} identities · ${focusRow.severity}`
                    : "select an account"}
                </span>
              }
            >
              <div className="fleet-matrix" role="group" aria-label="Combined fleet accounts">
                {fleet.map((account) => (
                  <button
                    key={account.key}
                    type="button"
                    className={`fleet-cell ${account.severity} ${account.key === "acct-01" ? "is-observed" : ""}`.trim()}
                    aria-label={`${account.title}: ${account.routes} routes, ${account.cut} cut edges`}
                    title={`${account.title} — ${account.routes} routes / ${account.identities} identities / ${account.cut} cut`}
                    onMouseEnter={() => setHovered(account.key)}
                    onMouseLeave={() => setHovered((key) => (key === account.key ? null : key))}
                    onFocus={() => setHovered(account.key)}
                    onBlur={() => setHovered((key) => (key === account.key ? null : key))}
                    onClick={() => pickAccount(account.key)}
                  />
                ))}
              </div>
              <div className="fleet-matrix-foot">
                <span><i />critical</span>
                <span><i className="is-high" />high</span>
                <span><i className="is-medium" />medium</span>
                <span className="is-observed"><i />observed walk</span>
              </div>
            </Panel>

            <aside className="obs-slip obs-slip--matrix" aria-label="Observation slip">
              <div className="slip-top">
                <span>Attestation 01</span>
                <em>Read-only</em>
              </div>
              <b className="slip-title">Nothing written.<br />Every route closed.</b>
              <p>
                {snapshot.accounts} accounts, {snapshot.identities.toLocaleString("en-US")} identities and{" "}
                {snapshot.routes} routes resolved against {snapshot.events.toLocaleString("en-US")} CloudTrail
                events. Minimum cut: {snapshot.cut} edges. The workbench never writes back.
              </p>
              <span className="slip-meta">{datePart} · {timePart} · 0 writes</span>
              <div className="slip-spectrum" aria-hidden="true">
                <i style={{ flexGrow: severityCounts.critical, background: "var(--critical)" }} />
                <i style={{ flexGrow: severityCounts.high, background: "var(--high)" }} />
                <i style={{ flexGrow: severityCounts.medium, background: "var(--medium)" }} />
                {severityCounts.low > 0 ? <i style={{ flexGrow: severityCounts.low, background: "var(--low)" }} /> : null}
              </div>
              <div className="slip-spectrum-key" aria-hidden="true">
                <span><i style={{ background: "var(--critical)" }} />{severityCounts.critical} critical</span>
                <span><i style={{ background: "var(--high)" }} />{severityCounts.high} high</span>
                <span><i style={{ background: "var(--medium)" }} />{severityCounts.medium} medium</span>
              </div>
              <span className="slip-stamp">Verified</span>
            </aside>
          </div>

          <div className="overview-intel">
            <Panel
              title="Critical accounts"
              meta={`${severityCounts.critical} critical`}
              actions={<span className="mini-note">open route</span>}
            >
              <div className="intel-list">
                {PRIORITY.map((row, index) => (
                  <button key={row.key} type="button" className="intel-row" onClick={() => pickAccount(row.key)}>
                    <span className="intel-rank">{String(index + 1).padStart(2, "0")}</span>
                    <span className="intel-copy">
                      <b>{row.short}</b>
                      <em>{row.region} · {row.identities} identities</em>
                    </span>
                    <span className="intel-tag">{row.routes} routes</span>
                    <Icon name="arrow" size={13} />
                  </button>
                ))}
              </div>
            </Panel>

            <Panel
              title="Observed route"
              meta={`${showcaseRoute.hops} hops / observed`}
              actions={<span className="mini-note">acct-01</span>}
            >
              <div className="obs-route" aria-label={`Observed walk: ${showcaseRoute.labels.join(" to ")}`}>
                {showcaseRoute.labels.map((label, index) => {
                  const outgoing = showcaseRoute.steps[index];
                  const incoming = index > 0 ? showcaseRoute.steps[index - 1] : null;
                  const hot = Boolean(outgoing?.observed || incoming?.observed);
                  return (
                    <Fragment key={`${label}-${index}`}>
                      {index > 0 ? (
                        <span
                          className={`obs-link ${showcaseRoute.steps[index - 1]?.observed ? "is-observed" : ""}`}
                          aria-hidden="true"
                        >
                          <i />
                        </span>
                      ) : null}
                      <span className={`obs-node ${hot ? "is-hot" : ""}`.trim()}>
                        <em>{String(index + 1).padStart(2, "0")}</em>
                        <b>{label}</b>
                        <small>
                          {incoming?.observed
                            ? "observed arrival"
                            : outgoing?.observed
                              ? "observed next hop"
                              : index === showcaseRoute.labels.length - 1
                                ? "administrator target"
                                : "starting principal"}
                        </small>
                      </span>
                    </Fragment>
                  );
                })}
              </div>
              <div className="obs-route-foot">
                <p><b>Window.</b> {caseStudy.window}</p>
                <button type="button" className="text-link" onClick={() => navigate("path")}>
                  Open path map <Icon name="arrow" size={13} />
                </button>
              </div>
            </Panel>

            <Panel
              title="Top escalation techniques"
              meta={`${techniqueCount} in registry`}
              actions={<span className="mini-note">by edges</span>}
            >
              <div className="intel-bars">
                {TOP_PRIMITIVES.map((technique) => (
                  <button
                    key={technique.id}
                    type="button"
                    className="intel-bar"
                    onClick={() => navigate("extensions")}
                    title={`${technique.name} — ${technique.edges} edges / ${technique.accounts} accounts`}
                  >
                    <span className="intel-bar-top">
                      <b>{technique.name}</b>
                      <em>{technique.mitre}</em>
                    </span>
                    <span className="intel-bar-track">
                      <i style={{ width: `${Math.max(8, (technique.edges / MAX_EDGES) * 100)}%` }} />
                    </span>
                    <span className="intel-bar-val">{technique.edges} edges</span>
                  </button>
                ))}
              </div>
            </Panel>
          </div>
        </section>
      </div>
    </div>
  );
}
