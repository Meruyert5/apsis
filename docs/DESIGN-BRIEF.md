# Apsis design brief — cloud identity observatory

## Thesis

Apsis reads a fleet as a permission field. A route is a trace, an account is a
stratum, a cut is a fracture, and the apsis is the point where the route turns.
The console is an observatory, not a card dashboard.

The data is the hero: **64 accounts, 1,024 identities, 512 routes, 128 cut edges,
500,000 CloudTrail events, 0 writes**.

## References

| Reference | Take | Reject |
| --- | --- | --- |
| [Graph-search impact map](https://www.pinterest.com/pin/364228688638589123/) | Left-to-right causal flow, a single selected node, evidence beside the graph, mono for IDs | Five simultaneous panels, four status hues, dense legends |
| [Federica Fragapane — Network](https://www.pinterest.com/pin/221520875399161384/) · [source](https://dribbble.com/federicafragapane) | Organic clusters, node size as weight, thin curved edges, negative space | Paper field, low contrast, decorative hairball |
| [LSI data platform](https://www.pinterest.com/pin/795166878005165967/) | Editorial scale, one luminous object, exact grid, restrained whitespace | Marketing copy and a decorative orb inside an operational view |
| [Dark dashboard / data visualization](https://www.pinterest.com/pin/844493666067670/) | One primary chart, compact KPI strip, tabular numbers | Rotated mockups, several chart types, gradient decoration |
| [Power BI dark dashboard](https://www.pinterest.com/pin/669417932162675865/) · [source](https://dribbble.com/shots/24145172-Power-BI-Dark-Theme-Dashboard-Power-UI) | Single-hue series, strong number block, insight beside chart | Rainbow series, small multiples, pastel-on-black |
| [Crypto wallet dashboard](https://www.pinterest.com/pin/222998619045551847/) · [source](https://dribbble.com/shots/21652116-Crypto-Wallet-Dashboard) | Spacing rhythm, grouped data, clear selected state | Glass, purple gradient, rounded-card sameness |
| [Nexora glass SaaS](https://www.pinterest.com/pin/241787073741708702/) | Sidebar → workspace → detail hierarchy | Frosted glass, greeting wall, card grid |
| [Swiss type grid](https://www.pinterest.com/pin/259379259765193437/) | Asymmetric anchors, one family at multiple scales, rules as structure | Print microtype, blank-space theatre |

No third-party images are committed. Pinterest source links were often not
exposed in public HTML; where the caption named a source, it is linked above.

## Palette and type

| Token | Value | Job |
| --- | --- | --- |
| Field | `#08090B` | Warm near-black |
| Raised | `#0C0E12` | Instrument and dock |
| Bone | `#F2EEE4` | Primary text, selected route |
| Text | `#D9D4C8` | Reading |
| Muted | `#9D9A90` | Secondary |
| Dim | `#6F6C64` | Metadata |
| Line | `rgba(236,231,218,.10)` | 1px rules |

One accent per view: Overview cyan `#7CE7FF`; Survey mint `#9FF0C8`; Path amber
`#FFB26B`; Atlas violet `#A78BFA`; Drift rose `#FF9ECB`; Commands mint;
Extensions violet; Blueprint amber. The accent marks selection, live state and
the cut. Severity is a label plus weight, not another rainbow.

Three sizes: Syne 800 display (`72–116px`), Space Grotesk reading (`17–19px`),
IBM Plex Mono data (`12–14px`). Small uppercase labels are limited to instrument
metadata.

## Grid and shell

- 12 columns, 24px gutters, 8px baseline.
- Desktop: 208px rail, a flexible instrument, a 318px persistent evidence dock.
- 768px: dock moves below the instrument; 390px: single column, dock becomes a
  compact evidence section.
- 1px hairlines, 1–3px radii, no shadows, no glass, no background ribbons.
- One primary instrument per view. The evidence dock answers: what is selected,
  what proves it, what would change it?

## Mark

A severed orbit: a bone ring with a deliberate gap at the apsis, a filled node at
the break, and a faint dashed shell. It reads at 16px and replaces the sparkle.
Favicon, 32/180/512 icons and the 1200×630 OG card use the same silhouette.

## Interaction and motion

| View | Interaction | Motion |
| --- | --- | --- |
| Overview | Fleet matrix and account selection | Route trace + metric settle |
| Survey | Search, severity filter, sort, open account | Scan sweep across strata |
| Path map | Play/step, clickable hops, cut collapse, ledger | Route advance; cut fracture |
| Atlas | Search, kind filter, node inspect, edge isolation, fullscreen | Lattice contracts around selection |
| Drift | Baseline toggle, added/closed routes, edge diff | Snapshot scan wipe |
| Commands | Run selection, replay, copy | Bounded output reveal |
| Extensions | Coverage hover, filter, contract drilldown | Matrix sweep |
| Blueprint | Pipeline stage, architecture, scale metrics, release | Stage advance + scale bars |
| Case file | Report map, citation, triage, timeline, cut simulator | Drawer reveal; route trace; scrubber |

Hover 120–220ms, press 80–140ms, transitions 300–500ms, stagger 40–90ms,
`cubic-bezier(.16,1,.3,1)`. Reduced motion keeps the final state.

## Not doing

No eclipse, crescent, paper, vinyl or Penumbra imagery. No glass everywhere. No
card-grid shell. No five-accent palette. No duplicate silhouettes. No label on
every panel. No third-party scripts, analytics or committed reference images. No
changes to the alert/evidence contracts or the observed-path case.
