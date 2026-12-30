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
      const h = stage.clientHeight || 700;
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
  const [datePart, timePart] = generatedLabel.split(" / ");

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

      <aside className={`rail ${rail ? "is-open" : ""}`} aria-label="Contents">
        <div className="rail-top">
          <button type="button" className="brand" onClick={() => navigate("overview")} aria-label="Apsis — overview">
            <span className="brand-orb" aria-hidden="true">
              <img src="./favicon.svg" alt="" width={26} height={26} />
            </span>
            <span className="brand-copy">
              <b>Apsis</b>
              <em>Cloud identity observatory</em>
            </span>
          </button>
          <button type="button" className="rail-close" onClick={() => setRail(false)} aria-label="Close contents">
            <Icon name="close" />
          </button>
        </div>

        <p className="rail-caption">Contents</p>
        <nav className="rail-nav" aria-label="Views">
          {modules.map((module) => (
            <button
              key={module.id}
              type="button"
              className={module.id === view ? "is-active" : undefined}
              aria-current={module.id === view ? "page" : undefined}
              onClick={() => {
                setRail(false);
                navigate(module.id as ViewId);
              }}
            >
              <span className="rail-dot" aria-hidden="true" />
              <span className="rail-num">{module.index}</span>
              <span className="rail-name">{module.label}</span>
            </button>
          ))}
        </nav>

        <div className="rail-tools">
          <button type="button" className="rail-tool" onClick={() => { setRail(false); setPalette(true); }}>
            <span>Commands</span>
            <kbd>Ctrl K</kbd>
          </button>
          <button
            type="button"
            className={`rail-tool ${motion ? "is-on" : ""}`}
            aria-pressed={motion}
            onClick={() => {
              const next = !motion;
              setMotion(next);
              notify(next ? "Motion on" : "Motion paused");
            }}
          >
            <span>Motion</span>
            <kbd>{motion ? "On" : "Paused"}</kbd>
          </button>
          <button type="button" className="rail-tool" onClick={() => { setRail(false); openCase(); }}>
            <span>Case file</span>
            <kbd>↗</kbd>
          </button>
        </div>

        <div className="rail-phase">
          <span className="phase-orb" aria-hidden="true"><i /></span>
          <span className="phase-copy">
            <em>Snapshot / read-only</em>
            <b>{datePart}</b>
            <span>{timePart} / 0 writes</span>
          </span>
        </div>

        <div className="rail-meta">
          <span>Apsis</span>
          <span>Est. 2026</span>
        </div>
      </aside>

      {rail ? (
        <button type="button" className="rail-scrim" onClick={() => setRail(false)} aria-label="Close contents overlay" />
      ) : null}

      <div className="app-main">
        <div className="mobile-bar">
          <button type="button" className="mobile-menu" onClick={() => setRail(true)} aria-label="Open contents">
            <Icon name="menu" size={18} />
          </button>
          <span className="mobile-brand">Apsis</span>
          <button type="button" className="mobile-search" onClick={() => setPalette(true)} aria-label="Search or jump">
            <Icon name="search" size={16} />
          </button>
        </div>

        <div className="folio" aria-hidden="true">
          <span className="folio-left"><i /> Apsis / Orbital field guide</span>
          <span className="folio-mid">{current.index} — {current.label}</span>
          <span className="folio-right">Cool run / {datePart}</span>
        </div>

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
          <span className="foot-brand">Apsis <i>—</i> Orbital field guide <i>—</i> 2026</span>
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
