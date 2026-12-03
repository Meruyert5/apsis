import { useEffect, useMemo, useRef, useState } from "react";
import { accountShort, byKey } from "../../lib/data";
import { reportPack } from "../../lib/reports";
import type { ReportCitation, ReportSection } from "../../lib/types";
import { fleet } from "../model";
import { Icon } from "../ui";

const TRIAGE_KEY = "apsis-report-triage";
const SAVED_KEY = "apsis-investigations";

type Triage = "open" | "triaged" | "accepted" | "fixed";
type Tab = "argument" | "evidence" | "timeline" | "simulate" | "notes";

interface SavedView {
  id: string;
  report: string;
  triage: Triage;
  note: string;
  saved: string;
}

function readHashReport(): string {
  const raw = window.location.hash.split("?")[1] ?? "";
  return new URLSearchParams(raw).get("report") ?? reportPack.reports[0]?.id ?? "";
}

function download(name: string, content: string, type = "text/plain;charset=utf-8") {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function loadTriage(): Record<string, { triage: Triage; note: string }> {
  try {
    return JSON.parse(window.localStorage.getItem(TRIAGE_KEY) ?? "{}");
  } catch {
    return {};
  }
}

function loadSaved(): SavedView[] {
  try {
    return JSON.parse(window.localStorage.getItem(SAVED_KEY) ?? "[]");
  } catch {
    return [];
  }
}

function SectionBlock({ section }: { section: ReportSection }) {
  return (
    <section className="case-section">
      <h3>{section.heading}</h3>
      {(section.body ?? []).map((paragraph) => <p key={paragraph.slice(0, 48)}>{paragraph}</p>)}
      {section.table ? (
        <div className="case-table-wrap">
          <table className="case-table">
            <thead><tr>{section.table.headers.map((header) => <th key={header}>{header}</th>)}</tr></thead>
            <tbody>
              {section.table.rows.map((row, rowIndex) => (
                <tr key={`${row.join("|")}-${rowIndex}`}>
                  {row.map((cell, cellIndex) => <td key={`${cell}-${cellIndex}`}>{cell}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  );
}

function CaseFigure({
  labels,
  cut,
  active,
  onPick,
}: {
  labels: string[];
  cut: boolean;
  active: number;
  onPick: (index: number) => void;
}) {
  const nodes = labels.slice(0, 4).map((label, index) => ({
    label,
    x: 90 + index * (580 / Math.max(1, Math.min(4, labels.length) - 1)),
    y: index % 2 === 0 ? 72 : 44,
  }));
  if (!nodes.length) return null;
  return (
    <svg className={`case-figure ${cut ? "is-cut" : ""}`} viewBox="0 0 760 130" role="img" aria-label={`Route: ${labels.join(" to ")}`}>
      <defs>
        <linearGradient id="case-route" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="var(--accent)" stopOpacity=".25" />
          <stop offset=".55" stopColor="var(--accent)" stopOpacity=".9" />
          <stop offset="1" stopColor="var(--ink)" stopOpacity=".5" />
        </linearGradient>
      </defs>
      <path className="case-route" d={`M${nodes[0].x} ${nodes[0].y} ${nodes.slice(1).map((node) => `L${node.x} ${node.y}`).join(" ")}`} />
      {nodes.map((node, index) => (
        <g
          key={`${node.label}-${index}`}
          className={`case-node ${index === active ? "is-active" : ""}`.trim()}
          role="button"
          tabIndex={0}
          onClick={() => onPick(index)}
          onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") onPick(index); }}
        >
          <circle className="case-node-halo" cx={node.x} cy={node.y} r={24} />
          <circle cx={node.x} cy={node.y} r={index === active ? 11 : 8} />
          <text x={node.x} y={node.y + 34} textAnchor="middle">{node.label.length > 23 ? `${node.label.slice(0, 21)}…` : node.label}</text>
          <text className="case-node-index" x={node.x} y={node.y - 18} textAnchor="middle">0{index + 1}</text>
        </g>
      ))}
      {cut ? <path className="case-cut" d={`M${nodes[nodes.length - 1].x - 16} ${nodes[nodes.length - 1].y - 16} L${nodes[nodes.length - 1].x + 16} ${nodes[nodes.length - 1].y + 16}`} /> : null}
    </svg>
  );
}

export function CaseDrawer({
  open,
  onClose,
  account,
  setAccount,
}: {
  open: boolean;
  onClose: () => void;
  account: string;
  setAccount: (key: string) => void;
}) {
  const [reportId, setReportId] = useState(readHashReport);
  const [tab, setTab] = useState<Tab>("argument");
  const [triageMap, setTriageMap] = useState(loadTriage);
  const [saved, setSaved] = useState<SavedView[]>(loadSaved);
  const [timelineIndex, setTimelineIndex] = useState(0);
  const [timelineAccount, setTimelineAccount] = useState("all");
  const [timelineAction, setTimelineAction] = useState("all");
  const [timelineObservedOnly, setTimelineObservedOnly] = useState(false);
  const [removed, setRemoved] = useState<Set<string>>(() => new Set());
  const [removedActions, setRemovedActions] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<{ title: string; subtitle: string; facts: Array<{ label: string; value: string }>; note: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [figureHop, setFigureHop] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);

  const bundle = byKey.get(account.startsWith("acct-") ? account : "acct-01") ?? byKey.get("acct-01");
  const report = reportPack.reports.find((item) => item.id === reportId) ?? reportPack.reports[0];
  const state = triageMap[report.id] ?? { triage: "open" as Triage, note: "" };
  const routes = bundle ? Object.values(bundle.paths).flat() : [];
  const cutEdges = bundle?.sever.edgeCut.edges ?? [];
  const figureRoute = bundle ? Object.values(bundle.paths)[0]?.[0] : null;
  const figureLabels = figureRoute?.labels ?? [];
  const fresh = new Date(reportPack.generated) >= new Date(reportPack.fleetGenerated);
  const displayTitle = report.id === "account-deep-dive" ? `${accountShort(account)} — account deep dive` : report.title;

  useEffect(() => { window.localStorage.setItem(TRIAGE_KEY, JSON.stringify(triageMap)); }, [triageMap]);
  useEffect(() => { window.localStorage.setItem(SAVED_KEY, JSON.stringify(saved)); }, [saved]);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const blockedEdges = useMemo(() => {
    const blocked = new Set(removed);
    if (bundle) {
      for (const edge of bundle.edges) {
        if (edge.actions.some((action) => removedActions.has(action))) blocked.add(edge.id);
      }
    }
    return blocked;
  }, [bundle, removed, removedActions]);

  const remaining = routes.filter((route) => !route.edges.some((edge) => blockedEdges.has(edge))).length;
  const timeline = useMemo(
    () => reportPack.timeline.filter((event) =>
      (timelineAccount === "all" || event.account === timelineAccount) &&
      (timelineAction === "all" || event.action === timelineAction) &&
      (!timelineObservedOnly || event.observed)
    ),
    [timelineAccount, timelineAction, timelineObservedOnly],
  );
  const timelineAccounts = [...new Set(reportPack.timeline.map((event) => event.account))].sort();
  const timelineActions = [...new Set(reportPack.timeline.map((event) => event.action))].sort();
  const event = timeline[timelineIndex] ?? timeline[0];

  const argumentSections = report.sections.filter((section) =>
    !["Evidence table", "ATT&CK", "Remediation", "Verification"].includes(section.heading)
  );
  const evidenceSections = report.sections.filter((section) => ["Evidence table", "ATT&CK"].includes(section.heading));
  const simulationSections = report.sections.filter((section) => ["Remediation", "Verification"].includes(section.heading));
  const attack = report.sections.find((section) => section.heading === "ATT&CK");

  const selectReport = (id: string) => {
    setReportId(id);
    setTab("argument");
    setTimelineIndex(0);
    const activeView = window.location.hash.split("?")[0].replace("#/", "") || "overview";
    window.history.replaceState(null, "", `#/${activeView}?case=1&report=${id}`);
  };

  const setTriage = (triage: Triage) => setTriageMap((current) => ({ ...current, [report.id]: { ...state, triage } }));
  const setNote = (note: string) => setTriageMap((current) => ({ ...current, [report.id]: { ...state, note } }));

  const saveView = () => {
    setSaved((current) => [{ id: `${report.id}-${Date.now()}`, report: report.id, triage: state.triage, note: state.note, saved: new Date().toISOString() }, ...current].slice(0, 8));
  };

  const loadView = (entry: SavedView) => {
    setReportId(entry.report);
    setTriageMap((current) => ({ ...current, [entry.report]: { triage: entry.triage, note: entry.note } }));
  };

  const citation = (item: ReportCitation) => {
    const edge = bundle?.edges.find((candidate) => candidate.id === item.edge);
    setSelected({
      title: `${item.edge} / ${edge?.technique ?? item.technique}`,
      subtitle: `${edge?.source ?? item.source} → ${edge?.target ?? item.target}`,
      facts: [
        { label: "Account", value: bundle?.scenario.accountId ?? item.account },
        { label: "Technique", value: edge?.technique ?? item.technique },
        { label: "Observed", value: edge?.observed ? "CloudTrail" : "theoretical" },
        { label: "Conditional", value: edge?.conditional ? "yes" : "no" },
      ],
      note: edge?.evidence ?? item.evidence,
    });
    setTab("evidence");
  };

  const pickFigure = (index: number) => {
    setFigureHop(index);
    setTab("evidence");
    const edge = bundle?.edges.find((item) => item.id === figureRoute?.edges[index]);
    if (edge) {
      setSelected({
        title: `${edge.id} / ${edge.technique}`,
        subtitle: `${figureLabels[index]} → ${figureLabels[index + 1] ?? "Administrator"}`,
        facts: [
          { label: "Account", value: bundle?.scenario.accountId ?? account },
          { label: "Technique", value: edge.technique },
          { label: "Observed", value: edge.observed ? "CloudTrail" : "theoretical" },
          { label: "Conditional", value: edge.conditional ? "yes" : "no" },
        ],
        note: edge.evidence,
      });
    }
  };

  const casePack = () => {
    download(`apsis-case-${report.id}.json`, JSON.stringify({
      generated: new Date().toISOString(),
      fixture: reportPack.fixture,
      report,
      triage: state,
      account: bundle ? { key: account, scenario: bundle.scenario, stats: bundle.stats, routes: bundle.paths, cut: bundle.sever.edgeCut, evidence: bundle.edges.filter((edge) => edge.observed) } : null,
      citations: report.citations,
    }, null, 2), "application/json");
  };

  const importCase = async (file: File) => {
    try {
      const payload = JSON.parse(await file.text());
      const nextReport = payload.report?.id ?? payload.reportId;
      if (nextReport && reportPack.reports.some((item) => item.id === nextReport)) setReportId(nextReport);
      if (payload.triage) {
        const key = nextReport ?? report.id;
        setTriageMap((current) => ({ ...current, [key]: { triage: payload.triage.triage ?? "open", note: payload.triage.note ?? "" } }));
      }
      if (payload.account?.key) setAccount(payload.account.key);
    } catch {
      /* invalid case pack */
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${window.location.pathname}#/overview?case=1&report=${report.id}&account=${account}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  if (!open) return null;

  return (
    <div className="case-layer is-open" role="presentation">
      <section className="case-sheet" role="dialog" aria-modal="true" aria-label="Case file and reports">
        <header className="case-head">
          <div className="case-head-copy">
            <span className="case-kicker">Case file / Analyst report</span>
            <b>{fresh ? "Fresh" : "Stale"} · {reportPack.totals.reports} reports · {reportPack.totals.citations} cited edges</b>
            <em>{reportPack.fixture.sourceHash} · generated {reportPack.generated.slice(0, 10)}</em>
          </div>
          <div className="case-head-actions">
            <label className="case-select">
              <span>Account</span>
              <select value={account.startsWith("acct-") ? account : "acct-01"} onChange={(event) => setAccount(event.target.value)}>
                {fleet.map((row) => <option key={row.key} value={row.key}>{row.short}</option>)}
              </select>
            </label>
            <button type="button" className="btn" onClick={() => download(`apsis-${report.id}.md`, report.markdown ?? "")}><Icon name="download" size={14} />Markdown</button>
            <button type="button" className="btn primary" onClick={casePack}><Icon name="download" size={14} />Case pack</button>
            <button type="button" className="btn" onClick={copyLink}><Icon name="link" size={14} />{copied ? "Copied" : "Link"}</button>
            <button type="button" className="case-close" onClick={onClose} aria-label="Close case file"><Icon name="close" size={18} /></button>
          </div>
        </header>

        <nav className="case-report-tabs" aria-label="Reports">
          {reportPack.reports.map((item, index) => (
            <button key={item.id} type="button" className={item.id === report.id ? "is-active" : undefined} onClick={() => selectReport(item.id)}>
              <span>0{index + 1}</span>{item.title}
            </button>
          ))}
        </nav>

        <main className="case-main">
          <CaseFigure labels={figureLabels} cut={remaining === 0} active={figureHop} onPick={pickFigure} />

          <header className="case-title">
            <span className="case-kicker">{report.kicker}</span>
            <h2>{displayTitle}</h2>
            <p className="case-confidence"><b>Confidence.</b> {report.confidence}</p>
            <p className="case-question"><b>Question.</b> {report.question}</p>
            <p className="case-verdict"><b>Verdict.</b> {report.verdict}</p>
            <p className="case-summary">{report.summary}</p>
          </header>

          <section className="case-facts">
            {report.facts.map((fact) => <div key={fact.label}><span>{fact.label}</span><b>{fact.label === "Account" && bundle ? bundle.scenario.accountId : fact.label === "Region" && bundle ? bundle.scenario.region : fact.value}</b></div>)}
          </section>

          <nav className="case-tabs" role="tablist" aria-label="Case sections">
            {(["argument", "evidence", "timeline", "simulate", "notes"] as Tab[]).map((item) => (
              <button key={item} type="button" role="tab" aria-selected={tab === item} className={tab === item ? "is-active" : undefined} onClick={() => setTab(item)}>{item}</button>
            ))}
          </nav>

          <div className="case-panel" key={`${report.id}-${tab}`}>
            {tab === "argument" ? (
              <div className="case-argument">
                {argumentSections.map((section) => <SectionBlock key={section.heading} section={section} />)}
              </div>
            ) : null}

            {tab === "evidence" ? (
              <>
                {selected ? (
                  <aside className="case-selected">
                    <span className="case-label">Selected evidence</span>
                    <b>{selected.title}</b>
                    <em>{selected.subtitle}</em>
                    <dl>{selected.facts.map((fact) => <div key={fact.label}><dt>{fact.label}</dt><dd>{fact.value}</dd></div>)}</dl>
                    <p>{selected.note}</p>
                  </aside>
                ) : null}
                {evidenceSections.map((section) => <SectionBlock key={section.heading} section={section} />)}
                <section className="case-section">
                  <h3>Citations</h3>
                  <div className="case-citations">
                    {report.citations.map((item) => (
                      <button key={`${item.account}-${item.edge}`} type="button" onClick={() => citation(item)}>
                        <code>{item.edge}</code><b>{item.technique}</b><span>{item.source} → {item.target}</span>
                      </button>
                    ))}
                  </div>
                </section>
              </>
            ) : null}

            {tab === "timeline" ? (
              <section className="case-section">
                <h3>CloudTrail review sample</h3>
                <p>The sample spans four accounts. It is a review sample, not the full 500,000-event stream.</p>
                <div className="case-timeline-filters">
                  <label><span>Account</span><select value={timelineAccount} onChange={(event) => { setTimelineAccount(event.target.value); setTimelineIndex(0); }}><option value="all">All sampled</option>{timelineAccounts.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
                  <label><span>Action</span><select value={timelineAction} onChange={(event) => { setTimelineAction(event.target.value); setTimelineIndex(0); }}><option value="all">All actions</option>{timelineActions.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
                  <label className="case-toggle"><input type="checkbox" checked={timelineObservedOnly} onChange={(event) => { setTimelineObservedOnly(event.target.checked); setTimelineIndex(0); }} /><span>Observed only</span></label>
                </div>
                <input type="range" min={0} max={Math.max(0, timeline.length - 1)} value={Math.min(timelineIndex, Math.max(0, timeline.length - 1))} onChange={(event) => setTimelineIndex(Number(event.target.value))} aria-label="Timeline position" />
                {event ? (
                  <div className="case-event">
                    <div><span>{event.account} · {event.time.replace("T", " ").replace("Z", " UTC")}</span><b>{event.action}</b></div>
                    <div><span>Actor</span><b>{event.actor}</b></div>
                    <div><span>Target</span><b>{event.target || "—"}</b></div>
                    <span className={`chip ${event.observed ? "is-active" : ""}`.trim()}>{event.observed ? "observed" : "noise"}</span>
                  </div>
                ) : <p>No event matches this filter.</p>}
                <div className="case-timeline-foot">
                  <button type="button" className="btn small" onClick={() => setTimelineIndex((value) => Math.max(0, value - 1))}>Previous</button>
                  <span>{timeline.length ? String(Math.min(timelineIndex + 1, timeline.length)).padStart(3, "0") : "000"} / {timeline.length}</span>
                  <button type="button" className="btn small" onClick={() => setTimelineIndex((value) => Math.min(Math.max(0, timeline.length - 1), value + 1))}>Next</button>
                </div>
              </section>
            ) : null}

            {tab === "simulate" ? (
              <>
                <section className="case-section">
                  <h3>Cut simulator</h3>
                  <p>Remove cut edges or revoke permissions and recount the routes in this account.</p>
                  <div className="case-cut-grid">
                    {cutEdges.map((id) => {
                      const edge = bundle?.edges.find((item) => item.id === id);
                      const active = removed.has(id);
                      return (
                        <label key={id} className={active ? "is-cut" : undefined}>
                          <input type="checkbox" checked={active} onChange={() => setRemoved((current) => { const next = new Set(current); if (next.has(id)) next.delete(id); else next.add(id); return next; })} />
                          <code>{id}</code><span>{edge?.technique}</span><b>{active ? "cut" : "open"}</b>
                        </label>
                      );
                    })}
                  </div>
                  <div className="case-permissions">
                    {bundle?.sever.permissionSteps.map((step) => {
                      const active = removedActions.has(step.action);
                      return (
                        <label key={step.action} className={active ? "is-cut" : undefined}>
                          <input type="checkbox" checked={active} onChange={() => setRemovedActions((current) => { const next = new Set(current); if (next.has(step.action)) next.delete(step.action); else next.add(step.action); return next; })} />
                          <code>{step.action}</code><span>{step.edgesRemoved} edges / {step.routesKilled} routes</span><b>{active ? "revoked" : "granted"}</b>
                        </label>
                      );
                    })}
                  </div>
                  <div className="case-result"><b>{remaining}</b><span>routes remain</span><button type="button" className="btn small" onClick={() => { setRemoved(new Set(cutEdges)); setRemovedActions(new Set()); }}>Apply full cut</button></div>
                </section>
                {simulationSections.map((section) => <SectionBlock key={section.heading} section={section} />)}
              </>
            ) : null}

            {tab === "notes" ? (
              <>
                <section className="case-section">
                  <h3>Triage</h3>
                  <div className="case-note-grid">
                    <label><span>Status</span><select value={state.triage} onChange={(event) => setTriage(event.target.value as Triage)}><option value="open">Open</option><option value="triaged">Triaged</option><option value="accepted">Accepted risk</option><option value="fixed">Fixed</option></select></label>
                  </div>
                  <textarea rows={5} value={state.note} onChange={(event) => setNote(event.target.value)} placeholder="What did you verify? What remains?" aria-label="Analyst note" />
                  <div className="case-note-actions"><button type="button" className="btn" onClick={saveView}>Save investigation</button><span>{saved.length} saved</span></div>
                </section>
                {saved.length ? (
                  <section className="case-section">
                    <h3>Saved investigations</h3>
                    <div className="case-saved">{saved.map((entry) => <button key={entry.id} type="button" onClick={() => loadView(entry)}><b>{entry.report}</b><em>{entry.triage} / {entry.saved.slice(0, 10)}</em></button>)}</div>
                  </section>
                ) : null}
                <section className="case-section">
                  <h3>Run history</h3>
                  <ol className="case-history">
                    {reportPack.history.map((entry) => <li key={`${entry.event}-${entry.at}`}><span>{entry.at?.slice(0, 16).replace("T", " ")}</span><b>{entry.event}</b><em>{entry.detail}</em></li>)}
                  </ol>
                  <a className="case-ci" href="https://github.com/Meruyert5/apsis/actions" target="_blank" rel="noreferrer">CI / GitHub Actions ↗</a>
                </section>
                <section className="case-section">
                  <h3>Limits</h3>
                  <ul className="case-limits">{report.limits.map((limit) => <li key={limit}>{limit}</li>)}</ul>
                </section>
                <section className="case-section">
                  <h3>Case tools</h3>
                  <div className="case-tools">
                    <button type="button" className="btn" onClick={() => fileRef.current?.click()}><Icon name="reports" size={14} />Import case pack</button>
                    <button type="button" className="btn" onClick={() => window.print()}><Icon name="extensions" size={14} />Print</button>
                  </div>
                  <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(event) => { const file = event.target.files?.[0]; if (file) void importCase(file); event.target.value = ""; }} />
                </section>
              </>
            ) : null}
          </div>
        </main>
      </section>
    </div>
  );
}
