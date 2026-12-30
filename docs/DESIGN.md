# Apsis — design system (Aperture)

Apsis is a cloud identity workbench: a read-only control surface over a synthetic
64-account AWS-style identity graph. **Aperture** is the current visual system: a
cinematic field journal with full-screen acts, floating chapter navigation and
editorial serif typography.

The research trail and rejected directions are in [`REBUILD-PLAN.md`](REBUILD-PLAN.md).
The interaction inventory is in [`DASHBOARD.md`](DASHBOARD.md); the revision history
is in [`design-agency.md`](design-agency.md).

## Source files

| File | Role |
| --- | --- |
| `console/src/y2k/nocturne.css` | Core tokens, field, floating masthead, chapter overlay, act stages, hero typography, buttons, overlay KPI strip, ticker, chapter sections, paper slips, fleet matrix, figure frame, responsive. |
| `console/src/y2k/nocturne-views.css` | Open editorial panels, controls, tables, per-view content blocks, palette, case drawer, responsive labels. |
| `console/src/y2k/Figure3D.tsx` | Shared 3D component: modes (planets/wire), drag orbit, reset, fullscreen, fallback, pointer parallax, bloom, cleanup. |
| `console/src/y2k/Figure3DOrb.ts` | Illuminated Overview planet: painted albedo/bump canvas, clearcoat physical material, light rig, atmosphere shells, rings, ticked orbits, comet trails, stage stars/nebula. |
| `console/public/fonts/` | Self-hosted OFL subsets: Space Grotesk, Syne, IBM Plex Mono, Instrument Serif roman + italic. |

Legacy `y2k.css` / `deck.css` were deleted. No stylesheet is layered over legacy CSS.

## Identity

- **No dashboard chrome.** The left rail and boxed topbar are gone. A floating
  glass capsule holds the serif wordmark, a horizontal chapter nav (≥1400px),
  search, Case file, Motion and avatar. Below 1400px the nav folds into an **Index**
  button that opens a full-screen chapter overlay with giant serif names.
- **Every view is a film act.** The hero is a `100svh` stage (stacked on ≤1000px):
  a rendered 3D scene fills the frame, a giant Instrument Serif headline sits in the
  lower-left, mono readouts sit top-left, figure label top-right and controls
  bottom-right, and the instrument strip (KPIs) floats as one glass rail at the
  bottom of the stage where the view has one (Overview, Survey, Drift).
- **Editorial content below.** Views with more content continue in `.view-body`:
  open plates separated by rules and whitespace instead of rounded dark cards.
  Overview has a chapter header and a ledger section with a paper observation slip.
- **One light object.** The only light surface is the aged-paper observation slip.
- **Motion.** Entrance choreography per view, ambient nebula/star/ticker/planet
  motion, scroll parallax on the figure, nebula and copy, fast hover/press feedback.
  Motion toggle + `prefers-reduced-motion` stop ambience and parallax.

## Palette — deep sea + starlight

| Token | Value | Use |
| --- | --- | --- |
| `--void` / `--ink-1` / `--ink-2` | `#041014` / `#06161c` / `#0a1e26` | Page, masthead, field |
| `--surface-1/2/3` | `#0c222c` / `#102c38` / `#163a48` | Inputs, nested surfaces, selected |
| `--text-1/2/3/4` | `#f4f0e6` / `#b8c9d1` / `#8ba3ae` / `#7b949f` | Warm ivory display + cool body hierarchy |
| `--ion` | `#7de8d8` | Primary signal, active, focus, accent glow |
| `--ultra` / `--sky` / `--mint` | `#9c8cff` / `#78b8ff` / `#86e8bd` | Supporting cool signals |
| `--ember` / `--brass` | `#ff825c` / `#f0b56f` | Warm counterpoint, storm, ticks, stamps |
| `--paper` / `--paper-ink` / `--paper-stamp` | `#efe6d2` / `#17130c` / `#a2431a` | Observation slip only |
| Status | `#f87171` critical, `#ffa45c` high, `#f1d77a` medium, `#86e8bd` low, `#78b8ff` info | Severity, diffs |

Per-view `--act`: Overview ion, Survey mint, Path sky, Atlas ultraviolet, Drift orchid
(`#e2a6ff`), Commands brass, Extensions chartreuse (`#c6e88c`), Blueprint moon blue
(`#cfd9ff`). Contrast ratios were computed for every text/surface pair and are
re-verified in-browser by `npm run audit`.

## Type roles

| Role | Face | Notes |
| --- | --- | --- |
| Hero display | Instrument Serif 400 (roman + italic accent) | `clamp(58px, 7.6vw, 124px)`, line-height `.87`, `-.028em` |
| Act statement | Instrument Serif 400 + italic `em` | `clamp(44px, 5.4vw, 92px)`, line-height `.9` |
| Chapter title | Instrument Serif 400 + italic `em` | `clamp(38px, 4.8vw, 76px)` |
| KPI numerals | Instrument Serif 400 | `clamp(30px, 2.7vw, 44px)`, tabular numerals |
| Kicker / labels | IBM Plex Mono 500 | uppercase, `.2em`–`.26em`, act colour for the index |
| Lede / body | Space Grotesk 400 | 15–16px, line-height 1.62 |
| Panel / slip titles | Instrument Serif 400 | 28–40px |
| Micro display caps | Syne (figure header, logo mark in fallback, avatar) | utility only |

No gradient text. One italic phrase per headline. Mono is reserved for data and
chromatic annotation.

## Layout

- Masthead capsule: fixed top, `58px` tall, `max-width:1600px`, radius 999px,
  translucent deep-sea glass with blurred backdrop.
- Hero stage: `height: 100svh; min-height: 700px; max-height: 1100px` on desktop;
  on ≤1000px it stacks as copy → 3D figure (470px) → KPI strip.
- Copy column: `left: clamp(20px,4vw,64px)`, width `min(720px, 58%)` (statement
  `min(760px, 60%)`); with a strip the copy lifts to `bottom: clamp(178px, 23vh, 236px)`.
- KPI strip: absolute bottom rail inside the stage (`left/right clamp(20px,4vw,64px)`,
  bottom `clamp(18px,3vh,30px)`), 6 or 4 columns, glass, 1px hairlines, min-height 94px.
- Ticker: 46px hairline ribbon with real snapshot facts and slow marquee (Overview).
- Chapter: `max-width:1600px`, `padding: clamp(48px,7vw,100px) clamp(20px,4vw,64px)`;
  two-column header (title left, 44ch lede right); matrix + slip grid `1.55fr / .45fr`.
- View body: same 1600px max-width and fluid padding, `gap: clamp(40px,5.5vw,76px)`.
- Panels: no boxes — `border-top:1px solid line-2`, zero radius, transparent
  background, serif title, `padding: 24px 0 8px` body. Tables/cards inside keep their
  own bordered dark fills for readability.

## 3D — illuminated orb (Overview)

The baseline "lit glossy planet" language is preserved and detailed:

- **Painted world texture:** 640×320 canvas generated once, sampled in 3D object
  space (no seam/pole pinch): deep teal oceans, wavy cloud swirls, polar caps and a
  warm ember/brass storm system; mirrored luminance is used as a bump map.
- **Material:** `MeshPhysicalMaterial` with clearcoat `0.6`, roughness `0.4`,
  metalness `0.12`, bump `0.035` — real specular glints instead of a flat matte ball.
- **Light rig:** warm key directional (upper-left), accent point fill (right), small
  white point kicker, accent rim directional, sea-teal ambient; pointer parallax
  and drag orbit move the scene under fixed lights.
- **Atmosphere:** back-side accent fresnel shell, thin warm ember chromatic rim and
  inner front haze.
- **Rings:** 3.55 outer shader ring with fBm density, gaps, brass→ion→ember colour
  shift and planet-shadow penumbra.
- **Orbits & bodies:** four inclined shells (two ticked with brass marks), seven
  comet beads (ember, ion, brass, ice) with gradient light trails.
- **Stage depth:** three parallax star layers, subtle nebula sprites, contact halo,
  breathing atmosphere.

Other view scenes (dish, ascent, atlas, drift, prism, bloom, stack, horizon) keep
their baseline builders and narrative under the new palette, transparent canvas,
softer bloom, pointer parallax and the shared stage framing.

## Motion

| Token | Value |
| --- | --- |
| `--dur-press` / `--dur-hover` / `--dur-ui` | 120 / 160 / 200 ms |
| `--dur-pop` / `--dur-drawer` | 240 / 320 ms |
| `--dur-reveal` / `--dur-stage` | 650 / 900 ms |
| `--ease-out` | `cubic-bezier(.16, 1, .3, 1)` |

Hero headline lines rise in staggered 80/170ms; lede/actions/meta follow at
280–380ms. View change fades 450ms. Ambient: nebula drift (68–92s), stars, ticker
(56s), planet spin, comet beads, atmosphere breathing, ring halo. Scroll: one
passive rAF-throttled listener writes `--sp` (0…1) and drives ±54px figure parallax,
26px nebula drift, −16px copy drift and fading notes/figure chrome; disabled on
mobile, reduced motion and Motion off. Overlays use transform-only entrances so
they never sit invisible behind a busy main thread.

## Verification

- `npm run audit` — 27/27 browser runs at 1440/768/390.
- `npm run budget` — CSS 112.4 kB / 140 kB; JS 3546.4 kB / 3800 kB; fonts 136.5 kB / 180 kB.
- `npm run test:logic` — 19/19.
- `lhci autorun` — accessibility 100, best-practices 100, SEO 100 (performance warn).
- Manual: chapter index, palette, case drawer, identity graph fullscreen, motion
  toggle, reduced-motion still frame, deep links.

## View map

| Act | View | Stage | Content below |
| --- | --- | --- | --- |
| 01 | Overview | Illuminated fleet orrery | KPI strip in stage, ticker, chapter + fleet matrix + observation slip |
| 02 | Survey | Survey dish | KPI strip in stage, exposure ranking, severity, fleet + route ledgers |
| 03 | Path map | Escalation ascent | Route composer/hop rail, hop detail, route state, route ledger |
| 04 | Atlas | Account constellation | Account strip, identity graph + fullscreen, inspector, fleet readout |
| 05 | Drift | Twin planets + glass diff brief | KPI strip in stage, selects, edge changes, new/closed routes, snapshot |
| 06 | Commands | Command core (prism) | Run library, terminal, verb mix, run notes |
| 07 | Extensions | Primitive bloom | Tabs: techniques, coverage field, contracts, case |
| 08 | Blueprint | System stack | Pipeline, architecture, release state, event horizon, scale, modules, contracts, scope, published |
