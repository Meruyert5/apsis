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
each carry two instruments: a glossy planet scene and a wireframe schematic.

| View | Planet scene | Wireframe | Question |
| --- | --- | --- | --- |
| Overview | Graphite planet + seven bodies | Orb | Fleet posture and the signature orbit |
| Survey | Ringed planet + 16 contacts | Dish | Exposure, severity and account ranking |
| Path map | Solar system + black-hole cut | Ascent | One route, hop by hop, then the cut |
| Atlas | Ivory star + 16 account bodies | Constellation | Accounts, identities and trust |
| Drift | Two planets + edge stream | Split | Before and after, route aware |
| Commands | Dark core + data ring | Prism | Recorded CLI runs |
| Extensions | Ringed planet + 18 moons | Bloom | Primitives, coverage, contracts, case |
| Blueprint | Orbital planes + event horizon | Stack | Architecture, scope and release |

The case file is a full-screen, figure-bearing workspace over any view: report
tabs across the top, the generated argument in the centre, and selected evidence
inside the Evidence tab.

In wire mode every scene is drawn in the view accent rather than a shared
periwinkle: cyan on Overview, mint on Survey and Commands, amber on Path map and
Blueprint, violet on Atlas and Extensions, rose on Drift. `palette.base` holds the
structure, `pale` marks changed or active lines, `hot` is the former bone
highlight, and the static 2D fallback inherits the same three tones.

## Planet language

The planet scene is deliberately untextured. A graphite sphere with a warm key
light, an accent fill and a white specular point gives a terminator, a rim and a
small glossy highlight without an image download, a texture licence, or a
photoreal surface that would fight the HUD. Bodies are small metal-rough spheres
in the view accent, bone, violet, mint and amber; the administrator is an ivory
star. Orbit rings are 1px additive circles, and the route or trust relationships
are thin arcs. The same body language appears twice: a large, cropped Canvas2D
body at the page edge and the interactive WebGL instrument in the figure panel.

| View | Accent | Page body | Figure body |
| --- | --- | --- | --- |
| Overview | Cyan `#7ce7ff` | Comet | Graphite planet + 7 bodies |
| Survey | Mint `#9ff0c8` | Ringed planet | Ringed planet + 16 contacts |
| Path map | Amber `#ffb26b` | Star | Solar system; cut becomes a black hole |
| Atlas | Violet `#a78bfa` | Galaxy | Star + 16 account bodies |
| Drift | Rose `#ff9ecb` | Binary | Two planets + edge stream |
| Commands | Mint `#9ff0c8` | Pulsar | Dark core + beam + data ring |
| Extensions | Violet `#a78bfa` | Nebula | Ringed planet + 18 moons |
| Blueprint | Amber `#ffb26b` | Black hole | Orbital planes + event horizon |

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
| Sky | `#05070e` | Page field, star-chart ground |
| Plate | `#0c101b` | Glass record panels and KPI cells |
| Ivory | `#f6f0e4` | Primary ink, display, admin |
| Paper | `#efe5d1` | Primary button, display echo |
| Brass | `#e7b666` | Constant gold accent: stars, dots, meta rules |
| Text | `#d8d1c3` | Hero lede and reading copy |
| Muted | `#aca598` | Secondary copy, labels |
| Dim | `#8f8a80` | Metadata and captions |
| Line | `rgb(223 226 255 / .10)` | Hairlines; `.18` controls; `.34` hover |
| Overview pair | `#7ce7ff` + `#ffbd73` | Cyan / gold |
| Survey pair | `#9ff0c8` + `#ffd26a` | Mint / warm gold |
| Path pair | `#ffb26b` + `#ff7f9c` | Amber / coral rose |
| Atlas pair | `#a78bfa` + `#7ce7ff` | Violet / cyan |
| Drift pair | `#ff9ecb` + `#ffb86b` | Rose / amber |
| Commands pair | `#9ff0c8` + `#a78bfa` | Mint / violet |
| Extensions pair | `#a78bfa` + `#ffb86b` | Violet / amber |
| Blueprint pair | `#ffb26b` + `#7ce7ff` | Amber / cyan |

The field is ink-blue, not warm black. Each view now owns a **two-colour
spectrum pair** (`--accent`, `--accent-2`): the primary drives selection, hero
type, graph nodes and UI state; the companion paints gradients, secondary marks,
sky-chart rings and highlighted cells. Brass `#e7b666` and ivory stay constant
across all eight views so the world reads as one atlas. Blue is only one body
colour among the spectrum; it never owns the whole surface.

## Type

- **Syne** - wordmark, view titles, accent words and KPI numerals. Weight 700-800; the size, weight and tight tracking do the work. No serif is added.
- **Space Grotesk** - reading copy, controls, panel titles.
- **IBM Plex Mono** - HUD labels, figures, commands, ledgers, every number.

Scale: 17.5px body, 18px hero lede, `clamp(46px, 4.9vw, 74px)` view titles
balanced with `text-wrap: balance`, `clamp(86px, 8.6vw, 128px)` Overview
wordmark, 16px panel titles, 10-11px mono labels. Reading copy uses a 51ch
measure and `text-wrap: pretty`. Small caps use .2em tracking only for labels;
panel titles are now title case so they read as editorial headings, not chips.

## Surface and geometry

- **One editorial cover per view.** A ring chapter marker (`01`-`08` inside a
  dashed orbit mark), oversized balanced Syne title, 18px lede and instrument
  actions sit on the star-chart field. The Overview opens with the
  solid/outline `APSIS` wordmark at up to 128px.
- **Star-chart field.** A fixed SVG layer carries five concentric orbital rings,
  celestial axes, coordinate notes and small stars; rings turn slowly (220s)
  and stars breathe (9s). A faint 92px grid gives measure. No image, no blur
  background, no glow haze over copy.
- **Glass record plates.** Data panels use 18px radii, 1px hairlines, a
  translucent ink-blue gradient and a soft offset shadow. Panel titles are
  title-case Space Grotesk with a small accent-matter dot. 3D figure panels are
  deliberately left square and untouched as the "instrument" family.
- **One readout band.** KPIs are no longer six cards. They are one joined band
  with 1px dividers, 20px cell padding, 10.5px tracked mono labels with accent
  matter dots, 38-52px Syne numerals, a 2px accent underline that draws in on
  hover and one spectrum-tinted highlighted cell. Mobile reflows the same
  band to 2 or 3 columns.
- **Controls.** Buttons are 12px-radius instrument keys (44px high; primary is
  warm paper with ink type), chips are capsules, fields are 12px wells, topbar
  search/case/motion are capsules, and the avatar is a ringed circle. Radii
  are a scale (`9 / 12 / 18 / 999`), not one-off values.
- **Drift brief.** Its right hero column stays a real DOM card, now glass:
  Before/After counts at up to 60px, four delta facts, status capsule and a
  plain-language note. The 3D Drift pair remains below.
- **Atlas graph.** The SVG viewBox is `940 x 500` (was `940 x 600`), the
  account strip is a single scrolling row of compact pills, and the graph
  panel tops out so the whole graph fits when the panel is in view. A
  **Full screen** button opens a modal dialog: scrim, graph panel filling the
  viewport, inspector docked at the right, Escape/scrim close and focus return.
  The graph uses the view pair: accent roles, companion-colour users.
- **Live scan panel.** Blueprint now opens with a `Live scan` strip that names
  the three new commands (`apsis collect --dry-run`, `apsis collect -o ...`,
  `apsis policy && apsis scan -s ...`), the single permitted action, the test
  count and a link to the live-collection contract.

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
- sky chart rings turn over 220s and stars breathe over 9s; both stop under
  Motion off / reduced motion;
- each view enters with a 620ms page rise, hero copy cascades in 780ms beats
  (60ms apart), the figure/brief arrives at 860ms and KPI cells settle in 55ms
  steps; panel groups rise at 700ms. Entrances use translate/opacity and
  `cubic-bezier(.16, 1, .3, 1)`; there is no looping page animation;
- buttons lift 2px, account pills 1px, live-scan tiles 2px; KPI cells draw a
  2px spectrum underline; the selected graph node pulses; the full-screen
  graph opens with a 340ms scale/translate; inputs light their border and a 3px
  accent focus wash;
- the topbar motion toggle is a quiet gold/accent dot, and it still pauses
  every CSS and 3D clock;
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
  768 and 390. The Nocturne Atlas pass also checks 1024 and 1280 for command
  bar collisions and 390 for the joined KPI band and Live scan stack. Lighthouse
  gates accessibility, best practices and SEO.

## Nocturne Atlas refinement (2026-12-24)

This is the third and current visual pass. The earlier subtle "quiet instrument"
pass was rejected as too close to the old dashboard, so the Nocturne Atlas pass
replaces its CSS block in the same commit. The pre-scanner, pre-design state
remains on the remote branch `backup/pre-scanner-design-2026-12-24`; every pass
is a separate commit, so the redesign can be reverted without losing the
collector.

The identity is built from the product's own subject: an account is a sky, a
route is an orbit, and each chapter is a plate in a nocturnal atlas. It is
editorial and smooth like a designed publication, but nothing is borrowed from
the eclipse world: no serif display, no coral/sunset palette, no cut-corner
plates, no eclipse mark.

| Area | Before (flat console) | Nocturne Atlas |
| --- | --- | --- |
| Field | warm-black gradient, faint grid, faint strata | ink-blue sky with a fixed star-chart SVG: five orbital rings, celestial axes, stars, coordinate notes and a turning ring layer |
| Type | 48-63px compact titles, tiny mono page furniture | 46-74px Syne cover titles, 86-128px `APSIS` solid/outline wordmark; a ringed chapter index replaces the boxed eyebrow |
| Colour | one accent, flat dark surfaces | two-colour spectrum pair per view plus constant brass `#e7b666`; accent-2 paints secondary marks and gradients |
| KPI row | six independent cards | one joined readout band with 1px dividers, 38-52px Syne numerals, matter dots and a draw-on spectrum underline; one spectrum-tinted cell |
| Record surfaces | 1px square matte panels | 18px glass record plates with gradient fill, inner highlight, soft offset shadow and title-case Space Grotesk heads; 3D figure instruments stay square |
| Controls | square-ish 1-4px controls | a radius scale of 9/12/18/999: 44px instrument buttons, capsule filters, 12px fields, 38px rounded search |
| Drift | empty right half | real glass Diff brief with 60px Before/After counts, four delta facts and a status capsule |
| Atlas graph | wide 940x600 SVG, down-page crop; multi-row account grid | 940x500 SVG, single-row scrolling account pills, fitted panel, **Full screen** dialog with scrim, docked inspector, Escape/scrim close and focus return; accent roles + companion-colour users |
| Live scan | CLI/docs only, invisible on the site | `Live scan` strip at the top of Blueprint exposing the three collector commands, the single IAM action, test count and contract link |
| Motion | quiet fade | 220s sky turn, 9s star breath, 780ms hero cascade, 860ms figure arrival, 55ms KPI stagger, 2px control lifts, node pulse and 340ms graph dialog |

3D figure components and their art (`Figure3D.tsx`, `.figure-*`, `.figure-stage`,
`.figure-panel` internals) were not edited. The changed wrapper layout only
gives the hero and Drift columns new proportions. Lighthouse accessibility,
best-practices and SEO remain 100; the audit passes all 8 views plus the case
file at 1440, 768 and 390, with extra overflow checks at 1024 and 1280. The CSS
ship ceiling moved from 130KB to 160KB for the 152KB built stylesheet.

### Restraint pass (rev 4)

After the first Nocturne Atlas build the palette still read too bright and the new shapes did not
agree. Rev 4 keeps the ink-blue field but:

- swaps the spectrum pairs for lower-chroma dusty tones (for example Overview becomes
  `#8fc7d9` + `#d1ae84` instead of neon cyan/amber) and keeps brass at `#c5a070`;
- moves every plate, KPI cell, chart, diagram, tile and graph to dark matte gradients
  (`#0e121c` → `#090c14`) with no glass glare, no hover bloom and lower-opacity sky-chart rings;
- unifies geometry to `16px` outer plates (including the figure wrapper, not the figure),
  `12px` inner boxes, `10px` controls and `999px` pills; KPI cells remain one joined band;
- reveals the Atlas inspector again in normal layout (a legacy `display:none` rule had left a
  blank 320px column) and fixes `.route-meta` so labels stack above values in the Snapshot and
  Fleet readout cards instead of colliding;
- adds a Route brief (source → hops → administrator, hops / conditional / observed) to the
  Path map hero, so every view opens with copy + a right-hand instrument brief or figure;
- tones down hover/press: 1px or no lift, border-only feedback, no glow, no scale bounce;
- follows the Pinterest references logged at the top of this pass: layered deep charcoal,
  slate/teal/neutral accents, restrained chroma. No new showpiece is added; the star chart stays
  the single borrowed idea.

Final gate after rev 4: audit green on all 27 view/viewport runs, Lighthouse 100/100/100 on
home, Atlas and Path, CSS 167.7KB under the 172KB ceiling, 19 logic tests.

### Lift pass (rev 5)

Rev 4 restrained the glow but landed too dim and left several legacy bright tokens driving
diagrams, so rev 5 lifts the field a notch and unifies the data palette:

- **Brighter, still muted base.** The ink-blue page colour is kept (`#05070e`); plates lift
  from `#0e121c → #090c14` to `#151b2a → #0f131e`, shared text tokens lift
  (`--ink #f5efe3`, `--text #ddd6c9`, `--muted #b9b2a4`, `--dim #9c9689`, brass `#cdaa7c`),
  lines strengthen slightly, and the star-chart rings/stars read a touch clearer.
- **Pinterest-informed dusty palette.** Reference boards for dusty rose (`#cd8a91`), sage
  (`#9caf88`), dusty sky (`#5a86ad`), lavender and sand on midnight navy combine into one
  low-chroma set: clay `#c59282`, sand `#cca779`, periwinkle `#94a0ca`, slate `#73859a`,
  sage `#92b7a2`, dusty sky `#8fafc6`, heather `#a89bcd`, brass `#cdaa7c`.
- **Per-view accent pairs.** Overview `#9acfe0` + `#d5b58c`; Survey `#a1d3bd` + `#d4bd8d`;
  Path `#d6ab84` + `#cd9ba7`; Atlas `#ab9fd5` + `#9acfe0`; Drift `#d1a2b8` + `#d5b58c`;
  Commands `#a1d3bd` + `#ab9fd5`; Extensions `#ab9fd5` + `#d5b58c`; Blueprint `#d6ab84` +
  `#9acfe0`. Legacy `--violet/--cyan/--electric/--mint/--rose/--amber/--blue` are remapped
  onto the same dusty set so no stray neon remains.
- **One data palette everywhere.** Severity marks, severity labels, donut slices, graph
  node kinds, category tags, status tags, verb bars, path progress, coverage bars and the
  drift cut stroke all read from the dusty set; donut and icon glows are removed.
- **Syne restored.** The `APSIS APSIS` wordmark and every view title (including `<em>`
  accent words) return to Syne (`var(--serif)`), with Space Grotesk kept for UI labels.
- **Figure lights dimmed slightly.** Only lighting/bloom values in `Figure3D.tsx` change
  (key/fill/highlight lights, ambient, emissive intensities, wire/basic/line opacities and
  bloom strengths, radius `0.55 → 0.48`, threshold `0.24 → 0.30`); geometry is untouched.
- **Inner surfaces lifted to match.** Technique cards, live-scan steps, release state,
  graph wrap, account strip, buttons, chips and fields use the same lifted dark recipe.

Final gate after rev 5: audit green on all 27 view/viewport runs, Lighthouse 100/100/100 on
home, Atlas and Path, CSS 170.8KB under the 172KB ceiling, JS 3,527.6KB, 19 logic tests.
