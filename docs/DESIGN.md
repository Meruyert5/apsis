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
| `console/src/y2k/Figure3D.tsx` | **Exact baseline from commit `3866934`**: illuminated orrery/dish/ascent/atlas/drift/prism/bloom/stack/horizon scenes, drag orbit, reset, planets/wire, fullscreen hooks, fallback. |
| `console/src/y2k/App.tsx` | Shell: HUD top bar, HUD frame, cockpit stage, console chrome, bottom deck (feed, sector nav, bay toggle), sector index overlay, routing/deep links, command palette, case drawer, motion preference, pointer parallax. |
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
  center sector readout (`SEC 0n · label · read-only live model`), right tools:
  Search (`⌘K`), Case file, Motion toggle, Sectors. On ≤900px it collapses to brand
  + sector label + four icon tools.
- **HUD frame** (`fixed`, between top bar and deck, pointer-events none): four corner
  brackets, concentric targeting reticle aligned to the 3D body (65% / 48%), and a
  slow scan sweep. Hidden while the instrument bay is open.
- **Bridge stage:** full-bleed original 3D scene (`position:absolute; inset:0`),
  left-to-right scrim over the copy column, right telemetry rail from real snapshot
  facts, and the mixed serif/caps headline, lede, angular CTA pair (`clip-path`
  chamfers), and mono meta line. Overview uses the fleet orrery in a `.plate-wrap`;
  Survey and Drift add a 6-cell inline KPI row across the base.
- **Bottom command deck** (`fixed`, 76px): live-feed marquee of real snapshot facts,
  numbered eight-sector nav (`aria-current`), and the Instrument bay toggle
  (`.deck-console`). At ≤1320px the feed hides and nav stays right-aligned.
- **Instrument bay:** `.view-body` is a fixed sheet between top bar and deck
  (`transform: translateY(100%) → none` on `.console-open`, 620ms `--ease-out`),
  with a 64px console chrome bar (`Instrument bay / 0n`, label, snapshot meta,
  Close bay). Content is centered to 1440px inside 92px top padding, with an opaque
  deep-space surface so the bridge never ghosts through. On ≤900px it becomes static
  flow beneath the hero.
- **Sector index overlay:** full-screen blurred map of all eight sectors with giant
  Syne names, descriptions, live facts and arrow; opens from Sectors or closes on
  Esc/scrim.
- **Command palette (`⌘K`)** and **Case file drawer** keep their full flows in the
  cockpit's dark angular surface language.

## Data consoles

- Angular **panels** (`.panel`) with 16px chamfered corners, corner accent bracket,
  header gradient in `--act`, and mono/dark surfaces; no rounded SaaS cards.
- Overview record: serif chapter heading + italic accent, **Fleet matrix** (64 cells
  coloured by severity with an observed-walk ring; click jumps to `#/path?account=…`)
  beside the **Observation slip** (stamped VERIFIED, snapshot meta, 0 writes).
- Survey, Path Map, Atlas, Drift, Commands, Extensions and Blueprint use their real
  data layouts inside the bay: ranking/donut, route toolbar/hops/ledger, 64-account
  rail + identity graph + inspector, snapshot diff, run library + terminal, tabbed
  technique/coverage/contract/case views, and pipeline/release state.
- **Identity graph fullscreen** (`is-graph-full`) and **figure fullscreen**
  (`.figure-panel.is-expanded`) both overlay the cockpit; expanded figures carry the
  full plate header, tags, controls and footer.

## 3D instruments

`Figure3D.tsx` is the original first baseline file from commit `3866934`, unmodified.
Its illuminated glossy planet scenes, rim shells, dust particles, glow sprites,
lights and orbit bodies are the showpiece of the cockpit: full-bleed behind the HUD,
masked on the copy edge, parallaxed by pointer (`--mx` / `--my`), with a floating
expand button top-right and original Planets/Wire/Reset controls bottom-right.

## Motion

- Hero lines rise in staggered `title-rise` (70ms / 180ms); lede, actions and meta
  follow (290–400ms); view change fades 450ms.
- Ambient: nebula drift (64–88s), starfield drift (240–300s), HUD reticle rotation
  (18–80s), scan sweep (13s), orbit mark (14s), deck feed marquee (68s), pointer
  parallax on scene/copy/stars/grid, and each baseline scene's own motion.
- The instrument bay rises with a 620ms `--ease-out` transform; console chrome
  slides with a 500ms ease-out; sector index fades/slides in 300ms.
- **Motion toggle** (top bar, persisted in `localStorage` `apsis-motion`) and
  `prefers-reduced-motion` stop ambient CSS animations, pointer parallax and scene
  auto-orbit; figures hold their still frame; the bay still opens instantly.
- Overlays use transform/opacity entrances so they never sit invisible behind a
  busy main thread.

## Verification

- `npm run audit` — 27/27 runs at 1440/768/390 (no overflow, no contrast failures).
- `npm run test:logic` — 19/19.
- `npm run budget` — CSS ≤ 140 kB, JS ≤ 3800 kB, fonts ≤ 180 kB.
- `lhci autorun` — accessibility 100, best-practices 100, SEO 100.
- Manual checks: deck nav, bay open/close + Esc, sector index, command palette, case
  file, motion/reduced-motion, figure fullscreen, identity graph fullscreen,
  matrix→path deep link, `#/path?account=…`, `#/overview?case=1`.
