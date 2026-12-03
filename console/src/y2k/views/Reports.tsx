import { useEffect, useMemo, useState } from "react";
import { byKey } from "../../lib/data";
import { reportPack } from "../../lib/reports";
import type { AnalystReport, ReportCitation } from "../../lib/types";
import type { EvidenceOverride } from "../EvidenceDock";
import type { ViewId } from "../model";
import { Icon, Panel } from "../ui";

const TRIAGE_KEY = "apsis-report-triage";
const SAVED_KEY = "apsis-investigations";

type Triage = "open" | "triaged" | "accepted" | "fixed";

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

export function Reports({
  navigate,
  onEvidence,
}: {
  navigate: (view: ViewId) => void;
  onEvidence: (evidence: EvidenceOverride | null) => void;
}) {
  const [reportId, setReportId] = useState(readHashReport);
  const [triageMap, setTriageMap] = useState(loadTriage);
  const [saved, setSaved] = useState<SavedView[]>(loadSaved);
  const [timelineIndex, setTimelineIndex] = useState(0);
  const bundle = byKey.get("acct-01");
  const [removed, setRemoved] = useState<Set<string>>(
    () => new Set(bundle?.sever.edgeCut.edges ?? []),
  );
  const report = reportPack.reports.find((item) => item.id === reportId) ?? reportPack.reports[0];
  const state = triageMap[report.id] ?? { triage: "open" as Triage, note: "" };
  const routes = bundle ? Object.values(bundle.paths).flat() : [];
  const cutEdges = bundle?.sever.edgeCut.edges ?? [];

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

  const selectReport = (id: string) => {
    setReportId(id);
    setTimelineIndex(0);
    window.history.replaceState(null, "", `#/reports?report=${id}`);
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
    onEvidence({
      kind: "event",
      title: `${item.edge} / ${item.technique}`,
      subtitle: `${item.source} → ${item.target}`,
      facts: [
        { label: "Account", value: item.account },
        { label: "Edge", value: item.edge },
        { label: "Technique", value: item.technique },
        { label: "Report", value: report.title },
      ],
      note: item.evidence,
    });
  };

  const casePack = () => {
    const payload = {
      generated: new Date().toISOString(),
      fixture: reportPack.fixture,
      report,
      triage: state,
      account: bundle
        ? {
            key: "acct-01",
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

  const event = reportPack.timeline[timelineIndex] ?? reportPack.timeline[0];

  return (
    <>
      <section className="view-head reports-head">
        <div>
          <p className="eyebrow"><span>09</span> Reports / The argument</p>
          <h1>Question. Evidence. <em>Verdict.</em></h1>
          <p className="lede">
            Four generated reports over the combined fleet. Every claim cites an edge, every cited
            edge exists in the bundle, and the reports are checked against the source hash.
          </p>
        </div>
        <div className="actions">
          <button type="button" className="btn" onClick={() => download(`apsis-${report.id}.md`, report.markdown ?? "")}>
            <Icon name="download" size={14} />Markdown
          </button>
          <button type="button" className="btn primary" onClick={casePack}>
            <Icon name="download" size={14} />Case pack
          </button>
          <button type="button" className="btn" onClick={() => window.print()}>
            <Icon name="extensions" size={14} />Print
          </button>
        </div>
      </section>

      <div className="report-metrics">
        <div><b>{reportPack.totals.reports}</b><span>reports</span></div>
        <div><b>{reportPack.totals.citations}</b><span>cited edges</span></div>
        <div><b>{reportPack.totals.events.toLocaleString("en-US")}</b><span>events</span></div>
        <div><b>{reportPack.fixture.sourceHash}</b><span>source hash</span></div>
        <div className="is-fresh"><b>fresh</b><span>generated {reportPack.generated.slice(0, 10)}</span></div>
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

          <Panel title="Run history" meta="generated">
            <dl className="report-history">
              <div><dt>Fleet</dt><dd>{reportPack.fleetGenerated?.slice(0, 19).replace("T", " ")}</dd></div>
              <div><dt>Reports</dt><dd>{reportPack.generated.slice(0, 19).replace("T", " ")}</dd></div>
              <div><dt>Engine</dt><dd>{reportPack.engine.name} {reportPack.engine.version}</dd></div>
              <div><dt>Source</dt><dd>{reportPack.fixture.sourceHash}</dd></div>
            </dl>
          </Panel>
        </aside>

        <article className="report-article">
          <header className="report-title">
            <span className="dock-kicker">{report.kicker}</span>
            <h2>{report.title}</h2>
            <p className="report-question"><b>Question.</b> {report.question}</p>
            <p className="report-verdict"><b>Verdict.</b> {report.verdict}</p>
            <p className="report-summary">{report.summary}</p>
          </header>

          <section className="report-facts">
            {report.facts.map((fact) => (
              <div key={fact.label}><span>{fact.label}</span><b>{fact.value}</b></div>
            ))}
          </section>

          {report.sections.map((section) => (
            <section key={section.heading} className="report-section">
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
            <section className="report-section report-timeline">
              <h3>Timeline scrubber</h3>
              <p>Review sample from the 500,000-event stream. Observed events are marked; the rest are read-only noise.</p>
              <input
                type="range"
                min={0}
                max={reportPack.timeline.length - 1}
                value={timelineIndex}
                onChange={(event) => setTimelineIndex(Number(event.target.value))}
                aria-label="Timeline position"
              />
              <div className="timeline-event">
                <div><span>{event?.time.replace("T", " ").replace("Z", " UTC")}</span><b>{event?.action}</b></div>
                <div><span>Actor</span><b>{event?.actor}</b></div>
                <div><span>Target</span><b>{event?.target || "—"}</b></div>
                <span className={`chip ${event?.observed ? "is-active" : ""}`.trim()}>{event?.observed ? "observed" : "noise"}</span>
              </div>
              <div className="timeline-controls">
                <button type="button" className="btn small" onClick={() => setTimelineIndex((value) => Math.max(0, value - 1))}>Previous</button>
                <span>{String(timelineIndex + 1).padStart(3, "0")} / {reportPack.timeline.length}</span>
                <button type="button" className="btn small" onClick={() => setTimelineIndex((value) => Math.min(reportPack.timeline.length - 1, value + 1))}>Next</button>
              </div>
            </section>
          ) : null}

          {report.id === "cut-verification" ? (
            <section className="report-section report-simulator">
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
              <div className="cut-sim-result">
                <b>{remaining}</b>
                <span>routes remain</span>
                <button type="button" className="btn small" onClick={() => setRemoved(new Set(cutEdges))}>Restore cut</button>
              </div>
            </section>
          ) : null}

          <section className="report-section">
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

          <section className="report-section report-limits">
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
    </>
  );
}

