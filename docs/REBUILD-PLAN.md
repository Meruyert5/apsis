# Apsis Rebuild Plan - ORBITAL COCKPIT

**Status:** refined **Orbital Cockpit** (2026-12-30, pass 2) after comparing the live
Penumbra (editorial serif/caps, left copy, keys/palette, warm dark) and Limen (neon
telemetry cockpit, live clock, bottom zone strip, corridor panels) sites: Apsis now
sits in the same family while remaining deep-space teal with the original 3D planets.
Pass 2 added a live UTC mission clock, bottom-deck Orbit tour / Focus mode / Keyboard
map, full focus mode, keyboard map overlay, cockpit actions + snapshot export/copy
link in the command palette, a three-panel Overview intelligence row (priority
contacts, observed walk, top primitives), matrix hover readout, survey scan sweep,
Path route-chain states, panel/button micro-motion, sparse comets and hero gradient
sway. Performance/robustness: lazy-loaded Figure3D chunk, adaptive DPR, removed
backdrop-filter blur from fixed HUD bars, 20Hz-throttled pointer parallax, 3D paused
under the bay, `THREE.Clock` replaced (no warning), WebGL context-loss fallback,
`forceContextLoss()` cleanup, keyed error boundary. Pass 3 upgraded every planet
with cached procedural canvas skins (ocean/gas/lava worlds, clouds, bump, emissive),
torus orbit rings, layered ring bands, granulated stars, textured mini-worlds,
Atlas link pulses, a pulsar beam/satellite system, marker glow textures and 3D
backdrops. Pass 4 removed the Wire mode and Planets/Wire switch (single Reset
control), added thematic dashboard figures (RouteFigure, DriftFigure, interactive
PipelineFigure, CoverageFigure gauge + bars, SignalFigure waveform, Overview
severity spectrum) and panel grid depth, upgraded the brand icon to a ringed-planet
orbital reticle (SVG + rendered PNG icons + fresh OG capture), and trimmed unused CSS.
Verified: audit 27/27, logic 19/19, Lighthouse accessibility/best-practices/SEO 100.
Pass 5 fixed content discoverability (hero + data consoles scroll inside the cockpit
frame, with chrome and View contents / Back to top), rebuilt the case file as a
professional sans/Syne report with a square-bordered analyst layout (no serif
italics), tightened the typography hierarchy (serif only in hero display; Syne /
Space Grotesk / mono in all data surfaces), made the WebGL canvas transparent over a
richer layered nebula/starfield field, added a gap-banded shader ring disc around
five worlds, 1024×512 skins, 128-segment cores, dual atmosphere shells, extra moons
and a refreshed OG capture. Pass 5 budget: CSS 137.5 kB / JS 3553.7 kB (Figure3D
631.0) / fonts 136.5 kB.
Pass 6 fixed the actual wheel-scroll blocker (a later `overflow:hidden` / `height:100%`
cascade overrode the scrolling stage, `view-wrap` and `act-view`, which also hid the
console footer under the bay): the desktop stage now truly scrolls on plain wheel while
Ctrl/⌘-wheel zooms the 3D scene, the hero carries a Scroll to explore cue and 2px
progress rail, the awkward View contents deck button is gone, and a console chrome bar
(`Data console / 0n`) plus a full console footer (Previous sector / Back to hero / Next
sector) frame the content. Panel naming was rewritten to plain analyst labels (Account
matrix, Critical accounts, Observed route, Top escalation techniques, Attestation 01,
Recorded runs, Replay terminal, Verb distribution, Operator notes, Analysis pipeline,
System architecture, Platform capabilities, Release status, Comparison detail), panels
now carry per-section colour tones (`--tone-b/--tone-c` + explicit grid assignments)
with matching rails, headers, brackets and hover glow, and existing figures were made
interactive: a wide FleetOrbitMap (64 bodies on four tilted orbits with live readout
and click-through), clickable/keyboard RouteFigure hops, and focusable CoverageFigure
bars. Planets moved from texture-only skins to animated GLSL shaders (terran continents,
shelves, ice, clouds and ocean specular; warped gas-giant bands and storms; crust and
glowing fissures) with exposure roll-off, Fresnel shells and 160×100 spheres, rings
stay shader discs; the CSS field gained drifting aurora ribbons, breathing orbital arcs
and stronger star/nebula layering, and the top bar/deck were restyled with outlined
chips and larger marks. Pass 6 verified budget: CSS 146.1 kB / 150 kB ceiling, JS
3566.4 kB (Figure3D 635.6) / 3800 kB, fonts 136.5 kB / 180 kB; audit 27/27, logic 19/19,
Lighthouse accessibility/best-practices/SEO 100. Current system reference:
[`DESIGN.md`](DESIGN.md).
**Date:** 2026-12-30
**Baseline:** `eae3fcc` (live cool Turning Point build) with the 3D figure builders and identity graph from `3866934` kept as the starting point.
**Working branch (when approved):** `rebuild/nocturne`

---

## 0. How this file is meant to be used

This is the single source of truth for the rebuild. It records the research first, then the
direction, then the system, then the build order. Every implementation step in section 8 must
point back to a rule in this file, and no step starts until the previous step's screenshots
(1440 / 768 / 390) have been approved.

The order is fixed:

1. Research → 2. Direction → 3. System (tokens, type, motion, 3D) → 4. Page blueprints →
5. Build one step → 6. Screenshot gate → 7. Verify gates → 8. Next step.

If a decision is not in this file, it is not a rule yet. Add it here first.

---

## 1. Post-mortem: why the previous attempts were rejected

| Attempt | What shipped | Why it failed |
|---|---|---|
| **Orbital Almanac** | Warm cream paper + orange editorial almanac | Too close to Penumbra's palette (cream/orange), felt like a skin rather than an Apsis identity. |
| **Deep Field** | Cold navy cockpit, old orrery planets | Monochrome blue, flat cool surfaces, raw unfurnished figure, no depth or contrast. |
| **Turning Point** | Ice-paper split heroes + cobalt, 8 per-view accents, gauges | Blinding white/ice panels; "too cool" monochrome overall; card-and-pill template feel; figures looked unfinished inside a bordered box; AI-slop generic. |
| **Orbital Field (plan only)** | Deep indigo + cyan glow | Still the default "dark SaaS with cyan" palette; still blue-only; not a real art direction. |

### Root causes to design out

1. **Palette-first, scene-last.** We picked colours and cards before deciding what the screen is.
2. **CSS layering instead of a system.** Legacy stylesheet plus a second stylesheet plus `!important`
   overrides produced contradictions, overflow and bloated CSS.
3. **3D as decoration.** The planets were placed inside a rounded bordered panel and treated as an
   illustration, not as the stage. The baseline figures were never given lighting, atmosphere, ring
   or orbit-rendering upgrades.
4. **Too many loud things.** Six KPI colours, eight view accents, pills, chips, brackets, fake
   telemetry, tickers, gauges, badges. When everything signals, nothing does.
5. **Copying Penumbra's skin instead of its discipline.** Penumbra's value is *one showpiece per act,
   evidence before decoration, 60-30-10, glass once, authorial voice* — not its cream/coral palette.
6. **Trying to do everything in one pass.** Every rejected build tried to restyle eight views and a
   shell at once, so nothing was finished properly.

### Non-negotiable rules that follow

- New stylesheet written from scratch; old `y2k.css` / `deck.css` removed from the entry point.
  No new layer appended on top of legacy CSS.
- 3D figures are the primary visual, not a card widget. Baseline builders are kept and upgraded.
- One palette system for the whole product. Per-view colour is a *signal only* (rim light, orbit,
  legend dot), never a second theme.
- No light full-bleed panels and no light content cards. The only light surface allowed is a
  small paper *observation slip* artefact (section 4.5).
- One step per screenshot review. Nothing else moves until that step is approved.

---

## 2. Research evidence

### 2.1 Visual system references

| Source | Observed | Rule extracted | Apsis application |
|---|---|---|---|
| **Penumbra `AGENTS.md`** (local clone) | Required workflow: Pinterest research → evidence table → one direction → three proving moves → what you will not do → only then code. | Design is argued from references, not from a component library default. | This file is that evidence trail; every later change cites a section. |
| **Penumbra `docs/design.md`** | "A night observatory that opens into a paper record… should feel authored by an observer, not generated by a component library." | One authored concept, not stacked cards. | Concept: a night observatory that *performs* its data as cinematic acts. |
| Penumbra `docs/design.md` | "One showpiece per act. The rest stays quiet." | One hero object per screen; everything else supports it. | One full-bleed 3D stage per view; data beneath it is calm and ordered. |
| Penumbra `docs/design.md` | 60-30-10 colour; "one hot accent beats five medium ones"; accent marks state, not wallpaper. | Field 60 / structure 30 / signal 10, with a single primary signal. | Midnight field + steel structure + one ion-aqua signal; violet/brass/ember only as support. |
| Penumbra `docs/design.md` | "Glass on one surface" is a template tell; one object, one light direction, one ground shadow. | Limit glass to one surface; consistent lighting; real grounding. | One glass surface per view (sticky topbar). Every 3D scene shares one light rig, one direction, a contact shadow/halo. |
| Penumbra `dashboard/styles.css` (`:root`, `[data-theme="umbra"]`) | Dark theme uses four surface steps (`#070d10`, `#0d191c`, `#142629`, `#1c3336`), two-layer shadows (`0 2px 6px` + `0 28px 70px`), grain at `0.14`, a single `--ease` cubic-bezier, 4px radius scale, tabular numerals. | Depth comes from stepped surfaces + layered soft shadows + grain, not from borders and glows. | 6-step ink/surface ramp, two-layer shadows, grain overlay, tabular numerals, 4px spacing/radius grid. |
| **Pinterest: MetalForge pin** "Animated 3D Orbits Background — Comets Around a Text Planet" (opened, caption read) | Comets on *tilted* rings circle a planet, leaving trails of light; red/blue colour split; depth field; every colour, light and motion tunable. | An orbital scene earns itself with layered inclined shells, light trails and a chromatic edge split — not one flat ring. | 4–6 inclined orbit shells, comet beads with gradient tails, a subtle cool/warm edge split on rings and atmosphere. |
| **Pinterest: orbit-dial calendar** | Near-black field; amber + violet concentric rings packed with fine tick marks; small central dial; lots of negative space. | Micro-ticks make a ring read as a real instrument; one warm ring inside a cool field adds richness. | Ticked brass orbits around planets; brass only on ticks/needle/one bead, not on surfaces. |
| **Pinterest: glowing blue orb + trails** | One hot luminous sphere on black, bloom halo, thin elliptical trails, everything else quiet. | One hot object is enough; quiet surroundings increase its power. | Planet core is the hottest object on screen; no competing card clutter around it. |
| **Pinterest: sci-fi star-map / HUD** | Indigo-to-purple nebula depth, hairline cyan panels, tiny mono annotations, asymmetric clusters, dark translucent glass. | Depth comes from nebula gradients *behind* data; HUD lines are hairlines and sparse. | Layered nebula gradients + grain + starfield behind stages; HUD annotations bind to real data and stay sparse. |
| **Pinterest: warm sun + planets on ink** | Gold/amber sun and planets glowing on warm black with deep shadows. | A cool palette needs a small warm counterpoint (≤10%) or it turns sterile. | Ember/brass as the star core, comet bead and ticket stamp; never as page background. |
| **Pinterest: 3D orrery dashboard** | Teal/orange/violet combination, planets and orbits in depth. | Three hues can co-exist if one dominates and one is tiny. | Indigo field dominates; ion/teal is the signal; ultraviolet is depth; ember/brass is the tiny warm counterpoint. |

### 2.2 3D rendering references

| Source | Observed | Rule extracted | Apsis application |
|---|---|---|---|
| **Perigee build guide** (planet shader) | Soft day wrap `smoothstep(-0.16, 0.24, N·L)`; sunrise band `exp(-(N·L*11)²)`; night mask `1 - smoothstep(-0.30,-0.03,N·L)`; back-side atmosphere shell with `pow(1-|N·V|, 3.2)` gated by sun side. | Soft terminator + gated fresnel shell is what makes a sphere read as a world with air. | Shared planet shader core + back-side atmosphere shell on every planet. |
| **Yiheng — procedural planet shader** | 3D gradient noise/fBm sampled on the sphere (no UV seams/pole pinch); finite-difference normals; blue limb + warm sunrise; layering small approximations beats one huge effect. | Sample noise in 3D object space; compose several small effects. | Latitude bands + fBm albedo + streaks sampled from object position; separate cheap layers for rim, haze, glow. |
| **eumemic `space3d.ts` planet material** | Latitude bands with wavy fBm, two albedos, soft lit curve, faint cool fill on night side, thin limb rim, exposure tone. | The night side must still read as a ball against space; use a cool fill rather than leaving it black. | Cool fill light + slight night-side ambient on every planet. |
| **Procedural rings article** | 1D fBm ring density with smoothstep gaps; planet shadow on ring + ring shadow on planet with soft penumbra. | Rings need gaps, two-tone density, and shadows both ways. | Ring shader with gaps; analytic soft shadow bands on ring and planet. |
| **Maxime Heckel / Hillaire atmosphere** | Physically based Rayleigh/Mie scattering; log depth buffers for scale. | True scattering is too heavy for this budget — approximate deliberately. | Two shells (inner haze + outer back-face halo) with Rayleigh-like blue/act tint, no ray-march. |
| **Charles Grassi procedural PBR composition** | Diffuse + specular + fresnel rim + limb blend + depth fog. | Compose lighting in a clear order. | Surface → terminator ember → night fill → limb atmospheric blend → outer halo → tone. |
| **Utsubo: best Three.js sites 2026** (Lusion/Oryzo, Hubtown, Shopify Editions, Cartier) | One object rendered like film with inertial depth and Z-scroll; scroll as narrative device; a scene per product. | Depth and scroll-driven camera sell the object; scroll is a narrative tool. | Hero stage drifts on scroll (parallax + slight camera push); each view gets its own scene, not a reused one. |
| **dappasol / creativedevjobs Three.js teardowns** | Award sites run roughly 15–87 draw calls, with explicit mobile passes and payload control. | Budget the 3D scene like performance work, not like a demo. | ≤ 40 draw calls, ≤ 60k tris per hero figure; DPR cap; pause offscreen; mobile geometry tier. |

### 2.3 Component, motion and dashboard references

| Source | Observed | Rule extracted | Apsis application |
|---|---|---|---|
| **Clackables comparison** (React Bits, Magic UI, Aceternity, Motion Primitives, Animate UI, SmoothUI) | Most libraries are MIT or own-licence, Motion-based; React Bits covers text/cursor/backgrounds (GSAP/Motion/OGL/Three); Magic UI landing details; Motion Primitives quiet product transitions. | Take patterns, not dependencies; licence and bundle cost matter. | Write the small set we need in CSS/WAAPI/React; adopt no component library wholesale. No new animation dependency if CSS handles it. |
| **Emil Kowalski — Great Animations** | Fast (< 300 ms), ease-out, purposeful, transform/opacity only, never animate keyboard-initiated actions; durations: press 100–160 ms, tooltips 125–200, dropdowns 150–250, modals 200–500, toasts 400; CSS beats JS under load. | Motion is a response, not decoration. | 9 motion tokens in section 5; command palette/row actions don't animate on keyboard fast-path. |
| **Carbon dashboard guidance** | Strong hierarchy, limit metrics per view, consistent colour, whitespace. | Fewer, clearer numbers. | KPI strip limited to the six fleet facts; no extra widgets invented for decoration. |
| **Elastic dashboard guidance** | Most important at the top, detail increases down the page. | Inverted-pyramid layout. | Stage + one headline + one decision-relevant figure first; ledgers and tables lower. |
| **Data-viz animation guidance** | Counters ease once on reveal; animations offset/stagger; don't re-animate on hovers. | Animate value once, then be still. | Counters run once per view entrance, 600 ms, then static. |
| **Dark dashboard palette research** (designrockdh, Empire UI, ingotui, artofstyleframe, aniq-ui, launchsrc) | 60-30-10; three or four surfaces not one black; base/surface 8–10 lightness points apart; off-white text, never pure white; lighten accents used as text, use dark text on accent fills; 3:1 for control borders; tabular numerals. | Build a measured dark system, not pure black with neon. | Palette in 4.1: 6-step ink ramp, off-white `#EEF3FB`, dark ink on accent fills, all ratios computed. |

### 2.4 User answers this plan must satisfy

- Directions first, then build; screenshot review in chat per step.
- Keep rail + flows; recompose pages freely.
- Priorities: 3D rendering, atmosphere, motion, typography/composition, speed.
- Identity: cinematic space cockpit.
- Boldness: dramatic visual leap.
- Motion: full cinematic.
- 3D: keep planets, upgrade rendering (plus contextual extras).
- From Penumbra: giant hero visuals, serif + bold caps type, dark/cream rhythm, ticket & ledger artefacts, ticker & scroll motion — **but cool colours, not Penumbra's palette**.
- No blinding white panels; no monochrome blue; no raw/basic figures; no AI-slop generic template.

---

## 3. Direction — **NOCTURNE**

> **Apsis Nocturne is a night observatory that performs its data like a film.**
> Every view is an *act*: a full-bleed instrument stage with a rendered world, floating editorial
> typography, and a quiet brass-and-ink ledger below. One small paper observation slip per act
> keeps the human, analogue record. The palette is a cool midnight aurora — indigo, sea-teal and
> violet darkness — lit by one ion-aqua signal and a sparing ember/brass starlight.

### Why this direction

- **Cinematic space cockpit:** the stage is the first thing you see on every view; the planet/dish/
  ascent/prism is the protagonist, not a card thumbnail.
- **Cool but rich:** four chromatic families in the dark field (midnight indigo, sea-teal, violet,
  ember/brass) at low saturation, with one bright aqua signal. Not blue-only; not warm-paper.
- **Not Penumbra's palette:** no cream page, no coral/orange editorial. Parchment exists only as a
  small ticket artefact (≤ 320px or rail-width), dark ink on aged paper.
- **Not white panels:** every content surface is dark. The only light surface is the slip.
- **Baseline planets preserved and upgraded:** same builders, new shared rendering kit.
- **Rail and flows preserved; pages recomposed:** same 8 views, same navigation model, same deep
  links, same data and interactions; new composition.

### Three proving moves

1. **Stage-first acts.** Every view opens with a full-bleed scene (≈ 60–78 vh) with editorial
   typography anchored to its corners and real data annotations. No bordered figure box, no fake
   telemetry strip, no wall of cards.
2. **Rendered worlds.** The baseline figures receive a shared rendering kit: textured/banded
   surfaces, soft terminator, night-side fill, atmosphere rim, ring gaps and shadows, inclined
   ticked orbits, comet beads with trails, contact halo, layered starfield, chromatic edge split,
   inertial camera.
3. **Nocturne palette + one observation slip.** Deep chromatic ink, ion-aqua signal, violet depth,
   ember/brass warmth used sparingly; one physical paper slip per act as the only light object.
   Everything else is matte ink or one glass surface.

### What we will not do

- No light/ice/white full-bleed panels, no light content cards, no cream page background.
- No Penumbra cream-and-coral identity, no orange ticker bar.
- No blue-only interface, no eight competing view palettes, no purple-blue gradient text.
- No glass/blur on every card, no pills on every label, no nested cards, no 1px border on everything.
- No fake HUD readouts ("SYS 01", invented coordinates, "LIVE") that are not bound to real data.
- No animation on everything; no animated filters/shadows; no heavy blur animations.
- No animation dependency added for effects CSS/WAAPI can do; no Three.js scene rewrite that
  discards the baseline builders.
- No work on step *n+1* before step *n* screenshots are approved.

---

## 4. Design system

### 4.1 Colour — "Midnight Aurora + Brass" (60-30-10)

Ratios below are computed WCAG 2.x contrast against the named background (script-checked).

**Field & surfaces (≈ 60% of the screen)**

| Token | Hex | Role | Contrast on `--ink-2` `#0D1527` |
|---|---|---|---|
| `--void` | `#05070E` | Page base, deepest space | — |
| `--ink-1` | `#080D1A` | Rail, topbar, under-stage | — |
| `--ink-2` | `#0D1527` | Page/body field | — |
| `--surface-1` | `#0F1830` | Matte panel | — |
| `--surface-2` | `#15223F` | Raised panel, KPI strip, hover | — |
| `--surface-3` | `#1D2E52` | Selected/hover on surface-2, table header | — |

**Ink / text (≈ 30%)**

| Token | Hex | Role | On `--ink-2` | On `--surface-2` |
|---|---|---|---|---|
| `--text-1` | `#EEF3FB` | Headings, KPI values | 16.34:1 | 14.15:1 |
| `--text-2` | `#B8C6DF` | Body, lede | 10.56:1 | 9.14:1 |
| `--text-3` | `#8FA1C2` | Secondary labels, captions | 6.97:1 | 6.04:1 |
| `--text-4` | `#7B8CAB` | Small meta on `--ink-1`/`--void` only | 5.36:1 | 4.64:1 (avoid on surface-3) |

**Signals (≈ 10%)**

| Token | Hex | Role | On `--surface-2` |
|---|---|---|---|
| `--ion` | `#6FE3E1` | **Primary signal**: links, active, focus, primary glow | 10.32:1 |
| `--ion-ink` | `#05201F` | Text on ion fills | 11.15:1 |
| `--ultra` | `#A99BFF` | Secondary cool: depth, charts, atlas/violet act | 6.62:1 |
| `--mint` | `#7FE3BE` | Positive / safe / survey act | 10.23:1 |
| `--sky` | `#7FB8FF` | Info / path act | 7.66:1 |
| `--ember` | `#FF8A5C` | Warm counterpoint: star core, bead, added diff, ≤ 3–4% area | 6.79:1 |
| `--ember-ink` | `#200B05` | Text on ember fills | 8.14:1 |
| `--brass` | `#E2B47C` | Instrument ticks, needle, commands act, warm hairlines | 8.30:1 |

**Status scale (text-safe on `--surface-2`)**

| Token | Hex | Meaning | Ratio |
|---|---|---|---|
| `--critical` | `#F87171` | Critical | 5.70:1 |
| `--high` | `#FFA45C` | High | 8.04:1 |
| `--medium` | `#F1D77A` | Medium | 11.06:1 |
| `--low` | `#7FE3BE` | Low / safe | 10.23:1 |
| `--info` | `#7FB8FF` | Info | 7.66:1 |

**Observation slip (the only light surface; max one per view)**

| Token | Hex | Role | Ratio |
|---|---|---|---|
| `--paper` | `#EFE6D2` | Aged parchment slip | — |
| `--paper-ink` | `#17130C` | Slip text | 14.91:1 |
| `--paper-muted` | `#5A4A34` | Slip small print | 6.87:1 |
| `--paper-stamp` | `#A2431A` | Stamp / stamp-like emphasis | 5.04:1 |

**Per-view spectral accent (`--act`)** — used only for stage rim light, orbit lines, conic gauge,
legend dots and small labels. Page surfaces, body text, CTAs and focus stay global (`--ion`,
`--text-*`).

| View | `--act` | Hex | Contrast on `--surface-2` |
|---|---|---|---|
| Overview | Ion | `#6FE3E1` | 10.32:1 |
| Survey | Mint | `#7FE3BE` | 10.23:1 |
| Path | Sky | `#7FB8FF` | 7.66:1 |
| Atlas | Ultraviolet | `#A99BFF` | 6.62:1 |
| Drift | Orchid | `#E3A6FF` | 8.38:1 |
| Commands | Brass | `#E2B47C` | 8.30:1 |
| Extensions | Chartreuse bloom | `#B5E48C` | 10.84:1 |
| Blueprint | Moon blue | `#C9D6FF` | 10.92:1 |

**Gradient & texture recipes**

- Night field (page):
  `radial-gradient(1200px 720px at 78% -8%, color-mix(in srgb, var(--act) 11%, transparent), transparent 62%)`,
  `radial-gradient(900px 680px at 6% 18%, rgba(169,155,255,.10), transparent 66%)`,
  `radial-gradient(900px 620px at 92% 86%, rgba(255,138,92,.05), transparent 70%)`,
  `linear-gradient(180deg, #080D1A 0%, #05070E 58%, #070A13 100%)`.
  Keep saturation low and lights sparse so it never becomes the generic purple-blue "AI gradient".
- Stage nebula: act-colour radial + violet secondary + ember ember-tinted ember spot at 3–6%, all
  pre-blurred gradients (no `filter: blur()` animation).
- Chromatic edge: 1px gradient hairline `linear-gradient(100deg, color-mix(in srgb, var(--act) 55%, transparent), transparent 42%, rgba(226,180,124,.35))`
  on the one glass surface and on ring ticks — not on every card.
- Grain: inline SVG `feTurbulence` data-URI tile, `opacity: .05` on body, `.08` on stages; static.
- Starfield: two/three CSS layers of tiny radial-gradient dots at different sizes/opacities, moved
  only with `transform` for parallax; optional single CSS shooting star every 10–16 s on hero
  (not canvas, not on mobile if it costs frames).
- Vignette: radial darkening at stage edges to seat the 3D figure and protect HUD text contrast.

### 4.2 Typography

Existing self-hosted faces (115.1 kB): **Syne** 400–800, **Space Grotesk** 300–700,
**IBM Plex Mono** 400/500, **Instrument Serif** italic 400. Optional: add Instrument Serif roman
400 (~22 kB) if upright serif titles are wanted; font budget 180 kB allows it (≈137 kB total).

| Role | Face | Size / tracking / leading | Use |
|---|---|---|---|
| Display XL | Syne 800, uppercase | `clamp(52px, 6.6vw, 112px)`, `.86` line-height, `-.045em` | Hero wordmark / giant act statement |
| Serif accent | Instrument Serif italic 400 | `0.46–0.62em` of display, `-.02em`, line-height `.92` | One italic phrase per title ("*reaches its apsis.*") |
| Act kicker | IBM Plex Mono 500, uppercase | 10px (12px mobile), `.24em` | "ACT 01 / FLEET" with index tick |
| Hero lede | Space Grotesk 400 | 16–18px, `1.6`, max 46ch | One short factual paragraph |
| Panel title (editorial) | Instrument Serif italic | 26–32px, `.98` | Major panels (Fleet matrix, Route ledger…) |
| Panel head (utility) | Syne 700, uppercase | 14–16px, `.14em` | Small utility panels |
| Body | Space Grotesk 400 | 14–15px, `1.62` | Panel copy, notes |
| Data / label | IBM Plex Mono 400/500 | 11–12px desktop, `.12em`, uppercase | Kickers inside panels, legends, table meta |
| Table / value | Space Grotesk 500 + `tabular-nums`; Syne 700 for headline numbers | 13–14px body; 34–56px KPI | Ledgers, KPI strip |
| Button | IBM Plex Mono 500, uppercase | 11–12px, `.14em` | CTAs |
| Slip | Syne 800 caps + IBM Plex Mono; serif italic optional | Ticket scale | Observation slip |

Rules: no gradient text; serif italic carries one phrase, never a paragraph; uppercase only for
display/kickers/buttons; min 11px desktop, 12px mobile (audit/Lighthouse floor); `text-wrap: balance`
on hero titles; `font-variant-numeric: tabular-nums` on all numbers.

### 4.3 Spacing, grid, radii

- 4px base. Scale: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96, 120.
- Shell: rail `232px` fixed (≥ 1000px); app content margin-left 232px. Mobile: drawer.
- Stage: full-bleed inside app content, height `clamp(560px, 76vh, 820px)`; safe-area padding
  `clamp(16px, 3vw, 40px)`.
- Data area: `padding-inline: clamp(14px, 2.6vw, 36px)`; content max-width 1560px; 12-col grid with
  24px gutters for panel layouts.
- Radii: full-bleed stage 0 (blends to page) or 28px when inset; panels 18–22px; controls 12px;
  primary buttons pill; chips/legend dots pill/circle; **paper slips 3px** (physical paper).
- Hairlines: 1px `rgba(150,190,255,.12)` inside surfaces; 2px focus ring only.

### 4.4 Elevation, borders, glass

- **Matte ink surface:** `linear-gradient(180deg, var(--surface-1), color-mix(in srgb, var(--surface-1) 70%, var(--void)))`,
  1px `rgba(150,190,255,.10)`, `inset 0 1px 0 rgba(255,255,255,.05)`,
  `box-shadow: 0 1px 2px rgba(0,0,0,.5), 0 18px 40px -24px rgba(0,0,0,.75)`.
- **Raised / hover:** `translateY(-2px)`, deeper shadow (`0 30px 60px -30px rgba(0,0,0,.8)`), a 1px
  act-coloured top hairline; never a flashing border.
- **Glass (max one per view):** the sticky topbar, or a floating control tray over a stage:
  `background: color-mix(in srgb, var(--ink-1) 78%, transparent); backdrop-filter: blur(14px) saturate(120%)`,
  gradient 1px border (act → transparent → brass at low alpha). No glass cards elsewhere.
- **Paper slip:** parchment fill, subtle fibre texture (SVG noise at 4%), 3px radius, slight
  rotation (`-0.8deg`), perforated/torn right edge via CSS mask, letterpress ink, 1–2 stamps and a
  dashed rule. Max one per view and never wider than the rail or 340px on desktop; shrinks to
  full-width small card on mobile. Deep, soft deckle shadow.
- **Stage:** no card, no border-radius box; seated by vignette, nebula and a soft contact halo under
  the 3D object. Any controls on the stage sit on one small bottom-right glass/pill tray.

### 4.5 Background & atmosphere stack (back to front)

1. `--void` base.
2. Night field gradients (page), fixed.
3. Two-layer CSS starfield (tiny dots), parallax on scroll.
4. Stage nebula (per-view act colour) + optional faint concentric declination arcs.
5. Canvas/WebGL figure (section 6).
6. Stage vignette + grain.
7. HUD annotations, hero copy, controls.
8. Content surfaces below the stage: ink panels on the night field, separated by space and
   hairlines, not by boxes inside boxes.

---

## 5. Motion system

### 5.1 Tokens

| Token | Value | Used for |
|---|---|---|
| `--dur-press` | 120ms | Button press scale |
| `--dur-hover` | 160ms | Hover lift, colour/opacity feedback |
| `--dur-ui` | 200ms | Tabs, toggles, small state changes |
| `--dur-pop` | 240ms | Popover/menu/palette |
| `--dur-drawer` | 320ms | Rail drawer, case drawer |
| `--dur-reveal` | 650ms | Panel/row reveal on first enter |
| `--dur-stage` | 900ms | Hero title mask-rise + figure settle |
| ambient spin | 24–90s loops | Planet rotation, orbits, aurora, marquee |
| `--ease-out` | `cubic-bezier(.16, 1, .3, 1)` | Default for every entrance/state |
| `--ease-in-out` | `cubic-bezier(.65, 0, .35, 1)` | Ambience loops, ping-pong |
| `--ease-in` | `cubic-bezier(.4, 0, 1, 1)` | Exits only |

### 5.2 Choreography (one orchestrated entrance per view)

| t (ms) | Move | Implementation |
|---|---|---|
| 0 | Nebula + starfield settle (opacity .0→1) | CSS, 500ms |
| 80 | Hero title mask-rise (`translateY(110%)→0`, clip) | CSS/WAAPI, 700ms `--ease-out` |
| 180 | Serif italic accent word rises 12px + fades | 600ms |
| 260 | Lede + CTA group rise 14px + fade | 600ms |
| 320 | Figure group settles: scale `.96→1`, opacity, glow bloom up | 900ms; camera eases from a slightly wider shot |
| 460 | HUD annotations draw/fade in staggered 60ms | CSS/WAAPI |
| 600 | KPI numbers count once (600ms, ease-out); ticker starts | React count hook; CSS marquee |
| on scroll into view | Panels fade/rise 16px, stagger 60ms, **once** | IntersectionObserver; `prefers-reduced-motion` → instant |
| on scroll (desktop stage) | Stage content parallax: nebula −80px, planet −36px, stars −12px, HUD fades out | One passive rAF-throttled listener writing CSS vars; no layout reads |

### 5.3 Ambient & interactive motion

- **Planet:** slow axial spin + optional ring/atmosphere shimmer; comet beads travel orbit lines
  with short gradient trails; ember core breathes (scale/opacity 4–6s); one shooting star every
  10–16s (CSS only).
- **Aurora/nebula:** large radial layers drift with `transform: translate3d` over 40–70s alternate.
- **Scroll:** Overview hero can pin for ~120vh on desktop (`position: sticky`) so the figure gets a
  Z-depth push while the copy and KPI strip slide over; static full-bleed on reduced motion/mobile.
- **Hover:** cards lift 2px, shadow deepens, top hairline lights to `--act`; planet reacts to
  pointer with ≤ 3–4° yaw / 2° pitch lerp (0.06); nav active indicator slides; matrix cell lifts
  and shows tooltip.
- **Press:** `scale(.98)` 120ms. Keyboard shortcuts (⌘K, Enter, Esc, arrow navigation) execute
  with no entrance animation on results beyond a 120ms opacity change.
- **Route change:** view crossfade 180ms + new stage entrance; scroll resets to top; focus moves
  to main heading.
- **Counters:** animate once on first reveal, then static.
- **Motion toggle:** `.motion-off` on `.app` and `prefers-reduced-motion: reduce` both stop all
  ambient loops, marquee, parallax and figure auto-rotation; scene renders a single still frame;
  scroll reveals are instant. Both states must be screenshot-tested.

### 5.4 Performance rules for motion

- Animate only `transform`, `opacity`, `clip-path` (title mask) and CSS colour where cheap.
- Never animate `filter`, `box-shadow`, `backdrop-filter`, `width/height/top/left`.
- At most one `backdrop-filter` surface per view (sticky topbar); no blur on cards.
- One rAF loop for 3D + at most one passive scroll listener; cancel on route change/unmount.
- Pause RAF/marquee/ambient when the tab is hidden or the figure is offscreen.
- Test under headless SwiftShader as well as real GPU; if an ambient layer stutters headless,
  simplify it before shipping.

---

## 6. 3D figure upgrade specification

**Foundation kept:** all baseline builders and scene logic in `console/src/y2k/Figure3D.tsx`:
`buildOrb`, `buildDish`, `buildAscent`, `buildAtlas`, `buildPrism`, `buildBloom`, `buildStack`,
`buildDrift`, `buildOrrery`, `buildHorizon`, `buildDriftPlanets`, the `Figure3D` component, modes
(planets / wire), camera presets, drag-orbit + reset + expand behaviour, and the SVG fallback.
We do not replace the scenes. We add a shared **rendering kit** and apply it variant by variant,
keeping each scene's subject and narrative. (Exact geometry of each builder is inspected at the
start of Phase 2; the table below states intent per scene.)

### 6.1 Shared rendering kit (applied to every variant)

1. **Lighting rig — one sun, one direction.** Key directional warm-white (`#FFF1D6`, ≈2.2)
   from upper-left; cool fill from opposite (`--ultra`/`--act`, ≈0.35) so the night side reads as a
   sphere; rim/back light (`--act`, ≈0.8); environment ambient very low (`#101A33`). Same direction
   across all scenes.
2. **Surface shader (planets/large bodies).** Sample 3D noise in object space (no seams/pole
   pinch): latitude banding + domain-warped fBm + finer streaks; two-tone albedo. Lighting:
   soft terminator `smoothstep(-0.16, 0.24, N·L)`; warm sunrise band
   `exp(-(N·L*11)²) * day * ember`; night fill `1 - smoothstep(-0.30, -0.03, N·L)` times cool
   ambient; subtle specular on ocean/ice variants only. Optional sparse night-side lights only
   where the data story is "identities/accounts" (Atlas, Overview) and at very low density.
3. **Atmosphere shell.** Back-face sphere ×1.04 with `pow(1 - |N·V|, 3.2)` alpha, gated by
   `smoothstep(-0.35, 0.65, N·L)`, tinted `--act`; optional inner front-face haze at 0.06–0.10
   alpha. This is the single most important "finished world" upgrade.
4. **Rings.** Ring geometry with 1D fBm density, `smoothstep` gaps, two-tone `--brass`/`--act`
   low-alpha; inclination 15–28°; analytic shadow: planet shadow band on the ring + ring shadow
   band across the planet, soft penumbra via `smoothstep`.
5. **Inclined orbit shells.** 4–6 elliptical shells at different inclinations (not coplanar),
   thin act-coloured lines; one or two shells carry fine tick marks (brass) like an astrolabe
   scale; a brighter arc where the shell passes "sunlit" side.
6. **Comet beads.** 3–7 beads travelling the shells: additive sprite head + short gradient tail
   (line/ribbon or sprite trail); one bead is ember, the rest `--act`/brass. Trails face camera.
7. **Starfield / dust in scene.** Three depth layers of points (≈300–700 each, small, no
   attenuation) drifting at different rates + one or two pre-blurred nebula sprite planes behind
   the subject for depth. No volumetric fog.
8. **Grounding.** Soft elliptical contact halo/shadow under the body (negative/additive sprite) +
   a faint horizon arc where appropriate, so nothing floats in empty black. Stage vignette.
9. **Chromatic edge split.** Slight warm/cool offset on the outermost ring or limb glow (one
   ember-tinted halo layer + one act-tinted), low opacity — MetalForge cue, not a gimmick.
10. **Camera & interaction.** Pointer parallax (≤ 3–4° yaw, 2° pitch, lerp 0.06); existing drag
    orbit with damping and reset; scroll adds a slight Z-push/group offset on desktop; double-click
    reset preserved; expand button preserved; "Planets / Wire" mode preserved (wire mode is the
    baseline fallback, restyled to act/brass, still useful and crisp).
11. **Performance tiering.** Sphere segments 64 desktop / 32–40 mobile; ring segments adaptive;
    DPR cap 1.5 desktop, 1.25 mobile; merged static lines/points; no per-frame allocation; pause
    when offscreen/hidden/motion-off; target ≤ 40 draw calls and ≤ 60k triangles per hero figure
    (≤ 20 draw calls for small panels); kill any effect that fails the headless frame check.
12. **HUD overlay (DOM/SVG, not WebGL).** 2–4 annotations max per stage with leader lines bound to
    real model values (e.g. "64 accounts", "512 routes", "128 cut edges", "deepest 06 hops");
    one label on mobile; hidden with the stage controls when not relevant. No fictional telemetry.

### 6.2 Per-variant intent

| View | Builder(s) | Scene intent kept | Nocturne upgrade |
|---|---|---|---|
| **Overview** | `buildOrrery("orb")` / `buildOrb` | Fleet orrery: primary planet with orbiting bodies | Hero planet: textured banded surface + atmosphere rim + tilted ring system with gaps and shadows; 5 inclined ticked orbit shells; 7 comet beads (1 ember); brass astrolabe ring; contact halo; in-scene star/dust layers. HUD annotations: accounts, identities, routes, cut edges. |
| **Survey** | `buildDish` / `buildOrrery("dish")` | Survey dish listening to the fleet | Brushed-metal dish with rim light and mesh noise; signal arcs rising from the feed with travelling pulses; small probes on orbit; planet horizon behind dish. Hover/select an account row raises a signal arc. HUD: top exposure. |
| **Path** | `buildAscent` | Escalation route rising hop by hop toward administrator | Helical/stepped climb of glowing hop nodes; additive route ribbon with travelling pulse; brass base rings; closed-route state breaks the ribbon and shifts node colour to mint; selected hop highlights with a beacon and HUD label. |
| **Atlas** | `buildAtlas` | Account/identity sphere with orbiting clusters | Dark glass sphere with latitude/longitude data rings, atmosphere rim; selected account/identity node brightens with connected edges; sparse night-side lights; HUD shows node counts. Identity graph panel remains untouched in function. |
| **Drift** | `buildDriftPlanets` / `buildDrift` | Twin planets / before-vs-after comparison | Two planets with opposing tilts and a chromatic split (one act-orchid, one ember/brass); differential arcs with trail beads showing added vs removed routes; debris ring; pair labels in HUD; instant swap (the baseline `before/after` idea is preserved). |
| **Commands** | `buildPrism` | Prism/core refracting recorded runs | Faceted prism with dark glass material and rim dispersion; one beam in, fan of spectral-lit beams out (act/brass/ember) mapped to verbs; floating replay markers along beams; selected run pulses once. |
| **Extensions** | `buildBloom` | Primitive bloom opening around a core | Core plinth + opening petals/lobes (technique families) with translucent edge gradient and rim light; orbiting particles; selecting a technique opens/highlights its petal; HUD label with technique count. |
| **Blueprint** | `buildStack` | System stack of layers | Stacked anodised slabs with brass hairlines and top-left key light, subtle independent float; layer labels in DOM HUD aligned to slabs; pipeline stage highlights the matching slab. |
| **Blueprint** | `buildHorizon` | Event horizon / closure | Planet or horizon disc with accretion ring (fBm gaps + shadows), ember core, act-lensed halo; ring brightness responds to closure completion; used in the Event horizon panel. |

### 6.3 What "finished" means for a figure (definition of done)

- The planet is shaded from one side with a soft terminator, visible banding/texture, a cool night
  side, an atmosphere limb glow and a grounded halo. No matte flat sphere, no hard edge, no wire
  default.
- Rings/orbits are layered and inclined, with ticks, trails and at least one shadow interaction.
- Scene has depth (3 star/dust layers + nebula plane), no empty black rectangle around it, and
  blends into the page via vignette.
- Controls are minimal (planets/wire where it exists, reset, expand) on one small tray; figure
  header is a corner label, not a boxed toolbar.
- 60fps desktop target; stable on mobile tier; still frame under reduced motion; fallback works.

---

## 7. Page blueprints

All eight views keep their existing data, copy facts, model, interactions and deep links. Content
order may change. Every view gets: a full-bleed **Act stage** → an **Instrument strip** (strip only
where the view already has KPIs/summary numbers) → **Ledgers/panels** → **footer**. One **paper
observation slip** max per view. One **glass** surface max per view (the sticky topbar counts).

### 7.1 Shell

- **Rail (kept, restyled):** 232px fixed, `--ink-1` vertical gradient, 2px chromatic top line.
  Brand: planet-node mark (`favicon.svg` in a glowing ring with a slow orbit) + "APSIS" Syne 800 +
  "Cloud identity workbench" mono. Nav: 8 rows (index, line icon, label) in a single column; active
  row is a soft act-tinted gradient with a 2px act bar and subtle inner highlight (no heavy border).
  Between nav and footer: the **Snapshot paper slip** — aged parchment, perforated edge, "SNAPSHOT"
  mono label, stamped "READ-ONLY", date/time, "0 writes", one sentence. Footer: two metrics
  (accounts / identities) + barcode + version. Mobile < 1000px: off-canvas drawer with scrim,
  44px rows, close button.
- **Topbar:** sticky, 58px, one glass surface, `--ink-1` at 78% + blur 14px + bottom hairline.
  Left: mobile menu + breadcrumb "Apsis / Act NN / View". Center: pill search launcher (⌘K).
  Right: Case file, Motion toggle (pressed state + dot), avatar. Scroll progress 2px at the very
  top in act→brass.
- **Stage ticker:** thin 34px dark ribbon directly under the stage on Overview (and optionally
  Drift/Survey) with real snapshot facts separated by ember diamonds; 42s linear marquee, pauses
  on hover and under `motion-off`/reduced motion; ink background with brass mono text and one
  ember dot — not a bright orange bar.
- **Footer:** quiet mono line: Apsis / Cloud identity workbench / 2026 · fleet totals · synthetic
  fleet, 18 primitives, no production precision claim, 0 writes.

### 7.2 Overview — *Act 01 / Fleet*

- **Stage (78vh, sticky on desktop for ~120vh):** orb orrery as hero, planet on the right 55% of
  the stage, nebula + starfield. Left/bottom-left copy block: kicker "ACT 01 / FLEET", giant
  display lockup "APSIS" with serif italic echo beneath (aria-label "Apsis"), line "Every route
  reaches its *apsis.*", lede with real totals, two CTAs. Top-right small figure label
  "FIG. 01 — Fleet orrery · planets / wire" with reset/expand on one glass tray; 3 HUD annotations
  with leader lines. No boxed figure panel, no fake telemetry bar.
- **Instrument strip:** six-cell dark KPI band seated over the stage bottom / directly under it:
  Accounts, Identities, Routes, Edges cut, Events, Writes. IBM Plex Mono labels with act dot; Syne
  numbers (tabular, count once); thin conic orbit arc behind each value in act colour (one ember
  arc for "Writes 0"); mono foot. No six-colour rainbow.
- **Ticker** (dark): real fleet facts.
- **Fleet matrix ledger:** dark panel, serif italic title "Fleet matrix", mono meta; 64 cells in a
  grid (8 cols desktop, larger cells on mobile), severity ramp from `--surface-3` → act/ember/red
  tints with gradients; observed cell ringed in ion + inside dot; hover lifts and tooltip; legend
  row. Clicking a cell keeps the existing flow (pick account → Path map).
- **Observation slip:** single parchment slip pinned in the panel header area (desktop) with the
  headline takeaway ("64 accounts. 512 routes. 0 writes.") and stamp; stacks above panel on mobile.

### 7.3 Survey — *Act 02 / Fleet posture*

- **Stage (~64vh):** dish scene. Overlay: kicker, title "Read the fleet like a *system.*", lede,
  HUD labels (accounts, top exposure). Same controls tray.
- **Summary strip:** 4 compact figures already in the view (accounts/routes/etc. as present today;
  no invented metrics).
- **Panels:** Exposure ranking (top routes per account, bars in act-mint with ember tip for the
  leader; click → Path, check-box → Path) and Severity distribution (accounts by scenario, stacked
  bars with status tokens + legend). Then **Fleet ledger** (dark table, sticky header, zebra by
  surface steps, tabular numbers) and **Route ledger**.
- **Slip:** "Posture brief" — most exposed account and count; paper stamp "REVIEW".

### 7.4 Path map — *Act 03 / Escalation*

- **Stage (~60vh):** ascent scene; account selector as a floating glass/pill control on the stage;
  HUD labels for selected account (routes, identities, hops, cut status).
- **Route composer below:** existing stepper (back/next/play/close) styled as instrument controls;
  route panel (hop rail with identity beads, active hop highlight, source→administrator), hop
  detail panel, "Route closed"/"Administrator" states, route state panel, and the **Route ledger**
  grouped by source. Closing a route updates the stage (ribbon breaks, nodes turn mint) and the
  state panels with a single 320ms transform/opacity transition.
- **Ledger:** dark table, route groups collapsible, selected row marked with act-sky bar.
- **Slip:** "Account ticket" — account key, identity count, route count, cut edges.

### 7.5 Atlas — *Act 04 / Accounts + identities*

- **Upper stage (~56vh):** atlas globe scene on the left/centre and the account selector as a
  glass list; on desktop the **Identity graph** panel can sit beside/below at 60/40 with its
  existing canvas, node selection, side inspector, and **Full screen** toggle fully preserved.
  Verify the graph's fit/resize/inspector behaviour after any layout change.
- **Panels:** Account system (list/roster), Identity graph, Inspector (selected node), Fleet
  readout (account focus). Dark surfaces, serif italic "Identity graph" title, mono node id,
  act-ultraviolet selection halo.
- **Slip:** "Account dossier" with selected account facts; updates on selection.

### 7.6 Drift — *Act 05 / Snapshot comparison*

- **Stage (~60vh):** twin planets with chromatic split; **Diff brief** as the one glass card
  floating over the stage right/bottom (before → after pair with counts and facts — already
  exists; restyle dark glass, act-orchid + ember, not ice paper).
- **Panels:** Edge changes (added/removed lists with ember/mint marks), New routes (after only),
  Closed routes (before only), Snapshot meta. Keep existing summary logic and links.
- **Slip:** "Change record" with date pair and "edges added / removed" summary.

### 7.7 Commands — *Act 06 / Recorded runs*

- **Stage (~60vh):** prism scene with a floating run selector/list (Command core label, run
  library as glass pills/list on the stage left or a panel header). HUD: run key, verb count.
- **Panels:** Run library (dark list, selected row act/brass bar), **Terminal** (dark console
  surface with mono prompt, output lines, replay cursor; preserves replay behaviour and `notify`),
  Verb mix (horizontal bars), Run notes.
- **Slip:** "Run card" — run key, verb, account, exit state.

### 7.8 Extensions — *Act 07 / Registry + contracts*

- **Stage (~64vh):** bloom scene; technique selector as a dark glass list/chips (single row on
  desktop, horizontal scroll on mobile) near the stage edge; HUD counts.
- **Panels:** Coverage field (existing), Contracts, Alert sample, Case 01, Case timeline.
  Technique selection updates stage petal highlight + panel content.
- **Slip:** "Case 01" summary ticket with case kind and timestamp.

### 7.9 Blueprint — *Act 08 / Whole system*

- **Stage (~60vh):** stack scene with layer labels aligned via HUD; title "The whole plan,
  *one page.*"
- **Layout:** 12-col editorial grid of panels in this order: System stack, Pipeline (staged
  highlight syncs with stack), Architecture (Apsis → Penumbra flow diagram, restyled dark with
  act connectors), Engine additions, Release state, **Event horizon** (horizon scene inside a
  wide panel with closure status), Scale run, "Scale is not one number", Modules, Contracts,
  Scope, Published. Panels alternate wide/narrow to create rhythm; no uniform card grid.
- **Slip:** "Release slip" with version/date/closure state.

### 7.10 Overlays

- **Case drawer:** right slide-over (max 560px) on ink surface with one glass edge, report list,
  account selector, report body, close button; 320ms drawer ease; print stylesheet preserved.
- **Command palette:** centered modal (max 640px) on dark glass; input, grouped results, keyboard
  hints; 200ms scale/opacity; no animation on arrow-key result changes.
- **Toast:** small bottom-center ink pill with act hairline, 400ms in/out, role=status.

---

## 8. Implementation roadmap (one item per approval gate)

Each phase ends with screenshots at **1440 / 768 / 390** posted in chat, the relevant checks, and
an explicit wait for approval. No phase starts before the previous is approved.

### Phase 0 — Branch & clean slate (no visual review needed)
- Create `rebuild/nocturne` from `eae3fcc`.
- Remove `y2k.css` + `deck.css` imports; create `src/y2k/nocturne/` styles from scratch
  (`tokens.css`, `base.css`, `shell.css`, `stages.css`, `panels.css`, `motion.css`, imported in
  that order, or one well-sectioned file if simpler for the CSS budget).
- Minimal reset so the app is functional while restyling.
- Done: app still loads all views, logic tests pass, no legacy CSS in bundle.

### Phase 1 — Visual language + shell (Gate 1)
- Tokens: colour, type roles/scale, spacing, radii, shadows, grain, night field.
- New rail, topbar, footer rendered on all views (content still plain).
- Screenshot gate: shell + palette on Overview at 1440/768/390; verify contrast in audit.

### Phase 2 — 3D rendering kit + Overview hero stage (Gate 2)
- Shared rendering kit (light rig, planet shader, atmosphere, rings, orbits/ticks, beads, stars,
  contact halo, camera parallax, pause logic, DPR caps).
- Upgrade `buildOrrery` so Overview's orb scene is the proof piece; full-bleed stage composition,
  editorial hero overlay, corner figure label, controls tray, HUD annotations, nebula/starfield,
  entrance choreography, reduced-motion still frame.
- Screenshot gate: Overview stage before/after at 1440/768/390 + draw-call/tri count + frame note.

### Phase 3 — Overview below the fold (Gate 3)
- Instrument strip KPI band, ticker ribbon, Fleet matrix ledger, observation slip, panel reveals,
  scroll behaviour of the stage.
- Screenshot gate: full Overview desktop + mobile; audit subset.

### Phase 4 — Remaining seven views, one per gate (Gates 4–10)
For each view in order — Survey, Path, Atlas (identity graph first-class), Drift, Commands,
Extensions, Blueprint:
- Apply the stage grammar with its variant upgrade; restyle panels/ledgers/tables for that view;
  add its slip/ticker where specified; preserve every existing interaction and deep link.
- Screenshot gate after each view (1440/768/390), plus a quick interaction check note.

### Phase 5 — Overlays & polish (Gate 11)
- Case drawer, command palette, toast, print stylesheet, mobile drawer behaviour, 390px spacing,
  focus states, scrollbars, selection colour.

### Phase 6 — Motion pass (Gate 12)
- Scroll-linked stage, panel reveals, hover/press feedback, counters, marquee, ambient, reduced
  motion and Motion-off parity; headless frame check; remove anything janky.

### Phase 7 — QA & documentation (Gate 13)
- Run all checks (section 9); fix; update `docs/DESIGN.md`, `docs/DASHBOARD.md`, this file's
  status; commit per phase with clear messages; push branch, then main when green; verify CI and
  Pages deploy; final screenshots + live URL.

---

## 9. Verification checklist (every phase, full pass at Phase 7)

- [ ] `npm run test:logic` — 19/19.
- [ ] `npm run audit` — 27/27 runs pass (9 routes incl. `?case=1` × 1440/768/390): contrast,
      targets ≥ 24px (44 touch), no overflow, no sub-14px readable text violations, etc.
- [ ] `npm run budget` — CSS ≤ 140 kB, JS ≤ 3.8 MB, fonts ≤ 180 kB.
- [ ] `lhci autorun` — accessibility 100, best-practices 100, SEO 100.
- [ ] Identity graph: renders fitted, node selection works, Inspector updates, Full screen toggle
      works, no console errors.
- [ ] Flows: rail navigation to all 8 views; matrix cell → Path with account; account selector;
      route step/play/close; drift before/after; command run selection + replay; extensions
      technique selection; blueprint pipeline stage; case drawer open/close + account select;
      ⌘K palette search/jump; Motion toggle persists and stops/starts everything; deep links
      `#/view?account=…&case=1` restore state.
- [ ] No legacy stylesheet in bundle; no `!important` arms race in new CSS (target: zero or
      documented exceptions).
- [ ] Reduced motion + Motion-off screenshots for each stage; 3D static frame present.
- [ ] Mobile 390: no horizontal scroll, no clipped hero copy, controls reachable, stage renders
      within budget.
- [ ] Headless SwiftShader run is not janky (avoid animated blur/filter; figure RAF paused when
      offscreen/hidden).
- [ ] CI + Pages green after push.

---

## 10. Do-not list (quick reference)

- No white, ice, cream or light full-bleed panels; no light content cards.
- No orange ticker bar; no cream page; no Penumbra palette copy.
- No monochrome blue interface; no rainbow of view accents.
- No 1px border + glass + pill on every element; no nested cards; no "card grid of cards".
- No fake telemetry, fake coordinates, fake "LIVE/SYS" labels; every annotation maps to model data.
- No gradient text; no serif body text; no type wall; no display type over two lines on mobile.
- No animated `filter`, `blur`, `box-shadow`, `backdrop-filter`, width/height/top/left.
- No new animation/3D library dependency for effects CSS/WAAPI can do; no rewrite of baseline 3D
  builders or identity graph internals.
- No all-views-at-once changes; no moving to the next phase without screenshot approval.
- No regressions to deep links, flows, audit, Lighthouse, budgets or tests.

---

## 11. Decisions requested at review

Recommended option first; these are the only open creative choices.

1. **Paper slip scope** — (a) *Recommended:* one small parchment observation slip per view (rail
   snapshot + one in-content slip max), or (b) dark tickets only, no parchment at all.
2. **Per-view spectral accents** — (a) *Recommended:* one `--act` colour per view for stage/rim/
   gauge only, with global ion CTAs, or (b) single ion accent everywhere.
3. **Optional upturned serif** — add Instrument Serif **roman** (+22 kB, budget allows) for
   upright serif panel titles, or keep italic-only serif (zero new font bytes).
4. **Overview stage scroll** — (a) *Recommended:* sticky stage with parallax for ~120vh on
   desktop, static on mobile/reduced motion, or (b) static full-bleed stage everywhere (simpler,
   lighter).

---

## 12. Sources

**Local / repo**
- `C:\Users\Meruyert\AppData\Local\Temp\opencode\penumbra-ref\AGENTS.md`
- `...\penumbra-ref\docs\design.md`
- `...\penumbra-ref\dashboard\styles.css`
- `C:\Users\Meruyert\.agents\skills\pinterest-reference-first\SKILL.md`
- `C:\Users\Meruyert\.agents\skills\frontend-design-pro\SKILL.md`
- `apsis/console/src/y2k/Figure3D.tsx`, `views/*.tsx`, `App.tsx`, `public/fonts/fonts.css`

**Pinterest (viewed in the user's tab)**
- Search "orrery planet interface ui"; opened pin `1090293391090733987` — MetalForge, "Animated 3D
  Orbits Background — Comets Around a Text Planet" (`metalforge.xyz`).
- Orbit-dial calendar pin `336784878409164817`; blue orb/orbit trails; sci-fi star-map HUD;
  warm sun/planets on ink; 3D orrery dashboard (observed on search grid).

**Web research**
- Utsubo — Best Three.js Websites 2026: https://www.utsubo.com/blog/best-threejs-websites-2026
- Clackables — Animated React Component Libraries Compared: https://clackables.com/guides/animated-react-component-libraries
- Emil Kowalski — Great Animations: https://emilkowal.ski/ui/great-animations
- Perigee build guide (planet shader): https://fable-perigee.netlify.app/guide
- Yiheng — Procedural planet shader: https://yihengyang.com/posts/procedural-planet-shader
- eumemic exoplanets `space3d.ts`: https://github.com/eumemic/exoplanets/blob/main/video/src/lib/space3d.ts
- Procedural rings (fBm gaps + shadows): https://lain-lab.com/posts/noise-intro-39-procedural-rings
- Maxime Heckel — Rendering the sky, sunsets and planets: https://blog.maximeheckel.com/posts/on-rendering-the-sky-sunsets-and-planets
- Charles Grassi — Procedural planet rendering with PBR: https://charlesgrassi.dev/blog/procedural-planet-rendering
- Dashboard colour palette role/contrast: https://uiuxdesignservices.us/blog/dashboard-color-palette
- Dark palettes: https://empire-ui.com/blog/best-color-palettes-ui-2026 ; https://ingotui.com/blog/dark-mode-dashboard-design ; https://artofstyleframe.com/blog/dashboard-dark-mode-design-patterns ; https://www.aniq-ui.com/en/blog/dark-mode-dashboard-designs-2026 ; https://launchsrc.com/blog/dark-mode-colour-palettes
- Carbon / Elastic / data-viz motion guidance (from earlier search results, summarised in 2.3).

---

*End of plan. On approval: begin Phase 0 → Phase 1 only, then post the first 1440/768/390
screenshots for review.*
