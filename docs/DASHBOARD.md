# Fleet dashboard

The dashboard at `/` is the single Vite entry. It reads the static Apsis export
and renders eight views, each with a glossy planet scene and a wireframe
instrument. A `Planets` / `Wire` switch on every figure changes the language
without changing the data, the camera or the interactions. Every wire scene is
tinted to the view accent, so the schematic changes colour with the page.

## View map

| # | View | Question | Planet scene | Wireframe |
| --- | --- | --- | --- | --- |
| 01 | Overview | What is the fleet posture and where do I go? | Graphite planet, seven glossy bodies, two orbits | Wire globe + 7-node orbit |
| 02 | Survey | Which accounts carry the exposure? | Ringed planet, 16 contacts, radar sweep | Wire bowl + sweep |
| 03 | Path map | How does one escalation walk, hop by hop? | Solar system: ivory star, eight planets, route thread; the cut collapses the star into a black hole | Ascent ladder |
| 04 | Atlas | Which identity, role and trust edges connect? | Ivory star, 16 glossy account bodies, trust arcs | 16-node constellation |
| 05 | Drift | What changed between two snapshots? | Two planets joined by the changed edge stream | Before/after wire panels |
| 06 | Commands | What did the engine actually run? | Dark core, data ring, beam, ten moons | Monolith + scan plane |
| 07 | Extensions | Which primitives, coverage, contracts and cases exist? | Ringed planet with 18 moons | Six rings + 18 nodes |
| 08 | Blueprint | What is the whole system and is it ready? | Planet with five orbital planes, plus the event-horizon plate | Five stacked layers |


Each figure supports drag, scroll zoom, double-click reset, a **fullscreen**
toggle and a reduced-motion path. If WebGL is unavailable, a `2D` SVG board
takes over automatically. Fullscreen expands the panel over the console, locks
page scroll, keeps the header and footer, and closes on Escape or the collapse
control. Auto rotation and body pulses are consistent across views; the Path map
adds an autoplaying hop sequence and a cut state. A small `Auto` / `Paused` badge
in the figure header reports the current motion state, and the footer names the
animation that is playing.

Every figure renders through an `EffectComposer` with `UnrealBloomPass` and
`OutputPass`. The planet scenes use a key light, a cobalt fill and two point
lights, so the sphere has a terminator and a specular highlight rather than a
flat matte surface. Build details:

| Instrument | Planet scene | Wireframe | Motion |
| --- | --- | --- | --- |
| Orb | Graphite sphere, rim shell, two orbits, seven glossy bodies, comet | Shader core, Fresnel atmosphere, orbit tube, dust | Comet travels; halos breathe |
| Dish | Ringed planet, broad band, 16 contacts, rotating sweep arc | Lathe bowl, rim, feed, 28 contacts | Sweep wakes contacts |
| Ascent | Ivory star, eight planets on eight orbits, cyan route thread, black-hole state | Eight gates, S-curve, beacon, shock rings | Hops advance; the cut crossfades to the horizon |
| Atlas | Ivory star, 16 account bodies, trust arcs | Sixteen nodes, tube arcs, orbital ring | Bodies pulse; focus ring swells |
| Drift | Two planets, changed-edge stream, base grid, scan bar | Two vertical wire plates, seam | Added bodies pale rose; scan reads both sides |
| Prism | Dark core, data ring, beam, ten moons | Glass monolith, scan plane, rings | Beam breathes; rings counter-rotate |
| Bloom | Ringed planet, six moon orbits, 18 glossy nodes | Six rings, eighteen nodes | Rings counter-rotate; focus body swells |
| Stack | Planet, five orbital planes, beam | Five wire layers, outlines | Planes turn; beam rises |
| Horizon | Black hole, accretion disk, photon ring, one moon | Wire sphere, three rings | Disk turns; photon ring breathes |

Clickable figures: the Path map ascent jumps to a hop, the Atlas constellation
switches account, and the Bloom node selects a primitive. The Drift split is a
before/after comparison with its own selectors and route-aware diff. Each
pickable node carries an oversized invisible hit sphere, so the target is
comfortable at any stage size.

Typography is set for reading: 17.5px body, 18px lede, 16px panel titles, 10-11px
mono micro-labels, `clamp(46px, 4.9vw, 74px)` view titles and an 86-128px
Overview wordmark. SVG graph labels are 16-18px in the 940 x 500 viewBox.

## Nocturne Atlas shell

The page is an ink-blue star atlas with a fixed SVG chart: five orbital rings,
celestial axes, coordinate notes and a star field. Each view owns a spectrum
pair (`--accent`, `--accent-2`); brass `#e7b666` and ivory are constant.

The record surfaces use an 18px radius: glass gradient panels with title-case
Space Grotesk heads and an accent-matter dot. KPI cards are replaced by one
joined readout band with 1px dividers, large Syne numerals and a draw-on
spectrum underline. Controls use a 9/12/18/999 radius scale (instrument keys,
capsules, fields, avatar). The 3D figure panels keep their own square frame and
internals.

On desktop (over 1000px) the rail is fixed at 228px with a `Workbench` caption
and compact snapshot card; the topbar is a flush, sticky 64px command bar
aligned to the workspace column. At 1000px and below the rail becomes a drawer
and the topbar keeps its two-row mobile layout. Each hero opens with a ringed
chapter marker; the Overview wordmark reaches 128px. Drift's right column is a
glass Diff brief. The **Atlas** graph is a 940 x 500 SVG in a fitted panel, with
a single scrolling account row above it and a **Full screen** dialog (scrim,
viewport panel, docked inspector, Escape/scrim close, focus return). Blueprint
opens with a **Live scan** strip covering `apsis collect --dry-run`,
`apsis collect -o ...`, `apsis policy` and the read-only contract.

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
the rail carries the 34px orbital mark beside the wordmark. A cropped Canvas2D
body - comet, ringed planet, star, galaxy, pulsar, nebula, binary or black hole
- sits at the page edge and takes the view accent. The page field is `#07080a`;
one accent is active per view (cyan, mint, amber, violet or rose). Hero copy
settles in with a short staggered rise, KPI cards follow, and the Drift hero
includes a DOM Diff brief (before/after routes and delta facts) while its 3D
pair stays below in the figure panel.

### Atlas workbench

The identity graph is no longer a narrow centre column. The page uses a
full-width account strip (four cards per row, then two), a graph panel at 940x600
with 15px labels, distinct node shapes, straight edges within a kind and curved
edges across kinds, hover/selection labels and a 340px inspector. Selecting a node
dims the unrelated edges, lights its own and runs a travelling dash along them.
On small screens the graph keeps a 720px minimum and scrolls inside its panel, so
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
- `BackgroundFX.tsx` — a 2D particle field with pointer parallax; CSS grid and
  aurora sit behind it.
- `CommandPalette.tsx` — `Cmd/Ctrl+K`; searches views, accounts, commands and
  techniques; arrow keys and Enter navigate.
- `ui.tsx` — icons, count-up, panels, figure frame, chips, tabs, donut, badge.
- `Figure3D.tsx` - one renderer over nine variants, each with a planet scene and
  a wireframe builder. State (active hop, cut, focus body) is passed through a
  ref so scenes update without remounting.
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
case workspace at 390, 768 or 1440 (a dedicated text-overflow scan); the audit
gate reports no contrast, heading, unnamed-control, small-target or overflow
failures across all views; the ship budget passes (3.53MB JS, 170.8KB CSS, 93KB
fonts); Lighthouse accessibility, best practices and SEO are 100; fullscreen
(planet, wireframe and 2D), Escape-close, portrait fit and body picking are
verified in the browser. The Nocturne Atlas pass adds star-chart rings and
reveals, a joined readout band, the 940 x 500 identity graph with a full-screen
dialog (Escape, scrim, focus return) and the Blueprint Live scan strip. Rev 4
restraint keeps the ink-blue field but lowers chroma, darkens plates and
diagrams, unifies the 16/12/10/999 radius scale, shows the Atlas inspector beside
the graph, fixes the route-meta cards, adds a Route brief to Path map and removes
hover bloom. Extra checks at 1024 and 1280 confirm no command-bar collision or
overflow. The 3D figure components and their styles (`Figure3D.tsx`, `.figure-*`)
are unchanged.
The audit's 14px floor still flags intentional HUD micro-labels.

## Boundaries

- Static fixtures by default. The core engine has no AWS SDK; `apsis collect`
  uses optional boto3 for one read-only IAM call, and `apsis import --from-aws`
  shells out to the AWS CLI for a live or saved IAM dump.
- Penumbra is a contract, not a live connector.

Rev 4 restraint: ink-blue field kept, chroma lowered, plates and diagrams darkened, radius scale unified (16/12/10/999), Atlas inspector restored beside the graph, route-meta cards stacked correctly, Path map gained a Route brief, hover bloom removed. 3D figure internals remain untouched.

Rev 5 lift: ink-blue field kept but plates/surfaces lifted (`#151b2a` → `#0f131e`), text tokens brightened, Syne restored for the APSIS APSIS wordmark and view titles, and all diagrams/tags/donut/graph moved to one dusty palette (clay, sand, periwinkle, slate, sage, dusty sky, heather, brass) with matching per-view accent pairs. Figure3D lighting, emissive and bloom values dimmed ~15–20%; geometry unchanged. Audit 27/27, Lighthouse 100/100/100 on home/Atlas/Path, CSS 170.8KB / 172KB, 19/19 logic tests.
