import { Fragment, useEffect, useRef, useState } from "react";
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
import { Icon } from "./ui";
import type { IconName } from "./ui";

const VIEW_IDS = new Set(modules.map((module) => module.id));
const [snapshotDate] = generatedLabel.split(" / ");

const DECK_TICKER = [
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
  const [consoleOpen, setConsoleOpen] = useState(false);
  const [sectorMap, setSectorMap] = useState(false);
  const [palette, setPalette] = useState(false);
  const [note, setNote] = useState("");
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const onHash = () => {
      setView(readView());
      setConsoleOpen(false);
      const nextAccount = readAccountParam();
      if (nextAccount) setAccountKey(nextAccount);
      setCaseOpen(readCaseParam());
    };
    window.addEventListener("hashchange", onHash);
    window.addEventListener("popstate", onHash);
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
        setSectorMap(false);
        setCaseOpen(false);
        setConsoleOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current);
  }, []);

  // pointer parallax for the cockpit layers (CSS variables --mx/--my, -1..1)
  useEffect(() => {
    const root = document.documentElement;
    if (!motion || window.matchMedia("(prefers-reduced-motion: reduce)").matches || window.matchMedia("(max-width: 900px)").matches) {
      root.style.setProperty("--mx", "0");
      root.style.setProperty("--my", "0");
      return;
    }
    let raf = 0;
    let nx = 0;
    let ny = 0;
    const apply = () => {
      raf = 0;
      root.style.setProperty("--mx", nx.toFixed(3));
      root.style.setProperty("--my", ny.toFixed(3));
    };
    const onMove = (event: PointerEvent) => {
      nx = (event.clientX / window.innerWidth - 0.5) * 2;
      ny = (event.clientY / window.innerHeight - 0.5) * 2;
      if (!raf) raf = requestAnimationFrame(apply);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      root.style.setProperty("--mx", "0");
      root.style.setProperty("--my", "0");
    };
  }, [motion]);

  const notify = (message: string) => {
    setNote(message);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setNote(""), 2400);
  };

  const navigate = (next: ViewId) => {
    setView(next);
    setConsoleOpen(false);
    setSectorMap(false);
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
    setView("path");
    setConsoleOpen(false);
    setSectorMap(false);
    setCaseOpen(false);
    const next = `#/path?account=${encodeURIComponent(key)}`;
    if (window.location.hash !== next) {
      window.history.pushState(null, "", next);
    }
    window.scrollTo(0, 0);
  };

  const current = modules.find((module) => module.id === view) ?? modules[0];

  return (
    <div className={`app cockpit ${motion ? "" : "motion-off"} ${consoleOpen ? "console-open" : ""}`} data-view={view}>
      <div className="c-field" aria-hidden="true">
        <span className="c-nebula c-nebula--a" />
        <span className="c-nebula c-nebula--b" />
        <span className="c-nebula c-nebula--c" />
        <span className="c-stars" />
        <span className="c-stars c-stars--far" />
        <span className="c-grid" />
        <span className="c-grain" />
      </div>

      <a className="skip" href="#main">Skip to workbench</a>

      <header className="hud-top">
        <button type="button" className="hud-brand" onClick={() => navigate("overview")} aria-label="Apsis — overview">
          <span className="hud-mark" aria-hidden="true">
            <img src="./favicon.svg" alt="" width={22} height={22} />
          </span>
          <span className="hud-brand-copy">
            <b>Apsis</b>
            <em>Orbital observatory</em>
          </span>
        </button>

        <div className="hud-sector" aria-live="polite">
          <span className="hud-sector-code">SEC {current.index}</span>
          <b>{current.label}</b>
          <i aria-hidden="true" />
          <span className="hud-sector-live">Read-only · live model</span>
        </div>

        <div className="hud-tools">
          <button type="button" className="hud-tool" onClick={() => setPalette(true)} aria-label="Search or jump">
            <Icon name="search" size={15} />
            <span>Search</span>
            <kbd>⌘K</kbd>
          </button>
          <button type="button" className="hud-tool" onClick={openCase} aria-label="Open case file reports">
            <Icon name="reports" size={15} />
            <span>Case file</span>
          </button>
          <button
            type="button"
            className={`hud-tool hud-motion ${motion ? "is-on" : ""}`}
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
          <button type="button" className="hud-tool hud-index" onClick={() => setSectorMap(true)} aria-label="Open sector index">
            <Icon name="menu" size={16} />
            <span>Sectors</span>
          </button>
        </div>
      </header>

      <div className="hud-frame" aria-hidden="true">
        <span className="hud-bracket hud-bracket--tl" />
        <span className="hud-bracket hud-bracket--tr" />
        <span className="hud-bracket hud-bracket--bl" />
        <span className="hud-bracket hud-bracket--br" />
        <div className="hud-reticle">
          <i />
          <i />
          <i />
          <i />
        </div>
        <span className="hud-scan" />
      </div>

      <div className="cockpit-stage">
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

        <div className={`console-chrome ${consoleOpen ? "is-open" : ""}`} aria-hidden={!consoleOpen}>
          <div className="console-chrome__title">
            <span>Instrument bay / {current.index}</span>
            <b>{current.label}</b>
          </div>
          <div className="console-chrome__meta">
            <span>{snapshot.accounts} accounts · {snapshot.routes} routes · {snapshot.cut} cut edges · 0 writes</span>
            <button
              type="button"
              className="console-close"
              onClick={() => setConsoleOpen(false)}
              tabIndex={consoleOpen ? 0 : -1}
            >
              <Icon name="close" size={15} />Close bay
            </button>
          </div>
        </div>
      </div>

      <footer className="hud-deck">
        <div className="deck-feed" aria-hidden="true">
          <span className="deck-live"><i />Live feed</span>
          <div className="deck-feed-mask">
            <div className="deck-feed-track">
              {[0, 1].map((copy) => (
                <span key={copy}>
                  {DECK_TICKER.map((item, index) => (
                    <Fragment key={`${copy}-${index}`}>
                      <b>{item}</b>
                      <em>◆</em>
                    </Fragment>
                  ))}
                </span>
              ))}
            </div>
          </div>
        </div>

        <nav className="deck-nav" aria-label="Sectors">
          {modules.map((module) => (
            <button
              key={module.id}
              type="button"
              className={module.id === view ? "is-active" : undefined}
              aria-current={module.id === view ? "page" : undefined}
              onClick={() => navigate(module.id as ViewId)}
            >
              <span>{module.index}</span>
              <b>{module.label}</b>
            </button>
          ))}
        </nav>

        <button
          type="button"
          className={`deck-console ${consoleOpen ? "is-active" : ""}`}
          onClick={() => setConsoleOpen((value) => !value)}
          aria-expanded={consoleOpen}
        >
          <span>{consoleOpen ? "Collapse bay" : "Instrument bay"}</span>
          <Icon name={consoleOpen ? "collapse" : "expand"} size={15} />
        </button>
      </footer>

      {sectorMap ? (
        <div className="sector-map" role="dialog" aria-modal="true" aria-label="Sector index">
          <button type="button" className="sector-map__scrim" aria-label="Close sector index" onClick={() => setSectorMap(false)} />
          <div className="sector-map__panel">
            <header className="sector-map__head">
              <span>Sector index / Apsis orbital observatory</span>
              <button type="button" className="console-close" onClick={() => setSectorMap(false)}>
                <Icon name="close" size={15} />Close
              </button>
            </header>
            <nav className="sector-map__list" aria-label="Sectors">
              {modules.map((module) => (
                <button
                  key={module.id}
                  type="button"
                  className={module.id === view ? "is-active" : undefined}
                  aria-current={module.id === view ? "page" : undefined}
                  onClick={() => navigate(module.id as ViewId)}
                >
                  <span className="sector-map__num">{module.index}</span>
                  <span className="sector-map__name">{module.label}</span>
                  <span className="sector-map__detail">{module.detail}</span>
                  <Icon name="arrow" size={16} />
                </button>
              ))}
            </nav>
            <footer className="sector-map__foot">
              <span>{snapshot.accounts} accounts</span>
              <span>{snapshot.identities.toLocaleString("en-US")} identities</span>
              <span>{snapshot.routes} routes</span>
              <span>0 writes</span>
            </footer>
          </div>
        </div>
      ) : null}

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
      <span className="sr-only">{snapshotDate}</span>
    </div>
  );
}
