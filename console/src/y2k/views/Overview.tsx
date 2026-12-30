import { Fragment } from "react";
import { engineLabel, fleet, generatedLabel, snapshot } from "../model";
import type { ViewId } from "../model";
import type { CSSProperties } from "react";
import { Count, FigurePanel, Icon, Panel } from "../ui";

const KPIS = [
  { label: "Accounts", value: snapshot.accounts, foot: "combined fleet", tone: "" },
  { label: "Identities", value: snapshot.identities, foot: "fleet-wide", tone: "", format: (value: number) => Math.round(value).toLocaleString("en-US") },
  { label: "Routes", value: snapshot.routes, foot: "to administrator", tone: "" },
  { label: "Edges cut", value: snapshot.cut, foot: "minimum cut", tone: "blue" },
  { label: "Events", value: snapshot.events, foot: "CloudTrail overlay", tone: "accent", wide: true, format: (value: number) => Math.round(value).toLocaleString("en-US") },
  { label: "Writes", value: snapshot.writes, foot: "read-only", tone: "ink" },
];

const NOTES = [
  { value: snapshot.accounts, label: "accounts" },
  { value: snapshot.identities.toLocaleString("en-US"), label: "identities" },
  { value: snapshot.routes, label: "routes" },
  { value: snapshot.cut, label: "cut edges" },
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

  return (
    <div className="act-view act-view--overview">
      <section className="act act--overview act--strip" aria-labelledby="overview-title">
        <div className="act-stage">
          <ul className="act-notes" aria-hidden="true">
            {NOTES.map((note) => (
              <li key={note.label}>
                <b>{note.value}</b>
                <span>{note.label}</span>
              </li>
            ))}
          </ul>

          <FigurePanel
            variant="orb"
            index="FIG. 01"
            title="Fleet orrery"
            meta="Illuminated world / seven-node orbit"
            tags={["64 accounts", "1,024 identities", "500,000 events"]}
            note="Auto: seven bodies trace the orbit"
            foot="Read-only"
            motion={motion}
          />

          <div className="act-copy act-copy--overview">
            <p className="act-kicker"><span>Act 01</span> Fleet</p>
            <h1 id="overview-title" className="hero-display">
              <span className="hero-display__line">Every route</span>
              <span className="hero-display__line">reaches its <em>apsis.</em></span>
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

          <section className="kpi-grid" aria-label="Fleet figures">
            {KPIS.map((item, index) => (
              <article key={item.label} className={`kpi ${item.tone} ${item.wide ? "is-wide" : ""}`.trim()} style={{ "--i": index } as CSSProperties}>
                <span className="kpi-label">{item.label}</span>
                <b className="kpi-value"><Count value={item.value} motion={motion} format={item.format} /></b>
                <span className="kpi-foot">{item.foot}</span>
              </article>
            ))}
          </section>
        </div>
      </section>

      <div className="act-ticker" aria-hidden="true">
        <div className="act-ticker__track">
          {[0, 1].map((copy) => (
            <span key={copy}>
              {TICKER.map((item, index) => (
                <Fragment key={`${copy}-${index}`}>
                  <b>{item}</b>
                  <em>✦</em>
                </Fragment>
              ))}
            </span>
          ))}
        </div>
      </div>

      <section className="chapter" aria-labelledby="fleet-ledger-title">
        <header className="chapter-head">
          <p className="chapter-kicker">01 / Fleet ledger</p>
          <h2 id="fleet-ledger-title">Every account, <em>one cell.</em></h2>
          <p className="chapter-lede">
            Each cell is one synthetic account; colour reads the scenario severity. Select a cell
            to open its route in the path map, then close it with the minimum cut.
          </p>
        </header>

        <div className="overview-ledger">
          <Panel
            title="Fleet matrix"
            meta={`${snapshot.accounts} accounts / one cell each`}
            actions={<span className="mini-note">select an account</span>}
          >
            <div className="fleet-matrix" role="group" aria-label="Combined fleet accounts">
              {fleet.map((account) => (
                <button
                  key={account.key}
                  type="button"
                  className={`fleet-cell ${account.severity} ${account.key === "acct-01" ? "is-observed" : ""}`.trim()}
                  aria-label={`${account.title}: ${account.routes} routes, ${account.cut} cut edges`}
                  title={`${account.title} — ${account.routes} routes / ${account.identities} identities / ${account.cut} cut`}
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
              <span>Observation 01</span>
              <em>Read-only</em>
            </div>
            <b className="slip-title">Nothing written.<br />Every route closed.</b>
            <p>
              {snapshot.accounts} accounts, {snapshot.identities.toLocaleString("en-US")} identities and{" "}
              {snapshot.routes} routes resolved against {snapshot.events.toLocaleString("en-US")} CloudTrail
              events. Minimum cut: {snapshot.cut} edges. The workbench never writes back.
            </p>
            <span className="slip-meta">{datePart} · {timePart} · 0 writes</span>
            <span className="slip-stamp">Verified</span>
          </aside>
        </div>
      </section>
    </div>
  );
}
