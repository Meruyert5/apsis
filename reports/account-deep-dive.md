# Fleet 01 — account deep dive

**Question:** How does one account reach administrator, and what closes all eight routes?

**Verdict:** Eight routes, two cut edges, two observed edges. The minimum cut removes the two mid-role policy writes and closes every walk.

| Metric | Value |
| --- | --- |
| Account | 710000000001 |
| Region | us-east-1 |
| Routes | 8 |
| Cut | 2 |
| Observed | 2 |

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
