import { Component, Fragment, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { CommandPalette } from "./CommandPalette";
import {
  commands,
  engineLabel,
  fleet,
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

const SHORTCUT_GROUPS: { title: string; rows: { keys: string[]; label: string }[] }[] = [
  {
    title: "Move",
    rows: [
      { keys: ["1 – 8"], label: "Jump straight to a sector" },
      { keys: ["S"], label: "Open the sector index" },
      { keys: ["⌘K", "Ctrl K"], label: "Command palette — views, accounts, ids, actions" },
      { keys: ["B"], label: "Rise or collapse the instrument bay" },
      { keys: ["Esc"], label: "Close the top overlay or stop the tour" },
    ],
  },
  {
    title: "View",
    rows: [
      { keys: ["F"], label: "Focus mode — slide the cockpit chrome away" },
      { keys: ["T"], label: "Orbit tour — auto-advance through all eight sectors" },
      { keys: ["M"], label: "Pause or resume motion" },
      { keys: ["C"], label: "Open the case file and reports" },
      { keys: ["?"], label: "Toggle this keyboard map" },
    ],
  },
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

function MissionClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const two = (value: number) => String(value).padStart(2, "0");
  const stamp = `${two(now.getUTCHours())}:${two(now.getUTCMinutes())}:${two(now.getUTCSeconds())} UTC`;
  return (
    <time className="hud-clock" dateTime={now.toISOString()}>
      <i aria-hidden="true" />
      {stamp}
    </time>
  );
}

class ViewBoundary extends Component<
  { children: ReactNode; onReset: () => void },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error("Apsis instrument error", error);
  }

  render() {
    if (this.state.failed) {
      return (
        <div className="view-fault" role="alert">
          <p className="act-eyebrow"><i aria-hidden="true" />Instrument interrupted</p>
          <h1 className="hero-mix">
            <span className="hero-mix__line"><span className="mix-serif">Signal lost.</span></span>
            <span className="hero-mix__line hero-mix__line--caps">re-enter <b>orbit.</b></span>
          </h1>
          <p className="lede">
            This instrument hit an unexpected error. The fleet data is untouched; return to the
            overview to continue the read-only run.
          </p>
          <div className="actions">
            <button type="button" className="btn primary" onClick={this.props.onReset}>
              <Icon name="overview" />Return to overview
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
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
  const [focusMode, setFocusMode] = useState(false);
  const [tour, setTour] = useState(false);
  const [shortcuts, setShortcuts] = useState(false);
  const [note, setNote] = useState("");
  const timer = useRef<number | undefined>(undefined);
  const stageRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLElement>(null);
  const scrollLock = useRef(0);

  const scrollStageTo = (target: "top" | "bay") => {
    const stage = stageRef.current;
    if (!stage) return;
    scrollLock.current = performance.now() + 850;
    const reduce = !motion || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const behavior: ScrollBehavior = reduce ? "auto" : "smooth";
    if (window.matchMedia("(max-width: 900px)").matches) {
      const bay = stage.querySelector<HTMLElement>(".view-body");
      if (target === "bay" && bay) {
        window.scrollTo({ top: bay.getBoundingClientRect().top + window.scrollY - 64, behavior });
      } else {
        window.scrollTo({ top: 0, behavior });
      }
      return;
    }
    if (target === "bay") {
      const bay = stage.querySelector<HTMLElement>(".view-body");
      if (bay) {
        const top = bay.getBoundingClientRect().top - stage.getBoundingClientRect().top + stage.scrollTop;
        stage.scrollTo({ top, behavior });
      }
    } else {
      stage.scrollTo({ top: 0, behavior });
    }
  };

  const notify = (message: string) => {
    setNote(message);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setNote(""), 2400);
  };

  const goTo = (next: ViewId) => {
    setView(next);
    setConsoleOpen(false);
    setSectorMap(false);
    setCaseOpen(false);
    setShortcuts(false);
    if (window.location.hash !== `#/${next}`) {
      window.history.pushState(null, "", `#/${next}`);
    }
    stageRef.current?.scrollTo({ top: 0 });
    window.scrollTo(0, 0);
  };

  const navigate = (next: ViewId) => {
    setTour(false);
    goTo(next);
  };

  const toggleBay = (next?: boolean) => {
    const resolved = typeof next === "boolean" ? next : !consoleOpen;
    setConsoleOpen(resolved);
    if (resolved) {
      setFocusMode(false);
      setTour(false);
    }
    scrollStageTo(resolved ? "bay" : "top");
  };

  const toggleFocus = () => {
    const next = !focusMode;
    setFocusMode(next);
    if (next) {
      setConsoleOpen(false);
      setSectorMap(false);
      setPalette(false);
      setShortcuts(false);
      setCaseOpen(false);
      scrollStageTo("top");
    }
    notify(next ? "Focus mode on · F to exit" : "Cockpit restored");
  };

  const toggleTour = () => {
    const next = !tour;
    setTour(next);
    if (next) {
      setConsoleOpen(false);
      setSectorMap(false);
      setPalette(false);
      setCaseOpen(false);
      setShortcuts(false);
      setFocusMode(false);
      scrollStageTo("top");
      notify("Orbit tour started · every 9s");
    } else {
      notify("Orbit tour stopped");
    }
  };

  const toggleMotion = () => {
    const next = !motion;
    setMotion(next);
    notify(next ? "Motion on" : "Motion paused");
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      notify("View link copied");
    } catch {
      notify("Copy blocked by the browser");
    }
  };

  const exportSnapshot = () => {
    const payload = {
      generated: generatedLabel,
      engine: engineLabel,
      snapshot,
      fleet,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "apsis-snapshot.json";
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    notify("Snapshot JSON exported");
  };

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
    const stage = stageRef.current;
    if (!stage) return;
    const onScroll = () => {
      const ratio = Math.max(0, Math.min(1, stage.scrollTop / Math.max(1, stage.scrollHeight - stage.clientHeight)));
      if (progressRef.current) progressRef.current.style.transform = `scaleX(${ratio.toFixed(4)})`;
      if (window.matchMedia("(max-width: 900px)").matches) return;
      if (performance.now() < scrollLock.current) return;
      const bay = stage.querySelector<HTMLElement>(".view-body");
      if (!bay) return;
      const bayTop =
        bay.getBoundingClientRect().top - stage.getBoundingClientRect().top + stage.scrollTop;
      const inBay = stage.scrollTop > Math.min(bayTop * 0.55, stage.clientHeight * 0.5);
      setConsoleOpen((value) => (value === inBay ? value : inBay));
    };
    stage.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => stage.removeEventListener("scroll", onScroll);
  }, [view]);

  // Orbit tour: advance to the next sector while the user lets it fly.
  useEffect(() => {
    if (!tour) return;
    const timerId = window.setTimeout(() => {
      const index = modules.findIndex((module) => module.id === view);
      const next = modules[(index + 1) % modules.length];
      goTo(next.id as ViewId);
    }, 9000);
    return () => window.clearTimeout(timerId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tour, view]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        !!target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);
      const key = event.key.toLowerCase();
      const mod = event.metaKey || event.ctrlKey;

      if (mod && key === "k") {
        event.preventDefault();
        setPalette((value) => !value);
        return;
      }
      if (event.key === "Escape") {
        setPalette(false);
        setSectorMap(false);
        setCaseOpen(false);
        setConsoleOpen(false);
        setShortcuts(false);
        setTour(false);
        setFocusMode(false);
        return;
      }
      if (typing || mod || event.altKey) return;
      if (palette || caseOpen) return;
      if (shortcuts) {
        if (event.key === "?") setShortcuts(false);
        return;
      }
      if (event.key === "?") {
        event.preventDefault();
        setShortcuts(true);
        setSectorMap(false);
        return;
      }
      if (key === "b") {
        event.preventDefault();
        toggleBay();
        return;
      }
      if (key === "f") {
        event.preventDefault();
        toggleFocus();
        return;
      }
      if (key === "t") {
        event.preventDefault();
        toggleTour();
        return;
      }
      if (key === "m") {
        event.preventDefault();
        toggleMotion();
        return;
      }
      if (key === "s") {
        event.preventDefault();
        setSectorMap((value) => !value);
        return;
      }
      if (key === "c") {
        event.preventDefault();
        openCase();
        return;
      }
      if (/^[1-8]$/.test(event.key)) {
        const module = modules[Number(event.key) - 1];
        if (module) {
          event.preventDefault();
          navigate(module.id as ViewId);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [palette, caseOpen, shortcuts, consoleOpen, focusMode, tour, motion, view]);

  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current);
  }, []);

  // Pointer parallax for the cockpit layers (CSS variables --mx/--my, -1..1).
  // Throttled to ~20Hz and disabled for reduced motion; the 3D canvas keeps its
  // own smooth drag instead of doubling the per-pointer style recalc.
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
    let last = 0;
    const apply = (time: number) => {
      raf = 0;
      if (time - last < 48) {
        raf = requestAnimationFrame(apply);
        return;
      }
      last = time;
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
    setTour(false);
    setAccount(key);
    setView("path");
    setConsoleOpen(false);
    setSectorMap(false);
    setCaseOpen(false);
    const next = `#/path?account=${encodeURIComponent(key)}`;
    if (window.location.hash !== next) {
      window.history.pushState(null, "", next);
    }
    stageRef.current?.scrollTo({ top: 0 });
    window.scrollTo(0, 0);
  };

  const current = modules.find((module) => module.id === view) ?? modules[0];
  const currentIndex = modules.findIndex((module) => module.id === view);
  const prevSector = modules[(currentIndex - 1 + modules.length) % modules.length];
  const nextSector = modules[(currentIndex + 1) % modules.length];

  return (
    <div
      className={`app cockpit ${motion ? "" : "motion-off"} ${consoleOpen ? "console-open" : ""} ${focusMode ? "focus-mode" : ""} ${tour ? "tour-on" : ""}`.trim()}
      data-view={view}
    >
      <div className="c-field" aria-hidden="true">
        <span className="c-nebula c-nebula--a" />
        <span className="c-nebula c-nebula--b" />
        <span className="c-nebula c-nebula--c" />
        <span className="c-aurora c-aurora--a" />
        <span className="c-aurora c-aurora--b" />
        <span className="c-orbit c-orbit--a" />
        <span className="c-orbit c-orbit--b" />
        <span className="c-stars" />
        <span className="c-stars c-stars--far" />
        <span className="c-grid" />
        <span className="c-comet c-comet--a" />
        <span className="c-comet c-comet--b" />
        <span className="c-grain" />
      </div>

      <a className="skip" href="#main">Skip to workbench</a>
      <span className="scroll-progress" aria-hidden="true"><i ref={progressRef} /></span>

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

        <div className="hud-sector">
          <span className="hud-sector-code">SEC {current.index}</span>
          <b>{current.label}</b>
          <i aria-hidden="true" />
          <span className="hud-sector-live">Read-only</span>
          <MissionClock />
        </div>

        <div className="hud-tools">
          <button
            type="button"
            className="hud-tool"
            onClick={() => setPalette(true)}
            aria-label="Search or jump"
            aria-keyshortcuts="Meta+K Control+K"
          >
            <Icon name="search" size={15} />
            <span>Search</span>
            <kbd>⌘K</kbd>
          </button>
          <button
            type="button"
            className="hud-tool"
            onClick={openCase}
            aria-label="Open case file reports"
            aria-keyshortcuts="C"
          >
            <Icon name="reports" size={15} />
            <span>Case file</span>
          </button>
          <button
            type="button"
            className={`hud-tool hud-motion ${motion ? "is-on" : ""}`}
            aria-pressed={motion}
            aria-label={motion ? "Pause motion" : "Enable motion"}
            aria-keyshortcuts="M"
            onClick={toggleMotion}
          >
            <i />
            <span>Motion</span>
          </button>
          <button
            type="button"
            className="hud-tool hud-index"
            onClick={() => setSectorMap(true)}
            aria-label="Open sector index"
            aria-keyshortcuts="S"
          >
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

      <div className="cockpit-stage" ref={stageRef}>
        <main id="main" key={view} className="view-wrap">
          <ViewBoundary key={view} onReset={() => navigate("overview")}>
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
          </ViewBoundary>

          <nav className="console-footer" aria-label="Sector navigation">
            <button type="button" className="console-step console-step--prev" onClick={() => navigate(prevSector.id as ViewId)}>
              <Icon name="arrow" size={16} />
              <span><em>Previous sector</em><b>{prevSector.index} · {prevSector.label}</b></span>
            </button>
            <button type="button" className="console-top" onClick={() => toggleBay(false)}>
              <Icon name="arrow" size={14} />Back to hero
            </button>
            <button type="button" className="console-step console-step--next" onClick={() => navigate(nextSector.id as ViewId)}>
              <span><em>Next sector</em><b>{nextSector.index} · {nextSector.label}</b></span>
              <Icon name="arrow" size={16} />
            </button>
          </nav>
        </main>

        <div className={`console-chrome ${consoleOpen ? "is-open" : ""}`} aria-hidden={!consoleOpen}>
          <div className="console-chrome__title">
            <span>Data console / {current.index}</span>
            <b>{current.label}</b>
          </div>
          <div className="console-chrome__meta">
            <span>{snapshot.accounts} accounts · {snapshot.routes} routes · {snapshot.cut} cut edges · 0 writes</span>
            <button
              type="button"
              className="console-close console-back"
              onClick={() => toggleBay(false)}
              tabIndex={consoleOpen ? 0 : -1}
            >
              <Icon name="arrow" size={14} />Back to hero
            </button>
          </div>
        </div>

        {!consoleOpen && !focusMode ? (
          <button type="button" className="scroll-cue" onClick={() => toggleBay(true)} aria-label="Scroll to the data console">
            <span>Scroll to explore</span>
            <i aria-hidden="true" />
          </button>
        ) : null}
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
              aria-label={`${module.index} ${module.label}`}
              onClick={() => navigate(module.id as ViewId)}
            >
              <span>{module.index}</span>
              <b>{module.label}</b>
            </button>
          ))}
        </nav>

        <div className="deck-utils">
          <button
            type="button"
            className={`deck-icon ${tour ? "is-active" : ""}`.trim()}
            aria-label={tour ? "Stop orbit tour" : "Start orbit tour"}
            aria-pressed={tour}
            aria-keyshortcuts="T"
            title="Orbit tour · T"
            onClick={toggleTour}
          >
            <Icon name={tour ? "pause" : "play"} size={14} />
          </button>
          <button
            type="button"
            className={`deck-icon ${focusMode ? "is-active" : ""}`.trim()}
            aria-label="Enter focus mode"
            aria-pressed={focusMode}
            aria-keyshortcuts="F"
            title="Focus mode · F"
            onClick={toggleFocus}
          >
            <Icon name="focus" size={15} />
          </button>
          <button
            type="button"
            className="deck-icon"
            aria-label="Open keyboard shortcuts"
            aria-keyshortcuts="?"
            title="Keyboard map · ?"
            onClick={() => setShortcuts(true)}
          >
            <Icon name="keys" size={15} />
          </button>
        </div>
      </footer>

      {focusMode ? (
        <button
          type="button"
          className="focus-exit"
          aria-label="Exit focus mode"
          onClick={() => {
            setFocusMode(false);
            notify("Cockpit restored");
          }}
        >
          <Icon name="focus" size={14} />
          <span>Exit focus</span>
          <kbd>F</kbd>
        </button>
      ) : null}

      {tour ? (
        <div className="tour-hud" role="status" aria-live="polite">
          <span className="tour-hud__live"><i aria-hidden="true" />Orbit tour</span>
          <b>{current.index} / {String(modules.length).padStart(2, "0")} · {current.label}</b>
          <span className="tour-hud__bar" aria-hidden="true"><i key={view} /></span>
          <button type="button" className="tour-hud__stop" onClick={toggleTour} aria-label="Stop orbit tour">
            <Icon name="pause" size={12} />Stop
          </button>
        </div>
      ) : null}

      {sectorMap ? (
        <div className="sector-map" role="dialog" aria-modal="true" aria-label="Sector index">
          <button type="button" className="sector-map__scrim" aria-label="Close sector index" onClick={() => setSectorMap(false)} />
          <div className="sector-map__panel">
            <header className="sector-map__head">
              <span>Sector index / Apsis orbital observatory</span>
              <div className="sector-map__actions">
                <button
                  type="button"
                  className="console-close"
                  onClick={() => {
                    setSectorMap(false);
                    setShortcuts(true);
                  }}
                >
                  <Icon name="keys" size={15} />Keys
                </button>
                <button type="button" className="console-close" onClick={() => setSectorMap(false)}>
                  <Icon name="close" size={15} />Close
                </button>
              </div>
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
              <button
                type="button"
                className="text-link"
                onClick={() => {
                  setSectorMap(false);
                  setTour(true);
                  setFocusMode(false);
                }}
              >
                <Icon name="play" size={12} />Auto tour
              </button>
              <button
                type="button"
                className="text-link"
                onClick={() => {
                  setSectorMap(false);
                  toggleFocus();
                }}
              >
                <Icon name="focus" size={12} />Focus mode
              </button>
            </footer>
          </div>
        </div>
      ) : null}

      {shortcuts ? (
        <div className="keys-map" role="dialog" aria-modal="true" aria-label="Keyboard shortcuts">
          <button
            type="button"
            className="sector-map__scrim"
            aria-label="Close keyboard shortcuts"
            onClick={() => setShortcuts(false)}
          />
          <section className="keys-map__panel">
            <header className="keys-map__head">
              <div>
                <span>Cockpit keys / quick commands</span>
                <b>Fly the observatory without leaving the instrument.</b>
              </div>
              <button type="button" className="console-close" onClick={() => setShortcuts(false)}>
                <Icon name="close" size={15} />Close
              </button>
            </header>
            <div className="keys-map__grid">
              {SHORTCUT_GROUPS.map((group) => (
                <div key={group.title} className="keys-map__group">
                  <h3>{group.title}</h3>
                  <dl>
                    {group.rows.map((row) => (
                      <div key={row.label}>
                        <dt>{row.keys.map((key) => <kbd key={key}>{key}</kbd>)}</dt>
                        <dd>{row.label}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ))}
            </div>
            <footer className="keys-map__foot">
              <span>Shortcuts pause while you are typing in a field.</span>
              <span><kbd>?</kbd> toggle <kbd>esc</kbd> close</span>
            </footer>
          </section>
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
        motion={motion}
        bayOpen={consoleOpen}
        focusMode={focusMode}
        tour={tour}
        onToggleBay={() => toggleBay()}
        onToggleFocus={toggleFocus}
        onToggleTour={toggleTour}
        onToggleMotion={toggleMotion}
        onShowShortcuts={() => {
          setPalette(false);
          setShortcuts(true);
        }}
        onCopyLink={copyLink}
        onExportSnapshot={exportSnapshot}
      />

      <div className={`toast ${note ? "show" : ""}`} role="status" aria-live="polite">{note}</div>
      <span className="sr-only">{snapshotDate}</span>
    </div>
  );
}
