import { useEffect, useRef, useState } from "react";
import { CommandPalette } from "./CommandPalette";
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
    document.title = `Apsis - ${current?.label ?? "Cloud Identity Workbench"}`;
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
      <svg className="sky-chart" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <g className="sky-chart__stars">
          <circle cx="140" cy="170" r="1.2" /><circle cx="300" cy="84" r="1.7" /><circle cx="420" cy="300" r="1" />
          <circle cx="590" cy="130" r="1.4" /><circle cx="720" cy="70" r="1" /><circle cx="840" cy="230" r="1.8" />
          <circle cx="1020" cy="120" r="1.1" /><circle cx="1120" cy="360" r="1.4" /><circle cx="1300" cy="420" r="1" />
          <circle cx="1420" cy="110" r="1.6" /><circle cx="1510" cy="560" r="1.2" /><circle cx="980" cy="600" r="1.3" />
          <circle cx="220" cy="560" r="1.1" /><circle cx="460" cy="720" r="1.5" /><circle cx="1280" cy="760" r="1.2" />
          <circle cx="1460" cy="860" r="1" /><circle cx="700" cy="880" r="1.3" /><circle cx="90" cy="840" r="1" />
          <circle cx="1560" cy="300" r="1.4" /><circle cx="620" cy="420" r="1" />
        </g>
        <g className="sky-chart__axes">
          <line x1="260" y1="210" x2="1600" y2="210" />
          <line x1="1190" y1="-60" x2="1190" y2="800" />
          <line x1="1190" y1="210" x2="1600" y2="120" />
          <line x1="480" y1="630" x2="1190" y2="210" />
        </g>
        <g className="sky-chart__rings">
          <ellipse cx="1190" cy="210" rx="760" ry="305" transform="rotate(-16 1190 210)" />
          <ellipse cx="1190" cy="210" rx="600" ry="238" transform="rotate(-11 1190 210)" />
          <ellipse cx="1190" cy="210" rx="438" ry="168" transform="rotate(-6 1190 210)" />
          <ellipse cx="1190" cy="210" rx="286" ry="106" transform="rotate(-2 1190 210)" />
          <ellipse cx="1190" cy="210" rx="142" ry="52" />
        </g>
        <g className="sky-chart__marks">
          <text x="1236" y="112">FIELD RING / 04H 39M</text>
          <text x="1236" y="328">DECLINATION −60°</text>
          <text x="728" y="806">64 ACCOUNTS / ONE SKY</text>
        </g>
      </svg>

      <a className="skip" href="#main">Skip to workbench</a>

      <aside className={`rail ${rail ? "is-open" : ""}`} aria-label="Primary">
        <div className="rail-head">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">
              <img src="./favicon.svg" alt="" width={34} height={34} />
            </span>
            <div>
              <b>Apsis</b>
              <span>Cloud identity workbench</span>
            </div>
          </div>
          <button type="button" className="rail-close" onClick={() => setRail(false)} aria-label="Close navigation">
            <Icon name="close" />
          </button>
        </div>

        <p className="rail-caption">Workbench</p>
        <nav className="rail-nav" aria-label="Views">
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
          <div className="rail-note__top">
            <span>Snapshot</span>
            <em><i aria-hidden="true" />Read-only</em>
          </div>
          <b>{generatedLabel.split(" / ")[0]}</b>
          <em className="rail-note__time">{generatedLabel.split(" / ")[1]} / 0 writes</em>
          <p>The workbench never writes to an account.</p>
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
            <b>Apsis</b>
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

        </div>

        <footer className="app-foot">
          <span>Apsis / Cloud identity workbench / 2026</span>
          <span>{snapshot.accounts} accounts · {snapshot.identities} identities · {snapshot.routes} routes · {snapshot.cut} edges · {snapshot.events.toLocaleString("en-US")} events</span>
          <span>Synthetic fleet · 18 primitives · no production precision claim · 0 writes</span>
        </footer>
      </div>

      <CaseDrawer
        open={caseOpen}
        onClose={closeCase}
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
