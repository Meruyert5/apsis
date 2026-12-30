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
import { Icon } from "./ui";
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
  const [indexOpen, setIndexOpen] = useState(false);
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
        setIndexOpen(false);
        setCaseOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current);
  }, []);

  // scroll-linked stage parallax: one passive, rAF-throttled listener per view
  useEffect(() => {
    if (!motion || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      document.documentElement.style.setProperty("--sp", "0");
      return;
    }
    let raf = 0;
    const update = () => {
      raf = 0;
      const stage = document.querySelector(".act-stage");
      if (!stage) return;
      const h = stage.clientHeight || 720;
      const p = Math.max(0, Math.min(1, window.scrollY / (h * 0.92)));
      document.documentElement.style.setProperty("--sp", p.toFixed(3));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      document.documentElement.style.setProperty("--sp", "0");
    };
  }, [view, motion]);

  const notify = (message: string) => {
    setNote(message);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setNote(""), 2400);
  };

  const navigate = (next: ViewId) => {
    setView(next);
    setIndexOpen(false);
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
      <div className="n-field" aria-hidden="true">
        <span className="n-nebula n-nebula--a" />
        <span className="n-nebula n-nebula--b" />
        <span className="n-nebula n-nebula--c" />
        <span className="n-stars" />
        <span className="n-grain" />
      </div>

      <a className="skip" href="#main">Skip to workbench</a>

      <header className="masthead">
        <div className="masthead-inner">
          <button type="button" className="mast-brand" onClick={() => navigate("overview")} aria-label="Apsis — overview">
            <span className="mast-mark" aria-hidden="true">
              <img src="./favicon.svg" alt="" width={22} height={22} />
            </span>
            <span className="mast-word">Apsis</span>
          </button>

          <nav className="mast-nav" aria-label="Views">
            {modules.map((module) => (
              <button
                key={module.id}
                type="button"
                className={module.id === view ? "is-active" : undefined}
                aria-current={module.id === view ? "page" : undefined}
                onClick={() => navigate(module.id as ViewId)}
              >
                <span>{module.index}</span>
                {module.label}
              </button>
            ))}
          </nav>

          <div className="mast-actions">
            <button type="button" className="mast-search" onClick={() => setPalette(true)} aria-label="Search or jump">
              <Icon name="search" size={15} />
              <span>Search</span>
              <kbd>⌘K</kbd>
            </button>
            <button type="button" className="mast-case" onClick={openCase} aria-label="Open case file reports">
              <Icon name="reports" size={15} />
              <span>Case file</span>
            </button>
            <button
              type="button"
              className={`mast-motion ${motion ? "is-on" : ""}`}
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
            <span className="mast-avatar" aria-hidden="true">MO</span>
            <button
              type="button"
              className="mast-index"
              onClick={() => setIndexOpen(true)}
              aria-label="Open chapter index"
              aria-expanded={indexOpen}
            >
              <Icon name="menu" size={16} />
              <span>Index</span>
            </button>
          </div>
        </div>
      </header>

      {indexOpen ? (
        <div className="chapters" role="dialog" aria-modal="true" aria-label="Chapter index">
          <button type="button" className="chapters-scrim" aria-label="Close chapter index" onClick={() => setIndexOpen(false)} />
          <div className="chapters-inner">
            <div className="chapters-head">
              <span>Apsis — eight acts / one cut</span>
              <button type="button" className="chapters-close" onClick={() => setIndexOpen(false)} aria-label="Close chapter index">
                <Icon name="close" size={18} />
              </button>
            </div>
            <nav className="chapters-list" aria-label="Chapters">
              {modules.map((module) => (
                <button
                  key={module.id}
                  type="button"
                  className={module.id === view ? "is-active" : undefined}
                  aria-current={module.id === view ? "page" : undefined}
                  onClick={() => {
                    setIndexOpen(false);
                    navigate(module.id as ViewId);
                  }}
                >
                  <span className="chapters-num">{module.index}</span>
                  <span className="chapters-name">{module.label}</span>
                  <span className="chapters-detail">{module.detail}</span>
                  <Icon name="arrow" size={20} />
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setIndexOpen(false);
                  openCase();
                }}
              >
                <span className="chapters-num">✦</span>
                <span className="chapters-name">Case file</span>
                <span className="chapters-detail">Reports, citations, triage, timeline, cut simulator</span>
                <Icon name="arrow" size={20} />
              </button>
            </nav>
            <footer className="chapters-foot">
              <span>{snapshot.accounts} accounts</span>
              <span>{snapshot.identities.toLocaleString("en-US")} identities</span>
              <span>{snapshot.routes} routes</span>
              <span>{snapshot.cut} cut edges</span>
              <span>0 writes</span>
            </footer>
          </div>
        </div>
      ) : null}

      <div className="app-main">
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
          <span className="foot-brand">Apsis <i>—</i> Cloud identity workbench <i>—</i> 2026</span>
          <span>{snapshot.accounts} accounts · {snapshot.identities.toLocaleString("en-US")} identities · {snapshot.routes} routes · {snapshot.cut} edges · {snapshot.events.toLocaleString("en-US")} events</span>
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
