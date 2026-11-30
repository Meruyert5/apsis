import { accountShort, byKey, edgeById, signatureRoute } from "../lib/data";
import type { Route } from "../lib/types";
import { showcase, techniqueRows } from "./model";
import type { ViewId } from "./model";
import { Icon } from "./ui";

export interface EvidenceOverride {
  kind: "account" | "route" | "node" | "cut" | "event" | "contract";
  title: string;
  subtitle?: string;
  facts?: Array<{ label: string; value: string }>;
  route?: string[];
  note?: string;
}

export function EvidenceDock({
  account,
  override,
  navigate,
  onClear,
}: {
  account: string;
  override: EvidenceOverride | null;
  navigate: (view: ViewId) => void;
  onClear: () => void;
}) {
  const bundle = byKey.get(account) ?? showcase;
  const route: Route | null = override ? null : signatureRoute(bundle);
  const cutEdges = override
    ? []
    : bundle.sever.edgeCut.edges
        .map((id) => edgeById(bundle).get(id))
        .filter(Boolean);
  const labelOf = new Map(bundle.nodes.map((node) => [node.id, node.label]));
  const observed = bundle.edges.filter((edge) => edge.observed).length;
  const title = override?.title ?? accountShort(account);
  const subtitle = override?.subtitle ?? "Selected account";
  const facts = override?.facts ?? [
    { label: "Identities", value: String(bundle.stats.identities) },
    { label: "Routes", value: String(bundle.stats.routes) },
    { label: "Cut", value: String(bundle.sever.edgeCut.edges.length) },
    { label: "Observed", value: String(observed) },
  ];

  return (
    <aside className="evidence-dock" aria-label="Evidence">
      <div className="dock-head">
        <div>
          <span className="dock-kicker">Evidence / {override?.kind ?? "account"}</span>
          <b>{title}</b>
          <em>{subtitle}</em>
        </div>
        {override ? (
          <button type="button" className="dock-clear" onClick={onClear} aria-label="Clear evidence selection">
            <Icon name="close" size={14} />
          </button>
        ) : null}
      </div>

      <dl className="dock-facts">
        {facts.map((fact) => (
          <div key={fact.label}>
            <dt>{fact.label}</dt>
            <dd>{fact.value}</dd>
          </div>
        ))}
      </dl>

      {(override?.route ?? route?.labels ?? []).length ? (
        <div className="dock-section">
          <span className="dock-label">Route</span>
          <ol className="dock-route">
            {(override?.route ?? route?.labels ?? []).map((label, index) => (
              <li key={`${label}-${index}`}>
                <i>{String(index + 1).padStart(2, "0")}</i>
                <b>{label}</b>
              </li>
            ))}
          </ol>
        </div>
      ) : null}

      {cutEdges.length ? (
        <div className="dock-section">
          <span className="dock-label">Minimum cut</span>
          <ul className="dock-cuts">
            {cutEdges.slice(0, 4).map((edge) => (
              <li key={edge!.id}>
                <code>{edge!.technique}</code>
                <span>{labelOf.get(edge!.source) ?? edge!.source} → {labelOf.get(edge!.target) ?? "Administrator"}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {override?.note ? <p className="dock-note">{override.note}</p> : null}

      {route?.steps.length ? (
        <div className="dock-section">
          <span className="dock-label">First step evidence</span>
          <p className="dock-note">
            <b>{techniqueRows.find((item) => item.id === route.steps[0].technique)?.name ?? route.steps[0].name}.</b>{" "}
            {route.steps[0].evidence}
          </p>
        </div>
      ) : null}

      <div className="dock-actions">
        <button type="button" className="btn primary" onClick={() => navigate("path")}>
          <Icon name="path" size={14} />Open path
        </button>
        <button type="button" className="btn" onClick={() => navigate("atlas")}>
          <Icon name="atlas" size={14} />Open atlas
        </button>
      </div>
    </aside>
  );
}
