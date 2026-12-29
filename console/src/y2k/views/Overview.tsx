import {
  commands,
  engineLabel,
  fleet,
  generatedLabel,
  modules,
  pipeline,
  snapshot,
  techniqueCount,
} from "../model";
import type { ViewId } from "../model";
import type { CSSProperties } from "react";
import { Count, FigurePanel, Icon, Panel } from "../ui";
import type { IconName } from "../ui";

const KPIS = [
  { label: "Accounts", value: snapshot.accounts, foot: "combined fleet", tone: "" },
  { label: "Identities", value: snapshot.identities, foot: "fleet-wide", tone: "", format: (value: number) => Math.round(value).toLocaleString("en-US") },
  { label: "Routes", value: snapshot.routes, foot: "to administrator", tone: "" },
  { label: "Edges cut", value: snapshot.cut, foot: "minimum cut", tone: "blue" },
  { label: "Events", value: snapshot.events, foot: "CloudTrail overlay", tone: "accent", wide: true, format: (value: number) => Math.round(value).toLocaleString("en-US") },
  { label: "Writes", value: snapshot.writes, foot: "read-only", tone: "ink" },
];

const MODULE_VALUE: Record<string, string> = {
  survey: `${snapshot.accounts} accounts`,
  path: `${snapshot.routes} routes`,
  atlas: `${snapshot.identities} identities`,
  drift: "snapshot diff",
  commands: `${commands.length} runs`,
  extensions: `${techniqueCount} primitives`,
  blueprint: "Whole system",
};

const EVENTS = [
  { label: "Snapshot", detail: `${snapshot.identities} identities across ${snapshot.accounts} accounts` },
  { label: "Analysis", detail: `${snapshot.routes} routes; deepest ${String(snapshot.deepest).padStart(2, "0")} hops` },
  { label: "Decision", detail: `${snapshot.cut} edges cut; no routes remain` },
  { label: "Guardrail", detail: "0 writes; read-only preserved" },
  { label: "Handoff", detail: "Penumbra alert + evidence contract ready" },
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
  const maxRoutes = Math.max(...fleet.map((account) => account.routes), 1);
  const cards = modules.filter((module) => module.id !== "overview");

  return (
    <>
      <section className="view-hero overview-hero">
        <div className="hero-copy">
          <p className="eyebrow"><span>01</span> Overview / Fleet</p>
          <h1 className="display" aria-label="Apsis">
            <span className="solid">Apsis</span>
            <span className="outline" aria-hidden="true">Apsis</span>
          </h1>
          <p className="hero-line">Every route reaches its <em>apsis.</em></p>
          <p className="lede">
            A combined fleet of {snapshot.accounts} accounts: {snapshot.identities} identities,
            {" "}{snapshot.routes} routes and {snapshot.cut} cut edges over{" "}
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
          <div className="orbit-scale" aria-hidden="true">
            <span>Periapsis</span>
            <i><b /></i>
            <span>Apoapsis</span>
            <em>the turning point</em>
          </div>
          <div className="meta-line">
            <span><i />Snapshot {generatedLabel}</span>
            <span>{engineLabel}</span>
            <span>0 writes</span>
          </div>
        </div>

        <FigurePanel
          variant="orb"
          index="FIG. 01"
          title="Fleet orrery"
          meta="Smooth planet / seven-body orbit"
          tags={["64 accounts", "1,024 identities", "500,000 events"]}
          note="Auto: seven bodies trace the orbit"
          foot="Read-only"
          motion={motion}
          badge
        />
      </section>

      <section className="kpi-grid" aria-label="Fleet figures">
        {KPIS.map((item, index) => (
          <article key={item.label} className={`kpi ${item.tone} ${item.wide ? "is-wide" : ""}`.trim()} style={{ "--i": index } as CSSProperties}>
            <span className="kpi-label">{item.label}</span>
            <b className="kpi-value"><Count value={item.value} motion={motion} format={item.format} /></b>
            <span className="kpi-foot">{item.foot}</span>
          </article>
        ))}
      </section>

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
          <span><i className="is-critical" />critical</span>
          <span><i className="is-high" />high</span>
          <span><i className="is-medium" />medium</span>
          <span className="is-observed"><i />observed walk</span>
        </div>
      </Panel>
    </>
  );
}
