# Reports

| Report | Question | Verdict |
| --- | --- | --- |
| [Fleet posture](fleet-posture.md) | Which accounts carry the most exposure, and what single cut closes the fleet? | 512 routes across 64 accounts, closed by 128 cut edges; 2 edges observed in the event overlay. |
| [Fleet 01 — account deep dive](account-deep-dive.md) | How does one account reach administrator, and what closes all eight routes? | Eight routes, two cut edges, two observed edges. The minimum cut removes the two mid-role policy writes and closes every walk. |
| [The observed path](observed-path.md) | Which route is proven by CloudTrail, and what remains theoretical? | Two edges and two routes observed. The full low-role → mid-role → administrator walk is proven; the other six low roles are not. |
| [Cut verification](cut-verification.md) | After removing the two mid-role policy edges, does any route remain? | 0 routes after the cut, 0 writes. The cut is exact for the modelled graph. |

Generated from `console/src/data/fleet.json`, the 64 fleet bundles and the 500,000-event CloudTrail stream. Every citation is an `eNN` edge in the bundle.
