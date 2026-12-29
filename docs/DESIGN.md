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
