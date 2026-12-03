# Fleet 01 — account deep dive

**Question:** How does one account reach administrator, and what closes all eight routes?

**Verdict:** Eight routes, two cut edges, two observed edges. The minimum cut removes the two mid-role policy writes and closes every walk.

**Confidence:** high for the modelled graph

**Null hypothesis:** The mid roles are not sources, or the terminal write is not shared, so the cut is larger than two.

| Metric | Value |
| --- | --- |
| Account | 710000000001 |
| Region | us-east-1 |
| Routes | 8 |
| Cut | 2 |
| Observed | 2 |

## Hypothesis

If both mid roles can publish a new version of their own attached policy, the account should contain eight routes and a two-edge cut, not six routes and a larger cut.

Null hypothesis: The mid roles are not sources, or the terminal write is not shared, so the cut is larger than two.

## Routes

Every route ends at the synthetic administrator. The two mid roles are also route sources, so the account reports eight walks, not six.

| Source | Hops | Techniques | Evidence |
| --- | --- | --- | --- |
| Low privilege 01 | 2 | assume_role → iam_create_policy_version | observed |
| Low privilege 02 | 2 | assume_role → iam_create_policy_version | theoretical |
| Low privilege 03 | 2 | assume_role → iam_create_policy_version | partial |
| Low privilege 04 | 2 | assume_role → iam_create_policy_version | theoretical |
| Low privilege 05 | 2 | assume_role → iam_create_policy_version | partial |
| Low privilege 06 | 2 | assume_role → iam_create_policy_version | theoretical |
| Mid role A | 1 | iam_create_policy_version | observed |
| Mid role B | 1 | iam_create_policy_version | theoretical |

## The cut

The exact minimum cut is two edges: the two mid-role policy writes. The permission cut in the engine groups the same change as a revocation.

The simulator in the console removes either edge from the route set and reports how many walks remain.

## Observed

CloudTrail proves the low-role assumption and one mid-role policy write. The suffix route from the mid role to the administrator is observed by construction; the other six low roles remain theoretical.

## Evidence table

Every row is an edge in the acct-01 bundle. `observed` means the CloudTrail overlay matched actor, action family and target; `theoretical` means the graph permits the step but the event stream does not prove it.

| Edge | Technique | Source → target | Actions | Conditional | Evidence | First seen |
| --- | --- | --- | --- | --- | --- | --- |
| e2 | assume_role | Low privilege 01 → Mid role A | sts:AssumeRole | no | observed | 2026-11-16T18:00:00Z |
| e3 | assume_role | Low privilege 02 → Mid role B | sts:AssumeRole | no | theoretical | — |
| e4 | assume_role | Low privilege 03 → Mid role A | sts:AssumeRole | no | theoretical | — |
| e5 | assume_role | Low privilege 04 → Mid role B | sts:AssumeRole | no | theoretical | — |
| e6 | assume_role | Low privilege 05 → Mid role A | sts:AssumeRole | no | theoretical | — |
| e7 | assume_role | Low privilege 06 → Mid role B | sts:AssumeRole | no | theoretical | — |
| e8 | iam_create_policy_version | Mid role A → Administrator | iam:CreatePolicyVersion | no | observed | 2026-11-16T18:01:30Z |
| e9 | iam_create_policy_version | Mid role B → Administrator | iam:CreatePolicyVersion | no | theoretical | — |

## Impact

A route is not a policy finding. It is a reachable chain of permissions from a credential-holding identity to administrator; the impact is the account authority at the end of that chain.

## Remediation

Revoke `iam:CreatePolicyVersion` from both mid-role policies, or isolate the policy platform role. Keep the break-glass administrator isolated; it is not reachable from any route source.

| Permission step | Edges removed | Routes killed |
| --- | --- | --- |
| iam:CreatePolicyVersion | 3 | 8 |

## Verification

Re-run the survey after the cut and confirm zero routes from every identity. The report freshness gate re-runs the fleet and fails if the source hash, Markdown or timeline no longer match.

## ATT&CK

| Technique | Name | Edges |
| --- | --- | --- |
| T1078.004 | Cross-role assumption | 6 edges |
| T1098.003 | New version of an attached policy | 2 edges |

## Citations

| Edge | Account | Technique | Source → target | Evidence |
| --- | --- | --- | --- | --- |
| `e2` | `710000000001` | `assume_role` | Low privilege 01 → Mid role A | f01-low-a allows sts:AssumeRole on arn:aws:iam::710000000001:role/f01-mid-a |
| `e3` | `710000000001` | `assume_role` | Low privilege 02 → Mid role B | f01-low-b allows sts:AssumeRole on arn:aws:iam::710000000001:role/f01-mid-b |
| `e4` | `710000000001` | `assume_role` | Low privilege 03 → Mid role A | f01-low-a allows sts:AssumeRole on arn:aws:iam::710000000001:role/f01-mid-a |
| `e5` | `710000000001` | `assume_role` | Low privilege 04 → Mid role B | f01-low-b allows sts:AssumeRole on arn:aws:iam::710000000001:role/f01-mid-b |
| `e6` | `710000000001` | `assume_role` | Low privilege 05 → Mid role A | f01-low-a allows sts:AssumeRole on arn:aws:iam::710000000001:role/f01-mid-a |
| `e7` | `710000000001` | `assume_role` | Low privilege 06 → Mid role B | f01-low-b allows sts:AssumeRole on arn:aws:iam::710000000001:role/f01-mid-b |
| `e8` | `710000000001` | `iam_create_policy_version` | Mid role A → Administrator | f01-mid-a-policy allows iam:CreatePolicyVersion on arn:aws:iam::710000000001:policy/f01-mid-a-policy |
| `e9` | `710000000001` | `iam_create_policy_version` | Mid role B → Administrator | f01-mid-b-policy allows iam:CreatePolicyVersion on arn:aws:iam::710000000001:policy/f01-mid-b-policy |

## Limits

- The account is synthetic and repeats one topology.
- A route proves reachability in the modelled graph, not a complete AWS compromise.
- The cut is exact for the modelled edges; unmodelled techniques are outside it.
