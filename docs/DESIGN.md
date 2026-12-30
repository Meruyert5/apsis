# Apsis — design system (Orbital Cockpit)

Apsis is a cloud identity workbench: a read-only control surface over a synthetic
64-account AWS-style identity graph. **Orbital Cockpit** is the current visual system:
a cinematic space cockpit built around the original baseline 3D planet scenes.

- **Bridge** — a full-viewport live 3D scene behind a fixed HUD canopy: top command
  bar, corner brackets, targeting reticle, scan sweep, right-hand telemetry rails,
  and a bottom command deck carrying the live feed, eight-sector nav and the
  Instrument bay toggle.
- **Instrument bay** — every view's data consoles live in a deployable sheet
  (`.view-body`) that rises from the command deck on desktop. It has its own
  console chrome bar, opaque deep-space glass surface and scrollable content;
  on ≤900px the bay flows below the cockpit hero as a normal document.

Research and rejected directions are in [`REBUILD-PLAN.md`](REBUILD-PLAN.md);
interactions are in [`DASHBOARD.md`](DASHBOARD.md).

## Source files

| File | Role |
| --- | --- |
| `console/src/y2k/nocturne.css` | Core: tokens, per-view accents, deep-space field (nebula/stars/grid/grain), HUD top bar, bottom command deck, reticle/scan HUD frame, bridge layout, full-bleed 3D stage + figure overrides, hero typography, angular buttons, telemetry rails, inline KPI row, console chrome, instrument-bay sheet, expanded-figure overlay, sector index overlay, motion preferences, responsive cockpit. |
| `console/src/y2k/nocturne-views.css` | Instrument surfaces: angular panels, controls, tables, per-view console layouts, overview fleet matrix + observation slip, overlays (command palette, case drawer, sector index content), mobile flowing bay. |
| `console/src/y2k/Figure3D.tsx` | Original baseline from commit `3866934` with upgraded planet rendering: illuminated orrery/dish/ascent/atlas/drift/prism/bloom/stack/horizon scenes, drag orbit, scroll zoom, reset, fullscreen hooks, fallback. Wireframe mode and the mode switch are removed. |
| `console/src/y2k/planetSkins.ts` | Cached procedural planet/star/beam canvas textures (ocean, gas, lava worlds, clouds, granulation, plasma beams) used by `Figure3D`. |
| `console/src/y2k/figures.tsx` | Inline thematic dashboard figures: `RouteFigure` (Path escalation schematic), `DriftFigure` (before/after planet comparison), `PipelineFigure` (interactive pipeline orbit), `CoverageFigure` (radial gauge + equalizer bars), `SignalFigure` (recorded output envelope). |
| `console/src/y2k/App.tsx` | Shell: HUD top bar, HUD frame, cockpit stage, console chrome, bottom deck (feed, sector nav, utilities, bay toggle), sector index overlay, routing/deep links, command palette, case drawer, motion preference, pointer parallax. |
| `console/public/favicon.svg`, `icon-512.png`, `icon-32.png`, `apple-touch-icon.png`, `og-dashboard.png` | Ringed-planet orbiter mark matching the Orbital Cockpit (favicon + raster icons rendered from the SVG), plus a fresh 1200×630 OG capture of the live console. |
| `console/public/fonts/` | Self-hosted OFL: Space Grotesk, Syne, IBM Plex Mono, Instrument Serif roman + italic. |

Legacy `y2k.css` / `deck.css` remain deleted. No stylesheet is layered over legacy CSS.

## Colour

The field is deep void navy-teal, not monochrome blue. Each view owns a dual accent
pair (`--act` / `--act-2`) used for glow, gradient text, scan light, active nav and
focus; ember, brass, violet, orchid, sky, mint and lime provide warm/cool counterpoint.

| Token | Value | Use |
| --- | --- | --- |
| `--void` / `--ink-1` / `--ink-2` | `#03080e` / `#050d15` / `#071521` | Deep space field, bay surface, cards |
| `--surface-1/2/3` | `#081824` / `#0b2030` / `#102b3e` | Stepped panels / glass |
| `--text-1/2/3/4` | `#e9f4f6` / `#9bb6c1` / `#688693` / `#506c78` | Cool ivory/cool grey hierarchy |
| `--ion` / `--ember` / `--brass` | `#6fe7e2` / `#ff825c` / `#ffb454` | Core signal, warm counterpoint, gold readouts |
| `--ultra` / `--orchid` / `--sky` / `--mint` / `--lime` / `--moon` | `#9d8cff` / `#f07ee0` / `#5aa7ff` / `#7ff0c2` / `#c6ec8a` / `#cfd9ff` | Secondary accents across views |

| View | `--act` | `--act-2` |
| --- | --- | --- |
| Overview | `#6fe7e2` teal | `#3f8cff` electric blue |
| Survey | `#7ff0c2` mint | `#2bb6b0` teal |
| Path Map | `#6fb2ff` sky | `#7c6bff` indigo |
| Atlas | `#a995ff` violet | `#e07ee0` magenta |
| Drift | `#f07ee0` magenta | `#ff86b0` rose |
| Commands | `#ffb454` amber | `#ff7e5c` coral |
| Extensions | `#c6ec8a` lime | `#5fe0b8` teal-mint |
| Blueprint | `#cfd9ff` ice | `#7c9cff` periwinkle |

Status scale: critical `#ff6b72`, high `#ffa45c`, medium `#f1d77a`, low `#7ff0c2`,
info `#5aa7ff`. Per-view accents and text pairs were verified; `npm run audit`
re-checks real computed contrast in browser.

## Typography

| Role | Face | Notes |
| --- | --- | --- |
| Hero line 1 | Instrument Serif roman + italic accent | `clamp(46px, 5vw, 82px)`, line-height `.92` |
| Hero line 2 | Syne 800 caps | `clamp(30px, 3.4vw, 56px)`, line-height `.92`, gradient accent word (`--act → --act-2`) |
| Chapter / slip title | Instrument Serif roman + italic | `clamp(36px, 3.8vw, 58px)` in the bay; slip `clamp(24px, 2vw, 31px)` |
| Eyebrow / kicker | IBM Plex Mono 500 uppercase, diamond/dot signal | `.22em` tracking in a chamfered HUD chip |
| Lede / body | Space Grotesk 400 | 16px / 1.66 (hero), 14.5px / 1.65 (bay) |
| HUD chrome / readouts | IBM Plex Mono | 8–11px / wide tracking uppercase |
| Telemetry / KPI values | Instrument Serif + mono | Serif metrics in `--act`, mono numbers in rails |

## Shell & composition

- **HUD top bar** (`fixed`, 58px): circular orbit mark + `APSIS / ORBITAL OBSERVATORY`,
  center sector readout (`SEC 0n · label · read-only · live UTC mission clock`), right
  tools: Search (`⌘K`), Case file (`C`), Motion (`M`), Sectors (`S`). On ≤1320px the
  live label/dot compress away; on ≤900px it collapses to brand + sector label + four
  icon tools. The mission clock ticks in its own isolated component so it never
  re-renders the dashboard once per second.
- **HUD frame** (`fixed`, between top bar and deck, pointer-events none): four corner
  brackets, concentric targeting reticle aligned to the 3D body (65% / 48%), and a
  slow scan sweep. Hidden while the instrument bay is open or focus mode is on.
- **Bridge stage:** full-bleed original 3D scene (`position:absolute; inset:0`),
  left-to-right scrim over the copy column, right telemetry rail from real snapshot
  facts, and the mixed serif/caps headline, lede, angular CTA pair (`clip-path`
  chamfers), and mono meta line. Overview uses the fleet orrery in a `.plate-wrap`;
  Survey and Drift add a 6-cell inline KPI row across the base. A quiet drag/scroll
  hint sits above the Planets/Wire/Reset controls on desktop.
- **Bottom command deck** (`fixed`, 76px): live-feed marquee of real snapshot facts,
  numbered eight-sector nav (`aria-current`), a `.deck-utils` group — Orbit tour
  (`T`), Focus mode (`F`), Keyboard map (`?`) — and the Instrument bay toggle
  (`.deck-console`, `B`). Below 1040px the nav compresses to numbered pips (with full
  `aria-label`s); below 1320px the feed hides.
- **Focus mode:** slides the top bar upward and the deck downward while the bridge
  stage expands to the full viewport; the reticle dims, the copy and 3D scene stay,
  and a floating `Exit focus [F]` chip appears. Toggled by `F`, Esc or the deck icon.
- **Orbit tour:** auto-advances through all eight sectors every 9s with the same
  absence of motion; a `.tour-hud` chip above the deck shows `05 / 08 · sector`, a
  9s fill bar (keyed to the view so it restarts), and Stop (`T`/Esc). Any manual
  navigation or opening the bay stops the tour.
- **Keyboard map overlay:** `?` opens a two-column cockpit key sheet (Move / View)
  with keycap styling and focus-safe shortcuts; accessible from the deck icon or
  Sectors → Keys. Shortcuts pause while typing in inputs.
- **Instrument bay:** `.view-body` is a fixed sheet between top bar and deck
  (`transform: translateY(100%) → none` on `.console-open`, 620ms `--ease-out`),
  with a 64px console chrome bar (`Instrument bay / 0n`, label, snapshot meta,
  Close bay). Content is centered to 1440px inside 92px top padding, with an opaque
  deep-space surface so the bridge never ghosts through; each child rises in a short
  55ms stagger. On ≤900px it becomes static flow beneath the hero.
- **Sector index overlay:** full-screen blurred map of all eight sectors with giant
  Syne names, descriptions, live facts and arrow; header carries Keys + Close, footer
  carries Auto tour + Focus mode controls so mobile keeps every tool reachable.
- **Command palette (`⌘K`)** and **Case file drawer** keep their full flows in the
  cockpit's dark angular surface language. The palette now also exposes cockpit
  actions: open/collapse bay, focus mode, orbit tour, motion, export snapshot JSON,
  copy view link and keyboard shortcuts.
- **Resilience:** every view is wrapped in a keyed error boundary (`.view-fault`) that
  offers a return to Overview; WebGL init/context-loss falls back to the static SVG
  diagram; the console is free of runtime errors.

## Data consoles

- Angular **panels** (`.panel`) with 16px chamfered corners, corner accent bracket,
  header gradient in `--act`, layered radial accent background in the body and a
  subtle 28px technical grid texture; no rounded SaaS cards.
- **Thematic dashboard figures** (not just text):
  - **Path bay — RouteFigure:** an SVG ascent arc with orbit ellipses, observed-hop
    pings, active pulse/halo, flowing dash progress, CUT overlay and a legend; mobile
    hides labels while the route chain below keeps every name accessible.
  - **Drift bay — DriftFigure:** two responsive CSS planets (rose rocky before /
    ringed indigo after) with moons, animated flow arcs, `+added / -removed` delta,
    serif route counts and a status chip.
  - **Blueprint bay — PipelineFigure:** an interactive orbital pipeline — five planet
    buttons on an elliptical orbit around an Apsis core, synced with the stage
    detail (Ingest → Compose → Find → Sever → Prove).
  - **Extensions bay — CoverageFigure:** radial 100% coverage gauge with 24 ticks,
    serif cell total and an 18-bar equalizer of technique edge density.
  - **Commands bay — SignalFigure:** a 64-bar deterministic output-envelope
    waveform above the terminal output, unique to each recorded run.
  - **Overview slip:** a severity spectrum bar (critical/high/medium) with legend.
- Overview record: serif chapter heading + italic accent, **Fleet matrix** (64 cells
  coloured by severity with an observed-walk ring; hover/focus updates a live readout
  with short name, routes, identities and severity; click jumps to `#/path?account=…`)
  beside the **Observation slip** (stamped VERIFIED, snapshot meta, 0 writes).
- **Overview intelligence row** below the matrix: three real-data panels — Priority
  contacts (22 critical → top six, click to open route), Observed walk (3-node route
  schematic with observed edges pulsing and the CloudTrail window), Top primitives
  (five highest-edge techniques with proportional bars, click to Extensions).
- Survey, Path Map, Atlas, Drift, Commands, Extensions and Blueprint use their real
  data layouts inside the bay: ranking/donut, route toolbar/hops/ledger, 64-account
  rail + identity graph + inspector, snapshot diff, run library + terminal, tabbed
  technique/coverage/contract/case views, and pipeline/release state.
- **Identity graph fullscreen** (`is-graph-full`) and **figure fullscreen**
  (`.figure-panel.is-expanded`) both overlay the cockpit; expanded figures carry the
  full plate header, tags, controls and footer.

## 3D instruments

`Figure3D.tsx` keeps the original first baseline file from commit `3866934` in
structure and interaction (orbit bodies, scales, route pulses, selector rings,
drag/scroll/reset/fullscreen), with two upgrades:

- **Procedural planet skins** (`planetSkins.ts`) painted into seeded equirectangular
  canvases and cached across scene rebuilds: ocean worlds, banded gas giants with
  storms, molten lava worlds with glowing fissures, polar caps, craters, veins and
  translucent additive cloud layers. Every surface uses `MeshStandardMaterial` with
  map + bump + emissiveMap so the real scene lights, terminator and bloom shape a
  true sphere instead of a flat circle.
- **Richer instruments:** orbital rings are glowing torus tubes (plus layered
  translucent ring bands around Overview, Stack and Drift's gas giant), the Atlas /
  Path suns are granulated plasma spheres with corona arcs, the Commands pulsar has
  beamed plasma cones, plasma rings and three orbiting satellites, Atlas links are
  tubes with travelling light pulses, orbiting bodies are textured mini-worlds, and
  each scene gets a 3D starfield + coloured haze behind the system.
- **Performance/robustness carries over:** lazy-loaded 629 kB chunk, DPR capped at
  1.25/1 on low-power or ≤900px devices, composer capped at 1.0/1.2, `performance.now`
  delta (no `THREE.Clock` warning), 30fps cap, rendering paused while the bay covers
  a hero (unless expanded), `webglcontextlost` fallback, `forceContextLoss()` cleanup
  and full texture/geometry/material disposal (cached painted textures stay reusable).
  Wireframe mode and the Planets/Wire switch are removed; every view renders the
  upgraded planet scene with a single Reset control.

The full-bleed scene sits behind the HUD, masked on the copy edge, pointer-parallaxed
(`--mx` / `--my`, throttled to ~20Hz), with a floating expand button top-right and a
single Reset control bottom-right.

The **brand mark / icon** is a ringed cyan planet inside a dotted orbital reticle
with corner brackets and a small moon, on a deep-space rounded tile. The same SVG
drives the top-bar mark, favicon, PWA/apple icons (512, 180, 32 rendered from it),
and the OG image is a fresh 1200×630 capture of the live console.

## Motion

- Hero lines rise in staggered `title-rise` (70ms / 180ms); lede, actions and meta
  follow (290–400ms); view change fades 550ms; bay children stagger in 55ms steps;
  focus chip and tour HUD slide in 350–400ms; sector/keyboard maps fade-slide 300ms.
- Ambient: nebula drift (64–88s), starfield drift (240–300s), HUD reticle rotation
  (18–80s), scan sweep (13s), orbit mark (14s), deck feed marquee (68s), two sparse
  comets across the field (26s / 37s), hero accent gradient sway (9s), pointer
  parallax on scene/copy/stars/grid, and each baseline scene's own motion.
- Micro-motion: button sheen on hover, panel border/bracket glow on hover, survey
  replay sweep (2.3s ×2) tied to `.is-scanning`, Path route-chain active/done/cut
  states with pulsing arrow, observed-walk travel dot, matrix readout live update.
- **Motion toggle** (top bar or `M`, persisted in `localStorage` `apsis-motion`) and
  `prefers-reduced-motion` stop ambient CSS animations, comets, pointer parallax and
  scene auto-orbit; figures hold their still frame; bay/toasts still open instantly.
- Overlays use transform/opacity entrances so they never sit invisible behind a
  busy main thread.

## Performance notes

- Top bar/deck/console chrome are near-opaque gradients without `backdrop-filter`
  blur now that the live WebGL canvas sits behind them; only dimmed overlays blur.
- `Figure3D` is a separate 645 kB chunk lazy-loaded behind a calm `.fig-loading`
  field; main bundle is 2.9 MB (mostly inlined data, unchanged).
- Pointer parallax writes `--mx/--my` at ~20Hz instead of every pointer event;
  `will-change: transform` is limited to the four parallax layers; the 3D loop pauses
  when the bay covers it and force-releases its GL context on unmount.

## Verification

- `npm run audit` — 27/27 runs at 1440/768/390 (no overflow, no contrast failures).
- `npm run test:logic` — 19/19.
- `npm run budget` — CSS ≤ 140 kB (136.9 kB), JS ≤ 3800 kB (3550.2 kB; main
  2921.3 + Figure3D 628.9), fonts ≤ 180 kB (136.5 kB).
- `lhci autorun` — accessibility 100, best-practices 100, SEO 100 (performance is a
  non-blocking warning under SwiftShader).
- Manual/scripted checks: deck nav, bay open/close + `B` + Esc, sector index,
  command palette (incl. 7 cockpit actions), case file, motion/`M`, focus mode/`F`
  + exit, orbit tour/`T` + 9s advance + stop, keyboard map/`?`, figure fullscreen,
  identity graph fullscreen, matrix→path deep link, `#/path?account=…`,
  `#/overview?case=1`.
