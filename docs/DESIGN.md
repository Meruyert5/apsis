# Apsis — design system (Orbital Cockpit)

Apsis is a cloud identity workbench: a read-only control surface over a synthetic
64-account AWS-style identity graph. **Orbital Cockpit** is the current visual system:
a cinematic space cockpit built around the original baseline 3D planet scenes.

- **Bridge** — a full-viewport live 3D scene (transparent WebGL over a layered
  nebula/starfield/grid field) behind a fixed HUD canopy: top command bar, corner
  brackets, targeting reticle, scan sweep, right-hand telemetry rails, and a bottom
  command deck carrying the live feed, eight-sector nav and utilities.
- **Data consoles below the hero** — every view's content (`.view-body`) flows
  directly beneath the hero inside the fixed cockpit frame, so ordinary wheel/trackpad
  scrolling moves the page from the bridge into the panels, figures and tables. A thin
  scroll-progress rail runs under the top bar, a pill **Scroll to explore** cue sits
  above the deck on the hero, and a full-row footer closes every sector with
  **Previous sector / Back to hero / Next sector**. While in the content section the HUD
  frame dims and a console chrome bar (`Data console / 0n · label`, snapshot meta,
  **Back to hero**) settles under the top bar; `B` or the palette action **Jump to
  console / Back to hero** scrolls between the two. On ≤900px the same content flows in
  the normal document scroll.

Research and rejected directions are in [`REBUILD-PLAN.md`](REBUILD-PLAN.md);
interactions are in [`DASHBOARD.md`](DASHBOARD.md).

## Source files

| File | Role |
| --- | --- |
| `console/src/y2k/nocturne.css` | Core: tokens, per-view accents + secondary tones, deep-space field (nebula, aurora ribbons, orbital arcs, stars, grid, grain), HUD top bar, scroll progress, bottom command deck, reticle/scan HUD frame, bridge layout, full-bleed 3D stage + figure overrides, hero typography, angular buttons, telemetry rails, inline KPI row, console chrome, scroll cue, console footer, expanded-figure overlay, sector index overlay, motion preferences, responsive cockpit. |
| `console/src/y2k/nocturne-views.css` | Instrument surfaces: per-panel colour-toned angular panels, controls, tables, per-view console layouts, overview fleet orbits/matrix/observation slip, overlays (command palette, case drawer, sector index content), mobile flowing bay. |
| `console/src/y2k/Figure3D.tsx` | Original baseline from commit `3866934` with upgraded rendering: transparent WebGL over the CSS field, GLSL procedural planet shaders (ocean/land/ice/clouds, gas bands, lava), shader ring discs with time-animated bands and gaps, Fresnel shells, moons, pulsar beams, Atlas pulses, drag orbit, Ctrl/⌘-scroll zoom, reset, fullscreen hooks, fallback. Plain wheel scrolls the page; wireframe mode is removed. |
| `console/src/y2k/planetSkins.ts` | Cached procedural canvas skins still used for small bodies, moons, granulated suns, plasma beams, clouds and body fallbacks. |
| `console/src/y2k/figures.tsx` | Inline thematic dashboard figures: `FleetOrbitMap` (64 accounts on four tilted orbits, interactive severity bodies + live readout), `RouteFigure` (keyboard/click accessible escalation nodes), `DriftFigure`, `PipelineFigure`, `CoverageFigure` (clickable coverage bars), `SignalFigure`. |
| `console/src/y2k/App.tsx` | Shell: HUD top bar, HUD frame, cockpit stage scroll container, scroll progress, console chrome, console footer (prev/next/back), bottom deck (feed, sector nav, utilities), sector index overlay, routing/deep links, command palette, case drawer, motion preference, pointer parallax. |
| `console/public/favicon.svg`, `icon-512.png`, `icon-32.png`, `apple-touch-icon.png`, `og-dashboard.png` | Ringed-planet orbiter mark matching the Orbital Cockpit (favicon + raster icons rendered from the SVG), plus a fresh 1200×630 OG capture of the live console. |
| `console/public/fonts/` | Self-hosted OFL: Space Grotesk, Syne, IBM Plex Mono, Instrument Serif roman + italic. |

Legacy `y2k.css` / `deck.css` remain deleted. No stylesheet is layered over legacy CSS.

## Colour

The field is deep void navy-teal, not monochrome blue. Each view owns a dual accent
pair (`--act` / `--act-2`) used for glow, gradient text, scan light, active nav and
focus, **plus two secondary section tones (`--tone-b` / `--tone-c`)**. Panels cycle
through `--act → --tone-b → --tone-c` and key views assign tones explicitly, so
adjacent panels never share one colour and the page reads as a family of instruments
rather than a monochrome stack. Ember, brass, violet, orchid, sky, mint and lime
provide warm/cool counterpoint.

| View | `--act` | `--act-2` | `--tone-b` | `--tone-c` |
| --- | --- | --- | --- | --- |
| Overview | `#6fe7e2` teal | `#3f8cff` electric blue | `#6fb2ff` sky | `#ffb454` brass |
| Survey | `#7ff0c2` mint | `#2bb6b0` teal | `#ffd37a` warm sand | `#5aa7ff` sky |
| Path Map | `#6fb2ff` sky | `#7c6bff` indigo | `#ffb454` brass | `#b09dff` lavender |
| Atlas | `#a995ff` violet | `#e07ee0` magenta | `#79d4ff` ice blue | `#ffb454` brass |
| Drift | `#f07ee0` magenta | `#ff86b0` rose | `#ff9a6b` coral | `#9d8cff` periwinkle |
| Commands | `#ffb454` amber | `#ff7e5c` coral | `#7ff0c2` mint | `#8fa8ff` periwinkle |
| Extensions | `#c6ec8a` lime | `#5fe0b8` teal-mint | `#5aa7ff` sky | `#ffd37a` warm sand |
| Blueprint | `#cfd9ff` ice | `#7c9cff` periwinkle | `#ffb454` brass | `#9d8cff` periwinkle |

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

The system has a clear three-part type hierarchy. Instrument Serif appears **only**
for the cinematic hero display line (roman + one italic accent word), paired with
Syne 800 caps; every dashboard heading, metric, overlay and report uses the
instrumental sans/mono system — no serif italics in data surfaces or the case file.

| Role | Face | Notes |
| --- | --- | --- |
| Hero line 1 | Instrument Serif roman + italic accent | `clamp(46px, 5vw, 82px)`, line-height `.92`; one accent word only |
| Hero line 2 | Syne 800 caps | `clamp(30px, 3.4vw, 56px)`, line-height `.92`, gradient accent word (`--act → --act-2`) |
| Dashboard chapter / report title | Syne 800 caps / sentence case | Overview chapter `clamp(30px, 3.1vw, 46px)`; case report title `clamp(26px, 3vw, 34px)` |
| Panel title | Space Grotesk 600 | `12.5px / 1.25`, small colour-matched diamond marker; compact instrument label, not a headline |
| Slip / report metrics | Syne 700 / Space Grotesk 600 | `22–46px`, tight leading; slip and KPI numbers use tabular numerals |
| Eyebrow / kicker | IBM Plex Mono 500 uppercase, diamond/dot signal | `.18–.22em` tracking in a chamfered HUD chip or hairline |
| Lede / body / report prose | Space Grotesk 400 | 16px / 1.66 hero; 14.5px / 1.68 bay; 13px / 1.7 report sections, max 78ch |
| HUD chrome / labels / table heads | IBM Plex Mono | 8–11px / wide tracking uppercase, tabular numerals |
| KPI / counters | Space Grotesk 500–600 tabular | `22–30px`, sans metrics in `--act`; mono values in telemetry rails |

## Shell & composition

- **HUD top bar** (`fixed`, 64px): larger angled orbital mark + `APSIS / ORBITAL
  OBSERVATORY`, center sector chip (`SEC 0n · label · read-only · live UTC mission
  clock`), right tools: Search (`⌘K`), Case file (`C`), Motion (`M`), Sectors (`S`)
  as outlined chips. A 2px scroll-progress bar in the view accent runs along its lower
  edge. On ≤1320px the live label/dot compress away; on ≤900px it collapses to brand +
  sector label + four icon tools. The mission clock ticks in its own isolated
  component so it never re-renders the dashboard once per second.
- **HUD frame** (`fixed`, between top bar and deck, pointer-events none): four corner
  brackets, concentric targeting reticle aligned to the 3D body (65% / 48%), and a
  slow scan sweep. Hidden while the content section is in view or focus mode is on.
- **Bridge stage:** full-bleed upgraded 3D scene (`position:absolute; inset:0`),
  left-to-right scrim over the copy column, right telemetry rail from real snapshot
  facts, and the mixed serif/caps headline, lede, angular CTA pair (`clip-path`
  chamfers), and mono meta line. Overview uses the fleet orrery in a `.plate-wrap`;
  Survey and Drift add a 6-cell inline KPI row across the base. A quiet drag/scroll
  hint sits above the single Reset control on desktop.
- **Bottom command deck** (`fixed`, 80px): live-feed marquee of real snapshot facts,
  a taller numbered eight-sector nav (`aria-current`, active top-rule + glow) and the
  `.deck-utils` group — Orbit tour (`T`), Focus mode (`F`), Keyboard map (`?`). Below
  1040px the nav compresses to numbered pips (with full `aria-label`s); below 1320px
  the feed hides.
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
- **Content section (`.view-body`):** flows below the hero inside the scrolling
  cockpit stage (`padding: 86px clamp(24px,4vw,64px) 104px`), with an opaque
  deep-space gradient, accent glow, orbital ring/star decoration and a subtle 28px
  technical grid. Ordinary wheel scrolling works across the full-bleed canvas
  (plain wheel scrolls the stage; Ctrl/⌘ + wheel zooms the scene). Each child rises
  in a short 55ms stagger when the section enters view. A 62px console chrome bar
  (`Data console / 0n · label`, snapshot meta, **Back to hero**) animates in under the
  top bar while in the data; a `.console-footer` after the last panel closes every
  sector with previous/next sector cards and Back to hero. Layout is centered to
  1440px.
- **Sector index overlay:** full-screen blurred map of all eight sectors with giant
  Syne names, descriptions, live facts and arrow; header carries Keys + Close, footer
  carries Auto tour + Focus mode controls so mobile keeps every tool reachable.
- **Command palette (`⌘K`)** redesigned in the cockpit's angular teal language
  (chamfered panel, accent left rail on selection, mono kinds) with cockpit actions:
  jump to console / back to hero, focus mode, orbit tour, motion, export snapshot
  JSON, copy view link and keyboard shortcuts.
- **Case file drawer:** a 940px professional analyst report, not an editorial
  paper piece. Header carries a diamond kicker, clean Syne summary line, mono hash,
  account selector and angular actions; report tabs are underlines; the route
  figure is a hairline SVG panel; the report title is Syne 800; confidence, callout
  question, verdict and summary use Space Grotesk with a left-accent question block;
  facts are angular stat cells; tabs are a segmented control; sections use diamond
  bullets and Syne 700 headings; tables, selected evidence, citations, timeline
  events, cut-simulator checkboxes, triage notes, saved investigations, run history
  and limits all use square 2px-radius bordered surfaces, mono micro-labels and
  readable sans prose. No Instrument Serif or italics anywhere in the drawer.
- **Resilience:** every view is wrapped in a keyed error boundary (`.view-fault`) that
  offers a return to Overview; WebGL init/context-loss falls back to the static SVG
  diagram; the console is free of runtime errors.

## Data consoles

- **Colour-toned angular panels** (`.panel`): 16px chamfered corners, corner bracket,
  a top-left 1px gradient rail, a glowing diamond marker in the header, a 56px accent
  underline and a header gradient, border, corner marks, hover glow and 28px technical
  body grid all keyed to the panel's own `--tone` (never one shared colour). Titles are
  compact Space Grotesk instrument labels; no rounded SaaS cards.
- **Thematic dashboard figures** (not just text):
  - **Overview — FleetOrbitMap:** the 64 real accounts sit as severity-coloured bodies
    on four tilted orbits around a live `64 accounts` core; hover any body for a live
    readout (short name, region, routes, identities, severity), click a body to open
    its route in Path Map; the orbit group rotates slowly and the observed account
    pulses. The legend and summary line sit beneath the plot.
  - **Path bay — RouteFigure:** an SVG ascent arc with orbit ellipses, observed-hop
    pings, active pulse/halo, flowing dash progress, CUT overlay and a legend; every
    hop node is clickable and keyboard-focusable (`Enter`/`Space` jumps to that step).
    Mobile hides labels while the route chain below keeps every name accessible.
  - **Drift bay — DriftFigure:** two responsive CSS planets (rose rocky before /
    ringed indigo after) with moons, animated flow arcs, `+added / -removed` delta
    and a status chip.
  - **Blueprint bay — PipelineFigure:** an interactive orbital pipeline — five planet
    buttons on an elliptical orbit around an Apsis core, synced with the stage
    detail (Ingest → Compose → Find → Sever → Prove).
  - **Extensions bay — CoverageFigure:** radial 100% coverage gauge with 24 ticks,
    cell total and an 18-bar equalizer of technique edge density; each bar is a
    focusable button that selects the matching technique card.
  - **Commands bay — SignalFigure:** a 64-bar deterministic output-envelope
    waveform above the terminal output, unique to each recorded run.
  - **Overview slip:** a severity spectrum bar (critical/high/medium) with legend.
- Overview record: Syne chapter heading with accent second line, **Fleet orbits**
  map, then **Account matrix** (64 cells coloured by severity with an observed-walk
  ring; hover/focus updates a live readout; click jumps to `#/path?account=…`)
  beside the **Attestation 01** slip (stamped VERIFIED, snapshot meta, 0 writes).
- **Overview intelligence row** below the matrix: three real-data, distinctly toned
  panels — **Critical accounts** (22 critical → top six, click to open route),
  **Observed route** (3-node route schematic with observed edges pulsing and the
  CloudTrail window), **Top escalation techniques** (five highest-edge techniques with
  proportional bars, click to Extensions).
- Survey, Path Map, Atlas, Drift, Commands, Extensions and Blueprint use their real
  data layouts inside the bay, with plain names: ranking/donut, route
  toolbar/hops/ledger, 64-account rail + identity graph + inspector, the
  comparison detail and diff brief, **Recorded runs** + **Replay terminal** + **Verb
  distribution** + **Operator notes**, tabbed technique/coverage/contract/case views,
  and **Analysis pipeline**, **System architecture**, **Platform capabilities**,
  **Release status**, **Event horizon**, **Closure**, **Scale run**, **Modules**,
  **Contracts**, **Scope**, **Published**.
- **Identity graph fullscreen** (`is-graph-full`) and **figure fullscreen**
  (`.figure-panel.is-expanded`) both overlay the cockpit; expanded figures carry the
  full plate header, tags, controls and footer.

## 3D instruments

`Figure3D.tsx` keeps the original first baseline file from commit `3866934` in
structure and interaction (orbit bodies, scales, route pulses, selector rings,
drag/scroll/reset/fullscreen), with two upgrades:

- **Procedural GLSL planets** for every orrery and Drift core: a shared
  `PLANET_VERTEX` / `PLANET_FRAGMENT` shader (160×100 sphere) generates three surface
  styles in object space — terran worlds with fbm continents, shelf water, polar ice,
  drifting clouds, ocean specular and an atmospheric rim; banded gas giants with
  domain-warped belts, storm ovals and darkened poles; and lava worlds with dark crust
  and glowing fissures. Lighting uses a fixed key vector with wrapped falloff, rim
  accent and a highlight roll-off so surfaces never blow out. `uTime` animates clouds,
  bands and storm drift. Painted 1024×512 / 512×256 canvas skins (`planetSkins.ts`)
  remain for moons, small orbiting bodies, granulated suns, plasma beams and fallback.
- **Richer instruments:** orbit lines are glowing torus tubes; gas worlds carry a
  procedural **shader ring disc** (radial density bands, three ring gaps, angular
  sparkle, animated time) around Overview, Survey, Extensions, Blueprint and Drift's
  gas giant; the Atlas / Path suns are granulated plasma spheres with corona arcs;
  the Commands pulsar has beamed plasma cones, plasma rings and three orbiting
  satellites; Atlas links are tubes with travelling light pulses; orbiting bodies are
  textured mini-worlds; Overview, Survey and Extensions add moons; and each scene gets
  a 3D starfield + coloured haze. Cores are wrapped in a Fresnel atmosphere shell and
  soft aura.
- **Living background:** the WebGL canvas is transparent (alpha 0 clear) so the CSS
  deep-space field shows through behind the scene — layered radial nebula glows,
  animated multi-stop nebula clouds, two large drifting aurora ribbons in the view
  accent, two oversized breathing orbital arc rings, a diagonal milky-way wash, three
  tiers of twinkling/coloured stars, perspective floor grid, comets, grain and
  vignette. The bay adds its own orbital-ring + star decoration behind the panels.
- **Performance/robustness carries over:** lazy-loaded 631 kB chunk, DPR capped at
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
- `Figure3D` is a separate ~636 kB chunk lazy-loaded behind a calm `.fig-loading`
  field; main bundle is ~2.93 MB (mostly inlined data, unchanged). Total JS 3566 kB.
- Pointer parallax writes `--mx/--my` at ~20Hz instead of every pointer event;
  `will-change: transform` is limited to the four parallax layers; the 3D loop pauses
  when the bay covers it and force-releases its GL context on unmount.

## Verification

- `npm run audit` — 27/27 runs at 1440/768/390 (no overflow, no contrast failures).
- `npm run test:logic` — 19/19.
- `npm run budget` — CSS ≤ 150 kB (146.1 kB — ceiling raised 10 kB for the scrollable
  console chrome, per-section tones and orbit/field layers), JS ≤ 3800 kB (3566.4 kB;
  main 2930.6 + Figure3D 635.6), fonts ≤ 180 kB (136.5 kB).
- `lhci autorun` — accessibility 100, best-practices 100, SEO 100 (performance is a
  non-blocking warning under SwiftShader).
- Manual/scripted checks: real wheel scroll from hero canvas into the bay (no
  preventDefault on plain wheel), scroll progress, Scroll to explore cue, console
  chrome, console footer prev/next/back + navigation, FleetOrbitMap hover/click,
  RouteFigure node click/keyboard, CoverageFigure bar selection, deck nav, sector
  index, command palette (incl. 7 cockpit actions), case file tabs/notes, motion/`M`,
  focus mode/`F` + exit, orbit tour/`T` + 9s advance + stop, keyboard map/`?`, figure
  fullscreen, identity graph fullscreen, matrix→path deep link, `#/path?account=…`,
  `#/overview?case=1`.
