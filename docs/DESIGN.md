# Apsis - design system

Apsis is one control surface over an AWS identity graph. The account is an
orrery; the dashboard is the instrument that reads it. Every route reaches its
apsis.

This is the current system. The shipped implementation and interaction
inventory are in [`DASHBOARD.md`](DASHBOARD.md); the revision trail is in
[`design-agency.md`](design-agency.md).

## Concept

One account is one field. The administrator is the primary star, identities are
bodies at their hop depth, and an escalation is a route through them. Eight views
each carry two instruments: a bespoke physical scene and a wireframe schematic.
No two views share the same scene; each model is shaped by what its view reads.

| View | 3D instrument | Wireframe | Question |
| --- | --- | --- | --- |
| Overview | Navy glass fleet globe, data-dot continents, seven satellites | Orb | Fleet posture and the signature orbit |
| Survey | Parabolic dish, radar deck, sweep wedge and sixteen contacts | Dish | Exposure, severity and account ranking |
| Path map | Ascending helix ramp with eight numbered beacons; cut opens a horizon | Ascent | One route, hop by hop, then the cut |
| Atlas | Faceted cyclopean core inside a sixteen-node constellation cage | Constellation | Accounts, identities and trust |
| Drift | Split faceted bodies, seven seam nodes, drifting shards and scan ring | Split | Before and after, route aware |
| Commands | Hexagonal glass crystal, incoming beam and four spectral rays | Prism | Recorded CLI runs |
| Extensions | Golden-angle phyllotaxis bloom, eighteen petals, pollen and seed head | Bloom | Primitives, coverage, contracts, case |
| Blueprint | Five floating hex slabs around a beam, then the event horizon | Stack | Architecture, scope and release |

The case file is a full-screen, figure-bearing workspace over any view: report
tabs across the top, the generated argument in the centre, and selected evidence
inside the Evidence tab.

In wire mode every scene is drawn in the view accent rather than a shared
periwinkle: cyan on Overview, mint on Survey and Commands, amber on Path map and
Blueprint, violet on Atlas and Extensions, rose on Drift. `palette.base` holds the
structure, `pale` marks changed or active lines, `hot` is the former bone
highlight, and the static 2D fallback inherits the same three tones.

## Instrument language

Every 3D instrument is built from the same material kit and then given its own
silhouette. Physical materials supply the metal reflectors, glass globe, slabs
and crystal; small gloss bodies, additive line work, edge outlines, ribbon
ramps, sprite glows, measured tick bands and seeded dust supply the readouts.
Each scene has its own ACES-lit studio rig (directional key, accent fill, white
rim, low ambient), bloom level, camera framing and animation beat. Nothing is
photoreal and nothing loads an image texture: the surfaces stay quiet enough for
the HUD copy and the data overlays.

The readouts follow the view's data. The globe's cluster dots stand for
identities and its seven satellites for the fleet; the dish sweep wakes contacts
behind its wedge; the ascent ramp lights only the hops in the live route and
crossfades its sun into the horizon on a cut; Atlas draws one octahedron per
account with nearest-neighbour cage edges and a focus ring on the selected
account; Drift lights added and removed seam nodes; the prism's four spectral
rays map to the four command verbs; each bloom petal is a pickable primitive;
the stack's five slabs are the five pipeline stages; the horizon's gravity well
is the closed-cut plate. Pickable geometry is raycast on the canvas so clicks
select accounts, hops, petals and techniques directly.

| View | Accent | Page body | Figure body |
| --- | --- | --- | --- |
| Overview | Cyan `#7ce7ff` | Comet | Glass fleet globe + grid + 7 satellites |
| Survey | Mint `#9ff0c8` | Ringed planet | Parabolic dish + radar deck + sweep |
| Path map | Amber `#ffb26b` | Star | Helical ramp + 8 beacons; cut becomes a black hole |
| Atlas | Violet `#a78bfa` | Galaxy | Icosahedron core + 16-node constellation cage |
| Drift | Rose `#ff9ecb` | Binary | Two faceted bodies + seam nodes + shards |
| Commands | Mint `#9ff0c8` | Pulsar | Hex crystal + incoming beam + 4 spectral rays |
| Extensions | Violet `#a78bfa` | Nebula | Phyllotaxis bloom + 18 petals + pollen |
| Blueprint | Amber `#ffb26b` | Black hole | Five hex slabs + beam; event horizon |

The **singularity** is the state that replaces the star. The horizon is a black
sphere that occludes the disk behind it, wrapped in a white photon ring, an
accent secondary ring and a shader-lit Doppler accretion disk with a lensing
arc. On Path map it crossfades in when the cut is applied; on Blueprint it is
the closing plate. The black hole is the right metaphor: nothing escapes a
closed route. The wireframe alternative remains a hollow sphere with rings, so
the toggle never dead-ends.

## Colour

| Token | Value | Use |
| --- | --- | --- |
| Void | `#07080a` | Page field and shell |
| Panel | `#0b0d11` | Matte instrument and data surfaces |
| Bone | `#f3efe6` | Primary ink, display, admin |
| Paper | `#eee6d2` | Primary button, display echo |
| Text | `#d6d1c5` | Hero lede and reading copy |
| Muted | `#aaa59b` | Secondary copy, labels |
| Dim | `#918d84` | Metarows and captions (still ≥ 4.5:1 on panels) |
| Amber | `#ffb26b` | Path/Blueprint accent |
| Cyan | `#7ce7ff` | Overview accent |
| Violet | `#a78bfa` | Atlas/Extensions accent |
| Mint | `#9ff0c8` | Survey/Commands accent |
| Rose | `#ff9ecb` | Drift accent |
| Periwinkle | `#7b86c9` | Roles, planet-scene structure |
| Line | `rgb(236 231 218 / .09)` | Hairline rules; `.17` for controls, `.28` on hover |

The field is warm black, not blue. One accent is active per view: it drives the
hero aura, the figure rim, the rail selection and the interactive states. Blue
is now one body colour among several; it never owns the whole surface.

## Type

- **Syne** - display, view titles and accent words. Weight 700-800; the size,
  weight and tight tracking do the work.
- **Space Grotesk** - reading copy, controls, panel titles.
- **IBM Plex Mono** - HUD labels, figures, commands, ledgers, every number.

Scale: 17px body, 17px hero lede, `clamp(38px, 3.9vw, 56px)` view
titles balanced to two lines, `clamp(64px, 6.4vw, 92px)` Overview wordmark,
11.5-14px data and metadata. The HUD floor is 10.5px; reading copy never sits
below 16.5px. View titles use `text-wrap: balance`; hero copy uses a 54ch
measure and `text-wrap: pretty`. The calm pass raised muted/dim contrast and
reduced tracking on labels from .15em to .12-.15em so small caps stay legible
without shouting.

## Surface and geometry

- The shell keeps square 1px instrument frames and 0px tags. Interactive
  controls, fields, chips, KPI cards and the Drift brief use 6-8px radii
  (`--radius-control: 8px`) so touch and focus feel smoother without turning
  the console into a card grid.
- Matte `#0B0D11` instrument surfaces over `#07080A`; 1px bone at 9%.
- On desktop the rail is fixed at 216px and the topbar is a flush, sticky 58px
  command bar aligned to the workspace column: no floating pill, no redundant
  Snapshot chip, no glow. The rail groups views under a quiet `Workbench`
  caption, with a compact snapshot card (date, time, 0 writes, read-only dot)
  above the fleet totals. The case file still opens full-screen.
- One accent per view marks selection, live state and the cut. Severity is a
  label plus weight, not a second rainbow. KPI cards share one matte family;
  only the highlighted card is tinted with the view accent, and accent numerals
  replace neon glows.
- Hero rhythm: view titles, ledes and actions are tighter (22px view top pad,
  balanced two-line titles, 15px lede gap, 22px action gap). Path map uses a
  two-column head with its action aligned to the baseline. Drift fills its
  right column with a non-3D **Diff brief** (before/after route counts and four
  delta facts from the real comparator); the 3D Drift pair stays below.
- Texture: an 88px survey grid and two faint stratum lines. No scanlines, grain,
  ribbon, aurora or CRT layer.
- View actions sit under the lede; selected evidence lives inside the case
  file, not in a persistent side dock.

## Mark

The mark is a severed orbit: a bone ring with a deliberate gap at the apsis, a
filled node at the break, a faint dashed shell and a broken crossbar that reads
as an A without becoming a monogram. It replaces the sparkle. The same silhouette
is used for `favicon.svg`, the 32/180/512 PNGs, the 34px rail mark and the OG
card. The OG card pairs it with the Syne `APSIS` solid/outline wordmark and the
combined-fleet metrics.

## Motion

Motion explains state, never decorates a static claim:

- auto-rotating instruments with a visible `Auto` badge and a `Paused` state;
- the calm shell entrance: hero copy rises in a 50ms sequence, the Drift brief
  arrives 100ms later, and KPI cards settle in 52ms steps; buttons lift 1px on
  hover (0px when pressed), cards lift 2px, and controls transition border,
  fill and focus ring in 160-200ms;
- the topbar motion toggle is a quiet accent ring instead of a pulsing dot, and
  it still pauses every CSS and 3D clock;
- the Path map advances hops, carries a pulse and crossfades its star into a
  black hole on cut; Blueprint carries the same horizon as a closing plate;
- Atlas bodies pulse, the focus ring turns, edges flow;
- Drift scans both planets and lights added edges in cyan;
- the `Planets` / `Wire` switch rebuilds the scene without remounting the panel;
- fullscreen on every figure, closes on Escape;
- 32fps cap (10fps when motion is off), offscreen pause, automatic `2D` fallback.

## Content rules

- Every figure has a title, a one-line explanation and a footer naming its
  animation.
- Numbers are the fixture totals, never invented.
- The synthetic nature of the data is stated in the rail, README and footer.
- Read-only is a product promise: the console never writes to an account.

## Accessibility

- Semantic headings, labelled controls, `aria-current`, `aria-pressed`,
  `aria-expanded`, table captions and focus-visible rings.
- Full-screen and 2D fallbacks are keyboard operable.
- Contrast, target size and overflow are gated across all eight views at 1440,
  768 and 390. The quiet-instrument pass also checks 1024 and 1280 for command
  bar collisions. Lighthouse gates accessibility, best practices and SEO.

## Quiet-instrument refinement (2026-12-24)

A reversible refinement pass, isolated in its own commit. The previous state is
also preserved on the remote branch `backup/pre-scanner-design-2026-12-24`; to
drop only this pass, revert its commit or check out the backup branch.

The visual world is unchanged: warm-black observatory, one accent per view, the
same 3D planet scenes and the same data. The pass smooths the shell around them:

| Area | Was | Now |
| --- | --- | --- |
| Command bar | floating glass pill with a redundant Snapshot chip | flush sticky 58px bar aligned to the workspace; crumb, search, case file, motion, avatar |
| Rail | 208px, heavy active glow, date card plus separate status row | 216px, `Workbench` caption, calmer accent selection, compact snapshot card with read-only dot |
| Hero | view titles up to 64px and uneven wrapping | 56px max, balanced two-line titles, tighter lede and actions; two-column Path head |
| Drift | one-column head leaving half the hero empty | head + real **Diff brief** (00 → 02 routes, +2 routes, +1 edge, Worsened) |
| KPIs | mixed gradients, stripes and soft glow | one matte card family; accent used on the value or tinted highlight only |
| Controls | 1-4px radii, glowy hovers | 6-8px radii, quiet border/fill transitions, accent focus rings, 1px lift |
| Motion | per-view fade only | sequenced hero rise, brief arrival, staggered KPIs; still gated by Motion and reduced-motion |
| Budgets | CSS ceiling 130KB | 136KB for the 132.7KB added shell polish; JS/fonts unchanged |

3D figure components and their styles (`Figure3D.tsx`, `.figure-*`, controls
inside the figure panel) were not edited. The Drift brief is a normal DOM card
outside the figure.

## Identity graph fix (2026-12-27)

The Nocturne Atlas visual passes were rolled back to the quiet-instrument base:
per-view accent colours, Syne titles, Space Grotesk reading face, 1px panels and
the original 3D figure lighting are restored. Only the identity graph keeps its
changes, re-fitted to the restored palette and corners:

- the graph canvas is a fitted 940 x 500 viewBox with a 320px inspector visible
  at desktop, two inspector columns at 901-1180px and one column below 620px;
- the panel header has a **Full screen** toggle that opens the graph as a dialog
  over a scrim with the inspector docked right; Escape, scrim click and the
  toggle close it, body scroll locks and focus returns to the toggle;
- the graph keeps straight intra-kind edges, curved cross-kind edges, distinct
  node shapes and the travelling active edge dash;
- below 900px the graph scrolls horizontally inside its panel with a 680px
  minimum so labels stay readable.

Verification: 27/27 view/viewport audit runs, 19/19 logic tests, CSS budget
140KB ceiling (136.2KB shipped), and Lighthouse 100 across accessibility, best
practices and SEO.

## Orbital polish and visual effects (2026-12-28)

An in-place upgrade of the restored quiet-instrument base. The identity is
unchanged — left rail, navy/teal/warm instrument palette, Syne display, Space
Grotesk reading face, IBM Plex Mono labels, 3D figures — but the atmosphere and
the instruments were rebuilt:

- **Nine unique instruments.** The shared orrery is gone. Overview is a glass
  fleet globe with a lat/long grid, data-dot continents, an equator band, a
  beacon mast, three tilted satellite orbits and glowing signal links. Survey is
  a parabolic dish on a pedestal and radar deck with a rotating wedge that wakes
  sixteen contacts and transmit rings leaving the feed. Path map is a rising
  helix ribbon with eight numbered beacons and hoops around a small sun that
  crossfades into the horizon on a cut. Atlas is a faceted core inside a
  sixteen-node Fibonacci cage with nearest-neighbour arcs, travelling pulses,
  focus rings and armillary tick bands. Drift pairs two faceted bodies across a
  seven-node seam with bowed links, drifting shards, a scan ring and a seam
  pulse. Commands is a tilted hexagonal crystal with clearcoat and iridescence,
  rune rings and an incoming beam split into four spectral rays (one per verb,
  focused by the active command). Extensions is an eighteen-petal
  golden-angle bloom around a seed head, on a stem with pollen and ground
  rings. Blueprint is five floating hex slabs with edges, etched rings, rivets
  and markers around a beam and twin helix, followed by the horizon plate.
  Horizon keeps the black hole and accretion disk, adding an outer tilted ring,
  moon orbit and a 64-point infalling particle stream.
- **One material kit.** Physical/standard materials for glass, metal and
  crystal; additive line work for grids, ticks, links, ribbons and trails;
  sprite glows, seeded dust and per-scene studio rigs (directional key, accent
  fill, white rim, ambient). Each view owns its bloom strength; the bloom view
  raises the bloom threshold so only the core glows. ACES tone mapping and
  seeded starfields stay. Picking remains raycast: path beacons, Atlas nodes
  and bloom petals are selectable.
- **Ambient visual layer.** `Ambient.tsx` paints a fixed canvas behind the
  workbench: seeded starfield with parallax depth, tinted nebula, slow orbital
  tracks and rare shooting stars. CSS adds a `.bg-aurora` nebula, an accent
  beam travelling along the hero horizon, a halo behind display type, a glass
  sheen across the figure stage, and hover reactions on panels and KPI cards.
  Everything is gated by the Motion toggle and `prefers-reduced-motion`, and
  text sits on surfaces whose computed background stays effectively opaque.
- **Copy follows the instruments.** Figure titles are unchanged; meta lines and
  footers now name the actual models (glass globe, parabolic array, prism core,
  eighteen petals, changed seam, infalling stream).
- **Budget and performance.** The CSS prune and compact appended layer keep the
  ship at 136.3KB CSS (140KB ceiling) with JS at 3.56MB (3.8MB ceiling) and
  fonts at 92.6KB. Heavy per-petal iridescence and clearcoat were swapped for a
  lighter standard material after profiling headless software rendering; the
  bloom, stack and horizon scenes are the most expensive first frames, so
  motion is still capped at 32fps and pauses offscreen.

Verification: 27/27 audit runs, 19/19 logic tests, ship budget pass, Lighthouse
100 on accessibility, best practices and SEO for home, Atlas and Path map,
Atlas node picking and wire toggle exercised in the browser, motion-off and
reduced-motion runs clean.

## Turning Point redesign (final, 2026-12-29)

The layout template itself was replaced. **Apsis — Turning Point** drops the
left sidebar and card grid entirely: a compact glass brand bar and telemetry
ticker sit above a **full-bleed cinematic hero** where the rendered planet
occupies the whole stage behind an oversized gradient wordmark and scrim. A
floating **orbital dock** at the bottom centre replaces the rail (eight numbered
planet nodes on an orbit line). KPI cells fuse into an overlapping instrument
tape; the orrery planets use the banded procedural shader, fresnel atmosphere
and calibrated bloom; camera framing shifts the planet right on wide stages.
The ambient layer is DOM/SVG/CSS only (no canvas loop). All audit, Lighthouse,
budget and test gates pass.

## Deep Field redesign (2026-12-29, superseded)

The editorial "almanac" pass was replaced because it read as stiff and
disconnected from the instruments. The current system is **Deep Field**: a
compact, immersive orbital cockpit. The glossy orrery planets returned (restored
`buildOrrery`, `buildDriftPlanets`, `buildHorizon`) and were upgraded with a
banded procedural planet shader, fresnel atmosphere and specular highlight,
calibrated bloom (threshold 0.62, strength 0.32) and ACES exposure 1.04. Each
figure fills a full-bleed 446px viewport with overlaid plate title, tags,
reticles, and pill controls. Layouts are denser (54px bar, 24px ticker, 104px
KPI cells, 212px rail), the rail uses glass cards, Drift's brief is a glass
instrument, and typography is Syne display + Space Grotesk + IBM Plex Mono with
no serif or paper tickets. The canvas animation loop was replaced by a
lightweight DOM/SVG ambient layer (84 CSS stars, orbit ellipses, planet limb
with two rings, two shooting stars) and CSS transforms; backdrop-filter blurs
were removed. Shipped budget: CSS 132.2KB, JS 3.53MB, fonts 136.5KB; audit
27/27, Lighthouse 100/100/100, 19/19 logic tests.

## Orbital Almanac redesign (2026-12-29, superseded)

A total in-place redesign of the interface around the kept and sharpened 3D
instruments, derived from the name: an apsis is the turning point of an orbit,
so the dashboard becomes a **star atlas of a permission system** — Vol. 01,
eight plates, cold light on deep ink.

- **Typography tension.** Wide uppercase Syne display headlines answer
  Instrument Serif italic phrases in the view accent ("READ THE FLEET LIKE A
  *system.*"). Space Grotesk reads, IBM Plex Mono carries every label,
  ephemeris and coordinate. The serif is self-hosted (21KB + 22KB) inside the
  font budget.
- **Shell.** The rail is an index of plates: numbered monogram, "Vol. 01 /
  Eight plates", eight entries with sub-labels and orbit nodes, a "Now reading"
  orbit dial, a cream ephemeris ticket with perforation and an animated
  top-accent rule. The command bar is glass above a full-width luminous ticker
  (accounts, identities, routes, cut edges, events, writes, snapshot,
  read-only). A fixed canvas paints a glowing planet limb, ring system, moon,
  shooting stars and a tilted starfield; CSS adds the aurora wash.
- **Telescope plates.** Every figure sits in a 28px-radius observation plate
  with a clipped orbit ornament, accent corner beam, film-style header (chip
  index, uppercase title, mono meta), live/auto pills, reticle corners, a
  dashed observation ring, faint coordinate grid, vertical glass tags, pill
  Planet/Wire switch and reset. The stage is taller and the cameras sit closer,
  with ACES exposure raised to 1.16 and slightly stronger bloom, so the nine
  instruments read larger and brighter.
- **Instruments stay.** The globe, dish, ascent ramp, constellation cage, drift
  pair, prism, bloom, stack and horizon are unchanged in identity; lights,
  framing and glow were tuned only.
- **Data surfaces.** KPI cards are matte dials with an orbit ring in the corner,
  a top-left accent rule, a mono micro-label and a single large Syne value.
  Panels are ledger plates; pills, chips, tabs, fields, selects and tables all
  share the rounded glass language. Drift sits its before/after brief on a
  slightly rotated cream paper ticket; the case file is a full-screen dark
  dossier with a route figure, large editorial title, facts strip and tabs.
- **Motion.** Ticker marquee, orbit-dial and monogram spins, pulse dot, hero
  stagger, figure rise, KPI stagger, hover lifts, primary-button sheen sweep,
  panel and KPI hover glow. Everything is paused by Motion and
  `prefers-reduced-motion`; the ticker is decorative and hidden from assistive
  tech.
- **Budget discipline.** Legacy CSS layers were pruned: shipped CSS is 136.5KB
  (ceiling 140KB), JS 3.56MB (ceiling 3.8MB), fonts 136.5KB (ceiling 180KB).

Verification: build pass, 19/19 logic tests, 27/27 audit runs (9 views ×
1440/768/390) with no contrast, heading, unnamed-control, target-size or
overflow failures, Lighthouse 100 on accessibility, best practices and SEO for
home, Atlas and Path map, and refreshed docs screenshots plus an updated
11-slide deck.
