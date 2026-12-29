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
import { Ambient } from "./Ambient";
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

const RAIL_SUB: Record<string, string> = {
  overview: "Fleet posture",
  survey: "Exposure",
  path: "Escalation",
  atlas: "Identities",
  drift: "Snapshot diff",
  commands: "Recorded runs",
  extensions: "Primitives",
  blueprint: "Whole system",
};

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
  const [progress, setProgress] = useState(0);
  const timer = useRef<number | undefined>(undefined);

  const resetScroll = () => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
  };

  useEffect(() => {
    const onHash = () => {
      setView(readView());
      const nextAccount = readAccountParam();
      if (nextAccount) setAccountKey(nextAccount);
      setCaseOpen(readCaseParam());
      resetScroll();
    };
    window.addEventListener("hashchange", onHash);
    window.addEventListener("popstate", onHash);
    return () => {
      window.removeEventListener("hashchange", onHash);
      window.removeEventListener("popstate", onHash);
    };
  }, []);

  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const root = document.documentElement;
      const max = root.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0);
    };
    const request = () => {
      if (!frame) frame = window.requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(request) : null;
    observer?.observe(document.body);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
      observer?.disconnect();
    };
  }, [view]);

  useEffect(() => {
    const current = modules.find((module) => module.id === view);
    document.title = `Apsis - ${current?.label ?? "Cloud Identity Workbench"}`;
  }, [view]);

  useEffect(() => {
    let frame = 0;
    let last: PointerEvent | null = null;
    const apply = () => {
      frame = 0;
      const event = last;
      if (!event) return;
      const target = (event.target as Element | null)?.closest?.(".panel, .kpi") as HTMLElement | null;
      if (!target) return;
      const rect = target.getBoundingClientRect();
      target.style.setProperty("--mx", `${Math.round(event.clientX - rect.left)}px`);
      target.style.setProperty("--my", `${Math.round(event.clientY - rect.top)}px`);
    };
    const onMove = (event: PointerEvent) => {
      last = event;
      if (!frame) frame = window.requestAnimationFrame(apply);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    const panels = Array.from(document.querySelectorAll<HTMLElement>("#main .panel"));
    if (!panels.length) return;
    if (!motion || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      panels.forEach((panel) => panel.classList.add("is-in"));
      return;
    }
    panels.forEach((panel) => panel.classList.add("reveal"));
    let frame = 0;
    const showVisible = () => {
      frame = 0;
      panels.forEach((panel) => {
        if (panel.classList.contains("is-in")) return;
        const rect = panel.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.94 && rect.bottom > 0) panel.classList.add("is-in");
      });
    };
    const request = () => {
      if (!frame) frame = window.requestAnimationFrame(showVisible);
    };
    request();
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    return () => {
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [view, motion]);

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
    resetScroll();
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
  const tickerItems = [
    `${snapshot.accounts} accounts`,
    `${snapshot.identities.toLocaleString("en-US")} identities`,
    `${snapshot.routes} routes`,
    `${snapshot.cut} cut edges`,
    `${snapshot.events.toLocaleString("en-US")} events`,
    "0 writes",
    `snapshot ${generatedLabel}`,
    "read-only",
  ];

  return (
    <div className={`app ${motion ? "" : "motion-off"}`} data-view={view}>
      <div className="bg-aurora" aria-hidden="true" />
      <Ambient motion={motion} view={view} />
      <div className="bg-grid" aria-hidden="true" />
      <div className="bg-strata" aria-hidden="true" />

      <a className="skip" href="#main">Skip to workbench</a>

      <aside className={`rail ${rail ? "is-open" : ""}`} aria-label="Primary">
        <div className="rail-head">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">
              <img src="./favicon.svg" alt="" width={34} height={34} />
              <i />
            </span>
            <div>
              <b>Apsis</b>
              <span>Orbital identity almanac</span>
            </div>
          </div>
          <button type="button" className="rail-close" onClick={() => setRail(false)} aria-label="Close navigation">
            <Icon name="close" />
          </button>
        </div>

        <div className="rail-edition" aria-hidden="true">
          <span>Vol. 01</span>
          <i />
          <span>Eight plates</span>
        </div>

        <p className="rail-caption">Index / plates</p>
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
              <Icon name={module.id as IconName} size={15} />
              <span className="rail-label">
                <b>{module.label}</b>
                <em>{RAIL_SUB[module.id] ?? module.detail}</em>
              </span>
              <i className="rail-node" aria-hidden="true" />
            </button>
          ))}
        </nav>

        <div className="rail-orbit" aria-hidden="true">
          <span className="rail-orbit-dial">
            <i />
            <b>{current.index}</b>
          </span>
          <div>
            <small>Now reading</small>
            <strong>{current.label}</strong>
            <span>{current.detail}</span>
          </div>
        </div>

        <div className="rail-note">
          <div className="rail-note__top">
            <span>Ephemeris</span>
            <em><i aria-hidden="true" />Read-only</em>
          </div>
          <b>{generatedLabel.split(" / ")[0]}</b>
          <em className="rail-note__time">{generatedLabel.split(" / ")[1]} / 0 writes</em>
          <p>The workbench never writes to an account.</p>
        </div>

        <div className="rail-foot">
          <div className="rail-metrics">
            <div><b>{snapshot.accounts}</b><span>accounts</span></div>
            <div><b>{snapshot.identities.toLocaleString("en-US")}</b><span>identities</span></div>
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
        <div className="top-stack">
        <header className="topbar">
          <div className="crumb">
            <button type="button" className="rail-toggle" onClick={() => setRail(true)} aria-label="Open navigation">
              <Icon name="menu" />
            </button>
            <b>Apsis</b>
            <span className="crumb-sep">/</span>
            <span className="crumb-index">{current.index}</span>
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
          <span className="scroll-progress" style={{ transform: `scaleX(${progress})` }} aria-hidden="true" />
        </header>
        <div className="ticker" aria-hidden="true">
          <div className="ticker-track">
            {[0, 1].map((copy) => (
              <span className="ticker-group" key={copy}>
                {tickerItems.map((item) => (
                  <span key={item}><i />{item}</span>
                ))}
              </span>
            ))}
          </div>
        </div>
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
