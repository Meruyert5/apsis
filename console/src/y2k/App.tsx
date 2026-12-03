import { useEffect, useRef, useState } from "react";
import { CommandPalette } from "./CommandPalette";
import { EvidenceDock } from "./EvidenceDock";
import type { EvidenceOverride } from "./EvidenceDock";
import {
  commands,
  modules,
  snapshot,
  techniqueRows,
  generatedLabel,
} from "./model";
import type { ViewId } from "./model";
import { Atlas } from "./views/Atlas";
import { Blueprint } from "./views/Blueprint";
import { Commands } from "./views/Commands";
import { Drift } from "./views/Drift";
import { Extensions } from "./views/Extensions";
import { Overview } from "./views/Overview";
import { PathMap } from "./views/PathMap";
import { CaseDrawer } from "./views/CaseDrawer";
import { Survey } from "./views/Survey";
import { Barcode, Icon } from "./ui";
import type { IconName } from "./ui";

const VIEW_IDS = new Set(modules.map((module) => module.id));

function readView(): ViewId {
  const raw = window.location.hash.replace(/^#\/?/, "").split("?")[0];
  return VIEW_IDS.has(raw) ? (raw as ViewId) : "overview";
}

function readAccountParam(): string | null {
  const query = window.location.hash.split("?")[1] ?? "";
  return new URLSearchParams(query).get("account");
}

function readCaseParam(): boolean {
  const query = window.location.hash.split("?")[1] ?? "";
  return new URLSearchParams(query).get("case") === "1";
}

export function App() {
  const [view, setView] = useState<ViewId>(readView);
  const [account, setAccountKey] = useState(() => readAccountParam() ?? "acct-01");
  const [evidence, setEvidence] = useState<EvidenceOverride | null>(null);
  const [caseOpen, setCaseOpen] = useState(readCaseParam);
  const [commandKey, setCommandKey] = useState(commands[0]?.key ?? "");
  const [techniqueId, setTechniqueId] = useState(techniqueRows[0]?.id ?? "");
  const [motion, setMotion] = useState(() => {
    try {
      const stored = window.localStorage.getItem("apsis-motion");
      if (stored === "off") return false;
      if (stored === "on") return true;
    } catch {
      /* local storage can be unavailable */
    }
    return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });
  const [rail, setRail] = useState(false);
  const [palette, setPalette] = useState(false);
  const [note, setNote] = useState("");
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (view === "drift") {
      setEvidence({
        kind: "event",
        title: "Drift sample",
        subtitle: "CI/CD before → after",
        facts: [
          { label: "New routes", value: "2" },
          { label: "New edges", value: "1" },
          { label: "Closed", value: "0" },
          { label: "Status", value: "worsened" },
        ],
        note: "The sixteen-account fixture is retained for regression and for a real before/after diff. The main fleet corpus opens on Overview and Survey.",
      });
    } else if (view !== "path" && view !== "atlas") {
      setEvidence(null);
    }
  }, [view]);

  useEffect(() => {
    if (view === "extensions") {
      const technique = techniqueRows.find((row) => row.id === techniqueId);
      if (technique) {
        setEvidence({
          kind: "contract",
          title: technique.name,
          subtitle: `${technique.id} / ${technique.category}`,
          facts: [
            { label: "Severity", value: technique.severity },
            { label: "MITRE", value: technique.mitre },
            { label: "Accounts", value: String(technique.accounts) },
            { label: "Edges", value: String(technique.edges) },
          ],
          note: technique.fix,
        });
      }
    } else if (view === "commands") {
      const record = commands.find((item) => item.key === commandKey) ?? commands[0];
      if (record) {
        setEvidence({
          kind: "event",
          title: record.command,
          subtitle: `${record.verb} / ${record.format}`,
          facts: [
            { label: "Scenario", value: record.scenario ?? "all" },
            { label: "Format", value: record.format },
            { label: "Runs", value: String(commands.length) },
            { label: "Writes", value: "0" },
          ],
          note: "Recorded output from the engine. Nothing executes in the browser.",
        });
      }
    }
  }, [view, techniqueId, commandKey]);

  useEffect(() => {
    const onHash = () => {
      setView(readView());
      const nextAccount = readAccountParam();
      if (nextAccount) setAccountKey(nextAccount);
      setCaseOpen(readCaseParam());
    };
    window.addEventListener("hashchange", onHash);    window.addEventListener("popstate", onHash);
    return () => {
      window.removeEventListener("hashchange", onHash);
      window.removeEventListener("popstate", onHash);
    };
  }, []);

  useEffect(() => {
    const current = modules.find((module) => module.id === view);
    document.title = `Apsis — ${current?.label ?? "Console"}`;
  }, [view]);

  useEffect(() => {
    try {
      window.localStorage.setItem("apsis-motion", motion ? "on" : "off");
    } catch {
      /* ignore */
    }
  }, [motion]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPalette((value) => !value);
      }
      if (event.key === "Escape") {
        setPalette(false);
        setRail(false);
        setCaseOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current);
  }, []);

  const notify = (message: string) => {
    setNote(message);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setNote(""), 2400);
  };

  const navigate = (next: ViewId) => {
    setView(next);
    setRail(false);
    setCaseOpen(false);
    if (window.location.hash !== `#/${next}`) {
      window.history.pushState(null, "", `#/${next}`);
    }
    window.scrollTo(0, 0);
  };

  const openCase = () => {
    setCaseOpen(true);
    const query = new URLSearchParams(window.location.hash.split("?")[1] ?? "");
    query.set("case", "1");
    window.history.replaceState(null, "", `#/${view}?${query.toString()}`);
  };

  const closeCase = () => {
    setCaseOpen(false);
    const query = new URLSearchParams(window.location.hash.split("?")[1] ?? "");
    query.delete("case");
    query.delete("report");
    const suffix = query.toString();
    window.history.replaceState(null, "", `#/${view}${suffix ? `?${suffix}` : ""}`);
  };

  const setAccount = (key: string) => {
    setAccountKey(key);
    setEvidence(null);
    const query = new URLSearchParams(window.location.hash.split("?")[1] ?? "");
    query.set("account", key);
    window.history.replaceState(null, "", `#/${view}?${query.toString()}`);
  };

  const pickAccount = (key: string) => {
    setAccount(key);
    navigate("path");
  };

  const current = modules.find((module) => module.id === view) ?? modules[0];

  return (
    <div className={`app ${motion ? "" : "motion-off"}`} data-view={view}>
      <div className="bg-grid" aria-hidden="true" />
      <div className="bg-strata" aria-hidden="true" />

      <a className="skip" href="#main">Skip to dashboard</a>

      <aside className={`rail ${rail ? "is-open" : ""}`} aria-label="Primary">
        <div className="rail-head">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">
              <img src="./favicon.svg" alt="" width={34} height={34} />
            </span>
            <div>
              <b>APSIS</b>
              <span>Control surface</span>
            </div>
          </div>
          <button type="button" className="rail-close" onClick={() => setRail(false)} aria-label="Close navigation">
            <Icon name="close" />
          </button>
        </div>

        <nav className="rail-nav">
          {modules.map((module) => (
            <button
              key={module.id}
              type="button"
              className={module.id === view ? "is-active" : undefined}
              aria-current={module.id === view ? "page" : undefined}
              onClick={() => navigate(module.id as ViewId)}
            >
              <span>{module.index}</span>
              <Icon name={module.id as IconName} size={16} />
              <b>{module.label}</b>
            </button>
          ))}
        </nav>

        <div className="rail-note">
          <span>Snapshot</span>
          <b>{generatedLabel.split(" / ")[0]}</b>
          <em>{generatedLabel.split(" / ")[1]}</em>
          <p>Read-only. The console never writes to an account.</p>
          <div className="rail-status"><i />Read-only <em>0 writes</em></div>
        </div>

        <div className="rail-foot">
          <div className="rail-metrics">
            <div><b>{snapshot.accounts}</b><span>accounts</span></div>
            <div><b>{snapshot.identities}</b><span>identities</span></div>
          </div>
          <Barcode />
          <div className="rail-foot-row">
            <span>Synthetic fleet</span>
            <span>Apsis 0.2.0</span>
          </div>
        </div>
      </aside>

      {rail ? (
        <button type="button" className="rail-scrim" onClick={() => setRail(false)} aria-label="Close navigation overlay" />
      ) : null}

      <div className="app-main">
        <header className="topbar">
          <div className="crumb">
            <button type="button" className="rail-toggle" onClick={() => setRail(true)} aria-label="Open navigation">
              <Icon name="menu" />
            </button>
            <b>APSIS</b>
            <span>/</span>
            <span>{current.label}</span>
          </div>

          <button type="button" className="search-launch" onClick={() => setPalette(true)}>
            <Icon name="search" size={15} />
            <span>Search or jump…</span>
            <kbd>⌘K</kbd>
          </button>

          <div className="top-actions">
            <button type="button" className="case-launch" onClick={openCase} aria-label="Open case file reports">
              <Icon name="reports" size={15} />
              <span>Case file</span>
            </button>
            <button
              type="button"
              className={`motion-toggle ${motion ? "is-on" : ""}`}
              aria-pressed={motion}
              aria-label={motion ? "Pause motion" : "Enable motion"}
              onClick={() => {
                const next = !motion;
                setMotion(next);
                notify(next ? "Motion on" : "Motion paused");
              }}
            >
              <i />
              <span>Motion</span>
            </button>
            <span className="snapshot"><i />Snapshot</span>
            <span className="avatar" aria-hidden="true">MO</span>
          </div>
        </header>

        <div className="workspace">
          <main id="main" key={view} className="view-wrap">
            {view === "overview" ? <Overview navigate={navigate} pickAccount={pickAccount} motion={motion} /> : null}
            {view === "survey" ? <Survey navigate={navigate} pickAccount={pickAccount} motion={motion} notify={notify} /> : null}
            {view === "path" ? (
              <PathMap
                account={account}
                setAccount={setAccount}
                motion={motion}
                notify={notify}
                navigate={navigate}
                onEvidence={setEvidence}
              />
            ) : null}
            {view === "atlas" ? <Atlas account={account} setAccount={setAccount} motion={motion} navigate={navigate} /> : null}
            {view === "drift" ? <Drift motion={motion} navigate={navigate} setAccount={setAccount} /> : null}
            {view === "commands" ? (
              <Commands
                commandKey={commandKey}
                setCommandKey={setCommandKey}
                motion={motion}
                notify={notify}
              />
            ) : null}
            {view === "extensions" ? (
              <Extensions
                techniqueId={techniqueId}
                setTechniqueId={setTechniqueId}
                motion={motion}
                notify={notify}
                navigate={navigate}
                setAccount={setAccount}
              />
            ) : null}
            {view === "blueprint" ? <Blueprint navigate={navigate} motion={motion} /> : null}
          </main>

          <EvidenceDock
            account={account}
            override={evidence}
            navigate={navigate}
            onClear={() => setEvidence(null)}
          />
        </div>

        <footer className="app-foot">
          <span>APSIS / FLEET DASHBOARD / 2026</span>
          <span>{snapshot.accounts} accounts · {snapshot.identities} identities · {snapshot.routes} routes · {snapshot.cut} edges · {snapshot.events.toLocaleString("en-US")} events</span>
          <span>Synthetic fleet · 18 primitives · no production precision claim · 0 writes</span>
        </footer>
      </div>

      <CaseDrawer
        open={caseOpen}
        onClose={closeCase}
        navigate={navigate}
        onEvidence={setEvidence}
        account={account}
        setAccount={setAccount}
      />

      <CommandPalette
        open={palette}
        onClose={() => setPalette(false)}
        navigate={(next) => navigate(next as ViewId)}
        setAccount={setAccount}
        setCommandKey={setCommandKey}
        setTechniqueId={setTechniqueId}
        openCase={openCase}
      />

      <div className={`toast ${note ? "show" : ""}`} role="status" aria-live="polite">{note}</div>
    </div>
  );
}
