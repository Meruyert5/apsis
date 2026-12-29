# Fleet dashboard

The dashboard at `/` is the single Vite entry. It reads the static Apsis export
and renders eight views, each with a bespoke 3D instrument and a wireframe
schematic. A `Planets` / `Wire` switch on every figure changes the language
without changing the data or the interactions; wire scenes are tinted to the
view accent, so the schematic changes colour with the page. Every 3D scene is
modelled for its view rather than reusing one planet: the fleet globe, survey
dish, helix ramp, constellation cage, split pair, command prism, phyllotaxis
bloom, layer stack and event horizon are nine distinct builders.

## View map

| # | View | Question | 3D instrument | Wireframe |
| --- | --- | --- | --- | --- |
| 01 | Overview | What is the fleet posture and where do I go? | Navy glass fleet globe with data-dot continents, lat/long grid, equator ticks, seven satellites on three tilted orbits and signal links | Wire globe + 7-node orbit |
| 02 | Survey | Which accounts carry the exposure? | Parabolic metal dish on a pedestal and radar deck, tripod feed, sweep wedge that wakes 16 contacts, transmit rings | Wire bowl + sweep |
| 03 | Path map | How does one escalation walk, hop by hop? | Ascending helix ribbon ramp with eight numbered beacons and hoops around a small sun; the cut crossfades the sun into the horizon | Ascent ladder |
| 04 | Atlas | Which identity, role and trust edges connect? | Faceted icosahedron core inside a 16-node Fibonacci constellation cage with nearest-neighbour edges, travelling pulses and focus rings | 16-node constellation |
| 05 | Drift | What changed between two snapshots? | Two faceted bodies on a wire floor, a seam of seven nodes linked to both, drifting shards, scan ring and seam pulse | Before/after wire panels |
| 06 | Commands | What did the engine actually run? | Tilted hexagonal glass crystal with rune rings, an incoming beam, four spectral rays (one per verb) and orbiting glyph shards | Monolith + scan plane |
| 07 | Extensions | Which primitives, coverage, contracts and cases exist? | Golden-angle phyllotaxis bloom of 18 petals around a seed head, on a stem with rising pollen and ground rings | Six rings + 18 nodes |
| 08 | Blueprint | What is the whole system and is it ready? | Five floating hexagonal slabs around a beam and twin helix on a blueprint base, plus the event horizon with an infall stream | Five stacked layers |


Each figure supports drag, scroll zoom, double-click reset, a **fullscreen**
toggle and a reduced-motion path. If WebGL is unavailable, a `2D` SVG board
takes over automatically. Fullscreen expands the panel over the console, locks
page scroll, keeps the header and footer, and closes on Escape or the collapse
control. Auto rotation and body pulses are consistent across views; the Path map
adds an autoplaying hop sequence and a cut state. A small `Auto` / `Paused` badge
in the figure header reports the current motion state, and the footer names the
animation that is playing.

Every figure renders through an `EffectComposer` with `UnrealBloomPass`,
`OutputPass`, ACES tone mapping and a seeded starfield. Each 3D scene has its
own studio rig (directional key, accent fill, white rim, low ambient), bloom
strength, camera framing and animation beat, with physical materials for glass,
metal, slabs and crystal and additive line work for grids, ticks and links.
Build details:

| Instrument | 3D instrument | Wireframe | Motion |
| --- | --- | --- | --- |
| Orb | Glass globe, dot continents, grid, equator band, mast beacon, 3 orbits, 7 satellites, signal arcs, dust | Shader core, Fresnel atmosphere, orbit tube, dust | Globe turns, satellites orbit, link pulses travel |
| Dish | Lathe dish with ribs and rim, yoke mount, feed horn, radar deck, sweep wedge, 16 blips, transmit rings | Lathe bowl, rim, feed, 28 contacts | Sweep wakes contacts; feed glows; head sways |
| Ascent | Helix ribbon ramp, edge line, 8 numbered beacons, height hoops, sun, horizon cut state, dust | Eight gates, S-curve, beacon, shock rings | Pulse climbs to active hop; cut crossfades to horizon |
| Atlas | Faceted icosahedron core, 16 octahedron nodes, cage edges, travelling pulses, armillary tick bands | Sixteen nodes, tube arcs, orbital ring | Nodes pulse, focus rings turn, edge pulses travel |
| Drift | Two faceted bodies, seam nodes, bowed links, shards, scan ring, seam pulse, wire floor | Two vertical wire plates, seam | Scan reads both bodies; added/removed nodes colour the seam |
| Prism | Hex crystal with clearcoat and iridescence, edge lines, inner octahedron, rune rings, beam, photon, 4 rays, glyph orbit, hex bench | Glass monolith, scan plane, rings | Rune rings turn; beam breathes; focused ray brightens |
| Bloom | 18 phyllotaxis petals, seed head and stamens, stem, focus ring, ground rings, pollen points, dust | Six rings, eighteen nodes | Petals breathe; focus petal lifts and brightens; pollen rises |
| Stack | 5 hex slabs with edges, rims, etches, rivets and markers, guide pillars, beam, tip, twin helix, ticked base, motes | Five wire layers, outlines | Slabs bob and counter-turn; beam breathes; motes rise |
| Horizon | Black hole, shader accretion disk, photon rings, lensing arc, halo, moon, outer ring, 64-point infall stream | Wire sphere, three rings | Disk turns; photons breathe; stream falls in |

Clickable figures: the Path map ramp beacons jump to a hop, the Atlas
constellation switches account, and each bloom petal selects a primitive. The
Drift split is a before/after comparison with its own selectors and route-aware
diff. Pickable hit spheres are oversized so the target is comfortable at any
stage size.

Typography is set for reading: 17.5px body, 18px lede, 15.5-16px data and notes,
13.5-15.5px labels, 12.5-13.5px micro-labels, a 48-80px view title and a
92-154px wordmark. SVG graph labels are 17px in the fitted 940 x 500 viewBox,
which renders at 14-15px in the 1440 panel.

## Quiet instrument shell

The frame keeps square 1px panels, zero-radius tags, badges and matrix cells,
and a single barcode. Controls, fields, chips, KPI cards and the Drift brief use
a small radius scale of 6-8px (`--radius-control: 8px`); the 3D figure panels
keep their own frame treatment inside `.figure-panel`.

On desktop (over 1000px) the rail is fixed at 216px with a `Workbench` caption
above the view list and a compact snapshot card. The topbar is a flush, sticky
58px command bar aligned to the workspace column - crumb, search, Case file,
Motion and avatar. At 1000px and below the rail becomes a drawer and the topbar
keeps its two-row mobile layout. Hero copy is limited to two balanced lines at a
56px ceiling; KPI cards share one matte surface with a single accent tint.

## Engine features

- **CloudTrail overlay** - `apsis overlay`, `apsis scan --cloudtrail` and
  `apsis export --cloudtrail` map events to survey edges, set `observed` and
  first/last seen, and mark which routes are fully observed.
- **Live IAM collection** - `apsis collect -o account.json` uses optional boto3
  for exactly one paginated read-only IAM call (`iam:GetAccountAuthorizationDetails`).
  `--dry-run` and `apsis policy` show the call and the least-privilege policy
  without importing boto3. `--endpoint-url` targets LocalStack. `apsis import
  --from-aws` keeps the AWS CLI path and `--input` converts a saved file. The
  converter writes input warnings for permission boundaries, trust conditions
  and missing policies; `scan` and `check` print them to stderr.
- **Condition evaluation** - string, ARN, Bool, IP, date and numeric operators
  against a known request context. A condition that cannot be decided stays
  conditional instead of being silently trusted.
- **Resource policies** - resource-based Allow/Deny with Principal matching,
  combined with identity policies and explicit deny precedence.
- **Drift** - `apsis diff` and the dashboard's Drift view key edges by source,
  target and technique, then re-derive added and lost routes.
- **CSV ledger** - `apsis ledger -s <fixture>` writes one row per route edge;
  Survey can download the same ledger from the browser.
- **CI gate** - the site workflow audits all eight views and the full-screen case file at 1440, 768 and 390, runs
  Lighthouse with accessibility, best-practice and SEO assertions, and enforces
  the JS/CSS/font budget. The performance score is a warning, not an error,
  because the instruments are WebGL.

On desktop the topbar is a flush sticky command bar aligned to the workspace;
the rail carries the 34px orbital mark beside the wordmark. Behind the
workbench sit a living aurora nebula, a canvas starfield with seeded stars,
orbital tracks and the occasional shooting star, all tinted by the view accent;
an animated beam runs along the hero horizon, a soft aura sits behind display
type, glass sheen crosses the figure stage and panels answer on hover. The page
field is `#07080a`; one accent is active per view (cyan, mint, amber, violet or
rose). Hero copy settles in with a short staggered rise, KPI cards follow, and
the Drift hero includes a DOM Diff brief (before/after routes and delta facts)
while its 3D pair stays below in the figure panel. All of these loops honour
the Motion toggle and `prefers-reduced-motion`.

### Atlas workbench

The identity graph is no longer a narrow centre column. The page uses a
full-width account strip (four cards per row, then two), a graph panel fitted to a
940 x 500 canvas with 15-19px labels, distinct node shapes, straight edges within
a kind and curved edges across kinds, hover/selection labels and a 320px
inspector. Selecting a node dims the unrelated edges, lights its own and runs a
travelling dash along them. The panel header carries a **Full screen** control:
the graph opens as a dialog over a scrim with the inspector docked right, closes
on Escape or scrim click, locks body scroll and returns focus to the toggle.
On small screens the graph keeps a 680px minimum and scrolls inside its panel, so
labels never shrink to unreadable.

### 2D fallback

Every figure has an annotated SVG fallback if WebGL is unavailable. The
fallback is a full-frame board with a title, a note, a grid and the same
geometry as the 3D instrument. It is wrapped so the `viewBox` fits the stage
with `xMidYMid meet`; in fullscreen it shows the whole board instead of cropping
the lower half. The Path map fallback draws the gate route and the context
stars; Atlas draws the disc, arcs and orbital ring; Bloom draws the six rings
and eighteen nodes; Horizon draws the disk and the photon ring.

## Data

- `console/src/lib/data.ts` — bundles, totals, techniques, coverage, routes.
- `console/src/data/commands.json` — 114 recorded CLI runs, copied verbatim.
- `console/src/data/fleet.json` — the combined 64-account summary, registry and hero totals.
- `console/src/data/fleet/*.json` — one compact graph bundle per fleet account.
- `console/src/data/index.json` — the sixteen-account regression fixture.
- `console/src/data/scale.json` — the committed 64-account reference run.
- `console/src/data/reports.json` — four generated analyst reports, citations and timeline sample.
- `console/src/lib/reports.ts` — typed access to the report pack.
- `console/src/lib/scale.ts` — typed access to the scale snapshot.
- `console/src/y2k/model.ts` — fleet rows, route groups, technique stats,
  coverage cells, case study, contracts, pipeline and scope.
- `cases/01-observed-path` — the observed-path narrative and guardrails.
- `schema/alert.schema.json`, `schema/evidence.schema.json` — the Penumbra
  evidence contract.

All numbers are the combined-fleet totals: 64 accounts, 1,024 identities, 512
routes, 128 cut edges, 500,000 CloudTrail events, 0 writes. The sixteen-account
fixture remains the regression boundary.

The Blueprint view also carries the scale run: 64 accounts, 1,024 identities,
512 routes, 128 cut edges and 500,000 overlay events from
`console/src/data/scale.json`. That tier is separate from the curated totals
above; see [SCALE.md](SCALE.md).

## Shell

- `App.tsx` — hash routing (`#/survey`), rail, sticky topbar, motion toggle,
  toasts and the command palette.
- `Ambient.tsx` — a canvas starfield with nebula, orbit tracks and shooting
  stars behind the workbench; the CSS aurora layer sits with it.
- `CommandPalette.tsx` — `Cmd/Ctrl+K`; searches views, accounts, commands and
  techniques; arrow keys and Enter navigate.
- `ui.tsx` — icons, count-up, panels, figure frame, chips, tabs, donut, badge.
- `Figure3D.tsx` - one renderer over nine variants, each with a bespoke 3D
  instrument and a wireframe builder. State (active hop, cut, focus index) is
  passed through a ref so scenes update without remounting.
- `views/CaseDrawer.tsx` - the full-screen case workspace: report tabs, reading
  pane, citation lattice, triage, timeline scrubber, cut simulator and case-pack export.
- `views/*` — one file per view.

## Interaction inventory

- Overview: KPI count-up, fleet pulse bars, module navigation, evidence feed.
- Survey: severity filters, account search, exposure ranking, 16-row ledger,
  row-to-path navigation, scan replay overlay.
- Path map: account/source/route selection, autoplay with loop, play/pause,
  step, reset, speed, cut/restore, clickable hop rail, clickable 3D hop nodes,
  real hop detail, clickable route ledger.
- Atlas: 64-account constellation with raycast selection, curved directed
  identity edges with animated flow, shape-by-kind nodes, always-on short
  labels, kind filters, search, node inspector, route count.
- Commands: verb/scenario/format filters, 114-run list, typewriter output,
  replay, copy, verb mix.
- Extensions: technique filters and expansion, clickable 3D primitive nodes,
  coverage matrix (18 × 16 = 288 cells), gaps toggle, contracts, alert sample,
  case study.
- Blueprint: pipeline stage selection, release checklist, architecture flow,
  module map, delivered scope and boundaries.
- Case file workspace: report tabs, question/verdict reading pane, citation lattice,
  selected evidence, triage and analyst note, saved investigations, timeline
  scrubber, cut simulator, Markdown / JSON case-pack export and print.
- Global: command palette, motion pause, fullscreen on every figure, soft panel
  geometry, hash deep links, toast feedback, hover glow on panels and cards.

## Accessibility and motion

- Skip link, semantic headings, labelled controls, `aria-current`, `aria-pressed`,
  `aria-expanded`, table captions, focus-visible rings.
- `prefers-reduced-motion` disables auto motion; the topbar toggle pauses CSS
  animation and passes `motion=false` to the 3D engine.
- The local audit reports no contrast, heading, unnamed-control, small-target or
  horizontal-overflow failures at 1440, 768 and 390. HUD micro-labels are intentionally
  below 14px; body copy, lede text and primary data stay at 14px or the display
  sizes.
- Figures pause when offscreen; DPR is capped; only the current view's figure is
  mounted.

## Build and verification

```bash
npm --prefix console run build
npm --prefix console run test:logic
python -m unittest discover -s tests -v
```

The Vite build emits `dist/index.html`; the Pages workflow publishes `dist/`.

Last verification: build pass; 19/19 logic tests; 137 Python tests (contracts,
conditions, import, live collection, overlay, ledger, the 64-account scale tier
and the report pack included; 1 LocalStack test is opt-in); contracts valid
against both schemas; no horizontal overflow on any of the eight views or the
case workspace at 390, 768 or 1440; 27/27 audit runs (nine views at 1440, 768
and 390) report no contrast, heading, unnamed-control, small-target or overflow
failures; the ship budget passes (3.56MB JS, 136.5KB CSS, 136.5KB fonts);
Lighthouse accessibility, best practices and SEO are 100 on home, Atlas and Path
map; fullscreen, Escape-close, portrait fit, atlas node picking, wire toggle and
the 2D fallback are verified in the browser. The Orbital Almanac redesign
(2026-12-29) wraps the same views in an index rail with orbit dial and cream
ephemeris ticket, a glass command bar over a luminous ticker, editorial
Syne/Instrument Serif headlines, matte KPI dials and telescope plates for the
nine 3D instruments, with a full-screen dark dossier case file. The identity graph's fitted 940 x
500 canvas, visible inspector, full-screen dialog (Escape, scrim and focus
return) and 1024/390 layouts are verified. The audit's 14px floor still flags
intentional HUD micro-labels.

## Boundaries

- Static fixtures by default. The engine has no AWS SDK; the optional
  `apsis import --from-aws` shells out to the AWS CLI for a live or saved IAM
  dump.
- Penumbra is a contract, not a live connector.
