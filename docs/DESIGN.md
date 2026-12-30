# Apsis — design system (Field Guide)

Apsis is a cloud identity workbench: a read-only control surface over a synthetic
64-account AWS-style identity graph. **Field Guide** is the current visual system: a
cool night observatory that opens into a pale paper record.

- **Night act** — near-black starfield, a left *Contents* rail, a thin folio strip, a
  mixed serif + heavy-caps headline, and a framed 3D plate with a paper run ticket.
- **Paper record** — the same view continues into a cool archival-paper zone with a
  giant coral chapter numeral, serif chapter heading, concentric arc rules and
  instrument consoles (dark header bar + pale body), ledgers, and stamped slips.

Research and rejected directions are in [`REBUILD-PLAN.md`](REBUILD-PLAN.md);
interactions are in [`DASHBOARD.md`](DASHBOARD.md).

## Source files

| File | Role |
| --- | --- |
| `console/src/y2k/nocturne.css` | Core: tokens, night field, contents rail, folio, hero grid, typography mix, buttons, plate frame, run ticket, ticker ruler, paper zone + tokens, chapter heads, observation slip, fleet matrix, figure frame/fullscreen, responsive. |
| `console/src/y2k/nocturne-views.css` | Paper consoles (panels), controls, tables, per-view content blocks, overlays (palette, case drawer), paper-zone overrides. |
| `console/src/y2k/Figure3D.tsx` | **Restored from the original baseline (`3866934`)**: illuminated orrery/dish/ascent/atlas/drift/prism/bloom/stack/horizon scenes, drag orbit, reset, planets/wire, fullscreen, fallback. |
| `console/src/y2k/App.tsx` | Shell: Contents rail, folio, mobile bar, view routing, command palette, case drawer, scroll parallax, motion preference. |
| `console/public/fonts/` | Self-hosted OFL: Space Grotesk, Syne, IBM Plex Mono, Instrument Serif roman + italic. |

Legacy `y2k.css` / `deck.css` remain deleted. No stylesheet is layered over legacy CSS.

## Colour

**Night tokens**

| Token | Value | Use |
| --- | --- | --- |
| `--void` / `--ink-1` / `--ink-2` | `#07090c` / `#0b0f12` / `#10161a` | Space field, rail, panels |
| `--text-1/2/3` | `#f3eee3` / `#b9c2c1` / `#8b9899` | Warm ivory display + cool body hierarchy |
| `--act` per view | Overview `#7de8d8`, Survey `#86e8bd`, Path `#78b8ff`, Atlas `#9c8cff`, Drift `#e2a6ff`, Commands `#f0b56f`, Extensions `#c6e88c`, Blueprint `#cfd9ff` | Plate glow, accent words, active marks |
| `--ember` / `--brass` | `#ff825c` / `#f0b56f` | Primary CTA, rail active node, stamps, ruler ticks, warm counterpoint |

**Paper tokens** (remapped inside `.paper-zone` so var-driven components flip to light)

| Token | Value | Use |
| --- | --- | --- |
| `--paper-bg` gradient | `#eef1e9 → #e6ebe2 → #dfe6dc` | Cool archival paper with coral/teal concentric arcs + grain |
| `--text-1/2/3` | `#0e1b1c` / `#31494a` / `#566b6b` | Ink hierarchy on paper |
| `--act` (paper) | `#0d6b70` | Deep teal links, controls, active states |
| `--ember` (paper) | `#c5492c` | Chapter numerals, critical signals, active tab rule |
| `--ticket` | `#f4f1e6 → #ece8da` | Run ticket / observation slip stock |

Per-view accent and text contrast pairs were verified; `npm run audit` re-checks real
computed contrast in browser.

## Typography

| Role | Face | Notes |
| --- | --- | --- |
| Hero line 1 | Instrument Serif roman + italic accent | `clamp(44px, 4.5vw, 70px)`, line-height `.92` |
| Hero line 2 | Syne 800 caps | `clamp(28px, 3.05vw, 50px)`, line-height `.92`, accent word in `--act` |
| Chapter title | Instrument Serif roman + italic | `clamp(40px, 4.8vw, 80px)`, coral/teal accents |
| Numeral | Instrument Serif, coral | `01` at `clamp(72px, 8.6vw, 142px)` |
| Eyebrow / kicker | IBM Plex Mono 500 uppercase, coral dot | `.22em` tracking |
| Lede / body | Space Grotesk 400 | 16px / 1.68 |
| Panel head | IBM Plex Mono 500 uppercase on dark bar | coral dot prefix |
| Tickets / folio / readouts | IBM Plex Mono | warm ticket values in Space Grotesk |

## Shell & composition

- **Contents rail:** fixed `212px` night column; circular orbit brand mark; a vertical
  orbit line with node dots beside numbered views (`01`–`08`), active row lit with a
  glowing coral node and accent gradient; bottom blocks: Commands (`Ctrl K`), Motion,
  Case file, a read-only Snapshot card with eclipse orb, and `APSIS / EST. 2026`.
  ≤900px: off-canvas drawer + slate mobile bar with menu, serif wordmark, search.
- **Folio:** thin top strip inside the content column — `APSIS / ORBITAL FIELD GUIDE`,
  current act, `COOL RUN / date`, with an ember→brass→ion progress rule.
- **Night hero (`100svh` grid):**
  - left: eyebrow, mixed serif/caps headline (`hero-mix`), lede, pill CTAs (ember
    primary, hairline ghost), mono snapshot meta;
  - right: framed figure plate with mono corner labels, fullscreen button, hint/foot
    readout and the 3D scene;
  - Overview adds a **Run ticket** (paper, rotated, stamped VERIFIED, dashed rows,
    barcode) overlapping the plate's lower-right; Survey and Drift add a telemetry
    row across the base of the hero; Drift floats the dark glass diff brief over the
    plate.
- **Ticker ruler:** 48px night strip between hero and paper with tick marks, ember
  diamonds and real snapshot facts (marquee, pauses on hover).
- **Paper zone:** every view after the hero lives in `.paper-zone`. Each view continues
  with `.view-body` (already wrapped) and Overview has a `.chapter` with giant `01`,
  kicker, serif heading and 58ch lede.
- **Consoles:** panels are pale instrument plates with a 5px radius, dark header bar
  (`#0c181a`, coral-dot mono title, meta, actions), and a pale body. Tables, filters,
  cards, charts and controls use ink-on-paper styling through `.paper-zone` overrides.
- **Observation slip:** second Overview artefact beside the matrix (light paper on
  paper, dashed fold line, VERIFIED stamp).

## 3D instruments

`Figure3D.tsx` is the original first baseline file from commit `3866934`, unmodified:
the illuminated glossy planet scenes, rim shells, dust particles, glow sprites,
lights and orbit bodies that shipped first. Overview's fleet orrery is surrounded by a
framed plate; every scene uses its original look with only the stage framing, corner
labels and fullscreen behaviour supplied by the new shell.

## Motion

- Hero lines rise in staggered `title-rise` (80ms / 190ms), lede and actions follow
  (290–400ms); view change fades 450ms.
- Ambient: nebula drift (68–92s), starfield drift (220s), brand orbit (16s), plate
  parallax on scroll (`--sp`, ±22px / copy −14px), ticker marquee (56s), scene
  rotation, comet/body motion inside each baseline figure.
- Motion toggle and `prefers-reduced-motion` stop all animation and parallax; figures
  hold their original still frame.
- Overlays (palette, case drawer, rail drawer) use transform-only entrances so they
  never sit invisible behind a busy main thread.

## Verification

- `npm run audit` — 27/27 runs at 1440/768/390.
- `npm run test:logic` — 19/19.
- `npm run budget` — CSS ≤ 140 kB, JS ≤ 3800 kB, fonts ≤ 180 kB.
- `lhci autorun` — accessibility 100, best-practices 100, SEO 100.
- Manual checks: rail drawer mobile, command palette, case drawer, identity graph
  fullscreen, motion/reduced-motion, deep links.
