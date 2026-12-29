# Apsis — design system (Nocturne)

Apsis is a cloud identity workbench: a read-only control surface over a synthetic
64-account AWS-style identity graph. **Nocturne** is the current visual system: a
night observatory that performs its data like a film.

The full research trail, rejected directions and build order are in
[`REBUILD-PLAN.md`](REBUILD-PLAN.md). The interaction inventory is in
[`DASHBOARD.md`](DASHBOARD.md); the revision history is in
[`design-agency.md`](design-agency.md).

## Source files

| File | Role |
| --- | --- |
| `console/src/y2k/nocturne.css` | Tokens, reset, night field, shell (rail/topbar/footer), act stages, 3D frame, Overview-specific stage pieces, responsive shell. |
| `console/src/y2k/nocturne-views.css` | Panels, controls, ledgers/tables, per-view content blocks, palette, case drawer, responsive labels. |
| `console/src/y2k/Figure3D.tsx` | Baseline 3D builders + shared figure component (planets/wire, drag, reset, fullscreen, fallback). |
| `console/src/y2k/Figure3DNocturne.ts` | Rendering-kit proof scene for the Overview fleet orrery. |
| `console/public/fonts/` | Self-hosted OFL subsets: Space Grotesk, Syne, IBM Plex Mono, Instrument Serif italic. |

The old `y2k.css` and `deck.css` sheets were deleted; nothing is layered over legacy CSS.

## Identity

- **Concept:** every view is an **Act** in a night observatory. A full-bleed stage
  holds one rendered 3D instrument, editorial title copy, and a few real-data
  annotations. Data lives in calm dark ledgers beneath it.
- **One light object:** a small aged-paper **observation slip** (rail snapshot + one
  in-content slip on Overview). No light panels, no cream page.
- **Palette:** cool-led midnight aurora — indigo field, ion-aqua signal, violet depth,
  sparing ember/brass starlight. Each view gets one spectral accent (`--act`) used only
  for rim light, orbits, gauges, active states and small labels.
- **Type:** Syne 800 caps for giant display; Instrument Serif italic for one accent
  phrase; Space Grotesk for reading; IBM Plex Mono for data labels.
- **Motion:** one orchestrated entrance per view, ambient instrument motion, scroll
  parallax on the stage, fast hover/press feedback. Motion toggle and
  `prefers-reduced-motion` stop all ambience and parallax.

## Palette

| Token | Value | Use |
| --- | --- | --- |
| `--void` / `--ink-1` / `--ink-2` | `#05070e` / `#080d1a` / `#0d1527` | Page, rail/topbar, field |
| `--surface-1/2/3` | `#0f1830` / `#15223f` / `#1d2e52` | Panels, raised controls |
| `--text-1/2/3/4` | `#eef3fb` / `#b8c6df` / `#8fa1c2` / `#7b8cab` | Ink hierarchy |
| `--ion` | `#6fe3e1` | Primary signal, links, focus, primary button |
| `--ultra` / `--sky` / `--mint` | `#a99bff` / `#7fb8ff` / `#7fe3be` | Supporting cool signals |
| `--ember` / `--brass` | `#ff8a5c` / `#e2b47c` | Warm counterpoint, star cores, ticks, stamps |
| `--paper` / `--paper-ink` / `--paper-stamp` | `#efe6d2` / `#17130c` / `#a2431a` | Observation slip only |
| Status | `#f87171` critical, `#ffa45c` high, `#f1d77a` medium, `#7fe3be` low, `#7fb8ff` info | Severity, diffs |

Per-view `--act`: Overview ion, Survey mint, Path sky, Atlas ultraviolet, Drift orchid
(`#e3a6ff`), Commands brass, Extensions chartreuse (`#b5e48c`), Blueprint moon blue
(`#c9d6ff`).

Contrast ratios for every text/surface pair were computed before build; the audit
re-checks real computed contrast in the browser.

## Type roles

| Role | Face | Notes |
| --- | --- | --- |
| Giant wordmark | Syne 800 uppercase | Overview `APSIS` at `clamp(58px, 6.9vw, 106px)`, `-0.05em` |
| Act statement | Syne 800 uppercase | `clamp(34px, 3.55vw, 56px)`, line-height `.9`, with serif italic `em` |
| Serif accent | Instrument Serif italic 400 | one phrase per title, act colour |
| Kicker | IBM Plex Mono 500 uppercase | 10–10.5px desktop, 12px mobile, `.24em` tracking |
| Lede | Space Grotesk 400 | 15px / 1.65, max 46ch |
| Panel title | Instrument Serif italic | 24–30px |
| Body / tables | Space Grotesk 400–500 | 12.5–14px, tabular numerals |
| Data labels | IBM Plex Mono | 10–12px, uppercase tracking |

No gradient text; no serif body; italic serif only as punctuation.

## Layout & shell

- Rail `232px` fixed (collapses to an off-canvas drawer ≤1000px): 2px spectral top line,
  orbiting brand mark, index/icon/label nav rows, snapshot paper slip, two metrics,
  barcode.
- Sticky glass topbar `58px`: crumb with act index, centred search launcher (`⌘K`),
  Case file, Motion toggle, avatar.
- **Act stage:** full-bleed, `clamp(560px, 70vh, 760px)` (`Overview` up to 80vh), with
  copy anchored bottom-left, real-data notes top-left, figure label + controls
  top/bottom-right. Figure canvas is transparent with a left-edge mask; stage
  gradients, CSS starfield and grain seat it in page space.
- **Instrument strip:** `.kpi-grid` dark band with tabular numbers and conic orbit-gauge
  arcs.
- **Ticker:** dark 42px ribbon on Overview with real snapshot facts, slow marquee.
- **View body:** `.view-body` stack, `24px` top padding, 20px gap, same side padding as
  the stage.
- Overlays: command palette (`⌘K`), case file drawer (right sheet, 820px), toast.
- `prefers-reduced-motion` and the Motion toggle remove ambience, parallax and
  entrance motion; figures hold a still frame.

## 3D instruments

Baseline builders are retained: `buildOrrery`, `buildDish`, `buildAscent`, `buildAtlas`,
`buildPrism`, `buildBloom`, `buildStack`, `buildDrift`, `buildDriftPlanets`,
`buildHorizon`.

Shared behaviour: transparent canvas over the stage field; renderer DPR cap; bloom
tuned softer for non-orb scenes; pointer parallax (≤ ~5°), drag orbit + reset,
double-click reset, planets/wire modes, fullscreen toggle, SVG fallback, pause when
offscreen, reduced-motion still frame.

`buildNocturneOrb` is the upgraded Overview proof scene:

- procedural gas giant sampled from 3D object-space noise: wavy latitude bands, fine
  streaks, pale equatorial belts and a warm storm spot;
- soft terminator, sunrise band, cool night fill, limb haze;
- outer back-face atmosphere shell + warm chromatic rim + inner haze;
- ring system with fBm density, gaps, planet-shadow-on-ring and ring-shadow-on-planet;
- four inclined orbit shells + an outer brass astrolabe shell with tick marks;
- seven comet beads with gradient light trails (ember, ion, brass, ice);
- in-scene star layers, nebula sprites, contact halo, breathing rim.

Other variants keep their baseline scene narratives under the Nocturne palette and
softer bloom; they share the stage/act grammar.

## Motion

| Token | Value |
| --- | --- |
| `--dur-press` / `--dur-hover` / `--dur-ui` | 120 / 160 / 200 ms |
| `--dur-pop` / `--dur-drawer` | 240 / 320 ms |
| `--dur-reveal` / `--dur-stage` | 650 / 900 ms |
| `--ease-out` | `cubic-bezier(.16, 1, .3, 1)` |

Entrance per view: kicker → title mask-rise (80ms) → serif accent (180ms) → lede/actions
(260–320ms) → figure settle (320ms) → notes. View change is a 420ms fade; route change
resets scroll and focus state.

Ambient: nebula drift (68–92s), star drift, planet spin, comet beads, ring breathing,
ticker (52s), brand orbit (16s), rail snapshot. Scroll: one passive rAF-throttled
listener sets `--sp` on `.act-stage`, driving small parallax on the figure, nebula and
copy; disabled on mobile/reduced motion/motion-off. Counters animate once on mount.
Only transform/opacity are animated.

## Verification

- `npm run audit` — 27/27 browser runs at 1440/768/390 (contrast, target size, overflow,
  accessible names, heading order).
- `npm run budget` — CSS ≤ 140 kB, JS ≤ 3.8 MB, fonts ≤ 180 kB.
- `npm run test:logic` — 19/19 data/logic tests.
- `lhci autorun` — accessibility 100, best-practices 100, SEO 100 (performance is a
  warn-level check; local headless SwiftShader is slow).
- Manual: identity graph selection + fullscreen, palette, case drawer, motion toggle,
  reduced motion, deep links.

## View map (Act → figure)

| Act | View | Figure | Content below |
| --- | --- | --- | --- |
| 01 | Overview | Fleet orrery (Nocturne orb) | Instrument strip, ticker, Fleet matrix ledger + observation slip |
| 02 | Survey | Survey dish | KPI strip, exposure ranking, severity, fleet + route ledgers |
| 03 | Path map | Escalation ascent | Route composer/controls/hop rail, route + hop detail, route ledger |
| 04 | Atlas | Account system | Account strip, identity graph + inspector, fleet readout |
| 05 | Drift | Drift pair + glass diff brief on stage | Drift KPIs, selects, edge changes, new/closed routes, snapshot |
| 06 | Commands | Command core (prism) | Run library, terminal, verb mix, run notes |
| 07 | Extensions | Primitive bloom | Tabs: techniques, coverage field, contracts, case |
| 08 | Blueprint | System stack + event horizon | Pipeline, architecture, release state, horizon, scale, modules, contracts, scope, published |
