import { useEffect, useMemo, useRef, useState } from "react";
import { accountShort, byKey } from "../../lib/data";
import { reportPack } from "../../lib/reports";
import type { AnalystReport, ReportCitation } from "../../lib/types";
import type { EvidenceOverride } from "../EvidenceDock";
import { fleet, type ViewId } from "../model";
import { Icon, Panel } from "../ui";

const TRIAGE_KEY = "apsis-report-triage";
const SAVED_KEY = "apsis-investigations";

type Triage = "open" | "triaged" | "accepted" | "fixed";
type Template = "analyst" | "reviewer" | "executive" | "regression";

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

function ReportFigure({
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
    x: 70 + index * (620 / Math.max(1, Math.min(4, labels.length) - 1)),
    y: index % 2 === 0 ? 88 : 58,
  }));
  return (
    <svg className={`report-figure ${cut ? "is-cut" : ""}`} viewBox="0 0 760 150" role="img" aria-label={`Route: ${labels.join(" to ")}`}>
      <defs>
        <linearGradient id="report-route" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="var(--accent)" stopOpacity=".35" />
          <stop offset=".55" stopColor="var(--accent)" stopOpacity=".95" />
          <stop offset="1" stopColor="var(--ink)" stopOpacity=".6" />
        </linearGradient>
      </defs>
      <path className="report-figure-rail" d={`M${nodes[0].x} ${nodes[0].y} ${nodes.slice(1).map((node) => `L${node.x} ${node.y}`).join(" ")}`} />
      {nodes.map((node, index) => (
        <g
          key={`${node.label}-${index}`}
          className={`report-figure-node ${index === active ? "is-active" : ""} ${index === nodes.length - 1 && cut ? "is-cut" : ""}`.trim()}
          role="button"
          tabIndex={0}
          onClick={() => onPick(index)}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") onPick(index);
          }}
        >
          <circle cx={node.x} cy={node.y} r={index === active ? 13 : 9} />
          <circle cx={node.x} cy={node.y} r={22} className="report-figure-halo" />
          <text x={node.x} y={node.y + 36} textAnchor="middle">{node.label.length > 24 ? `${node.label.slice(0, 22)}…` : node.label}</text>
          <text x={node.x} y={node.y - 20} textAnchor="middle" className="report-figure-index">0{index + 1}</text>
        </g>
      ))}
      {cut ? <path className="report-figure-cut" d={`M${nodes[nodes.length - 1].x - 18} ${nodes[nodes.length - 1].y - 18} L${nodes[nodes.length - 1].x + 18} ${nodes[nodes.length - 1].y + 18}`} /> : null}
    </svg>
  );
}


export function CaseDrawer({
  open,
  onClose,
  navigate,
  onEvidence,
  account,
  setAccount,
}: {
  open: boolean;
  onClose: () => void;
  navigate: (view: ViewId) => void;
  onEvidence: (evidence: EvidenceOverride | null) => void;
  account: string;
  setAccount: (key: string) => void;
}) {
  const [tab, setTab] = useState<"argument" | "evidence" | "timeline" | "simulate" | "notes">("argument");
  const [reportId, setReportId] = useState(readHashReport);
  const [template, setTemplate] = useState<Template>("analyst");
  const [triageMap, setTriageMap] = useState(loadTriage);
  const [saved, setSaved] = useState<SavedView[]>(loadSaved);
  const [timelineIndex, setTimelineIndex] = useState(0);
  const [timelineAccount, setTimelineAccount] = useState("all");
  const [timelineAction, setTimelineAction] = useState("all");
  const [timelineObservedOnly, setTimelineObservedOnly] = useState(false);
  const [removedActions, setRemovedActions] = useState<Set<string>>(new Set());
  const [copied, setCopied] = useState(false);
  const [selected, setSelected] = useState<EvidenceOverride | null>(null);
  const [figureHop, setFigureHop] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);
  const bundle = byKey.get(account.startsWith("acct-") ? account : "acct-01") ?? byKey.get("acct-01");
  const [removed, setRemoved] = useState<Set<string>>(
    () => new Set(byKey.get("acct-01")?.sever.edgeCut.edges ?? []),
  );
  const report = reportPack.reports.find((item) => item.id === reportId) ?? reportPack.reports[0];
  const state = triageMap[report.id] ?? { triage: "open" as Triage, note: "" };
  const routes = bundle ? Object.values(bundle.paths).flat() : [];
  const cutEdges = bundle?.sever.edgeCut.edges ?? [];
  const figureRoute = bundle ? Object.values(bundle.paths)[0]?.[0] : null;
  const figureLabels = figureRoute?.labels ?? [];
  const fresh = new Date(reportPack.generated) >= new Date(reportPack.fleetGenerated);
  const displayTitle = report.id === "account-deep-dive" ? `${accountShort(account)} — account deep dive` : report.title;
  const displayKicker = report.id === "account-deep-dive" ? `Account report / ${account}` : report.kicker;

  useEffect(() => {
    window.localStorage.setItem(TRIAGE_KEY, JSON.stringify(triageMap));
  }, [triageMap]);

  useEffect(() => {
    window.localStorage.setItem(SAVED_KEY, JSON.stringify(saved));
  }, [saved]);

  const remaining = useMemo(
    () => routes.filter((route) => !route.edges.some((edge) => removed.has(edge))).length,
    [routes, removed],
  );

  const blockedEdges = useMemo(() => {
    const blocked = new Set(removed);
    if (bundle) {
      for (const edge of bundle.edges) {
        if (edge.actions.some((action) => removedActions.has(action))) blocked.add(edge.id);
      }
    }
    return blocked;
  }, [bundle, removed, removedActions]);

  const remainingWithActions = useMemo(
    () => routes.filter((route) => !route.edges.some((edge) => blockedEdges.has(edge))).length,
    [routes, blockedEdges],
  );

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

  useEffect(() => {
    setTimelineIndex(0);
  }, [timelineAccount, timelineAction, timelineObservedOnly]);

  const visibleSections = useMemo(() => {
    if (template === "executive") return [];
    if (template === "reviewer") {
      return report.sections.filter((section) => !/method|benign/i.test(section.heading));
    }
    if (template === "regression") {
      return report.sections.filter((section) => /cut|observed|timeline|verdict|route/i.test(section.heading));
    }
    return report.sections;
  }, [report, template]);

  const displayFacts = useMemo(() => {
    if (!bundle) return report.facts;
    return report.facts.map((fact) => {
      if (fact.label === "Account") return { ...fact, value: bundle.scenario.accountId };
      if (fact.label === "Region") return { ...fact, value: bundle.scenario.region };
      return fact;
    });
  }, [bundle, report]);

  const selectReport = (id: string) => {
    setReportId(id);
    setTimelineIndex(0);
    const activeView = window.location.hash.split("?")[0].replace("#/", "") || "overview";
    window.history.replaceState(null, "", `#/${activeView}?case=1&report=${id}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const setTriage = (triage: Triage) => {
    setTriageMap((current) => ({ ...current, [report.id]: { ...state, triage } }));
  };

  const setNote = (note: string) => {
    setTriageMap((current) => ({ ...current, [report.id]: { ...state, note } }));
  };

  const saveView = () => {
    const entry: SavedView = {
      id: `${report.id}-${Date.now()}`,
      report: report.id,
      triage: state.triage,
      note: state.note,
      saved: new Date().toISOString(),
    };
    setSaved((current) => [entry, ...current].slice(0, 8));
  };

  const loadView = (entry: SavedView) => {
    setReportId(entry.report);
    setTriageMap((current) => ({ ...current, [entry.report]: { triage: entry.triage, note: entry.note } }));
    window.history.replaceState(null, "", `#/reports?report=${entry.report}`);
  };

  const citation = (item: ReportCitation) => {
    const edge = bundle?.edges.find((candidate) => candidate.id === item.edge);
    const next = {
      kind: "event" as const,
      title: `${item.edge} / ${edge?.technique ?? item.technique}`,
      subtitle: `${edge?.source ?? item.source} → ${edge?.target ?? item.target}`,
      facts: [
        { label: "Account", value: bundle?.scenario.accountId ?? item.account },
        { label: "Edge", value: item.edge },
        { label: "Technique", value: edge?.technique ?? item.technique },
        { label: "Report", value: report.title },
      ],
      note: edge?.evidence ?? item.evidence,
    };
    setSelected(next);
    onEvidence(next);
  };

  const pickFigure = (index: number) => {
    setFigureHop(index);
    setTab("evidence");
    const edgeId = figureRoute?.edges[index];
    const edge = bundle?.edges.find((item) => item.id === edgeId);
    if (edge) {
      const next = {
        kind: "route" as const,
        title: `${edge.id} / ${edge.technique}`,
        subtitle: `${figureLabels[index]} → ${figureLabels[index + 1] ?? "Administrator"}`,
        facts: [
          { label: "Account", value: bundle?.scenario.accountId ?? account },
          { label: "Technique", value: edge.technique },
          { label: "Observed", value: edge.observed ? "CloudTrail" : "theoretical" },
          { label: "Conditional", value: edge.conditional ? "yes" : "no" },
        ],
        note: edge.evidence,
      };
      setSelected(next);
      onEvidence(next);
    }
  };

  const casePack = () => {
    const payload = {
      generated: new Date().toISOString(),
      fixture: reportPack.fixture,
      report,
      triage: state,
      account: bundle
        ? {
            key: account,
            scenario: bundle.scenario,
            stats: bundle.stats,
            routes: bundle.paths,
            cut: bundle.sever.edgeCut,
            evidence: bundle.edges.filter((edge) => edge.observed),
          }
        : null,
      citations: report.citations,
    };
    download(`apsis-case-${report.id}.json`, JSON.stringify(payload, null, 2), "application/json");
  };

  const importCase = async (file: File) => {
    try {
      const payload = JSON.parse(await file.text());
      const nextReport = payload.report?.id ?? payload.reportId;
      if (nextReport && reportPack.reports.some((item) => item.id === nextReport)) {
        setReportId(nextReport);
      }
      if (payload.triage) {
        const key = nextReport ?? report.id;
        setTriageMap((current) => ({
          ...current,
          [key]: {
            triage: payload.triage.triage ?? "open",
            note: payload.triage.note ?? "",
          },
        }));
      }
      if (payload.account?.key) setAccount(payload.account.key);
    } catch {
      // Ignore a malformed case pack; the file input remains available.
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${window.location.pathname}#/overview?case=1&report=${report.id}&account=${account}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const event = timeline[timelineIndex] ?? timeline[0];

  if (!open) return null;

  return (
    <div className={`case-layer ${open ? "is-open" : ""}`}>
      <button type="button" className="case-scrim" onClick={onClose} aria-label="Close case file" />
      <section className="case-sheet" role="dialog" aria-modal="true" aria-label="Case file and reports">
        <button type="button" className="case-close" onClick={onClose} aria-label="Close case file">
          <Icon name="close" size={18} />
        </button>
      <section className="view-head reports-head">
        <div>
          <p className="eyebrow"><span>CASE</span> File / The argument</p>
          <h1>Question. Evidence. <em>Verdict.</em></h1>
          <p className="lede">
            Four generated reports over the combined fleet. Every claim cites an edge, every cited
            edge exists in the bundle, and the reports are checked against the source hash.
          </p>
        </div>
        <div className="actions report-actions">
          <div className="select-wrap report-account">
            <select value={account.startsWith("acct-") ? account : "acct-01"} onChange={(event) => setAccount(event.target.value)} aria-label="Report account">
              {fleet.map((row) => (
                <option key={row.key} value={row.key}>{row.short}</option>
              ))}
            </select>
            <Icon name="chevron" size={13} />
          </div>
          <button type="button" className="btn" onClick={() => download(`apsis-${report.id}.md`, report.markdown ?? "")}>
            <Icon name="download" size={14} />Markdown
          </button>
          <button type="button" className="btn primary" onClick={casePack}>
            <Icon name="download" size={14} />Case pack
          </button>
          <button type="button" className="btn" onClick={() => fileRef.current?.click()}>
            <Icon name="reports" size={14} />Import
          </button>
          <button type="button" className="btn" onClick={copyLink}>
            <Icon name="link" size={14} />{copied ? "Copied" : "Link"}
          </button>
          <button type="button" className="btn" onClick={() => window.print()}>
            <Icon name="extensions" size={14} />Print
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void importCase(file);
              event.target.value = "";
            }}
          />
        </div>
      </section>

      <div className="report-metrics">
        <div><b>{reportPack.totals.reports}</b><span>reports</span></div>
        <div><b>{reportPack.totals.citations}</b><span>cited edges</span></div>
        <div><b>{reportPack.totals.events.toLocaleString("en-US")}</b><span>events</span></div>
        <div><b>{reportPack.fixture.sourceHash}</b><span>source hash</span></div>
        <div className={fresh ? "is-fresh" : "is-stale"}><b>{fresh ? "fresh" : "stale"}</b><span>generated {reportPack.generated.slice(0, 10)}</span></div>
      </div>

      <div className="reports-layout">
        <aside className="report-index" aria-label="Report map">
          <Panel title="Report map" meta={`${reportPack.totals.reports} documents`}>
            <div className="report-list">
              {reportPack.reports.map((item, index) => (
                <button
                  key={item.id}
                  type="button"
                  className={item.id === report.id ? "is-active" : undefined}
                  onClick={() => selectReport(item.id)}
                >
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  <b>{item.title}</b>
                  <em>{item.question}</em>
                </button>
              ))}
            </div>
          </Panel>

          <Panel title="Selected evidence" meta={selected?.kind ?? "none"}>
            {selected ? (
              <div className="case-selected">
                <b>{selected.title}</b>
                <em>{selected.subtitle}</em>
                <dl>
                  {selected.facts?.map((fact) => <div key={fact.label}><dt>{fact.label}</dt><dd>{fact.value}</dd></div>)}
                </dl>
                {selected.note ? <p>{selected.note}</p> : null}
              </div>
            ) : (
              <p className="detail-note">Click a citation or a figure node to pin its evidence here.</p>
            )}
          </Panel>

          <div id="report-notes">
          <Panel title="Triage" meta={state.triage}>
            <label className="field-label" htmlFor="report-triage">Status</label>
            <div className="select-wrap">
              <select id="report-triage" value={state.triage} onChange={(event) => setTriage(event.target.value as Triage)}>
                <option value="open">Open</option>
                <option value="triaged">Triaged</option>
                <option value="accepted">Accepted risk</option>
                <option value="fixed">Fixed</option>
              </select>
              <Icon name="chevron" size={13} />
            </div>
            <label className="field-label" htmlFor="report-note">Analyst note</label>
            <textarea
              id="report-note"
              rows={4}
              value={state.note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="What did you verify? What remains?"
            />
            <div className="report-save">
              <button type="button" className="btn" onClick={saveView}>Save investigation</button>
              <span>{saved.length} saved</span>
            </div>
          </Panel>
          </div>

          {saved.length ? (
            <Panel title="Saved investigations" meta="local">
              <div className="saved-list">
                {saved.map((entry) => (
                  <button key={entry.id} type="button" onClick={() => loadView(entry)}>
                    <b>{entry.report}</b>
                    <em>{entry.triage} / {entry.saved.slice(0, 10)}</em>
                  </button>
                ))}
              </div>
            </Panel>
          ) : null}

          <Panel title="Run history" meta={fresh ? "fresh" : "stale"}>
            <ol className="report-history-list">
              {reportPack.history.map((entry) => (
                <li key={`${entry.event}-${entry.at}`}>
                  <span>{entry.at?.slice(0, 16).replace("T", " ")}</span>
                  <b>{entry.event}</b>
                  <em>{entry.detail}</em>
                </li>
              ))}
            </ol>
            <dl className="report-history">
              <div><dt>Engine</dt><dd>{reportPack.engine.name} {reportPack.engine.version}</dd></div>
              <div><dt>Source</dt><dd>{reportPack.fixture.sourceHash}</dd></div>
            </dl>
            <a className="report-ci-link" href="https://github.com/Meruyert5/apsis/actions" target="_blank" rel="noreferrer">
              CI / GitHub Actions ↗
            </a>
          </Panel>
        </aside>

        <article className="report-article">
          <ReportFigure
            labels={figureLabels}
            cut={remainingWithActions === 0}
            active={figureHop}
            onPick={pickFigure}
          />
          <div className="case-tabs" role="tablist" aria-label="Case sections">
            {(["argument", "evidence", "timeline", "simulate", "notes"] as const).map((item) => (
              <button
                key={item}
                type="button"
                role="tab"
                aria-selected={tab === item}
                className={tab === item ? "is-active" : undefined}
                onClick={() => {
                  setTab(item);
                  const target = item === "evidence" ? "report-evidence" : item === "timeline" ? "report-timeline" : item === "simulate" ? "report-simulate" : item === "notes" ? "report-notes" : "report-question";
                  document.getElementById(target)?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
              >
                {item}
              </button>
            ))}
          </div>
          <header className="report-title">
            <span className="dock-kicker">{displayKicker}</span>
            <h2>{displayTitle}</h2>
            <p className="report-confidence"><b>Confidence.</b> {report.confidence}</p>
            <p className="report-question" id="report-question"><b>Question.</b> {report.question}</p>
            <p className="report-verdict" id="report-verdict"><b>Verdict.</b> {report.verdict}</p>
            <p className="report-summary">{report.summary}</p>
          </header>

          <section className="report-facts">
            {displayFacts.map((fact) => (
              <div key={fact.label}><span>{fact.label}</span><b>{fact.value}</b></div>
            ))}
          </section>

          <div className="report-template-bar">
            <span className="dock-label">Template</span>
            {(["analyst", "reviewer", "executive", "regression"] as Template[]).map((item) => (
              <button key={item} type="button" className={template === item ? "is-active" : undefined} onClick={() => setTemplate(item)}>{item}</button>
            ))}
          </div>

          <nav className="report-spine" aria-label="Report stages">
            {["Question", "Evidence", "Verdict", "Limits"].map((stage, index) => (
              <button
                key={stage}
                type="button"
                onClick={() => {
                  const target = index === 0 ? "report-question" : index === 1 ? "report-citations" : index === 2 ? "report-verdict" : "report-limits";
                  document.getElementById(target)?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
              >
                <span>0{index + 1}</span>{stage}
              </button>
            ))}
          </nav>

          {visibleSections.map((section) => (
            <section key={section.heading} className="report-section" id={section.heading === "Evidence table" ? "report-evidence" : undefined}>
              <h3>{section.heading}</h3>
              {(section.body ?? []).map((paragraph) => (
                <p key={paragraph.slice(0, 40)}>{paragraph}</p>
              ))}
              {section.table ? (
                <div className="report-table-wrap">
                  <table className="report-table">
                    <thead><tr>{section.table.headers.map((header) => <th key={header}>{header}</th>)}</tr></thead>
                    <tbody>
                      {section.table.rows.map((row) => (
                        <tr key={row.join("|")}>{row.map((cell, index) => <td key={`${cell}-${index}`}>{cell}</td>)}</tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}
            </section>
          ))}

          {report.id === "observed-path" ? (
            <section className="report-section report-timeline" id="report-timeline">
              <h3>Timeline scrubber</h3>
              <p>Review sample across four accounts. Observed events are marked; the rest are read-only noise.</p>
              <div className="timeline-filters">
                <label>
                  <span>Account</span>
                  <select value={timelineAccount} onChange={(event) => setTimelineAccount(event.target.value)}>
                    <option value="all">All sampled</option>
                    {timelineAccounts.map((item) => <option key={item} value={item}>{item}</option>)}
                  </select>
                </label>
                <label>
                  <span>Action</span>
                  <select value={timelineAction} onChange={(event) => setTimelineAction(event.target.value)}>
                    <option value="all">All actions</option>
                    {timelineActions.map((item) => <option key={item} value={item}>{item}</option>)}
                  </select>
                </label>
                <label className="timeline-toggle">
                  <input type="checkbox" checked={timelineObservedOnly} onChange={(event) => setTimelineObservedOnly(event.target.checked)} />
                  <span>Observed only</span>
                </label>
              </div>
              <input
                type="range"
                min={0}
                max={Math.max(0, timeline.length - 1)}
                value={Math.min(timelineIndex, Math.max(0, timeline.length - 1))}
                onChange={(event) => setTimelineIndex(Number(event.target.value))}
                aria-label="Timeline position"
              />
              {event ? (
                <div className="timeline-event">
                  <div><span>{event.account} / {event.time.replace("T", " ").replace("Z", " UTC")}</span><b>{event.action}</b></div>
                  <div><span>Actor</span><b>{event.actor}</b></div>
                  <div><span>Target</span><b>{event.target || "—"}</b></div>
                  <span className={`chip ${event.observed ? "is-active" : ""}`.trim()}>{event.observed ? "observed" : "noise"}</span>
                </div>
              ) : <p className="detail-note">No event matches this filter.</p>}
              <div className="timeline-controls">
                <button type="button" className="btn small" onClick={() => setTimelineIndex((value) => Math.max(0, value - 1))}>Previous</button>
                <span>{timeline.length ? String(Math.min(timelineIndex + 1, timeline.length)).padStart(3, "0") : "000"} / {timeline.length}</span>
                <button type="button" className="btn small" onClick={() => setTimelineIndex((value) => Math.min(Math.max(0, timeline.length - 1), value + 1))}>Next</button>
              </div>
            </section>
          ) : null}

          {report.id === "cut-verification" ? (
            <section className="report-section report-simulator" id="report-simulate">
              <h3>Cut simulator</h3>
              <p>Remove a cut edge and recount the eight routes. This is a client-side simulation over the committed bundle.</p>
              <div className="cut-sim-grid">
                {cutEdges.map((id) => {
                  const edge = bundle?.edges.find((item) => item.id === id);
                  const active = removed.has(id);
                  return (
                    <label key={id} className={active ? "is-cut" : undefined}>
                      <input
                        type="checkbox"
                        checked={active}
                        onChange={() => {
                          setRemoved((current) => {
                            const next = new Set(current);
                            if (next.has(id)) next.delete(id); else next.add(id);
                            return next;
                          });
                        }}
                      />
                      <code>{id}</code>
                      <span>{edge?.technique}</span>
                      <b>{active ? "cut" : "open"}</b>
                    </label>
                  );
                })}
              </div>
              <div className="permission-grid">
                {bundle?.sever.permissionSteps.map((step) => {
                  const active = removedActions.has(step.action);
                  return (
                    <label key={step.action} className={active ? "is-cut" : undefined}>
                      <input
                        type="checkbox"
                        checked={active}
                        onChange={() => {
                          setRemovedActions((current) => {
                            const next = new Set(current);
                            if (next.has(step.action)) next.delete(step.action); else next.add(step.action);
                            return next;
                          });
                        }}
                      />
                      <code>{step.action}</code>
                      <span>{step.edgesRemoved} edges / {step.routesKilled} routes</span>
                      <b>{active ? "revoked" : "granted"}</b>
                    </label>
                  );
                })}
              </div>
              <div className="cut-sim-result">
                <b>{remainingWithActions}</b>
                <span>routes remain</span>
                <button type="button" className="btn small" onClick={() => { setRemoved(new Set(cutEdges)); setRemovedActions(new Set()); }}>Restore cut</button>
              </div>
            </section>
          ) : null}

          <section className="report-section" id="report-citations">
            <h3>Citations</h3>
            <div className="citation-grid">
              {report.citations.map((item) => (
                <button key={`${item.account}-${item.edge}`} type="button" onClick={() => citation(item)}>
                  <code>{item.edge}</code>
                  <b>{item.technique}</b>
                  <span>{item.source} → {item.target}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="report-section report-limits" id="report-limits">
            <h3>Limits</h3>
            <ul>{report.limits.map((limit) => <li key={limit}>{limit}</li>)}</ul>
          </section>

          <footer className="report-footer">
            <button type="button" className="btn" onClick={() => navigate("path")}>Open path map</button>
            <button type="button" className="btn" onClick={() => navigate("blueprint")}>Open blueprint</button>
            <span>{reportPack.fixture.name} / {reportPack.fixture.label} / {reportPack.totals.accounts} accounts</span>
          </footer>
        </article>
      </div>
      </section>
    </div>
  );
}

