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
| Void | `#08090b` | Page and instrument background |
| Bone | `#f4efe3` | Primary ink, display, admin |
| Paper | `#eee6d2` | Primary button, display echo |
| Muted | `#9d9a90` | Body copy, labels |
| Amber | `#ffb26b` | Warm signal, Path/Blueprint accent, critical |
| Cyan | `#7ce7ff` | Overview accent, added state |
| Violet | `#a78bfa` | Atlas/Extensions accent, users |
| Mint | `#9ff0c8` | Survey/Commands accent, contained |
| Rose | `#ff9ecb` | Drift accent |
| Periwinkle | `#7b86c9` | Roles, planet-scene structure |
| Line | `rgb(236 231 218 / .10)` | Hairline rules |

The field is warm black, not blue. One accent is active per view: it drives the
hero aura, the figure rim, the rail selection and the interactive states. Blue
is now one body colour among several; it never owns the whole surface.

## Type

- **Syne** - display, view titles and accent words. Weight 700-800; the size,
  weight and tight tracking do the work.
- **Space Grotesk** - reading copy, controls, panel titles.
- **IBM Plex Mono** - HUD labels, figures, commands, ledgers, every number.

Scale: 17px body, 18px lede, 38-54px view titles, 64-116px wordmark,
12-14px data and metadata. The HUD floor is 11px; no body copy sits below 17px.

## Surface and geometry

- Sharp 1-3px panels and controls, 0px tags. No glass, no blur, no card grid.
- Matte `#0C0E12` instrument surfaces over `#08090B`; 1px bone at 10%.
- The rail is fixed at 208px; the workspace is one full-width instrument. The
  case file opens full-screen so the argument is never squeezed into a side dock.
- One accent per view marks selection, live state and the cut. Severity is a
  label plus weight, not a second rainbow.
- Texture: an 88px survey grid and two faint stratum lines. No scanlines, grain,
  ribbon, aurora or CRT layer.
- View actions sit under the lede. Selected evidence lives inside the case file,
  not in a persistent side dock.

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
- Contrast, target size and overflow are gated across all eight views at 1440
  and 390. Lighthouse gates accessibility, best practices and SEO.
