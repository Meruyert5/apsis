import { Fragment } from "react";
import { engineLabel, fleet, generatedLabel, snapshot } from "../model";
import type { ViewId } from "../model";
import { FigurePanel, Icon, Panel, RunTicket } from "../ui";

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
      <section className="act act--overview" aria-labelledby="overview-title">
        <div className="act-stage">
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
            <RunTicket
              label="Fleet ticket"
              code="APS-001"
              stamp="Verified"
              note="No writes / no execution errors"
              rows={[
                { k: "Accounts", v: String(snapshot.accounts) },
                { k: "Identities", v: snapshot.identities.toLocaleString("en-US") },
                { k: "Routes", v: String(snapshot.routes) },
                { k: "Edges cut", v: String(snapshot.cut) },
                { k: "Events", v: snapshot.events.toLocaleString("en-US") },
                { k: "Writes", v: String(snapshot.writes) },
              ]}
            />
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
                  <em>✦</em>
                </Fragment>
              ))}
            </span>
          ))}
        </div>
      </div>

      <div className="paper-zone">
        <section className="chapter" aria-labelledby="fleet-ledger-title">
          <header className="chapter-head">
            <span className="chapter-num" aria-hidden="true">01</span>
            <div className="chapter-copy">
              <p className="chapter-kicker"><i aria-hidden="true" />Fleet record / {snapshot.accounts} accounts</p>
              <h2 id="fleet-ledger-title">Every account, <em>one cell.</em></h2>
              <p className="chapter-lede">
                Each cell is one synthetic account; colour reads the scenario severity. Select a
                cell to open its route in the path map, then close it with the minimum cut.
              </p>
            </div>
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
    </div>
  );
}
